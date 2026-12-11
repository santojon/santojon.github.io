import type { Finding, Outcome } from "./run";
import type { RunEnd } from "./runner";
import { TIME_LIMIT_MS } from "./runner";

/** Why the current input shows no fresh result. */
export type Problem =
  | Exclude<Outcome, { kind: "result" }>
  | Exclude<RunEnd, { kind: "done" } | { kind: "replaced" }>;

export function problemOf(end: Exclude<RunEnd, { kind: "replaced" }>): Problem | undefined {
  if (end.kind !== "done") return end;
  return end.outcome.kind === "result" ? undefined : end.outcome;
}

const inputs = (findings: readonly Finding[]) =>
  [...new Set(findings.filter((f) => f.severity === "error").map((f) => f.input))].join(
    " and the ",
  );

/** One sentence on the problem; findings, when there are any, are listed apart. */
export function problemText(problem: Problem): string {
  switch (problem.kind) {
    case "unreadable":
      return `The ${problem.input} cannot be read: ${problem.message}`;
    case "invalid":
      return `The ${inputs(problem.findings)} has errors, so the request did not run.`;
    case "stopped":
      return problem.reason === "time"
        ? `The run took longer than ${TIME_LIMIT_MS / 1000} s and was stopped.`
        : "The run was cancelled.";
    case "failed":
      return `The engine stopped with an error: ${problem.message}`;
  }
}
