# santojon.github.io

My personal site, with the docs and the playground of
[`@santojon/resolver`](https://github.com/santojon/resolver). Served by GitHub Pages at
<https://santojon.github.io/>.

```sh
pnpm install
pnpm dev       # local server
pnpm build     # the API reference from the package's declarations, then the site
pnpm preview   # serves the build
pnpm check     # format, types, lint, the Playground's boundaries, tests, then the build:
               # links, script sizes, accessibility
```

CI uses `check`, and Pages repeats it before publishing. Axe, at the end, needs an installed
Chrome; point `CHROME` at another Chromium-based browser if needed.

Projects enter through `src/content/projects/`, one YAML file each; the navigation and the
Projects page follow from what is there. The resolver pages are in `src/content/resolver/`; the
operators and the API reference are built from the pinned version of the package, and the
Playground lives in `src/playground/`. The search index is written from the pages as built, by
`src/search/`.

Renovate brings in each release of `@santojon/resolver` as soon as it is published and merges it
once CI passes; nothing else is updated that way.

MIT licensed.
