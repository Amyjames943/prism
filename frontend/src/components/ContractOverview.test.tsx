import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ContractOverview from "./ContractOverview";
import type { ContractInfo } from "@/types";

describe("ContractOverview", () => {
  it("labels an archived WASM code entry as archived", () => {
    const info: ContractInfo = {
      executable: "wasm",
      wasmHash: "ab".repeat(32),
      liveUntilLedgerSeq: 5000,
      instanceState: "live",
      codeLiveUntilLedgerSeq: 900,
      codeState: "archived",
      instanceStorage: [],
    };
    const html = renderToStaticMarkup(
      createElement(ContractOverview, { info, wasm: null })
    );

    expect(html).toContain("Code Live Until Ledger");
    expect(html).toContain("archived (persistent — restorable)");
    expect(html).toContain("Instance Live Until Ledger");
  });
});
