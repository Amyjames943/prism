import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import {
  getContractInfo,
  getContractWasmBytes,
  getContractWasmInfo,
} from "@/lib/soroban";
import { rateLimitRequest } from "@/lib/rate-limit";
import { isContractId } from "@/lib/strkey-validation";

export const dynamic = "force-dynamic";

interface Params {
  params: { id: string };
}

export async function GET(req: Request, { params }: Params) {
  const limited = await rateLimitRequest(req, { scope: "contract-wasm" });
  if (limited) return limited;

  const { result, headers: rateLimitHeaders } = await getRateLimitResult(req, {
    scope: "contract-wasm",
  });

  if (!isContractId(params.id))
    return NextResponse.json(
      { error: "Invalid contract ID" },
      { status: 400, headers: rateLimitHeaders }
    );

  // Default is the parsed ABI as JSON; ?format=wasm returns the raw bytecode.
  const format = new URL(req.url).searchParams.get("format") ?? "json";
  if (format !== "json" && format !== "wasm") {
    return NextResponse.json(
      { error: "format must be json or wasm" },
      { status: 400 }
    );
  }

  const result = await getContractInfo(params.id);
  if (result.status === "missing") {
    return NextResponse.json({ error: "Contract not found" }, { status: 404 });
  }
  if (result_.status === "unavailable") {
    return NextResponse.json(
      { error: "Contract lookup unavailable" },
      { status: 502, headers: rateLimitHeaders }
    );
  }
  const { info } = result_;
  if (info.executable !== "wasm") {
    return NextResponse.json(
      { error: "This contract has no WASM; it is a Stellar Asset Contract" },
      { status: 400, headers: rateLimitHeaders }
    );
  }
  if (format === "wasm") {
    const bytes = await getContractWasmBytes(params.id);
    const hash = info.wasmHash ?? "";
    // The on-chain hash is SHA-256 of the bytecode; refuse bytes that do not match it.
    if (!bytes || createHash("sha256").update(bytes).digest("hex") !== hash) {
      return NextResponse.json(
        { error: "Could not fetch WASM bytecode" },
        { status: 502 }
      );
    }
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/wasm",
        "Content-Disposition": `attachment; filename="${hash}.wasm"`,
        "Content-Length": String(bytes.length),
      },
    });
  }
  const wasm = await getContractWasmInfo(params.id);
  if (!wasm) {
    return NextResponse.json(
      { error: "Could not fetch WASM bytecode" },
      { status: 502, headers: rateLimitHeaders }
    );
  }

  const responseHeaders: Record<string, string> = { ...rateLimitHeaders };
  if (wasm.updatedAt) {
    responseHeaders["Cache-Control"] = "public, max-age=31536000, immutable";
    responseHeaders["ETag"] = `"${params.id}"`;
  }

  return NextResponse.json(wasm, { headers: responseHeaders });
}
