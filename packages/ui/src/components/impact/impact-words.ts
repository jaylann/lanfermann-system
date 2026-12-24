import type { TimeInterval } from "@/internal/chart/time";
import type { Messages } from "@/locale/messages";
import { ownWords } from "@/locale/own-words";

import type { ImpactResult } from "./impact";

/** Every word an `ImpactStairs` and an `ImpactFan` say on their own. */
export type AllImpactWords = {
  /**
   * The answer over the drawing, where no `summary` is given: how many of all events moved the figure,
   * how often it moved with nothing noted for it, and how many steps are `uncounted`.
   */
  answer: (moved: number, events: number, unnoted: number, uncounted: number) => string;
  /** Under the sum of all of it: „zusammen mehr als üblich“. With a capital, before it in a list. */
  together: (way: "more" | "less" | "even") => string;
  /** The same where nothing may say which way it went (`maskSign`): „Summe“. */
  sum: string;
  /** At the line all of it is held against: „wie üblich“. Short, as it stands beside the stair. */
  usual: string;
  /**
   * Between the count of the steps that have no words in the stair and what they came to: „13 weitere
   * Stufen mit zusammen +840 €“. `alone` where no step has any, so that there are no others.
   */
  steps: (count: number, alone: boolean) => string;
  /** After the count of what moved nothing: beside what did („andere“), and where nothing did. */
  others: (count: number) => string;
  events: (count: number) => string;
  /** What came of so many of them: „24 im Rahmen des Zufalls“. */
  chance: (count: number) => string;
  shared: (count: number) => string;
  measuring: (count: number) => string;
  unknown: (count: number) => string;
  /** What came of one of them, after its name. */
  one: Record<Exclude<ImpactResult, "moved">, string>;
  /** In the place of a name, where nobody noted what it was. */
  nothingNoted: string;
  /** Before an amount that is still growing: „bisher“. */
  soFar: string;
  /** Over those without a kind, in a list by kinds. */
  noKind: string;
  /** After the count of the lines that share a place in the fan: „weitere, bis +272 €“. */
  more: (most?: string) => string;
  /** The start all lines of the fan share, a while after it, and in how long one brought its amount. */
  start: string;
  after: Record<TimeInterval, (count: number) => string>;
  within: Record<TimeInterval, (count: number) => string>;
  /** How the keyboard is explained after the figure's name. */
  hint: string;
};

type Nested = "one" | "after" | "within";

/** The words of an `ImpactStairs` or an `ImpactFan` a caller has its own for (`words`): any of them. */
export type ImpactWords = Partial<Omit<AllImpactWords, Nested>> & {
  [Name in Nested]?: Partial<AllImpactWords[Name]>;
};

/** The words of the page's language, with the caller's own in their place. */
export function impactWords(
  { impact, charts, timeline }: Messages,
  { one, after, within, ...own }: ImpactWords = {},
): AllImpactWords {
  const { nothingNoted, soFar } = charts;
  return {
    ...ownWords({ ...impact, nothingNoted, soFar }, own),
    one: ownWords({ chance: timeline.chance, ...impact.one }, one),
    after: ownWords(impact.after, after),
    within: ownWords(impact.within, within),
  };
}
