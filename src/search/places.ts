// Splits a built page into the places the search finds: the page and each heading of it that has
// an address, with the text under it.
import type { Place } from "./find.ts";

const HIDDEN = /<(pre|script|style|nav)\b[\s\S]*?<\/\1>/g;
const HEADING = /^<h[23]\b[^>]*\sid="([^"]+)"[^>]*>([\s\S]*?)<\/h[23]>/;

const ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  nbsp: " ",
};

const decoded = (text: string) =>
  text
    .replace(/&#x([\da-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&(\w+);/g, (entity, name: string) => ENTITIES[name] ?? entity);

/** A piece of HTML as plain text; a tag between two words keeps them apart, code marks do not. */
export const textOf = (html: string): string =>
  decoded(html.replace(/<\/?(?:code|a|strong|em)\b[^>]*>/g, "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

function placeOf(route: string, page: string, part: string): Place {
  const [heading = "", id, title = ""] = HEADING.exec(part) ?? [];
  const to = id ? `${route}#${id}` : route;
  return { to, page, heading: textOf(title), text: textOf(part.slice(heading.length)) };
}

const contentOf = (html: string) => /<main\b[^>]*>([\s\S]*)<\/main>/.exec(html)?.[1] ?? "";

// A page inside a section carries the section's name: more than one has an "API reference".
function nameOf(route: string, title: string): string {
  const [, section, page] = route.split("/");
  return page ? `${section} › ${title}` : title;
}

export function placesOf(route: string, html: string): Place[] {
  const content = contentOf(html).replace(HIDDEN, "");
  const title = /<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(content);
  const name = nameOf(route, textOf(title?.[1] ?? ""));
  return content
    .replace(title?.[0] ?? "", "")
    .split(/(?=<h[23]\b[^>]*\sid=")/)
    .map((part) => placeOf(route, name, part));
}
