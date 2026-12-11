import { getCollection } from "astro:content";
import type { NavLink } from "./projects";

// The pages built from the package and the Playground, placed after the written ones.
const BUILT_PAGES = [
  { href: "/resolver/operators/", label: "Operators", order: 10 },
  { href: "/resolver/api/", label: "API reference", order: 11 },
  { href: "/resolver/playground/", label: "Playground", order: 12 },
];

const hrefOf = (id: string) => (id === "index" ? "/resolver/" : `/resolver/${id}/`);

/** The resolver section's own navigation, in reading order. */
export async function resolverNav(): Promise<NavLink[]> {
  const written = (await getCollection("resolver")).map((entry) => ({
    href: hrefOf(entry.id),
    label: entry.id === "index" ? "Overview" : entry.data.title,
    order: entry.data.order,
  }));
  return [...written, ...BUILT_PAGES]
    .sort((a, b) => a.order - b.order)
    .map(({ href, label }) => ({ href, label }));
}
