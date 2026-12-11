import { describe, expect, it } from "vitest";
import { asText, PRESETS } from "./presets";
import { MAX_TEXT, run } from "./run";

const books = PRESETS[0];
const snapshotOf = (preset = books) => asText(preset?.snapshot ?? {});
const requestOf = (preset = books) => asText(preset?.request ?? {});

describe("run", () => {
  it.each(PRESETS.map((preset) => [preset.id, preset] as const))(
    "gives a ready result for the %s preset",
    (_, preset) => {
      const outcome = run(snapshotOf(preset), requestOf(preset));
      expect(outcome.kind).toBe("result");
      expect(outcome.kind === "result" && outcome.answer.state).toBe("ready");
    },
  );

  it("leaves out the book whose page count is still loading", () => {
    const outcome = run(snapshotOf(), requestOf());
    expect(outcome.kind === "result" && outcome.answer.ids).toEqual([5, 1]);
  });

  it("names the input that is not JSON", () => {
    expect(run(snapshotOf(), "{")).toMatchObject({ kind: "unreadable", input: "request" });
  });

  it("refuses a text over the size cap", () => {
    const outcome = run(" ".repeat(MAX_TEXT + 1), requestOf());
    expect(outcome).toMatchObject({ kind: "unreadable", input: "snapshot" });
  });

  it("does not resolve a request with an error and points at it", () => {
    const request = { ...(books?.request ?? {}), limit: "ten" };
    const outcome = run(snapshotOf(), asText(request));
    expect(outcome.kind).toBe("invalid");
    const errors = outcome.kind === "invalid" ? outcome.findings : [];
    expect(errors).toContainEqual(
      expect.objectContaining({ input: "request", severity: "error", path: ["limit"] }),
    );
  });

  it("reports a snapshot that does not decode", () => {
    const outcome = run(asText({ format: "snapshot", version: 2 }), requestOf());
    expect(outcome).toMatchObject({ kind: "invalid", findings: [{ input: "snapshot" }] });
  });

  it("gives a composite's provenance as id and child pairs", () => {
    const products = PRESETS[1];
    const outcome = run(snapshotOf(products), requestOf(products));
    const answer = outcome.kind === "result" ? outcome.answer : undefined;
    expect(answer?.from.length).toBeGreaterThan(0);
    expect(answer?.children).toHaveLength(2);
    expect(JSON.parse(JSON.stringify(answer?.from))).toEqual(answer?.from);
  });

  it("names the items by the snapshot's name role", () => {
    const outcome = run(snapshotOf(), requestOf());
    expect(outcome.kind === "result" && outcome.names).toContainEqual([1, "The Quiet Orchard"]);
  });

  it("explains the item asked for, in plain data", () => {
    const outcome = run(snapshotOf(), requestOf(), "4");
    const explanation = outcome.kind === "result" ? outcome.explanation : undefined;
    expect(explanation?.included).toBe(false);
    expect(explanation?.steps.at(-1)).toMatchObject({ step: "condition", kept: false });
    expect(JSON.parse(JSON.stringify(explanation))).toEqual(explanation);
  });

  it("gives no explanation without an item", () => {
    const outcome = run(snapshotOf(), requestOf(), " ");
    expect(outcome.kind === "result" && outcome.explanation).toBeUndefined();
  });

  it("names the item when it is not a number or a text", () => {
    expect(run(snapshotOf(), requestOf(), "{")).toMatchObject({
      kind: "unreadable",
      input: "item",
    });
    expect(run(snapshotOf(), requestOf(), "[1]")).toMatchObject({
      kind: "unreadable",
      input: "item",
    });
  });

  it("explains each preset's own item", () => {
    for (const preset of PRESETS) {
      const outcome = run(snapshotOf(preset), requestOf(preset), preset.item);
      expect(outcome.kind === "result" && outcome.explanation?.steps.length).toBeGreaterThan(0);
    }
  });
});
