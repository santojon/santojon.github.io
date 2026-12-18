// Fails when the package the site documents has a release the site is not built from yet. The list
// of packages is the one Renovate brings in, in .github/renovate.json; the pins are in package.json.
import { readFileSync } from "node:fs";
import { gapsOf, type Pin, type Tags } from "../src/published.ts";

interface Rule {
  enabled?: boolean;
  matchPackageNames?: string[];
}

const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const renovate: { packageRules: Rule[] } = read(".github/renovate.json");
const manifest = read("package.json");
const installs: Record<string, string> = { ...manifest.dependencies, ...manifest.devDependencies };

const documented = renovate.packageRules
  .filter((rule) => rule.enabled && !rule.matchPackageNames?.includes("*"))
  .flatMap((rule) => rule.matchPackageNames ?? []);
const pins: Pin[] = documented.map((name) => ({ name, pinned: installs[name] ?? "" }));

const REGISTRY = "https://registry.npmjs.org";

async function tagsOf(name: string): Promise<[string, Tags]> {
  const response = await fetch(`${REGISTRY}/-/package/${name}/dist-tags`);
  if (!response.ok) throw new Error(`${name}: the registry answered ${response.status}`);
  return [name, (await response.json()) as Tags];
}

const registry = new Map(await Promise.all(pins.map((pin) => tagsOf(pin.name))));
const gaps = gapsOf(pins, (name) => registry.get(name));

for (const pin of pins) console.log(`${pin.name}: ${pin.pinned}`);
for (const gap of gaps) {
  console.error(
    `${gap.name}: the site is built from ${gap.pinned}, the registry serves ${gap.published}`,
  );
}
const counted = `${pins.length} ${pins.length === 1 ? "package" : "packages"}`;
console.log(`Published: ${counted}, ${gaps.length} behind.`);
process.exitCode = gaps.length > 0 ? 1 : 0;
