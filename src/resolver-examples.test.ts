// The TypeScript of the resolver pages compiles against the published package, and every
// `expression; // value` line whose comment is JSON gives that value.
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import * as resolver from "@santojon/resolver";
import ts from "typescript";
import { expect, it } from "vitest";

const FOLDER = "src/content/resolver";
// These start from their own data; the other pages go on from the books of Getting started.
const STANDALONE = new Set(["index", "getting-started"]);
// Fragments that show one line at a time, over fields no example declares.
const FRAGMENTS = new Set(["concepts"]);

const OPTIONS: ts.CompilerOptions = {
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ["lib.esnext.d.ts", "lib.dom.d.ts"],
  types: [],
};

const IMPORT = /^import .* from "@santojon\/resolver";\n/gm;
const RESULT = /^(\S.*); \/\/ (.+)$/gm;

function codeOf(page: string): string {
  const text = readFileSync(join(FOLDER, `${page}.mdx`), "utf8");
  const blocks = [...text.matchAll(/```ts\n([\s\S]*?)```/g)].map(([, code]) => code);
  return blocks.join("\n").replace(IMPORT, "");
}

const isJson = (text: string) => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

const checked = (code: string) =>
  code.replace(RESULT, (line, expression: string, value: string) =>
    isJson(value) && !expression.startsWith("const ") ? `check(${expression}, ${value});` : line,
  );

const books = `${codeOf("getting-started")}\nconst clock = { now: 0, offsetMinutes: 0 };`;

function sourceOf(page: string): string {
  const code = checked(codeOf(page));
  return STANDALONE.has(page) ? code : `${books}\n{\n${code}\n}`;
}

const pages = readdirSync(FOLDER)
  .map((file) => file.replace(/\.mdx$/, ""))
  .filter((page) => !FRAGMENTS.has(page) && codeOf(page) !== "");

const TYPES = ["Condition", "Definitions", "FilterDefinition", "Request", "Source"];
const values = Object.keys(resolver);
const HEAD = `import { ${values.join(", ")} } from "@santojon/resolver";
import type { ${TYPES.join(", ")} } from "@santojon/resolver";
declare function check(given: unknown, stated: unknown): void;
`;

const modules = new Map(
  pages.map((page) => [
    resolve(FOLDER, `${page}.ts`),
    `${HEAD}{\n${sourceOf(page)}\n}\nexport {};`,
  ]),
);

function hostOver(files: ReadonlyMap<string, string>): ts.CompilerHost {
  const host = ts.createCompilerHost(OPTIONS);
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (file) => files.has(file) || fileExists(file);
  host.readFile = (file) => files.get(file) ?? readFile(file);
  host.getSourceFile = (file, target, ...rest) => {
    const code = files.get(file);
    return code === undefined
      ? getSourceFile(file, target, ...rest)
      : ts.createSourceFile(file, code, target);
  };
  return host;
}

const messageOf = ({ file, messageText }: ts.Diagnostic) =>
  `${file?.fileName.split("/").at(-1)}: ${ts.flattenDiagnosticMessageText(messageText, " ")}`;

it("compiles every example of the resolver pages", () => {
  const program = ts.createProgram([...modules.keys()], OPTIONS, hostOver(modules));
  expect(ts.getPreEmitDiagnostics(program).map(messageOf)).toEqual([]);
}, 60_000);

it.each(pages)("gives what the comments of %s say", (page) => {
  const target = ts.ScriptTarget.ESNext;
  const code = ts.transpile(`{\n${sourceOf(page)}\n}`, { target });
  const stated: unknown[] = [];
  const given: unknown[] = [];
  const check = (value: unknown, comment: unknown) => {
    given.push(value);
    stated.push(comment);
  };
  new Function("check", ...values, code)(check, ...Object.values(resolver));
  expect(stated.length).toBeGreaterThan(0);
  expect(given).toEqual(stated);
});
