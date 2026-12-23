import { writeFileSync } from "node:fs";
import type { AstroIntegration } from "astro";
import { builtPages } from "../../scripts/built-site.ts";
import { placesOf } from "./places.ts";

/** Writes `search.json`, what the search looks through, from the pages as built. */
export const searchIndex = (): AstroIntegration => ({
  name: "search-index",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const pages = builtPages().filter(({ path }) => path.endsWith("/"));
      const places = pages.flatMap(({ path, html }) => placesOf(path, html));
      writeFileSync(new URL("search.json", dir), JSON.stringify(places));
    },
  },
});
