import { join } from "node:path";

import { compile, optimize } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";
import { beforeAll, describe, expect, it } from "vitest";

import { libraryStyles } from "../library-styles.ts";

/*
 * Chromium keeps one list for every `:has()` rule of a page: what may look different once one of
 * them answers differently. A rule that asks one element with `:has()` and styles another one
 * without naming it (`.row:has(.x) > *`, `html:has(.x) body > :not(.y)`) puts "anything" into that
 * list, and from then on every insert, and every state attribute that changes, has the page styled
 * again below whatever any `:has()` was asked of. Two such rules cost 45ms per insert on a page
 * of 3,000 elements, 200ms on one of 9,000 (#566).
 *
 * So a rule that asks with `:has()` either styles the element it asks, or names what it styles by
 * a class, an attribute, an id or a tag. Where neither fits, the asked element sets a custom
 * property and the others read it (base.css, "--page-under-menu"). This reads the stylesheet as
 * an app's Tailwind writes it, so it sees the classes of the components as well.
 */

/** The parts of a selector between separators that stand outside brackets and strings. */
function split(selector: string, separator: RegExp): string[] {
  const parts = [""];
  let depth = 0;
  let quote = "";
  for (let at = 0; at < selector.length; at++) {
    let char = selector[at] ?? "";
    // An escaped character belongs to a name: `.has-\[\>a\]`.
    if (char === "\\") char += selector[++at] ?? "";
    else if (quote) quote = char === quote ? "" : quote;
    else if (char === '"' || char === "'") quote = char;
    else if (char === "(" || char === "[") depth++;
    else if (char === ")" || char === "]") depth--;
    else if (depth === 0 && separator.test(char)) {
      parts.push("");
      continue;
    }
    parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** The compounds of a complex selector, from the outermost to the one that is styled. */
const compoundsOf = (selector: string) => split(selector, /[\s>+~]/);

/** The branches of every `:is()` and `:where()` of a compound, and what stands beside them. */
function unfold(compound: string): { own: string; choices: string[][] } {
  let own = "";
  const choices: string[][] = [];
  // Split at each `:` outside brackets; a name such as `.a\:b` keeps its escaped one.
  for (const [index, part] of split(compound, /:/).entries()) {
    const pseudo = index > 0 || compound.startsWith(":");
    const call = /^([\w-]+)\(([\s\S]*)\)$/.exec(part);
    if (!pseudo) own += part;
    else if (call && /^(is|where)$/.test(call[1] ?? "")) choices.push(split(call[2] ?? "", /,/));
  }
  return { own, choices };
}

/** Whether a compound says which element it means: by a class, an attribute, an id or a tag. */
function named(compound: string): boolean {
  const { own, choices } = unfold(compound);
  if (own.replaceAll("*", "") !== "") return true;
  return choices.some((branches) => branches.every((branch) => named(compoundsOf(branch).at(-1)!)));
}

/** Whether a selector asks one element with `:has()` and styles another it does not name. */
function stylesUnnamed(selector: string): boolean {
  return split(selector, /,/).some((complex) => {
    const compounds = compoundsOf(complex);
    const styled = compounds.pop() ?? "";
    if (compounds.some((compound) => compound.includes(":has(")) && !named(styled)) return true;
    return unfold(styled).choices.some((branches) => branches.some(stylesUnnamed));
  });
}

/** Every selector of a flat stylesheet that holds `:has()`. */
function hasSelectors(css: string): string[] {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return [...plain.matchAll(/([^{};]+)\{/g)]
    .map((match) => (match[1] ?? "").trim().replace(/\s+/g, " "))
    .filter((selector) => !selector.startsWith("@") && selector.includes(":has("));
}

/**
 * What stays: a highlighted `MenuRow` in forced colours, where everything in it takes the
 * system's text colour. What stands in it is the caller's, so it cannot be named, and a colour of
 * its own cannot be kept or dropped by a property. It costs nothing outside forced colours.
 */
const KEPT = [String.raw`.forced-colors\:has-data-highlighted\:\*\*\:text-inherit\!`];

describe("rules with :has()", () => {
  let selectors: string[] = [];

  beforeAll(async () => {
    const root = process.cwd();
    const compiler = await compile(libraryStyles, { base: root, onDependency: () => {} });
    const scanner = new Scanner({
      sources: [
        { base: join(root, "src"), pattern: "**/*.{ts,tsx}", negated: false },
        { base: join(root, "src"), pattern: "**/*.{test,stories}.{ts,tsx}", negated: true },
      ],
    });
    // Flat, as a browser reads it: Tailwind writes its variants nested.
    selectors = hasSelectors(optimize(compiler.build(scanner.scan())).code);
  }, 60_000);

  it("finds them, those of the stylesheets and those of the classes", () => {
    expect(selectors.length).toBeGreaterThan(100);
    expect(selectors.some((one) => one.startsWith("html:has("))).toBe(true);
    expect(selectors.some((one) => one.startsWith(".has-"))).toBe(true);
  });

  it("style the element they ask, or name the one they style", () => {
    const unnamed = selectors.filter(stylesUnnamed);
    expect(unnamed.filter((one) => !KEPT.some((kept) => one.includes(kept)))).toEqual([]);
    // Gone from the sheet, it goes from the list as well.
    for (const kept of KEPT) expect(unnamed.some((one) => one.includes(kept))).toBe(true);
  });

  it.each([
    "html:has(> body .menu) body > :not(:has(.menu))",
    ":is(.row[data-selected]:has(+ [data-selected]) > *)",
    ":is(.row:has([data-highlighted]) *)",
    ".row:has(.x) > :first-child",
    ".row:has(.x) *::before",
    ".a, .row:has(.x) > *",
    ".row:has(.x) > :is(.a, *)",
  ])("knows %s as one that does not", (selector) => {
    expect(stylesUnnamed(selector)).toBe(true);
  });

  it.each([
    "html:has(> body .menu)",
    "body > :not(:has(.menu))",
    ":is(.row > *)",
    ".row:has(> *)",
    String.raw`.has-\[\>a\]\:p-2:has(> a)`,
    ":is(:where(.group):has(.x) .shown)",
    '.bar:not(:has([data-a="b > *"])) [data-face]',
    ".card:has(.x) > :is(td, th)",
    '[data-slot="thumb"]:has(:focus-visible) + * > .ring',
  ])("leaves %s", (selector) => {
    expect(stylesUnnamed(selector)).toBe(false);
  });
});
