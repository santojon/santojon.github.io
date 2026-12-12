# santojon.github.io

My personal site, with the docs and the playground of
[`@santojon/resolver`](https://github.com/santojon/resolver). Built with Astro and served by
GitHub Pages at <https://santojon.github.io/>.

```sh
pnpm install
pnpm dev          # local server
pnpm check        # format, types, lint, the Playground's boundaries, tests
pnpm build        # the API reference from the package's declarations, then the site
pnpm check:site   # after build: links, script budget, accessibility
```

`check:a11y` runs axe in an installed Chrome; point `CHROME` at another Chromium-based browser if
needed.

Projects enter through `src/content/projects/`, one YAML file each; the navigation and the
Projects page follow from what is there. The resolver pages are in `src/content/resolver/`; the
operators and the API reference are built from the pinned version of the package, and the
Playground lives in `src/playground/`.

Renovate brings in each release of `@santojon/resolver` a day after it is published, the same wait
pnpm keeps, and merges it once CI passes; nothing else is updated that way.
