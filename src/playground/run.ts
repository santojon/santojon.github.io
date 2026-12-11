import {
  type Diagnostic,
  decodeSnapshot,
  type Explanation,
  explain,
  type Request,
  type Result,
  resolve,
  type Snapshot,
  validateRequest,
} from "@santojon/resolver";

export type Id = number | string;
export type Input = "snapshot" | "request" | "item";

export interface Finding extends Diagnostic {
  readonly input: Input;
}

/** A result as plain data, with `from` as `[id, child]` pairs so it survives `postMessage`. */
export interface Answer extends Omit<Result<Id>, "from"> {
  readonly from: readonly (readonly [Id, number])[];
}

/** The name the snapshot's `name` role gives each id of the result, where it has one. */
export type Names = readonly (readonly [Id, string])[];

export type Outcome =
  | {
      readonly kind: "result";
      readonly answer: Answer;
      readonly names: Names;
      readonly findings: readonly Finding[];
      readonly explanation?: Explanation<Id>;
    }
  | { readonly kind: "invalid"; readonly findings: readonly Finding[] }
  | { readonly kind: "unreadable"; readonly input: Input; readonly message: string };

export const MAX_TEXT = 1_000_000;

// Caps for input typed into a public page.
const LIMITS = { nodes: 10_000, diagnostics: 200, patternLength: 200 };

type Parsed = { readonly value: unknown } | { readonly outcome: Outcome };

function parse(input: Input, text: string): Parsed {
  if (text.length > MAX_TEXT) {
    return { outcome: { kind: "unreadable", input, message: "Over 1 MB of text." } };
  }
  try {
    return { value: JSON.parse(text) };
  } catch (error) {
    return { outcome: { kind: "unreadable", input, message: (error as Error).message } };
  }
}

const tagged = (input: Input, list: readonly Diagnostic[]): Finding[] =>
  list.map((diagnostic) => ({ ...diagnostic, input }));

const hasError = (list: readonly Finding[]) => list.some((f) => f.severity === "error");

function plain(result: Result<Id>): Answer {
  return { ...result, from: [...result.from.entries()] };
}

function namesOf(ids: readonly Id[], snapshot: Snapshot<Id>): Names {
  const cells = snapshot.cells.get(snapshot.roles?.name ?? "");
  return ids.flatMap((id) => {
    const value = cells?.get(id)?.value;
    return typeof value === "string" ? [[id, value] as const] : [];
  });
}

// An item is a number or a text; nothing typed means no explanation.
function parseItem(text: string): Parsed {
  if (text.trim() === "") return { value: undefined };
  const parsed = parse("item", text);
  if ("outcome" in parsed || ["number", "string"].includes(typeof parsed.value)) return parsed;
  return { outcome: { kind: "unreadable", input: "item", message: "Use a number or a text." } };
}

function explanationOf(request: unknown, snapshot: Snapshot<Id>, item: unknown) {
  return item === undefined
    ? {}
    : { explanation: explain(request as Request<Id>, snapshot, item as Id) };
}

function resolveChecked(
  snapshot: Snapshot<Id>,
  request: unknown,
  found: Finding[],
  item: unknown,
): Outcome {
  const findings = [
    ...found,
    ...tagged("request", validateRequest(request, snapshot, { limits: LIMITS })),
  ];
  if (hasError(findings)) return { kind: "invalid", findings };
  const answer = plain(resolve(request as Request<Id>, snapshot));
  const names = namesOf(answer.ids, snapshot);
  return { kind: "result", answer, names, findings, ...explanationOf(request, snapshot, item) };
}

function evaluate(snapshotValue: unknown, request: unknown, item: unknown): Outcome {
  const decoded = decodeSnapshot<Id>(snapshotValue);
  const findings = tagged("snapshot", decoded.diagnostics);
  if (!decoded.snapshot) return { kind: "invalid", findings };
  return resolveChecked(decoded.snapshot, request, findings, item);
}

/** Reads both editors' text and runs the request over the snapshot, stopping at the first input
 *  that cannot be read or has an error. With an item, the result carries its explanation. */
export function run(snapshotText: string, requestText: string, itemText = ""): Outcome {
  const snapshot = parse("snapshot", snapshotText);
  if ("outcome" in snapshot) return snapshot.outcome;
  const request = parse("request", requestText);
  if ("outcome" in request) return request.outcome;
  const item = parseItem(itemText);
  if ("outcome" in item) return item.outcome;
  return evaluate(snapshot.value, request.value, item.value);
}
