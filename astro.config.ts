import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import { searchIndex } from "./src/search/search-index.ts";

export default defineConfig({
  site: "https://santojon.github.io",
  trailingSlash: "always",
  compressHTML: false,
  integrations: [mdx(), react(), sitemap(), searchIndex()],
  markdown: {
    shikiConfig: {
      themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
      defaultColor: false,
    },
  },
});
