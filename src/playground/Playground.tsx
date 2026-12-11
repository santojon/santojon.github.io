import type { EncodedSnapshot, Explanation } from "@santojon/resolver";
import { useCallback, useEffect, useState } from "react";
import { callCode } from "./call";
import { Findings } from "./Findings";
import { JsonEditor } from "./JsonEditor";
import { asText, PRESETS, type Preset } from "./presets";
import { type Problem, problemOf, problemText } from "./problem";
import { ResultView } from "./ResultView";
import type { Answer, Finding, Id, Names } from "./run";
import { createRunner, type RunEnd } from "./runner";
import "./playground.css";

const SNAPSHOT_FORM: EncodedSnapshot["version"] = 1;
const PAUSE_MS = 500;

interface Shown {
  answer: Answer;
  names: Names;
  warnings: readonly Finding[];
  explanation?: Explanation<Id> | undefined;
}

const first = PRESETS[0] as Preset;

function shownOf(end: RunEnd): Shown | undefined {
  if (end.kind !== "done" || end.outcome.kind !== "result") return undefined;
  const { answer, names, findings, explanation } = end.outcome;
  return { answer, names, warnings: findings, explanation };
}

function ProblemPanel({ problem, stale }: { problem: Problem; stale: boolean }) {
  return (
    <div className="pg-problem">
      <p>{problemText(problem)}</p>
      {problem.kind === "invalid" && <Findings findings={problem.findings} />}
      {stale && (
        <p className="pg-stale">
          The result below is from the last input that ran. Fix the problem to update it.
        </p>
      )}
    </div>
  );
}

/** The Playground: two JSON editors, a run in a worker, and the result. */
export function Playground({ version }: { version: string }) {
  const [runner] = useState(createRunner);
  const [preset, setPreset] = useState(first.id);
  const [snapshot, setSnapshot] = useState(() => asText(first.snapshot));
  const [request, setRequest] = useState(() => asText(first.request));
  const [item, setItem] = useState(first.item);
  const [edited, setEdited] = useState(false);
  const [running, setRunning] = useState(false);
  const [shown, setShown] = useState<Shown | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [notice, setNotice] = useState("");

  const start = useCallback(
    async (snapshotText: string, requestText: string, itemText: string) => {
      setRunning(true);
      const end = await runner.run(snapshotText, requestText, itemText);
      if (end.kind === "replaced") return;
      setRunning(false);
      setProblem(problemOf(end) ?? null);
      const next = shownOf(end);
      if (next) setShown(next);
    },
    [runner],
  );

  useEffect(() => {
    const timer = setTimeout(() => start(snapshot, request, item), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [snapshot, request, item, start]);

  function choose(id: string) {
    const next = PRESETS.find((p) => p.id === id);
    if (!next || (edited && !confirm(`Replace your edits with "${next.label}"?`))) return;
    setPreset(id);
    setSnapshot(asText(next.snapshot));
    setRequest(asText(next.request));
    setItem(next.item);
    setEdited(false);
  }

  function edit(set: (text: string) => void) {
    return (text: string) => {
      set(text);
      setEdited(true);
    };
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(callCode(snapshot, request, version));
      setNotice("Copied the call to the clipboard.");
    } catch {
      setNotice("The browser did not allow copying to the clipboard.");
    }
  }

  return (
    <div className="pg">
      <p className="pg-version">
        Runs <code>@santojon/resolver@{version}</code> in your browser. It reads a snapshot in its
        JSON form (version {SNAPSHOT_FORM}) and a request as plain JSON. Nothing leaves the page.
      </p>
      <div className="pg-controls">
        <label htmlFor="pg-preset">Preset</label>
        <select id="pg-preset" value={preset} onChange={(event) => choose(event.target.value)}>
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => start(snapshot, request, item)}>
          Run
        </button>
        <button type="button" onClick={runner.cancel} disabled={!running}>
          Cancel
        </button>
        <button type="button" onClick={copy}>
          Copy the call
        </button>
        <label htmlFor="pg-item">Explain item</label>
        <input
          id="pg-item"
          type="text"
          value={item}
          size={8}
          placeholder={'1 or "a1"'}
          onChange={(event) => setItem(event.target.value)}
        />
      </div>
      <p className="pg-status" aria-live="polite">
        {running ? "Running…" : notice}
      </p>
      <div className="pg-editors">
        <JsonEditor
          id="pg-snapshot"
          label="Snapshot"
          value={snapshot}
          onChange={edit(setSnapshot)}
        />
        <JsonEditor id="pg-request" label="Request" value={request} onChange={edit(setRequest)} />
      </div>
      <section className="pg-output" aria-labelledby="pg-result" aria-live="polite">
        <h2 id="pg-result">Result</h2>
        {problem && <ProblemPanel problem={problem} stale={shown !== null} />}
        {shown && (
          <ResultView answer={shown.answer} names={shown.names} explanation={shown.explanation} />
        )}
        {shown && shown.warnings.length > 0 && <Findings findings={shown.warnings} />}
      </section>
    </div>
  );
}
