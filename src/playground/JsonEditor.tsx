import { useEffect, useRef, useState } from "react";
import type { JsonView } from "./codemirror";

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (text: string) => void;
}

/** A labelled text area that becomes a code editor once the editor's chunk has loaded. */
export function JsonEditor({ id, label, value, onChange }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<JsonView | null>(null);
  const latest = useRef({ value, label, onChange });
  const [enhanced, setEnhanced] = useState(false);
  latest.current = { value, label, onChange };

  useEffect(() => {
    let cancelled = false;
    import("./codemirror").then(({ jsonView }) => {
      if (cancelled || !host.current) return;
      const { value: text, label: name } = latest.current;
      view.current = jsonView(host.current, text, name, (next) => latest.current.onChange(next));
      setEnhanced(true);
    });
    return () => {
      cancelled = true;
      view.current?.destroy();
    };
  }, []);

  useEffect(() => view.current?.set(value), [value]);

  return (
    <div className="pg-editor">
      <label htmlFor={id} id={`${id}-label`}>
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        spellCheck={false}
        hidden={enhanced}
        onChange={(event) => onChange(event.target.value)}
      />
      <div ref={host} className="pg-code" />
    </div>
  );
}
