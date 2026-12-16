import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * Under reduced motion the pointer moves nothing: hover and press may change colour, light and
 * shadow, but no part scales, travels or turns (DESIGN.md, "Motion"). The springs only get
 * shorter there, so a transform under a pointer variant needs a guard of its own, and one that
 * wins in the cascade: `motion-reduce:scale-100` beside `group-active/key:scale-90` loses, the
 * press being (0,2,0) and the guard (0,1,0).
 */

/**
 * A variant the pointer sets: pointed at, held down, or a file dragged over (`dragging`). The
 * states a press toggles (`data-checked`, `data-pressed` of a toggle that is on,
 * `data-panel-open`, `data-revealed`) stay out: there a mark seats, a thumb travels or a chevron
 * turns, which reduced motion keeps short by design (the springs' reduce block), and a class
 * does not tell a symbol's swap from those.
 */
const POINTER =
  /^(?:(?:group|peer)-)?(?:hover|active)(?:\/[\w-]+)?$|dragging(?:\/[\w-]+)?$|:(?:hover|active)\b/;
/** A transform, as a utility (`scale-90`) or as an arbitrary property (`[translate:0_-2px]`). */
const TRANSFORM = /^-?(scale|translate|rotate)(?:-|$)|^\[(transform|translate|scale|rotate):/;

/** Left on purpose: the file (from `src/`), the class, and why. */
const ALLOWED = [
  {
    file: "internal/disclosure.ts",
    token: "group-hover:[translate:var(--lean)]",
    why:
      "guarded through `--lean`: each part that uses the chevron sets it from `--motion-lean` " +
      "(accordion, collapsible, side-nav-tree), which reduced motion sets to 0.",
  },
];

type Class = { token: string; variants: string[]; utility: string; important: boolean };

/** A class split at the colons outside brackets: its variants, then its utility. */
function parse(token: string): Class {
  const variants: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < token.length; index++) {
    const char = token[index];
    if (char === "[" || char === "(") depth++;
    else if (char === "]" || char === ")") depth--;
    else if (char === ":" && depth === 0) {
      variants.push(token.slice(start, index));
      start = index + 1;
    }
  }
  const last = token.slice(start);
  return { token, variants, utility: last.replace(/^!|!$/g, ""), important: /^!|!$/.test(last) };
}

