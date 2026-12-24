import {
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

import type { Messages } from "@/locale/messages";

import type { FlowShare } from "./flow";
import type { FunnelRiverStep, FunnelRiverWords } from "./funnel-river";
import { type FunnelMark, markTones } from "./funnel-steps";

// What a `FunnelRiver` that runs down and one that runs across have in common besides their water.

/** How a count is written, and the word in the place of one nobody knows (as in a `DatabaseView`). */
export const countType = "text-lg leading-7 font-medium text-fg tabular-nums";
export const unknownType = "py-1 text-base leading-5 text-fg-muted italic";

/** The look of a mark. */
export const toneOf = (mark: FunnelMark) => markTones[mark.tone ?? "warning"];

/** How long a step stays lit while the pointer crosses the ground to the next one (ms). */
const GRACE = 140;
/** How long the river pours in (ms), and how far into it the water reaches a share of its way. */
const POUR = 1100;
const pouredTo = (share: number) => Math.round(POUR * (1 - Math.sqrt(1 - share)));

/** When the `at`-th of `many` parts of the river pours in, each taking over from the one before. */
export const pourOf = (at: number, many: number) => {
  const from = pouredTo(at / many);
  return { "--pour-from": `${from}ms`, "--pour-for": `${pouredTo((at + 1) / many) - from}ms` };
};

/** The step the pointer or the keyboard's focus is on, in the figures or in the water. */
export function useLit() {
  const [lit, setLit] = useState<string | null>(null);
  const letGo = useRef(0);
  useEffect(() => () => window.clearTimeout(letGo.current), []);
  const point = (target: EventTarget | null) => {
    const step =
      target instanceof Element
        ? (target.closest("[data-step]")?.getAttribute("data-step") ?? null)
        : null;
    window.clearTimeout(letGo.current);
    if (step !== null) setLit(step);
    else letGo.current = window.setTimeout(() => setLit(null), GRACE);
  };
  return {
    lit,
    pointing: {
      onPointerOver: (event: PointerEvent) => {
        if (event.pointerType === "mouse") point(event.target);
      },
      onPointerLeave: () => point(null),
      onFocus: (event: FocusEvent) => point(event.target),
      onBlur: () => point(null),
    },
  };
}

/** What stands in the place of a step's count where it counts nobody or nobody knows it. */
export function figureOf(
  { value, unknown, figure }: FunnelRiverStep,
  ownFigure: boolean,
  word: string,
): { isUnknown: boolean; figure: ReactNode } {
  const isUnknown = value === null || (value === false && unknown === true);
  return { isUnknown, figure: ownFigure ? figure : isUnknown && word };
}

/**
 * What a step's share is of, in words, and whether they have to be seen (`isApart`): where a reader
 * would take another step for it, under a figure it is no share of, or where the first one listed
 * counts nobody.
 */
export function rateWordsOf(
  steps: readonly FunnelRiverStep[],
  index: number,
  { share, of }: FlowShare,
  rate: "previous" | "first",
  {
    words,
    rateLabels,
    charts,
  }: {
    words: FunnelRiverWords | undefined;
    rateLabels: { previous: string; first: string } | undefined;
    charts: Messages["charts"];
  },
): { isApart: boolean; rateWords: string } {
  const isApart =
    share !== null &&
    (typeof steps[index - 1]?.value !== "number" ||
      (rate === "first" && steps.slice(0, of ?? 0).some(({ value }) => value === false)));
  const rateWords =
    isApart && of !== null && (rate === "previous" || of > 0)
      ? (words?.rateOf ?? charts.rateOf)(steps[of]!.name)
      : (rateLabels?.[rate] ?? (rate === "first" ? charts.rateFirst : charts.ratePrevious));
  return { isApart, rateWords };
}

/**
 * What assistive tech hears of a step no share leads into: that there is none, for it counts nobody
 * or comes after such a step, or that nobody knows it.
 */
export function noShareOf(
  steps: readonly FunnelRiverStep[],
  index: number,
  words: FunnelRiverWords | undefined,
  charts: Messages["charts"],
): string {
  const { value, rate } = steps[index]!;
  const startsAnew = value === false || steps[index - 1]?.value === false;
  return rate === false || (rate === undefined && startsAnew)
    ? (words?.noRate ?? charts.rateNone)
    : (words?.unknownRate ?? charts.rateUnknown);
}
