import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const sitePath = z.string().regex(/^\/[a-z0-9/-]*\/$/);

const projects = defineCollection({
  loader: glob({ pattern: "*.yaml", base: "./src/content/projects" }),
  schema: z.object({
    name: z.string(),
    summary: z.string(),
    status: z.enum(["stable", "beta", "experimental", "archived"]),
    links: z.object({
      repo: z.url().startsWith("https://github.com/"),
      package: z.url().optional(),
      docs: sitePath.optional(),
    }),
    tags: z.array(z.string().regex(/^[a-z0-9-]+$/)).default([]),
    featured: z.boolean().default(false),
    order: z.number().int().default(100),
  }),
});

const resolver = defineCollection({
  loader: glob({ pattern: "*.mdx", base: "./src/content/resolver" }),
  schema: z.object({ title: z.string(), description: z.string(), order: z.number().int() }),
});

// Written by TypeDoc from the pinned package's declarations at build time; git ignores it.
const resolverApi = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/generated/api" }),
});

export const collections = { projects, resolver, resolverApi };
