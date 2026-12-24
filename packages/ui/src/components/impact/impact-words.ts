import type { TimeInterval } from "@/internal/chart/time";
import type { Messages } from "@/locale/messages";

import type { ImpactResult } from "./impact";

/** The words an `ImpactStairs` and an `ImpactFan` say on their own (`words`). */
export type ImpactWords = {
  /**
   * The answer over the drawing, where no `summary` is given: how many of all events moved the figure,
   * and how often it moved with nothing noted for it.
   */
  answer: (moved: number, events: number, unnoted: number) => string;
  /** Under the sum of all of it: „zusammen mehr als üblich“. With a capital, before it in a list. */
  together: (way: "more" | "less" | "even") => string;
  /** The same where nothing may say which way it went (`maskSign`): „Summe“. */
  sum: string;
  /** At the line all of it is held against: „wie üblich“. Short, as it stands beside the stair. */
  usual: string;
  /**
   * Between the count of the steps that have no words in the stair and what they came to: „13 weitere
   * Stufen mit zusammen +840 €“.
   */
  steps: (count: number) => string;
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

/** Some of them, in the caller's words. */
export type OwnImpactWords = Partial<Omit<ImpactWords, Nested>> & {
  [Name in Nested]?: Partial<ImpactWords[Name]>;
};

/** The words of the page's language, with the caller's own in their place. */
export function impactWords(
  { impact, charts, timeline }: Messages,
  own: OwnImpactWords = {},
): ImpactWords {
  return {
    ...impact,
    nothingNoted: charts.nothingNoted,
    soFar: charts.soFar,
    ...own,
    one: { chance: timeline.chance, ...impact.one, ...own.one },
    after: { ...impact.after, ...own.after },
    within: { ...impact.within, ...own.within },
  };
}
