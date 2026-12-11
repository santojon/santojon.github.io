// Pages ship no script file, except the Playground within its budget. Chunks loaded later (the
// editor, the engine's worker) each stay within their own.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { attributeValues, builtFiles, builtPages, DIST, type Page } from "./built-site.ts";

const KB = 1024;
const INITIAL_BUDGET: Readonly<Record<string, number>> = { "/resolver/playground/": 90 * KB };
// The code editor is the one large chunk; it loads after the page is usable.
const laterBudget = (file: string) => (/\/codemirror\.[^/]+\.js$/.test(file) ? 110 : 60) * KB;

const compressed = (file: string) => gzipSync(readFileSync(file)).length;

function staticImports(file: string): string[] {
  const code = readFileSync(file, "utf8");
  const found = [...code.matchAll(/(?:import|from)\s*"(\.\/[^"]+\.js)"/g)];
  return found.map((match) => join(file, "..", match[1] ?? ""));
}

function withImports(files: string[], seen = new Set<string>()): Set<string> {
  for (const file of files.filter((f) => !seen.has(f))) {
    seen.add(file);
    withImports(staticImports(file), seen);
  }
  return seen;
}

function entryScripts(page: Page): string[] {
  const urls = ["src", "href", "component-url", "renderer-url"].flatMap((name) =>
    attributeValues(page.html, name),
  );
  return urls
    .filter((url) => url.startsWith("/") && url.endsWith(".js"))
    .map((url) => join(DIST, url));
}

function pageProblem(page: Page, initial: Set<string>): string | undefined {
  const size = [...initial].reduce((sum, file) => sum + compressed(file), 0);
  const budget = INITIAL_BUDGET[page.path] ?? 0;
  if (size <= budget) return undefined;
  return `${page.path}: ${(size / KB).toFixed(1)} KB of script on load, budget ${budget / KB} KB`;
}

const loadedFirst = new Set<string>();
const problems: string[] = [];
for (const page of builtPages()) {
  const initial = withImports(entryScripts(page));
  for (const file of initial) loadedFirst.add(file);
  const problem = pageProblem(page, initial);
  if (problem) problems.push(problem);
}

for (const file of builtFiles().filter((f) => f.endsWith(".js") && !loadedFirst.has(f))) {
  const size = compressed(file);
  const budget = laterBudget(file);
  if (size > budget)
    problems.push(`${file}: ${(size / KB).toFixed(1)} KB later, budget ${budget / KB} KB`);
}

for (const problem of problems) console.error(problem);
console.log(`Script budget: ${problems.length} over.`);
process.exitCode = problems.length > 0 ? 1 : 0;
