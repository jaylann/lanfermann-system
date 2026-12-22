import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * An app's Tailwind finds the kit's classes by reading its built JavaScript (the `@source` in
 * styles.css). There a class string stands in double quotes, so a `"` inside it is written `\"`,
 * and the class is not found: `has-[>[data-slot="app-shell-bar"]]:…` was never generated in an
 * app, and what sticks under the bar slid beneath it (hub#871). The value of an attribute in a
 * class goes without quotes (`has-[>[data-slot=app-shell-bar]]`); a single quote survives the
 * build (`content-['']`).
 *
 * A backslash is doubled there in the same way: `content-['\200b']` became `'\\200b'`, and a
 * `StatChange` stood on its arrow in every app (#530). A space is `_` in a class
 * (`content-['_']`); any other character that needs an escape goes into a stylesheet.
 *
 * This reads the source, so it fails while one is typed. What the build really wrote is checked
 * at the end of every build (scripts/classes/check-dist.ts).
 */

/** What a bracket holds when it is the bare attribute of a CSS selector: `[data-slot="bar"]`. */
const attribute = /^[\w-]+(?:[~|^$*]?=|$)/;

/**
 * The arbitrary parts of a run of source text without spaces that hold a double quote, escaped
 * or not, or a backslash: what stands in `-[…]` (`has-[…]`, `data-[…]`, `bg-[…]`), or in a
 * variant `[…]:` that is a selector of its own (`[&…]:`, `[[data-x]>&]:`). A selector handed to
 * `querySelector`, `closest` or `matches` opens with a bare attribute (`[data-slot="x"]:not(…)`)
 * and is left, as is a regular expression (`<!--[\s\S]`).
 */
function escapedParts(token: string) {
  const parts: string[] = [];
  for (let open = 0; open < token.length; open++) {
    if (token[open] !== "[") continue;
    let depth = 0;
    let close = open;
    for (; close < token.length; close++) {
      if (token[close] === "[") depth++;
      else if (token[close] === "]" && --depth === 0) break;
    }
    // Not closed in this run: the bracket of an array, not of a class.
    if (close === token.length) continue;
    const inside = token.slice(open + 1, close);
    const value = /\w-$/.test(token.slice(0, open));
    const variant = token[close + 1] === ":" && !attribute.test(inside);
    if ((value || variant) && /["\\]/.test(inside)) parts.push(inside);
    open = close;
  }
  return parts;
}

describe("a double quote or a backslash in a class", () => {
  it("is found in an arbitrary variant or value, escaped or not", () => {
    for (const token of [
      `has-[>[data-slot="app-shell-bar"]]:[--app-shell-top:0px]`,
      `has-[>[data-slot=\\"app-shell-bar\\"]]:[--app-shell-top:0px]`,
      `data-[state="open"]:opacity-100`,
      `[&[data-active="true"]]:bg-hover`,
      `[[data-slot="card"]>&:first-child]:rounded-t-xl`,
      `[[data-tone="danger"]]:text-danger`,
      `bg-[url("/muster.svg")]`,
      String.raw`before:content-['\200b']`,
      String.raw`className="before:content-['\\200b']"`,
      String.raw`before:content-['\_']`,
    ]) {
      expect(escapedParts(token), token).not.toEqual([]);
    }
  });

  it("is not looked for in single quotes, unquoted classes and selectors for the DOM", () => {
    for (const token of [
      `has-[>[data-slot=app-shell-bar]]:[--app-shell-top:var(--app-shell-bar,3rem)]`,
      `[[data-slot=card]>&:first-child]:rounded-t-xl`,
      `in-[[data-slot='card']]:px-5`,
      `content-['']`,
      `before:content-['_']`,
      String.raw`/<!--[\s\S]*?-->/g;`,
      String.raw`/[\s._\-/›>:]/;`,
      `key.closest('[data-slot="file-upload-place"]');`,
      `target.closest('[aria-expanded="false"]:not([aria-haspopup]),`,
      `'[data-slot="accordion-item"]:nth-child(2)`,
      `["rounded-[20px]",`,
    ]) {
      expect(escapedParts(token), token).toEqual([]);
    }
  });

  it("is in none of the kit's own classes", () => {
    const src = fileURLToPath(new URL("..", import.meta.url));
    const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
      (file) => /\.tsx?$/.test(file) && !/\.(test|stories)\.tsx?$/.test(file),
    );
    expect(files.length).toBeGreaterThan(100);
    const escaped = files.flatMap((file) =>
      readFileSync(`${src}/${file}`, "utf8")
        .split("\n")
        .flatMap((line, index) =>
          line
            .split(/\s+/)
            .filter((token) => escapedParts(token).length > 0)
            .map((token) => `${file}:${index + 1} ${token}`),
        ),
    );
    expect(escaped).toEqual([]);
  });
});
