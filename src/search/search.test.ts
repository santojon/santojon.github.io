import { describe, expect, it } from "vitest";
import { excerpt, find } from "./find.ts";
import { placesOf } from "./places.ts";

const HTML = `<header><h1>Not this</h1></header><main id="content">
<h1>Alerts &amp; notices</h1>
<p>An <a href="/a/">alert</a> follows a <strong>list</strong>.</p>
<h2 id="new">New alert</h2><p>Asks for a name.</p><pre><code>const hidden = 1;</code></pre>
<h3 id="its-state"><code>state</code></h3>
<table><tr><td>behind</td><td>late</td></tr></table>
</main><footer>Nor this</footer>`;

const places = placesOf("/guide/alerts/", HTML);

describe("placesOf", () => {
  it("gives the page and each heading its address and its text", () => {
    expect(places.map(({ to, heading, text }) => [to, heading, text])).toEqual([
      ["/guide/alerts/", "", "An alert follows a list."],
      ["/guide/alerts/#new", "New alert", "Asks for a name."],
      ["/guide/alerts/#its-state", "state", "behind late"],
    ]);
  });

  it("names a page of a section after both, and the section's own page alone", () => {
    expect(places[0]?.page).toBe("guide › Alerts & notices");
    expect(placesOf("/guide/", HTML)[0]?.page).toBe("Alerts & notices");
  });
});

describe("find", () => {
  it("wants every word, in any part of the place", () => {
    expect(find(places, "alert name").map(({ to }) => to)).toEqual(["/guide/alerts/#new"]);
    expect(find(places, "alert missing")).toEqual([]);
  });

  it("puts a heading above the text, without case or accents", () => {
    expect(find(places, "NÉW")[0]?.to).toBe("/guide/alerts/#new");
  });

  it("finds nothing for an empty query", () => {
    expect(find(places, "  ")).toEqual([]);
  });
});

describe("excerpt", () => {
  it("cuts a long text around the word found", () => {
    const text = `${"one two three ".repeat(20)}needle ${"four five ".repeat(20)}`;
    const cut = excerpt(text, "needle");
    expect(cut).toContain("needle");
    expect(cut.length).toBeLessThan(125);
  });
});
