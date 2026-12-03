import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * An app's Tailwind finds the kit's classes by reading its built JavaScript (the `@source` in
 * styles.css). There a class string stands in double quotes, so a `"` inside it is written `\"`,
 * and the class is not found: `has-[>[data-slot="app-shell-bar"]]:…` was never generated in an
 * app, and what sticks under the bar slid beneath it (hub#871). The value of an attribute in a
 * class goes without quotes (`has-[>[data-slot=app-shell-bar]]`).
 */

/** An attribute selector whose value is quoted: `[data-slot="bar"`, `[role='tab'`. */
const quotedAttribute = /\[[\w-]+[~|^$*]?=["']/;

/**
 * Whether a run of source text without spaces is a Tailwind class with such an attribute in an
 * arbitrary part: after a `-[` (`has-[…]`, `data-[…]`, `in-[…]`), or in a variant with `&`. A
 * selector handed to `querySelector`, `closest` or `matches` has neither, and may quote.
 */
function quotesInClass(token: string) {
  return quotedAttribute.test(token) && /-\[|&/.test(token);
}

describe("an attribute value in a class", () => {
  it("is found quoted in an arbitrary variant or value", () => {
    for (const token of [
      `has-[>[data-slot="app-shell-bar"]]:[--app-shell-top:0px]`,
      `data-[state="open"]:opacity-100`,
      `in-[[data-slot='card']]:px-5`,
      `[&[data-active="true"]]:bg-hover`,
      `[[data-slot="card"]>&:first-child]:rounded-t-xl`,
    ]) {
      expect(quotesInClass(token), token).toBe(true);
    }
  });

  it("is left alone unquoted, and in a selector for the DOM", () => {
    for (const token of [
      `has-[>[data-slot=app-shell-bar]]:[--app-shell-top:var(--app-shell-bar,3rem)]`,
      `[[data-slot=card]>&:first-child]:rounded-t-xl`,
      `content-['']`,
      `key.closest('[data-slot="file-upload-place"]');`,
      `target.closest('[aria-expanded="false"]:not([aria-haspopup]),`,
      `\`[data-sources="\${base}"][data-n="\${defaultOpen}"]\`,`,
    ]) {
      expect(quotesInClass(token), token).toBe(false);
    }
  });

  it("is never quoted in the kit's own classes", () => {
    const src = fileURLToPath(new URL("..", import.meta.url));
    const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
      (file) => /\.tsx?$/.test(file) && !/\.(test|stories)\.tsx?$/.test(file),
    );
    expect(files.length).toBeGreaterThan(100);
    const quoted = files.flatMap((file) =>
      readFileSync(`${src}/${file}`, "utf8")
        .split("\n")
        .flatMap((line, index) =>
          line
            .split(/\s+/)
            .filter(quotesInClass)
            .map((token) => `${file}:${index + 1} ${token}`),
        ),
    );
    expect(quoted).toEqual([]);
  });
});
