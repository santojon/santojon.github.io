// The Playground lives in src/playground: only its page imports it, it imports nothing of the
// site but the shared styles, and nothing imports a path inside the resolver package.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const FEATURE = "src/playground";
const FEATURE_PAGE = "src/pages/resolver/playground.astro";
const PACKAGE_PATHS = new Set(["@santojon/resolver", "@santojon/resolver/package.json"]);
const FEATURE_PACKAGES =
  /^(@santojon\/resolver|react|react-dom|vitest|@codemirror\/[a-z-]+|@lezer\/[a-z-]+)(\/|$)/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((path) => /\.(ts|tsx|astro|mdx)$/.test(path) && !path.startsWith("generated"))
    .map((path) => join(dir, path));
}

function specifiers(file: string): string[] {
  const code = readFileSync(file, "utf8");
  const found = code.matchAll(/(?<![\w"])(?:from|import)\s*\(?\s*"([^"]+)"|new URL\("([^"]+)"/g);
  return [...found].map((match) => match[1] ?? match[2] ?? "");
}

const inside = (path: string, dir: string) => !relative(dir, path).startsWith("..");

function featureProblem(spec: string, target: string): string | undefined {
  if (spec.startsWith(".")) {
    const allowed = inside(target, resolve(FEATURE)) || inside(target, resolve("src/styles"));
    return allowed ? undefined : "the Playground imports the site";
  }
  return FEATURE_PACKAGES.test(spec) ? undefined : "the Playground imports an unlisted package";
}

const reachesInsidePackage = (spec: string) =>
  spec.startsWith("@santojon/resolver") && !PACKAGE_PATHS.has(spec);

function siteProblem(file: string, spec: string, target: string): string | undefined {
  const reachesFeature = spec.startsWith(".") && inside(target, resolve(FEATURE));
  return reachesFeature && file !== FEATURE_PAGE
    ? "only the Playground page imports the feature"
    : undefined;
}

function problem(file: string, spec: string): string | undefined {
  if (reachesInsidePackage(spec)) return "a path inside the package";
  const target = resolve(dirname(file), spec);
  const inFeature = inside(resolve(file), resolve(FEATURE));
  return inFeature ? featureProblem(spec, target) : siteProblem(file, spec, target);
}

const problems = sourceFiles("src").flatMap((file) =>
  specifiers(file).flatMap((spec) => {
    const reason = problem(file, spec);
    return reason ? [`${file}: "${spec}" (${reason})`] : [];
  }),
);

for (const line of problems) console.error(line);
console.log(`Boundaries: ${problems.length} crossed.`);
process.exitCode = problems.length > 0 ? 1 : 0;
