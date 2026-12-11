import type { Finding } from "./run";

const pathText = (path: Finding["path"]) => (path.length > 0 ? path.join(".") : "(root)");

const valueText = (value: Finding["expected"] | Finding["found"]) => JSON.stringify(value);

const keyOf = (f: Finding) => [f.input, f.code, pathText(f.path), valueText(f.found)].join(" ");

function FindingItem({ finding }: { finding: Finding }) {
  return (
    <li className={`pg-finding pg-${finding.severity}`}>
      <strong>{finding.severity}</strong> <code>{finding.code}</code> in the {finding.input} at{" "}
      <code>{pathText(finding.path)}</code>
      {finding.expected !== undefined && <> · expected {valueText(finding.expected)}</>}
      {finding.found !== undefined && <> · found {valueText(finding.found)}</>}
    </li>
  );
}

/** Each finding with its code, severity, input and path, as the package reports it. */
export function Findings({ findings }: { findings: readonly Finding[] }) {
  return (
    <ul className="pg-findings">
      {findings.map((finding) => (
        <FindingItem key={keyOf(finding)} finding={finding} />
      ))}
    </ul>
  );
}
