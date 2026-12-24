import type { CSSProperties } from "react";

import type { MaskUnit } from "@/components/masked/mask-unit";
import { forcedBox, forcedChance } from "@/internal/chart/forced-colors";
import { lane } from "@/internal/chart/lane";
import { type UsualColors, usualTones } from "@/internal/chart/usual";
import { cn } from "@/lib/cn";

import { countOf, type JudgedKind, type Outcome, type Placed, type Told } from "./judge";
import { acrossCss, type Layout, type Row, type Tier, TIERS } from "./layout";

// What the parts of a `TrackRecord` share: its words, its figures as they are written, the looks of its
// marks and the custom properties that carry a place for each tier (`track-record.css`).

/** The words a `TrackRecord` says on its own (`words`). */
export type TrackRecordWords = {
  /** Over the counts: „Gewirkt“. */
  worked: string;
  /** After how many worked: „von 13“. */
  of: (judged: string) => string;
  /** Under that, where kinds have a `sum`: „Zusammen“. */
  sum: string;
  /** The nought of the scale: „Üblich“. */
  usual: string;
  /** The ground around it: „Im Rahmen des Zufalls“. */
  chance: string;
  /** Beside the mark of what did the contrary, where there is one: „Geschadet“. */
  worse: string;
  /** In the key, for tries whose own range says something else than the ground: „Mit eigenem Rahmen“. */
  ownRange: string;
  /** What such a try's readout says of it: „−6 bis +6“ and „wäre Zufall“. */
  range: (low: string, high: string) => string;
  wouldBeChance: string;
  /** Over the kinds that were tried too rarely. */
  unjudged: string;
  /** In the place of a count, for a kind that was never tried. */
  never: string;
  /** What came of one try, in the readout and wherever nothing of a kind could be judged. */
  outcomes: Record<Outcome, string>;
  /** Under a kind's name where one reason, which stands in the count's place, holds for all: „2 Versuche“. */
  tries: (count: string) => string;
  /** Under a kind's name: how many tries its count leaves out, and why. */
  openCount: (count: string) => string;
  fewCount: (count: string) => string;
  unknownCount: (count: string) => string;
  /** The heads of the hidden table: a try, its day, what it brought, what came of it. */
  tried: string;
  date: string;
  value: string;
  outcome: string;
  /** How the keyboard is explained after the figure's name, without `onTryClick` and with it. */
  hint: string;
  hintOpen: string;
};

/** The plot in a strip: what its two margins leave. */
export const plotBox = "absolute inset-y-0 left-(--left) right-(--right)";
/** A mark, moved to its place by `translate`. */
export const place = cn(lane, "[translate:var(--x)_var(--y)]");

/** The ground of what chance allows. */
export const ground = cn("bg-chance", forcedChance);

/** A mark that worked is a disc, and so is one that did the contrary: `track-record.css` says when it is open. */
export const looks: Record<Exclude<Outcome, "unknown">, string> = {
  worked: cn("size-(--disc) bg-(--worked)", forcedBox.text),
  worse:
    "size-(--disc) border-[2.5px] border-(--worse) bg-(--track-core,var(--worse)) forced-colors:border-[CanvasText] forced-colors:bg-transparent",
  chance: cn("size-1.5 bg-fg-muted", forcedBox.text),
  few: "size-2 border-[1.5px] border-fg-muted",
  open: "size-2.5 dashed-ring text-fg-muted",
};

export type Vars = CSSProperties & Record<`--${string}`, string | number | undefined>;

/** The two colours of the marks beyond chance, for the whole figure. */
export const inksOf = (colors: UsualColors): Vars => ({
  "--worked": usualTones[colors].better.ink,
  "--worse": usualTones[colors].worse.ink,
});

/** A custom property whose value is another one for each tier (`track-record.css` has the switches). */
export function perTier({ tiers }: Layout, name: string, of: (tier: Tier) => string): Vars {
  const values = tiers.map(of);
  const [first] = values;
  return {
    [`--${name}`]: values.every((value) => value === first)
      ? first
      : TIERS.map((tier, index) => `var(--tier-${tier.name}, ${values[index]!})`).join(" "),
  };
}
/** Takes an element away in the tiers where it has no room. */
export const shownWhere = (layout: Layout, when: (tier: Tier) => boolean): Vars => ({
  ...perTier(layout, "shown", (tier) => (when(tier) ? "block" : "none")),
  display: "var(--shown)",
});

