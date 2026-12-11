import { type CollectionEntry, getCollection } from "astro:content";

export type Project = CollectionEntry<"projects">["data"];

export interface NavLink {
  href: string;
  label: string;
}

/** The registry's projects, featured first, then by `order`. */
export async function projects(): Promise<Project[]> {
  const entries = await getCollection("projects");
  return entries
    .map((entry) => entry.data)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order);
}

function docsLink(project: Project): NavLink[] {
  const href = project.links.docs;
  return project.featured && href ? [{ href, label: project.name }] : [];
}

/** The site's navigation: only the sections that have something in them. */
export async function siteNav(): Promise<NavLink[]> {
  const list = await projects();
  const projectsLink = list.length > 0 ? [{ href: "/projects/", label: "Projects" }] : [];
  return [...projectsLink, ...list.flatMap(docsLink), { href: "/about/", label: "About" }];
}
