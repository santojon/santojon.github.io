import type { Explanation } from "@santojon/resolver";
import { ExplanationView } from "./ExplanationView";
import type { Answer, Id, Names } from "./run";

interface Props {
  answer: Answer;
  names: Names;
  explanation?: Explanation<Id> | undefined;
}

function Ids({ answer, names }: Props) {
  if (answer.ids.length === 0) return <p>No item.</p>;
  const nameOf = new Map<Id, string>(names);
  const childOf = new Map<Id, number>(answer.from);
  return (
    <ol className="pg-ids">
      {answer.ids.map((id) => (
        <li key={String(id)}>
          <code>{JSON.stringify(id)}</code> {nameOf.get(id)}
          {childOf.has(id) && <span className="muted"> · from child {childOf.get(id)}</span>}
        </li>
      ))}
    </ol>
  );
}

function Children({ answer }: Pick<Props, "answer">) {
  if (answer.children.length === 0) return null;
  return (
    <table>
      <caption>Composite children</caption>
      <thead>
        <tr>
          <th scope="col">Child</th>
          <th scope="col">State</th>
          <th scope="col">Items given</th>
        </tr>
      </thead>
      <tbody>
        {answer.children.map((child, index) => (
          <tr key={String(index)}>
            <td>{index}</td>
            <td>{child.state}</td>
            <td>{child.count}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const totalText = (answer: Answer) =>
  answer.total === undefined ? "none" : `${answer.total} (${answer.totalKind})`;

const listText = (list: readonly string[]) => (list.length > 0 ? list.join(", ") : "none");

/** What a resolution gave: the ids in order and everything else the result carries. */
export function ResultView({ answer, names, explanation }: Props) {
  return (
    <>
      <Ids answer={answer} names={names} />
      <dl className="pg-facts">
        <dt>State</dt>
        <dd>{answer.state}</dd>
        <dt>Total</dt>
        <dd>{totalText(answer)}</dd>
        <dt>Absent</dt>
        <dd>{listText(answer.absent)}</dd>
        <dt>Complete</dt>
        <dd>{answer.complete ? "yes" : `no, cut at ${listText(answer.cut)}`}</dd>
        <dt>Revision</dt>
        <dd>
          <code>{answer.revision}</code>
        </dd>
      </dl>
      <Children answer={answer} />
      {explanation && <ExplanationView explanation={explanation} />}
    </>
  );
}
