/**
 * Tests for GET /api/contract/[id]/wasm?format=wasm — the bytecode is served
 * as application/wasm, and bytes that do not hash to the contract's WASM hash
 * are refused.
 */
import { createHash } from "node:crypto";
import { describe, it, expect, vi, afterEach } from "vitest";

vi.mock("@/lib/soroban", () => ({
  getContractInfo: vi.fn(),
  getContractWasmInfo: vi.fn(),
  getContractWasmBytes: vi.fn(),
}));
vi.mock("@/lib/rate-limit", () => ({
  rateLimitRequest: vi.fn(() => null),
}));

import { GET } from "./route";
import { getContractInfo, getContractWasmBytes } from "@/lib/soroban";

const CONTRACT_ID = "CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM";
const params = { params: { id: CONTRACT_ID } };
const wasm = Buffer.from([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]);
const WASM_HASH = createHash("sha256").update(wasm).digest("hex");

function makeRequest(query: string): Request {
  return new Request(`http://localhost/api/contract/${CONTRACT_ID}/wasm${query}`);
}

function mockWasmContract() {
  vi.mocked(getContractInfo).mockResolvedValue({
    status: "found",
    info: { executable: "wasm", wasmHash: WASM_HASH, instanceStorage: [] },
  } as never);
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/contract/[id]/wasm?format=wasm", () => {
  it("serves the bytecode as application/wasm, named by its hash", async () => {
    mockWasmContract();
    vi.mocked(getContractWasmBytes).mockResolvedValue(wasm);

    const res = await GET(makeRequest("?format=wasm"), params);

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/wasm");
    expect(res.headers.get("content-disposition")).toContain(`${WASM_HASH}.wasm`);
    const body = Buffer.from(await res.arrayBuffer());
    expect(createHash("sha256").update(body).digest("hex")).toBe(WASM_HASH);
  });

  it("refuses bytes that do not hash to the contract's WASM hash", async () => {
    mockWasmContract();
    vi.mocked(getContractWasmBytes).mockResolvedValue(Buffer.from("other"));

    expect((await GET(makeRequest("?format=wasm"), params)).status).toBe(502);
  });

  it("rejects an unknown format", async () => {
    expect((await GET(makeRequest("?format=xml"), params)).status).toBe(400);
    expect(getContractWasmBytes).not.toHaveBeenCalled();
  });
});
