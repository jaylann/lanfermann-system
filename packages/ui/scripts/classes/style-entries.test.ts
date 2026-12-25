import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { carriedBy, mayMeet } from "./carried.ts";
import { atomsOf, keyOf } from "./css-atoms.ts";
import { importsOf, missingRules, unassigned, unregistered } from "./style-entries.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));

/** A module as the build writes it. */
const file = (name: string, text: string) => ({ name, text });

const entry = (name: string, modules: string[], css = "", rules = "") => ({
  name,
  css: `@import "tailwindcss" source(none);\n${css}`,
  whole: `@import "tailwindcss" source(none);\n${css}\n${rules}`,
  modules: new Set(modules),
});

describe("the modules of a stylesheet", () => {
  const files = [
    file("components/chart/chart.js", 'import { plot } from "../../internal/plot.js";'),
    file("internal/plot.js", 'export { scale } from "./scale.js";'),
    file("internal/scale.js", 'import("../components/late/late.js");'),
    file("components/late/late.js", 'import { cva } from "class-variance-authority";'),
    file("components/new/new.js", ""),
  ];

  it("are missed when they are loaded and not registered, however far away", () => {
    const charts = entry("charts.css", ["components/chart/chart.js", "internal/scale.js"]);
    expect(
      unregistered(charts, importsOf(files))
        .map(({ module }) => module)
        .sort(),
    ).toEqual(["components/late/late.js", "internal/plot.js"]);
    expect(unregistered(charts, importsOf(files))).toContainEqual({
      entry: "charts.css",
      module: "internal/plot.js",
      importedBy: "components/chart/chart.js",
    });
  });

  it("are missed when they are in no stylesheet at all", () => {
    const entries = [
      entry("base.css", ["internal/plot.js", "internal/scale.js"]),
      entry("charts.css", ["components/chart/chart.js", "components/late/late.js"]),
    ];
    const names = files.map(({ name }) => name);
    expect(unassigned(names, entries)).toEqual(["components/new/new.js"]);
  });
});

describe("the rules of a stylesheet", () => {
  const files = [
    file(
      "chart.js",
      `const Chart = ({ slot }) => [
        jsx("div", { "data-slot": "chart", "data-lit": "", className: "plot bg-first" }),
        jsx("i", { "data-slot": \`\${slot}-title\`, style: { color: "var(--tone)" } }),
        jsx("b", { style: { width: "var(--wide, 1px)" }, className: "[--own:1px] w-(--own)" }),
      ];
      Chart({ slot: "chart" });
      node.dataset.wordText = "long";`,
    ),
    file(
      "board.js",
      'jsx("div", { "data-slot": "board", "data-carried": "", "data-word-text": "", className: "lane" });',
    ),
  ];
  /** What the entry lacks of `rules`, when it has none of them. */
  const missing = async (rules: string, css = "") =>
    (await missingRules(entry("charts.css", ["chart.js"], css, rules), files, root)).map(
      ({ selector, declaration }) => `${selector} { ${declaration} }`,
    );

  it("are missed when a class of the modules is made of them", async () => {
    expect(await missing("@utility plot { stroke: red; }")).toEqual([".plot { stroke: red }"]);
    expect(await missing("@theme inline { --color-first: red; }")).toEqual([
      ".bg-first { background-color: red }",
    ]);
    expect(await missing("@utility lane { stroke: red; }")).toEqual([]);
  });

  it("are missed when their slot is on an element of the modules", async () => {
    expect(await missing('[data-slot="chart"] { stroke: red; }')).toHaveLength(1);
    expect(await missing('[data-slot="chart-title"]:hover { stroke: red; }')).toHaveLength(1);
    expect(await missing('[data-slot^="cha"] > * { stroke: red; }')).toHaveLength(1);
    expect(await missing('[data-slot="board"] { stroke: red; }')).toEqual([]);
    expect(await missing('[data-slot="board-title"] { stroke: red; }')).toEqual([]);
  });

  it("are missed unless something they ask for is another module's alone", async () => {
    expect(await missing('[data-slot="chart"][data-open] { stroke: red; }')).toHaveLength(1);
    expect(await missing('[data-slot="chart"][data-carried] { stroke: red; }')).toEqual([]);
    expect(await missing('[data-slot="chart"]:not([data-carried]) { a: b; }')).toHaveLength(1);
    expect(await missing(":is([data-carried], [data-lit]) > * { stroke: red; }")).toHaveLength(1);
    expect(await missing("main { stroke: red; }")).toHaveLength(1);
  });

  it("are missed when they ask for an attribute the modules write through `dataset`", async () => {
    expect(await missing('[data-slot="chart"][data-word-text] { stroke: red; }')).toHaveLength(1);
  });

  it("are missed when they set a property for the page that the modules read", async () => {
    expect(await missing(':root, [data-theme="ink"] { --tone: red; }')).toHaveLength(2);
    expect(await missing(":root { --other: 2px; }")).toEqual([]);
    expect(await missing('[data-slot="chart"] { --other: 2px; }')).toHaveLength(1);
    expect(await missing('[data-slot="board"] { --tone: red; }')).toEqual([]);
  });

  it("are missed when the property is read with a fallback", async () => {
    expect(await missing(":root { --wide: 2px; }")).toEqual([":root { --wide: 2px }"]);
  });

  it("are missed when the property has another value in the entry", async () => {
    const css = ":root { --tone: red; }";
    const reduced = "@media (prefers-reduced-motion: reduce) { :root { --tone: blue; } }";
    expect(await missing(reduced, css)).toEqual([":root { --tone: blue }"]);
    expect(await missing('[data-density="comfortable"] { --tone: blue; }', css)).toHaveLength(1);
    // A class of the modules sets this one, on their own elements only.
    expect(await missing(":root { --own: 2px; }")).toHaveLength(1);
  });

  it("are missed when they define what is animated", async () => {
    const turns = '[data-slot="chart"] { animation: turn 1s; }';
    expect(await missing("@keyframes turn { to { rotate: 1turn; } }", turns)).toHaveLength(1);
    expect(await missing("@keyframes other { to { rotate: 1turn; } }", turns)).toEqual([]);
    const tone = '@property --tone { syntax: "*"; inherits: true; }';
    // Tailwind sets the property beside it, for a browser without `@property`.
    expect((await missing(tone)).filter((rule) => rule.startsWith("@property"))).toHaveLength(1);
    expect(await missing(tone.replace("--tone", "--other"))).toEqual([]);
  });

  it("are not missed when the entry has them, joined with others or not", async () => {
    const own = '[data-slot="chart"] { stroke: red; }\n[data-slot="board"] { stroke: red; }';
    expect(await missing("", own)).toEqual([]);
  });
});