export const px = (value: number) => `${Math.round(value * 10) / 10}px`;
/** Where a mark stands, as the `translate` of its lane. */
export const markPlace = (key: string, layout: Layout): Vars => ({
  ...perTier(layout, "x", ({ marks }) => `calc(${acrossCss(marks.get(key)!.x)} - 100%)`),
  ...perTier(layout, "y", ({ marks }) => `calc(-50% + ${px(marks.get(key)!.y)})`),
});
/** A readout is hung no further than this from the middle of its mark, in px. */
const FARTHEST = 36;
/** How far a readout stays from the middle of its mark, to cover no other of the row; not too far. */
export const clearOf = ({ marks }: Row, key: string, layout: Layout): Vars => {
  const reach = (side: 1 | -1) => (tier: Tier) => {
    const edges = marks.map(({ key: other }) => {
      const { y, size } = tier.marks.get(other)!;
      return side * y + size / 2;
    });
    return px(Math.min(FARTHEST, Math.max(...edges) - side * tier.marks.get(key)!.y));
  };
  return { ...perTier(layout, "down", reach(1)), ...perTier(layout, "up", reach(-1)) };
};
/** What holds for the whole plot: the margins beside it, and the size of a mark. */
export const plotVars = (layout: Layout): Vars => ({
  ...perTier(layout, "left", ({ scale }) => px(scale.left)),
  ...perTier(layout, "right", ({ scale }) => px(scale.right)),
  ...perTier(layout, "disc", ({ disc }) => px(disc)),
});

/** Everything the parts of one figure share: what doesn't change with the try that is read. */
export type Figure = {
  words: TrackRecordWords;
  layout: Layout;
  count: (value: number) => string;
  /** What a try brought, with its sign and its unit: „+44 Spenden“, or „Ausgeblendet“. */
  amount: (one: Placed) => string;
  /** The same without the unit. */
  signed: (one: Placed) => string;
  /** What a kind came to, written the same way; undefined where nobody knows. */
  sum: (judged: JudgedKind) => string | undefined;
  /** What stands beside the glyphs of an amount that is masked: of its figure, and with its unit. */
  masked: { value: MaskUnit; amount: MaskUnit } | null;
  date: (one: Told) => string | undefined;
  /** The range a try was judged by where that is its own: „−6 bis +6“. Not while amounts are hidden. */
  ownRange: (one: Told) => string | undefined;
};

/** What came of a try, and by which range where that is its own: „gewirkt (−6 bis +6 wäre Zufall)“. */
export const toldOf = (one: Told, { words, ownRange }: Figure) => {
  const range = ownRange(one);
  return `${words.outcomes[one.outcome]}${range === undefined ? "" : ` (${range} ${words.wouldBeChance})`}`;
};

/**
 * Where a try was judged by a range of its own and that says something else than the ground it lies on:
 * one that chance explains stands on a piece of ground beyond it, and round one that worked the ground
 * has a gap.
 */
export function groundOfItsOwn(
  { tried, outcome }: Placed,
  { axis, ground: within }: Layout,
): "piece" | "gap" | null {
  const at = axis.at(tried.value);
  const onGround = at >= within.from && at <= within.to;
  if (outcome === "chance") return onGround ? null : "piece";
  return onGround && (outcome === "worked" || outcome === "worse") ? "gap" : null;
}

/** Whether any try of a row has a place, so there is something to draw. */
export const hasPlace = ({ marks, below, above }: Row) =>
  marks.length + below.length + above.length > 0;

/** What a kind's count leaves out, and why. */
export const leftOut = (judged: JudgedKind, { words, count }: Pick<Figure, "words" | "count">) =>
  (
    [
      ["open", words.openCount],
      ["few", words.fewCount],
      ["unknown", words.unknownCount],
    ] as const
  ).flatMap(([outcome, say]) => {
    const many = countOf(judged, outcome);
    return many === 0 ? [] : [{ outcome, text: say(count(many)) }];
  });

/**
 * What is said of a kind beside its marks: a word in the place of a count, where nothing of it could be
 * judged, and what stands under its name. Where the word holds for all of its tries, that is only how
 * many they are.
 */
export function saidOf(judged: JudgedKind, figure: Pick<Figure, "words" | "count">) {
  const { words, count } = figure;
  const left = leftOut(judged, figure);
  if (judged.judged > 0) return { left };
  const [first, ...more] = left;
  if (!first) return { instead: words.never, left };
  const many = judged.tries.length;
  const instead = words.outcomes[first.outcome];
  if (more.length > 0) return { instead, left };
  return { instead, left: many === 1 ? [] : [{ ...first, text: words.tries(count(many)) }] };
}