const family = (utility: string) => {
  const match = TRANSFORM.exec(utility);
  return match ? (match[1] ?? match[2]) : undefined;
};
const same = (a: string[], b: string[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** A `--motion-*` term of a `calc()`, with the operator before it. */
const MOTION_TERM = /[-+*]?var\(--motion-[\w-]+\)/g;

/**
 * Whether the part of `move` that the pointer adds is only a `--motion-*` term: without its
 * terms the value is one the file also writes at rest, under the same variants less the
 * pointer's (`data-checked:translate-x-[calc(var(--w)-var(--h))]` beside
 * `data-checked:group-active:translate-x-[calc(var(--w)-var(--h)-var(--motion-press-stretch))]`).
 * Reduced motion sets the term to nothing, so the part stays where it rests. A term beside a
 * length of its own (`+4px`) leaves a value the file does not rest at: that still moves.
 */
function restsWithoutMotionTerm(move: Class, all: Class[]) {
  const still = move.utility.replace(MOTION_TERM, "");
  if (still === move.utility) return false;
  const resting = move.variants.filter((variant) => !POINTER.test(variant));
  return all.some(
    (other) => other.utility === still && !other.important && same(other.variants, resting),
  );
}

/** Whether reduced motion takes back the transform of `move`, given the file's classes. */
function guarded(move: Class, reduce: Class[], all: Class[]) {
  if (move.variants.includes("motion-safe")) return true;
  const amount = /--[\w-]+/.exec(move.utility)?.[0];
  // The whole amount is a `--motion-*` variable, which reduced motion sets to nothing.
  if (amount?.startsWith("--motion-")) return true;
  if (restsWithoutMotionTerm(move, all)) return true;
  return reduce.some(({ variants, utility, important }) => {
    const rest = variants.filter((variant) => variant !== "motion-reduce");
    // The amount is a custom property that reduced motion sets.
    if (amount && rest.length === 0 && utility.startsWith(`[${amount}:`)) return true;
    if (family(utility) !== family(move.utility)) return false;
    // The same variants under `motion-reduce:`: the same selector, later in the stylesheet.
    if (same(rest, move.variants)) return true;
    // Pinned with `!important`, or pinned at rest to where the pointer would take it.
    return rest.length === 0 && (important || utility === move.utility);
  });
}

/** The transforms under a pointer variant that reduced motion keeps, with their line. */
function unguarded(source: string) {
  const lines = source.split("\n").map((line) => line.split(/[\s"'`]+/).map(parse));
  const all = lines.flat();
  const reduce = all.filter((c) => c.variants.includes("motion-reduce"));
  return lines.flatMap((classes, index) =>
    classes
      .filter((c) => family(c.utility) && c.variants.some((variant) => POINTER.test(variant)))
      // A class under `motion-reduce:` is a guard itself.
      .filter((c) => !c.variants.includes("motion-reduce") && !guarded(c, reduce, all))
      .map((c) => ({ line: index + 1, token: c.token })),
  );
}

const found = (source: string) => unguarded(source).map(({ token }) => token);

describe("a transform under the pointer", () => {
  it("is found when nothing takes it back under reduced motion", () => {
    expect(found(`"group-hover:scale-[0.88] group-data-checked:scale-100"`)).toEqual([
      "group-hover:scale-[0.88]",
    ]);
    expect(found(`"group-active/card:scale-[0.92] data-disabled:scale-100"`)).toHaveLength(1);
    // The guard is there but loses: it is less specific than the press.
    expect(found(`"group-active/key:scale-90 motion-reduce:scale-100"`)).toHaveLength(1);
    expect(found(`"in-[a:hover]:-translate-y-px peer-hover:rotate-12"`)).toHaveLength(2);
    expect(found(`"hover:[translate:0_-2px] group-active:[transform:scale(0.9)]"`)).toHaveLength(2);
    expect(found(`"group-data-dragging/zone:-translate-y-0.5"`)).toHaveLength(1);
    // A `--motion-*` term beside a length of its own: without the term it still moves 4px.
    expect(
      found(
        `"translate-x-(--x) translate-x-[calc(var(--x))] group-active:translate-x-[calc(var(--x)+4px-var(--motion-press-stretch))]"`,
      ),
    ).toHaveLength(1);
    // Only the term, but the file never rests at what is left.
    expect(
      found(`"group-active:translate-x-[calc(var(--x)-var(--motion-press-stretch))]"`),
    ).toHaveLength(1);
  });

  it("passes when it is guarded, and is not looked for outside a pointer state", () => {
    for (const source of [
      `"motion-safe:group-active/row:scale-90"`,
      `"active:scale-(--motion-press-scale)"`,
      `"data-checked:translate-x-[calc(var(--w)-var(--h))] data-checked:group-active:translate-x-[calc(var(--w)-var(--h)-var(--motion-press-stretch))]"`,
      `"active:scale-[0.92] motion-reduce:active:scale-100"`,
      `"[--lift:1.1] motion-reduce:[--lift:1]", "group-hover:scale-(--lift)"`,
      `"in-[a:hover]:translate-x-px motion-reduce:translate-none!"`,
      `"translate-x-[-2px] in-[a:hover]:translate-0 motion-reduce:translate-0"`,
      `"data-checked:translate-x-4 data-active:scale-95 hover:bg-hover"`,
      `"group-data-panel-open:rotate-180 group-data-revealed/eye:scale-50"`,
      // A toggle that is on: its mark seats, as a radio's dot does.
      `"in-data-pressed:scale-125 in-data-pressed:bg-accent"`,
      `"hover:[translate:0_-2px] motion-reduce:hover:[translate:none]"`,
    ]) {
      expect(found(source), source).toEqual([]);
    }
  });

  it("is guarded in every source file of the kit", () => {
    const src = fileURLToPath(new URL("..", import.meta.url));
    const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter(
      (file) => /\.tsx?$/.test(file) && !/\.(test|stories)\.tsx?$/.test(file),
    );
    expect(files.length).toBeGreaterThan(100);
    const used = new Set<(typeof ALLOWED)[number]>();
    const moving = files.flatMap((file) =>
      unguarded(readFileSync(`${src}/${file}`, "utf8")).flatMap(({ line, token }) => {
        const entry = ALLOWED.find((allowed) => allowed.file === file && allowed.token === token);
        if (entry) used.add(entry);
        return entry ? [] : [`${file}:${line} ${token}`];
      }),
    );
    expect(
      moving,
      "Under reduced motion the pointer moves nothing. Write the class `motion-safe:` (when no " +
        "later state of the part sets the same property), take its amount from a `--motion-*` " +
        "variable, or add `motion-reduce:` before the same variants with the resting value " +
        "(`active:scale-[0.92] motion-reduce:active:scale-100`).",
    ).toEqual([]);
    // An entry whose class is gone is taken out of the list.
    expect(ALLOWED.filter((entry) => !used.has(entry))).toEqual([]);
  });
});
