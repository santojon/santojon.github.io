import { describe, expect, it } from "vitest";
import { callCode } from "./call";

describe("callCode", () => {
  it("pins the version and carries both inputs", () => {
    const code = callCode('{"items":[{"id":1}]}', '{"limit":5}', "0.1.0");
    expect(code).toContain("@santojon/resolver@0.1.0");
    expect(code).toContain('"limit": 5');
    expect(code).toContain("decodeSnapshot({");
  });

  it("types a snapshot of text ids", () => {
    expect(callCode('{"items":[{"id":"a"}]}', "{}", "0.1.0")).toContain("decodeSnapshot<string>(");
  });

  it("keeps text that is not JSON as written", () => {
    expect(callCode("{", "{}", "0.1.0")).toContain("decodeSnapshot({)");
  });
});
