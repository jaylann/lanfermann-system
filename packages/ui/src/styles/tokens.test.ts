import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { STEP_MIX } from "../components/heatmap/heat-scale";
import { ORDERED_QUIET, ORDERED_SHARES } from "../internal/chart/ordered-scale";

/**
 * The colour tokens carry their own proof: every text/ground pair a component may form is checked
 * against WCAG here, on all four grounds in both modes. Add a pair when a component starts using a
 * new one.
 */

const GROUNDS = ["paper", "tint", "ink", "indigo"] as const;
type Ground = (typeof GROUNDS)[number];
const MODES = ["light", "dark"] as const;
type Mode = (typeof MODES)[number];
const SCOPES = MODES.flatMap((mode) => GROUNDS.map((ground) => ({ ground, mode })));
const label = ({ ground, mode }: { ground: Ground; mode: Mode }) =>
  mode === "light" ? ground : `${ground} (dark)`;

const DARK = '[data-mode="dark"]';
/** A region of a dark page that stays light: these parts repeat a light block inside it. */
const LIGHT_SCOPE = `${DARK} [data-mode="light"]`;
/** Dark Paper on a root that names no ground. */
const DARK_ROOT = `:root${DARK}:not([data-theme])`;

function read(file: string) {
  return readFileSync(new URL(file, import.meta.url), "utf8").replaceAll(/\/\*[\s\S]*?\*\//g, "");
}

/**
 * Whether one selector of a block's list sets a ground in a mode. A light block names the ground
 * (`:root` is Paper, `.dark` is Ink); a dark block names it under `[data-mode="dark"]`, and a
 * dark root that names no ground is Paper. Dark blocks are read on their own, not over the light
 * ones, so a token missing from a dark block fails the parity test instead of leaking the light
 * value.
 */
function setsScope(selector: string, ground: Ground, mode: Mode) {
  const part = selector.trim();
  // A light scope repeats a light block that is read already, and is no dark block.
  if (part.startsWith(LIGHT_SCOPE)) return false;
  if (part.includes(DARK) !== (mode === "dark")) return false;
  if (part.includes(`[data-theme="${ground}"]`)) return true;
  if (ground === "paper") return part === (mode === "dark" ? DARK_ROOT : ":root");
  return mode === "light" && ground === "ink" && part === ".dark";
}

/** Resolves the declarations with `prefix` that apply to one ground in one mode, later winning. */
function tokensFor(ground: Ground, mode: Mode, css: string, prefix = "--lf-") {
  const tokens = new Map<string, string>();
  const declaration = new RegExp(`(${prefix}[a-z0-9-]+):\\s*([^;]+);`, "g");
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selector || !body || selector.includes("@")) continue;
    if (!selector.split(",").some((part) => setsScope(part, ground, mode))) continue;
    for (const [, name, value] of body.matchAll(declaration)) {
      if (name && value) tokens.set(name, value.trim());
    }
  }
  return tokens;
}

/**
 * A token's value, following one that names another of its scope (`var(--lf-text-body)`) or mixes
 * two of them in OKLab.
 */
function resolve(tokens: Map<string, string>, name: string) {
  const value = tokens.get(name);
  const [, hue, share, base] =
    /^color-mix\(in oklab, var\((--lf-[a-z0-9-]+)\) (\d+)%, var\((--lf-[a-z0-9-]+)\)\)$/.exec(
      value ?? "",
    ) ?? [];
  if (hue && base) return mixOklab(tokens.get(hue)!, tokens.get(base)!, Number(share) / 100);
  const named = /^var\((--lf-[a-z0-9-]+)\)$/.exec(value ?? "")?.[1];
  return named ? tokens.get(named) : value;
}

