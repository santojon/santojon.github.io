function pretty(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text.trim();
  }
}

const hasTextIds = (snapshot: string) => /"id"\s*:\s*"/.test(snapshot);

/** A program that runs this snapshot and request against the pinned version of the package. */
export function callCode(snapshot: string, request: string, version: string): string {
  const idType = hasTextIds(snapshot) ? "<string>" : "";
  return [
    `// npm install @santojon/resolver@${version}`,
    `import { decodeSnapshot, resolve } from "@santojon/resolver";`,
    "",
    `const { snapshot, diagnostics } = decodeSnapshot${idType}(${pretty(snapshot)});`,
    "if (!snapshot) throw new Error(diagnostics[0]?.code);",
    "",
    `const result = resolve(${pretty(request)}, snapshot);`,
    "console.log(result.ids);",
    "",
  ].join("\n");
}
