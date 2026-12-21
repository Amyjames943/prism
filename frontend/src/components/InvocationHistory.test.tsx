import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import InvocationHistory from "./InvocationHistory";

describe("InvocationHistory", () => {
  it("shows the RPC error instead of the empty-history message", () => {
    const html = renderToStaticMarkup(
      createElement(InvocationHistory, {
        items: [],
        derivedFromEvents: true,
        error: "connect ECONNREFUSED 127.0.0.1:8000",
      })
    );

    expect(html).toContain("from the RPC node");
    expect(html).toContain("connect ECONNREFUSED 127.0.0.1:8000");
    expect(html).not.toContain("No recent invocations found");
  });

  it("shows the caller and the arguments of an indexed invocation", () => {
    const caller = "GCALLER7EXAMPLEACCOUNTADDRESSFORTESTINGONLYAAAAAAAAAAAAAAAAAAAA";
    const html = renderToStaticMarkup(
      createElement(InvocationHistory, {
        items: [
          {
            txHash: "a".repeat(64),
            ledger: 42,
            timestamp: "2026-01-01T00:00:00.000Z",
            functionName: "transfer",
            args: ["GFROM", "GTO", "100"],
            successful: true,
            caller,
          },
        ],
        derivedFromEvents: false,
      })
    );

    expect(html).toContain(`title="${caller}"`);
    expect(html).toContain("Caller");
    expect(html).toContain("Args (3)");
    expect(html).toContain("<li>GFROM</li>");
    expect(html).toContain("<li>100</li>");
  });
});
