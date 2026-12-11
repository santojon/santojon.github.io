import type { Explanation, ExplainStep, TruthNode } from "@santojon/resolver";
import type { Id } from "./run";

const show = (value: unknown) =>
  typeof value === "string" ? value : String(JSON.stringify(value));

const NOTE_KEYS = new Set([
  "negated",
  "state",
  "seen",
  "why",
  "answeredBy",
  "weight",
  "contribution",
  "least",
  "most",
  "threshold",
  "passed",
  "unknown",
  "atLeast",
  "atMost",
  "decided",
]);

const withValue = (head: string, value: unknown) =>
  value === undefined ? head : `${head} ${show(value)}`;

function headOf(node: TruthNode): string {
  switch (node.kind) {
    case "field":
      return withValue(`${node.field} ${node.operator}`, node.expected);
    case "clock":
      return withValue(`${node.part} ${node.operator}`, node.expected);
    case "group":
      return `${node.match} of`;
    case "filter":
      return `filter ${node.type}`;
    case "requirements":
      return "required and excluded";
    case "cut":
      return "cut";
  }
}

const notesOf = (node: TruthNode) =>
  Object.entries(node)
    .filter(([key]) => NOTE_KEYS.has(key))
    .map(([key, value]) => `${key} ${show(value)}`)
    .join(" · ");

function childrenOf(node: TruthNode): readonly (readonly [string, TruthNode])[] {
  switch (node.kind) {
    case "group":
      return node.members.map((member) => ["", member] as const);
    case "requirements":
      return [
        ...node.required.map((member) => ["required", member] as const),
        ...node.excluded.map((member) => ["excluded", member] as const),
      ];
    case "filter":
      return node.reading ? [["reading", node.reading] as const] : [];
    default:
      return [];
  }
}

function Tree({ node, label }: { node: TruthNode; label: string }) {
  const children = childrenOf(node);
  return (
    <li>
      {label && <span className="muted">{label}: </span>}
      <strong>{String(node.truth)}</strong> <code>{headOf(node)}</code>
      <span className="muted"> {notesOf(node)}</span>
      {children.length > 0 && (
        <ul>
          {children.map(([role, child], index) => (
            // The tree has no ids; a node's place among its siblings is stable for one run.
            <Tree key={`${role}${String(index)}`} node={child} label={role} />
          ))}
        </ul>
      )}
    </li>
  );
}

const DETAILS: readonly (readonly [string, (step: ExplainStep<Id>) => unknown])[] = [
  ["item kept", (step) => step.by],
  ["place", (step) => step.place],
  ["limit", (step) => step.limit],
  ["from children", (step) => step.from?.join(", ")],
  ["stage", (step) => step.stage],
];

const detailOf = (step: ExplainStep<Id>) =>
  DETAILS.flatMap(([label, read]) => {
    const value = read(step);
    return value === undefined ? [] : [`${label} ${show(value)}`];
  }).join(" · ");

function Step({ step }: { step: ExplainStep<Id> }) {
  const where = step.at.length > 0 ? ` in child ${step.at.join(".")}` : "";
  return (
    <li>
      <code>{step.step}</code>
      {where}: {step.kept ? "kept" : "left out"}
      <span className="muted"> {detailOf(step)}</span>
      {step.tree && (
        <ul className="pg-tree">
          <Tree node={step.tree} label="" />
        </ul>
      )}
    </li>
  );
}

function Verdict({ explanation }: Props) {
  if (explanation.included) {
    return <p>Included, at position {explanation.position} (counting from 0).</p>;
  }
  if (explanation.steps.length === 0) {
    return <p>Left out. No step ran: the result is {explanation.state}.</p>;
  }
  return <p>Left out.</p>;
}

interface Props {
  explanation: Explanation<Id>;
}

/** What the request did with one item: the verdict, each step it met and the conditions read. */
export function ExplanationView({ explanation }: Props) {
  return (
    <section aria-labelledby="pg-explain">
      <h3 id="pg-explain">
        Item <code>{show(explanation.item)}</code>
      </h3>
      <Verdict explanation={explanation} />
      <ol className="pg-steps">
        {explanation.steps.map((step, index) => (
          <Step key={`${step.step}${step.at.join(".")}${String(index)}`} step={step} />
        ))}
      </ol>
    </section>
  );
}
