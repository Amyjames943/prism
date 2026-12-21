import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function getEndpointOrigins(): string {
  const origins = [
    process.env.NEXT_PUBLIC_HORIZON_URL,
    process.env.NEXT_PUBLIC_SOROBAN_RPC_URL,
  ]
    .filter(Boolean)
    .map((url) => {
      try {
        return new URL(url).origin;
      } catch {
        return "";
      }
    })
    .filter(Boolean)
    .join(" ");
  return origins;
}

export function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString(
    "base64"
  );
  const isDev = process.env.NODE_ENV !== "production";
  const endpoints = getEndpointOrigins();

  const contentSecurityPolicy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'nonce-${nonce}'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' ${endpoints}`.trimEnd(),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set("x-nonce", nonce);
  response.headers.set("Content-Security-Policy", contentSecurityPolicy);

  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