describe("what a selector could meet", () => {
  const own = file("own.js", 'x({ "data-slot": "own", "data-kind": kind }); y("late");');
  const other = file("other.js", 'x({ "data-slot": "other", "data-kind": "late" });');
  const meets = (selector: string) =>
    mayMeet(selector, carriedBy([own], []), carriedBy([own, other], ["theirs"]));

  it("a value that only another module gives an attribute rules it out", () => {
    expect(meets('[data-kind="early"]')).toBe(true);
    expect(meets('[data-slot="own"] [data-slot="other"]')).toBe(false);
    expect(meets(".theirs")).toBe(false);
    expect(meets(".the-apps-own")).toBe(true);
  });

  it("a value written in the same module as the attribute does not", () => {
    // `own.js` writes both words, if apart: on the safe side.
    expect(meets('[data-kind="late"]')).toBe(true);
  });
});

describe("the atoms of a stylesheet", () => {
  const keys = (css: string) => atomsOf(css).map(keyOf);

  it("are one selector and one declaration each, under their at-rules", () => {
    expect(
      keys("@layer a { @media (x) { b, c:is(d, e) { f: g; h: i(j, k) } } } l { m: n }"),
    ).toEqual([
      "@layer a | @media (x) | b | f: g",
      "@layer a | @media (x) | b | h: i(j, k)",
      "@layer a | @media (x) | c:is(d, e) | f: g",
      "@layer a | @media (x) | c:is(d, e) | h: i(j, k)",
      "l | m: n",
    ]);
  });

  it("keep strings and escapes whole, and a definition as one", () => {
    expect(keys(String.raw`.a\:b\{ { mask: url("x;}{,y") }`)).toEqual([
      String.raw`.a\:b\{ | mask: url("x;}{,y")`,
    ]);
    expect(keys("@keyframes a { from { b: c } to { d: e } } f { g: h }")).toEqual([
      "@keyframes a | from { b: c } to { d: e }",
      "f | g: h",
    ]);
  });

  it("are the same however the rules are joined", () => {
    expect(keys("a, b { c: d; e: f }").sort()).toEqual(
      keys("a { c: d } b { e: f; c: d } a { e: f }").sort(),
    );
  });
});
