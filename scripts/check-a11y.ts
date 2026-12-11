// Runs axe on every built page in both themes, in the Chrome installed on the machine.
import { createReadStream, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join } from "node:path";
import { chromium, type Page } from "playwright-core";
import { builtPages, DIST } from "./built-site.ts";

const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const axeSource = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

interface Axe {
  run(context: Document, options: object): Promise<{ violations: Violation[] }>;
}

interface Violation {
  id: string;
  help: string;
  nodes: { target: string[] }[];
}

function fileFor(url = "/"): string {
  const path = join(DIST, decodeURIComponent(url.split("?")[0] ?? "/"));
  return path.endsWith("/") ? join(path, "index.html") : path;
}

function serve(): Promise<Server> {
  const server = createServer((req, res) => {
    const file = fileFor(req.url);
    if (!existsSync(file)) return void res.writeHead(404).end();
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

async function audit(page: Page, url: string): Promise<Violation[]> {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.addScriptTag({ path: axeSource });
  return page.evaluate(async (tags) => {
    const { axe } = window as unknown as { axe: Axe };
    const result = await axe.run(document, { runOnly: { type: "tag", values: tags } });
    return result.violations;
  }, TAGS);
}

function where(v: Violation): string {
  const first = v.nodes.slice(0, 3).map((n) => n.target.join(" "));
  const more = v.nodes.length > 3 ? ` and ${v.nodes.length - 3} more` : "";
  return `${first.join(", ")}${more}`;
}

function report(path: string, theme: string, violations: Violation[]): string[] {
  return violations.map((v) => `${path} (${theme}): ${v.id}: ${v.help} at ${where(v)}`);
}

const server = await serve();
const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const browser = await chromium.launch(
  process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" },
);
const problems: string[] = [];
for (const theme of ["light", "dark"] as const) {
  const page = await browser.newPage({ colorScheme: theme });
  for (const { path } of builtPages()) {
    problems.push(...report(path, theme, await audit(page, `${origin}${path}`)));
  }
  await page.close();
}
await browser.close();
server.close();

for (const problem of problems) console.error(problem);
console.log(`Accessibility: ${problems.length} violations.`);
process.exitCode = problems.length > 0 ? 1 : 0;
