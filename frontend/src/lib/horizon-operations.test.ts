import { describe, expect, it } from "vitest";
import { decodeManageDataValue, mapOperation } from "./horizon";

const base = { id: "1", source_account: "GSOURCE" };

describe("mapOperation", () => {
  it("decodes set_options into labelled fields", () => {
    const op = mapOperation({ ...base, type: "set_options", home_domain: "example.com", set_flags_s: ["auth_required"], master_key_weight: 0, low_threshold: 1, med_threshold: 2, high_threshold: 3 } as never);
    expect(op.raw).toBe(false);
    expect(op.fields).toContainEqual({ label: "Home domain", value: "example.com" });
    expect(op.fields).toContainEqual({ label: "Set flags", value: "auth_required" });
    expect(op.fields).toContainEqual({ label: "Thresholds (low / med / high)", value: "1 / 2 / 3" });
  });

  it("decodes manage_data text values and keeps binary ones as base64", () => {
    const text = mapOperation({ ...base, type: "manage_data", name: "greeting", value: Buffer.from("hello").toString("base64") } as never);
    expect(text.raw).toBe(false);
    expect(text.fields).toContainEqual({ label: "Value", value: "hello" });
    const binary = mapOperation({ ...base, type: "manage_data", name: "blob", value: Buffer.from([0, 255, 1]).toString("base64") } as never);
    expect(binary.fields).toContainEqual({ label: "Value", value: `${Buffer.from([0, 255, 1]).toString("base64")} (base64)` });
    const deleted = mapOperation({ ...base, type: "manage_data", name: "old", value: null } as never);
    expect(deleted.fields).toContainEqual({ label: "Value", value: "(deleted)" });
  });

  it("marks every newly decoded operation type as decoded", () => {
    const types = ["account_merge", "create_claimable_balance", "claim_claimable_balance", "liquidity_pool_deposit", "liquidity_pool_withdraw", "set_trust_line_flags", "clawback", "begin_sponsoring_future_reserves", "end_sponsoring_future_reserves", "revoke_sponsorship"];
    for (const type of types) {
      expect(mapOperation({ ...base, type } as never).raw, type).toBe(false);
    }
  });

  it("decodeManageDataValue leaves an absent value empty", () => {
    expect(decodeManageDataValue(undefined)).toBe("");
  });
});