function luminance(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [value >> 16, (value >> 8) & 255, value & 255].map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** `top` at an opacity over `base`, as a browser lays the two over each other. */
function thinned(top: string, base: string, opacity: number): string {
  const channels = (hex: string) =>
    [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
  return `#${channels(top)
    .map((channel, index) => channel * opacity + channels(base)[index]! * (1 - opacity))
    .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** A colour as OKLab, from `#rrggbb`. */
function toOklab(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = [linear(value >> 16), linear((value >> 8) & 255), linear(value & 255)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** An OKLab colour as `#rrggbb`, clipped to sRGB. */
function fromOklab([lightness, a, b]: [number, number, number]): string {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return `#${[
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
    .map((linear) => {
      const c = Math.min(1, Math.max(0, linear));
      const encoded = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
      return Math.round(encoded * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}

/** `color-mix(in oklab, hue share%, base)`, as the heat scale draws a step. */
function mixOklab(hue: string, base: string, share: number): string {
  const [from, to] = [toOklab(hue), toOklab(base)];
  const at = (index: 0 | 1 | 2) => from[index] * share + to[index] * (1 - share);
  return fromOklab([at(0), at(1), at(2)]);
}

/** A translucent `rgb(r g b / a)` laid over a hex, as the two are seen. */
function laidOver(base: string, wash: string | undefined): string {
  const [, r, g, b, alpha] = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(wash ?? "")!.map(Number);
  const below = Number.parseInt(base.slice(1), 16);
  return `#${[r!, g!, b!]
    .map((channel, at) =>
      Math.round(channel * alpha! + ((below >> (16 - at * 8)) & 255) * (1 - alpha!)),
    )
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

const css =
  read("./grounds.css") +
  read("./status.css") +
  read("./code.css") +
  read("./series.css") +
  read("./options.css");

/** Every colour a highlighted span can take (code.css), and every face and wash it stands on. */
const codeRoles = [
  "text",
  "punct",
  "comment",
  "keyword",
  "string",
  "number",
  "function",
  "type",
  "tag",
  "attribute",
];
const codeFaces = ["code-face", "code-mark", "code-added", "code-removed"];
const byScope = new Map(
  SCOPES.map((scope) => [label(scope), tokensFor(scope.ground, scope.mode, css)]),
);
const depthCss = read("./depth.css");

const OPTION_HUES = [
  "default",
  "gray",
  "brown",
  "orange",
  "yellow",
  "green",
  "blue",
  "purple",
  "pink",
  "red",
] as const;

/** [foreground, background, minimum ratio] */
const TEXT = 4.5;
const MARK = 3;
const pairs: [string, string, number][] = [
  ["text", "ground", TEXT],
  ["text-body", "ground", TEXT],
  ["text-muted", "ground", TEXT],
  ["text", "surface", TEXT],
  ["text-muted", "surface", TEXT],
  ["text", "surface-quiet", TEXT],
  ["text-muted", "surface-quiet", TEXT],
  ["text", "raised", TEXT],
  // A symbol on a raised plate (a raised `IconTile`, a menu's `Tile`): decoration, a mark.
  ["text-muted", "raised", MARK],
  ["text", "raised-pressed", TEXT],
  // A card that opens as a whole, up and down; its gloss and its light are tested below.
  ...["opening", "opening-pressed"].flatMap((face): [string, string, number][] => [
    ["text", face, TEXT],
    ["text-body", face, TEXT],
    ["text-muted", face, TEXT],
  ]),
  ["text", "sheet", TEXT],
  ["text-muted", "sheet", TEXT],
  // Segment labels sit on the trough, card footers on the well.
  ["text", "trough", TEXT],
  ["text-muted", "trough", TEXT],
  ["text", "well", TEXT],
  ["text-muted", "well", TEXT],
  ["accent", "ground", TEXT],
  // A link stands on a card, its footer strip and a sheet as well, and it darkens on hover.
  ["accent", "surface", TEXT],
  ["accent", "well", TEXT],
  ["accent", "sheet", TEXT],
  ["accent-hover", "ground", TEXT],
  ["accent-pressed", "ground", TEXT],
  // A selected table row is washed in the tint.
  ["text", "tint", TEXT],
  ["text-body", "tint", TEXT],
  ["text-muted", "tint", TEXT],
  // The accent symbol of an `IconTile tone="accent"` on its wash: decoration, a mark.
  ["accent", "tint", MARK],
  ["on-accent", "accent", TEXT],
  ["on-accent", "accent-hover", TEXT],
  ["on-accent", "accent-pressed", TEXT],
  ["on-key", "key", TEXT],
  ["on-key", "key-hover", TEXT],
  ["on-key", "key-pressed", TEXT],
  ["on-disabled", "disabled", TEXT],
  // Initials on an avatar's tile; the words on a Cta's block in the ask's and the key's tone.
  ["on-avatar", "avatar", TEXT],
  ["on-ask-block", "ask-block", TEXT],
  ["on-key-block", "key-block", TEXT],
  // The site's floor carries the footer's words; a calendar's chosen days are on-accent.
  ["text", "floor", TEXT],
  ["text-body", "floor", TEXT],
  ["text-muted", "floor", TEXT],
  ["on-accent", "selection", TEXT],
  // The kit's structural line: 3:1, so a socket's rim is perceivable without its fill.
  ["line", "ground", 2.95],
  ...["danger", "warning", "success", "info"].flatMap((status): [string, string, number][] => [
    [status, "ground", TEXT],
    [status, "surface", TEXT],
    [status, `${status}-soft`, TEXT],
    // An alert's and a banner's title and sentence stand on the wash; their close key's glyph
    // is muted, a mark.
    ["text", `${status}-soft`, TEXT],
    ["text-body", `${status}-soft`, TEXT],
    ["text-muted", `${status}-soft`, MARK],
    [`on-${status}`, `${status}-solid`, TEXT],
  ]),
  // A destructive row of a menu: the danger text on the sheet it lies on. Highlighted, it stands
  // on its wash, which the loop above already holds.
  ["danger", "sheet", TEXT],
  // Its keys: the danger text on the raised face of each cap (`Kbd`).
  ["danger", "raised", TEXT],
  // Code: each syntax colour on each face of a block and on each line wash. Line numbers are
  // the muted text on the block's face; the signs of a diff are the status text on its wash.
  ...codeRoles.flatMap((role) =>
    codeFaces.map((face): [string, string, number] => [`code-${role}`, face, TEXT]),
  ),
  ["text-muted", "code-mark", TEXT],
  // The header: the file name in the body colour, its symbol muted.
  ["text-body", "code-head", TEXT],
  ["text-muted", "code-head", TEXT],
  ["text-muted", "code-face", TEXT],
  ["success", "code-added", TEXT],
  ["danger", "code-removed", TEXT],
  // Chart marks: a 2px line, a bar or a swatch must stand out from the ground and the card it
  // is drawn on (3:1, the mark contrast of WCAG 1.4.11). Their values are written in text.
  ...[1, 2, 3, 4, 5, 6].flatMap((series): [string, string, number][] => [
    [`series-${series}`, "ground", MARK],
    [`series-${series}`, "surface", MARK],
    [`on-series-${series}`, `series-${series}`, TEXT],
  ]),
  // A part that names `muted` (a remainder) prints its share on the de-emphasis grey.
  ["on-series-muted", "series-muted", TEXT],
  // Option colours (a `DatabaseView`): the dot before an option's word stands out from the
  // ground and the card (`default` is the quiet grey of no colour and is left out), and the
  // words stand on the option's wash: a filled chip's word in the hue's ink. A tinted column is
  // the wash mixed half into the well (OKLab), so what reads on both reads on it: its count,
  // „N weitere anzeigen“ and „Neu“ in the body text (the muted text is too light for a strong
  // wash; only the column of records with no value, on `default`'s wash, keeps its muted name).
  // The wash is opaque (the pair needs `#rrggbb`), so it is the same face on every surface a
  // chip stands on: the ground, a card, a menu's sheet.
  ...OPTION_HUES.flatMap((hue): [string, string, number][] => [
    ...(hue === "default"
      ? []
      : ([
          [`option-${hue}`, "ground", MARK],
          [`option-${hue}`, "surface", MARK],
        ] as [string, string, number][])),
    ["text", `option-${hue}-soft`, TEXT],
    ["text-body", `option-${hue}-soft`, TEXT],
    [`option-${hue}-ink`, `option-${hue}-soft`, TEXT],
  ]),
  ["text-muted", "option-default-soft", TEXT],
  ["text-body", "well", TEXT],
];

describe("ground tokens", () => {
  it("every ground defines the same set of tokens in both modes", () => {
    const names = (scope: string) => [...(byScope.get(scope)?.keys() ?? [])].sort();
    for (const scope of byScope.keys()) expect(names(scope), scope).toEqual(names("paper"));
  });

  it("every ground and mode defines the same depth knobs", () => {
    const names = (ground: Ground, mode: Mode) =>
      [...tokensFor(ground, mode, depthCss, "--depth-").keys()].sort();
    const paper = names("paper", "light");
    expect(paper.length).toBeGreaterThan(0);
    for (const { ground, mode } of SCOPES)
      expect(names(ground, mode), label({ ground, mode })).toEqual(paper);
  });

  it("a dark block reaches its ground on <html> and nested in the page", () => {
    // Each ground on <html> itself and on a nested element; Paper also on a bare root.
    for (const [, selector] of (css + depthCss).matchAll(/([^{}]+)\{[^{}]*\}/g)) {
      if (!selector || selector.includes("@")) continue;
      const parts = selector
        .split(",")
        .map((part) => part.trim())
        .filter((part) => !part.startsWith(LIGHT_SCOPE));
      if (!parts.some((part) => part.includes(DARK))) continue;
      for (const ground of GROUNDS) {
        if (!parts.some((part) => part.includes(`[data-theme="${ground}"]`))) continue;
        expect(parts, selector).toContain(`${DARK}[data-theme="${ground}"]`);
        expect(parts, selector).toContain(`${DARK} [data-theme="${ground}"]`);
        if (ground === "paper") expect(parts, selector).toContain(DARK_ROOT);
      }
    }
  });

  it("a light block also reaches a light scope inside a dark page", () => {
    // Every block that sets a ground in light mode: on the scope itself and nested inside it.
    let blocks = 0;
    for (const [, selector] of (css + depthCss).matchAll(/([^{}]+)\{[^{}]*\}/g)) {
      if (!selector || selector.includes("@")) continue;
      const parts = selector.split(",").map((part) => part.trim());
      for (const ground of GROUNDS) {
        const plain = `[data-theme="${ground}"]`;
        if (!parts.includes(plain)) continue;
        blocks += 1;
        expect(parts, selector).toContain(`${LIGHT_SCOPE}${plain}`);
        expect(parts, selector).toContain(`${LIGHT_SCOPE} ${plain}`);
      }
    }
    expect(blocks).toBeGreaterThan(12);
  });

  // The `--color-*` aliases live in `@theme inline`: Tailwind writes their values into its own
  // classes (`bg-ground`), where they follow the scope. Read by hand (`var(--color-ground)` in an
  // arbitrary value, a style or a stylesheet, or `bg-(--color-ground)`), an alias is the value
  // resolved on `:root`, so a `<Ground mode="dark">` on a light page keeps the light colour.
  // A hand-written read takes the ground's token instead: `var(--lf-ground)`.
  it("no source reads a --color-* alias by hand", () => {
    // The library and the workshop's own stories: a page copies its colours from either.
    const roots = [new URL("../", import.meta.url), new URL("../../stories/", import.meta.url)];
    const files = roots.flatMap((root) =>
      readdirSync(root, { recursive: true, encoding: "utf8" })
        .filter((file) => /\.(tsx?|css)$/.test(file) && !/\.test\.tsx?$/.test(file))
        .map((file) => new URL(file, root)),
    );
    expect(files.length).toBeGreaterThan(100);
    const reads = files.flatMap((file) => {
      const text = readFileSync(file, "utf8");
      if (!text.includes("(--color-")) return [];
      return text
        .split("\n")
        .flatMap((line, index) =>
          line.includes("(--color-") ? [`${file.pathname}:${index + 1}`] : [],
        );
    });
    expect(reads).toEqual([]);
  });

  // A highlighted destructive row of a menu: the usual highlight lies over the danger wash, so
  // the face its words stand on is the two mixed (`dangerRow` in menu.tsx).
  it.each([...byScope.keys()])("a highlighted danger row reads on %s", (scope) => {
    const tokens = byScope.get(scope)!;
    const face = laidOver(tokens.get("--lf-danger-soft")!, tokens.get("--lf-hover"));
    expect(contrast(tokens.get("--lf-danger")!, face)).toBeGreaterThanOrEqual(TEXT);
  });

  // A chosen watermark card (`choiceCardWatermark`): its words stand on the surface under a wash
  // of the accent (8%). They do not stand on the symbol: over a stroke of it, quiet text is
  // below 4.5:1 on Paper and Indigo at any strength worth drawing (3.7:1 and 3:1 at 0.22), so
  // the sentence ends before the symbol's corner (`ChoiceCardBody`).
  it.each([...byScope.keys()])("a chosen watermark card reads on %s", (scope) => {
    const tokens = byScope.get(scope)!;
    const accent = resolve(tokens, "--lf-accent")!;
    const wash = thinned(accent, resolve(tokens, "--lf-surface")!, 0.08);
    for (const text of ["--lf-text", "--lf-text-muted"]) {
      const colour = resolve(tokens, text)!;
      expect(contrast(colour, wash), `${text} on the wash`).toBeGreaterThanOrEqual(TEXT);
    }
  });

  // The words of a card that opens stand on its gloss, at its strongest here, and under the
  // pointer on the light as well; there the quiet ones step up to the body colour.
  it.each(SCOPES)("the words of a card that opens read on its gloss on $ground, $mode", (scope) => {
    const tokens = byScope.get(label(scope))!;
    const depth = tokensFor(scope.ground, scope.mode, depthCss, "--depth-");
    const glossy = laidOver(resolve(tokens, "--lf-opening")!, depth.get("--depth-opening-gloss"));
    for (const text of ["--lf-text", "--lf-text-body", "--lf-text-muted"])
      expect(contrast(resolve(tokens, text)!, glossy), text).toBeGreaterThanOrEqual(TEXT);
    const lit = laidOver(glossy, depth.get("--depth-opening-light"));
    for (const text of ["--lf-text", "--lf-text-body"])
      expect(contrast(resolve(tokens, text)!, lit), `${text}, lit`).toBeGreaterThanOrEqual(TEXT);
  });

  // A value written in a `HeatGrid` cell stands on a step of the heat scale: the hue (series 1,
  // or the text colour for `neutral`) mixed into the placeholder in OKLab (`heat-scale.ts`).
  describe.each([...byScope.keys()])("text on the heat scale on %s", (scope) => {
    const tokens = byScope.get(scope)!;
    const steps = [1, 2, 3, 4] as const;
    const cases = (["accent", "neutral"] as const).flatMap((tone) =>
      steps.map((step): [string, number] => [tone, step]),
    );
    it.each(cases)("%s step %s reads at 4.5:1", (tone, step) => {
      const hue = tokens.get(tone === "accent" ? "--lf-series-1" : "--lf-text")!;
      const base = tokens.get("--lf-placeholder")!;
      const on = tokens.get(
        tone === "accent" ? `--lf-on-heat-${step}` : `--lf-on-heat-neutral-${step}`,
      );
      expect(on, `on-heat ${tone} ${step} on ${scope}`).toMatch(/^#[0-9a-f]{6}$/);
      const face = mixOklab(hue, base, (STEP_MIX[step] ?? 0) / 100);
      expect(contrast(on!, face)).toBeGreaterThanOrEqual(TEXT);
    });
  });

  // The zones of a `ZoneGrid` run evenly from `--lf-zone-best` to `--lf-zone-last`, shares of the
  // text colour over the cell in which nothing is reached (`--lf-zone-none`: the placeholder, or a
  // share of the text colour over the ground). They carry `--lf-on-zone`; a grid has two to four.
  describe.each([...byScope.keys()])("the zones of a grid on %s", (scope) => {
    const tokens = byScope.get(scope)!;
    const share = (name: string) => Number.parseFloat(tokens.get(name)!) / 100;
    const [best, last] = [share("--lf-zone-best"), share("--lf-zone-last")];
    const ground = tokens.get("--lf-ground")!;
    const none = resolve(tokens, "--lf-zone-none")!;
    const at = (mix: number) => mixOklab(tokens.get("--lf-text")!, none, mix);
    it.each([2, 3, 4])("%s of them read at 4.5:1", (count) => {
      for (let place = 0; place < count; place++) {
        const strength = 1 - place / (count - 1);
        const ink = tokens.get("--lf-on-zone")!;
        const face = at(last + (best - last) * strength);
        expect(contrast(ink, face), `zone ${place + 1} of ${count}`).toBeGreaterThanOrEqual(TEXT);
      }
    });
    it("lead away from the ground, step by step", () => {
      const steps = [0, last, (last + best) / 2, best].map((mix) => contrast(ground, at(mix)));
      expect(steps[0], "nothing reached").toBeGreaterThanOrEqual(1.13);
      for (const [index, step] of steps.slice(1).entries()) {
        expect(step / steps[index]!, `step ${index + 1}`).toBeGreaterThanOrEqual(1.2);
      }
    });
    // The marks in a cell: the dash of a zone in which nothing is reached, and the dot of what has
    // something to do, which is mostly in that zone or the last one.
    it("carry their marks at 3:1", () => {
      expect(contrast(tokens.get("--lf-text-muted")!, at(0)), "the dash").toBeGreaterThanOrEqual(3);
      for (const mix of [0, last]) {
        expect(contrast(tokens.get("--lf-accent")!, at(mix)), "the dot").toBeGreaterThanOrEqual(3);
      }
    });
  });

  // The ordered scale (`SegmentedBar` with `scale="ordered"`): series 1 stepping towards the surface
  // it lies on, whichever that is. The share is printed on every step, and on the wash of a part
  // that steps back while another is pointed at.
  describe.each([...byScope.keys()])("the ordered scale on %s", (scope) => {
    const tokens = byScope.get(scope)!;
    const reach = Number(tokens.get("--lf-ordered-reach"));
    const hue = tokens.get("--lf-series-1")!;
    const surfaces = [
      "ground",
      "surface",
      "surface-quiet",
      "sheet",
      "well",
      "tint",
      "floor",
      "opening",
    ];
    const cases = [2, 3, 4, 5, 6].flatMap((count) =>
      surfaces.map((surface): [number, string] => [count, surface]),
    );
    it.each(cases)("%s parts on the %s", (count, surface) => {
      const below = resolve(tokens, `--lf-${surface}`)!;
      const steps = ORDERED_SHARES[count]!.map((share) =>
        mixOklab(hue, below, 1 - ((100 - share) / 100) * reach),
      );
      expect(steps).toHaveLength(count);
      for (const [index, step] of steps.entries()) {
        const on = tokens.get(index === 0 ? "--lf-on-series-1" : "--lf-on-ordered")!;
        expect(contrast(on, step), `the text on step ${index + 1}`).toBeGreaterThanOrEqual(TEXT);
      }
      // Six steps cannot stand 3:1 apart. Each stands off the next one, and the last off the
      // surface, by 1.2; the gap between two parts and their names say the rest.
      for (const [index, step] of [...steps.slice(1), below].entries()) {
        const apart = contrast(steps[index]!, step);
        expect(apart, `step ${index + 1} from the next`).toBeGreaterThanOrEqual(1.2);
      }
      const quiet = mixOklab(hue, below, ORDERED_QUIET / 100);
      const text = resolve(tokens, "--lf-text-body")!;
      expect(contrast(text, quiet), "the text on a quiet part").toBeGreaterThanOrEqual(TEXT);
      expect(contrast(steps.at(-1)!, quiet), "the last step from it").toBeGreaterThan(1.12);
    });
  });

  // The ground of what chance allows (`bg-chance`): the text colour thinned over the surface it
  // lies on. A value that chance explains stands on it as a muted mark, the usual as a muted line,
  // and one it does not explain begins at its edge in a status tone.
  describe.each([...byScope.keys()])("the ground of chance on %s", (scope) => {
    const tokens = byScope.get(scope)!;
    it.each(["ground", "surface", "sheet", "well"])("on the %s", (below) => {
      const surface = resolve(tokens, `--lf-${below}`)!;
      const share = Number.parseFloat(tokens.get("--lf-chance")!) / 100;
      const face = mixOklab(resolve(tokens, "--lf-text")!, surface, share);
      for (const mark of ["text", "text-muted", "success", "danger"])
        expect(contrast(resolve(tokens, `--lf-${mark}`)!, face), mark).toBeGreaterThanOrEqual(MARK);
      // Its edge says where chance ends: soft, and still found (the hairlines are about as strong).
      expect(contrast(face, surface)).toBeGreaterThan(1.14);
    });
  });

  // The second of two parts in marks one can count (`OfHundred`) is the text colour at
  // `--lf-second-part`. In marks 3px across it has to be told from the first by brightness alone,
  // and it counts as much, so it stays nearer to the text than to the page.
  describe.each([...byScope.keys()])("the second part on %s", (scope) => {
    const tokens = byScope.get(scope)!;
    it.each(["ground", "surface", "sheet"])("on the %s", (below) => {
      const [text, surface] = [resolve(tokens, "--lf-text")!, resolve(tokens, `--lf-${below}`)!];
      const second = thinned(text, surface, Number(tokens.get("--lf-second-part")));
      expect(contrast(text, second), "to the first part").toBeGreaterThanOrEqual(2);
      expect(contrast(second, surface), "to the page").toBeGreaterThan(contrast(text, second));
    });
  });

  // The hairline inside the country a `WorldMap`'s line names lies on the strongest step
  // (`HAIRLINE` in `map-shapes.tsx`): a line, so 3:1.
  describe.each(["accent", "neutral"] as const)("the named country's line on %s", (tone) => {
    it.each([...byScope.keys()])("%s", (scope) => {
      const tokens = byScope.get(scope)!;
      const face = tokens.get(tone === "accent" ? "--lf-series-1" : "--lf-text")!;
      const line = tokens.get(tone === "accent" ? "--lf-on-heat-2" : "--lf-on-heat-neutral-4")!;
      expect(contrast(line, face)).toBeGreaterThanOrEqual(3);
    });
  });

  // A disabled segment of a `SegmentedControl` is the text colour faded by `--lf-segment-fade`.
  // It reads at 3:1 (WCAG exempts disabled controls; Justin, 2026-12-15) on the trough and in
  // the thumb (`raised`), where a chosen disabled segment rests and every one the thumb passes is
  // drawn again. On the trough it is no darker than a segment's label at rest (the muted text),
  // or it would stand out from the segments that can be chosen. This pair alone has the lower
  // floor.
  const segmentSource = readFileSync(
    new URL("../components/segmented-control/segmented-control.tsx", import.meta.url),
    "utf8",
  );
  it("draws a disabled segment from the text colour and the fade", () => {
    expect(segmentSource).toContain("group-data-disabled:text-fg ");
    expect(segmentSource).toContain("group-data-disabled:opacity-(--lf-segment-fade)");
  });
  it.each([...byScope.keys()])("a disabled segment's label reads at 3:1 on %s", (scope) => {
    const tokens = byScope.get(scope)!;
    const fade = Number(tokens.get("--lf-segment-fade"));
    expect(fade).toBeGreaterThan(0);
    expect(fade).toBeLessThan(1);
    const [text, muted, trough, thumb] = [
      resolve(tokens, "--lf-text")!,
      resolve(tokens, "--lf-text-muted")!,
      tokens.get("--lf-trough")!,
      resolve(tokens, "--lf-raised")!,
    ];
    const fadedOn = (below: string) => thinned(text, below, fade);
    expect(contrast(fadedOn(trough), trough), "on the trough").toBeGreaterThanOrEqual(MARK);
    expect(contrast(fadedOn(thumb), thumb), "in the thumb").toBeGreaterThanOrEqual(MARK);
    expect(contrast(fadedOn(trough), trough)).toBeLessThanOrEqual(contrast(muted, trough));
  });

  // An option given no colour, or grey, keeps its word in the body text: no colour still reads
  // as no colour in a filled chip.
  it.each([...byScope.keys()])("default and gray chips keep the body text on %s", (scope) => {
    const tokens = byScope.get(scope)!;
    for (const hue of ["default", "gray"])
      expect(tokens.get(`--lf-option-${hue}-ink`), hue).toBe("var(--lf-text-body)");
  });

  // Without a dot, `default` and `gray` are told apart by their washes alone: grey stands further
  // from the ground (darker in the light, lighter in the dark) and visibly apart from no colour.
  it.each([...byScope.keys()])("a gray chip is deeper than a default one on %s", (scope) => {
    const tokens = byScope.get(scope)!;
    const [gray, none] = [
      tokens.get("--lf-option-gray-soft")!,
      tokens.get("--lf-option-default-soft")!,
    ];
    const ground = tokens.get("--lf-ground")!;
    expect(contrast(gray, ground)).toBeGreaterThan(contrast(none, ground));
    expect(contrast(gray, none)).toBeGreaterThanOrEqual(1.2);
  });

  describe.each([...byScope.keys()])("contrast on %s", (scope) => {
    const tokens = byScope.get(scope)!;
    it.each(pairs)("%s on %s is at least %s:1", (foreground, background, minimum) => {
      const fg = resolve(tokens, `--lf-${foreground}`);
      const bg = resolve(tokens, `--lf-${background}`);
      expect(fg, `--lf-${foreground} on ${scope}`).toMatch(/^#[0-9a-f]{6}$/);
      expect(bg, `--lf-${background} on ${scope}`).toMatch(/^#[0-9a-f]{6}$/);
      expect(contrast(fg!, bg!)).toBeGreaterThanOrEqual(minimum);
    });
  });
});
