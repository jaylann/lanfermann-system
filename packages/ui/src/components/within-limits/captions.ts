import { textWidth } from "@/internal/text-width";
import type { Messages } from "@/locale/messages";

import type { Writes } from "./amounts";
import { type Columns, endsOn, isRange, type Limits, type Side } from "./limits";

/**
 * What a `WithinLimits` says about the limits of a row, in words. Pure: the words and the way an
 * amount is written are handed in.
 */
export type Say = Writes &
  Pick<
    Messages["withinLimits"],
    "good" | "poor" | "over" | "under" | "above" | "below" | "upTo" | "from" | "to" | "noLimit"
  >;

/** How wide the letters of the 12px text are, in px, by kind; every other one is 6. */
const WIDTHS: readonly [RegExp, number][] = [
  [/[\s.,:;'’|/ilIj]/, 3],
  [/%/, 11],
  [/[mwMW]/, 10],
  [/[A-ZÄÖÜ€]/, 8],
  [/[dhnuü\d]/, 7],
  [/[tf°]/, 5],
  [/r/, 4],
];

/**
 * How wide a few words in `text-xs` are, in px, near enough to say whether they have room. Said
 * without measuring, so the server draws a row as the browser does.
 */
export function widthOf(text: string): number {
  let width = 0;
  for (const letter of text) width += WIDTHS.find(([letters]) => letters.test(letter))?.[1] ?? 6;
  return width;
}

/** What a letter takes more, on average, in a browser that sets letters on whole px. */
const ROUNDED = 0.12;

/**
 * The same by the kit's one table, which is a few px truer for most words: for what would change
 * from one px of the plot to the next. The rest keeps the words it was looked at with.
 */
const trueWidthOf = (text: string): number => textWidth(text, 12) + text.length * ROUNDED;

/**
 * The first form that has room for all it says (`[its words, their room]`), else the narrowest: said
 * short, an amount that isn't round is longer than its digits („12,345678 Mio.“).
 */
function firstWithRoom<Form>(
  forms: readonly Form[],
  said: (form: Form) => readonly (readonly [words: string, room: number])[],
  width: (words: string) => number = widthOf,
): Form {
  const widthIn = (form: Form) => said(form).reduce((sum, [words]) => sum + width(words), 0);
  return (
    forms.find((form) => said(form).every(([words, room]) => width(words) <= room)) ??
    forms.reduce((best, form) => (widthIn(form) < widthIn(best) ? form : best))
  );
}

/** The word before a bound: „über“, „unter“. */
const wordOf = (side: Side, say: Say) => (side === "over" ? say.above : say.below);

/**
 * An amount as a bound, the fullest wording first: „über 8 Std.“, „über 8“, and a long one „über
 * 2,4 Mio.“. The word goes last of all: a bare figure is taken for something measured.
 */
const formsOf = (say: Say): ((side: Side, amount: number) => string)[] => [
  (side, amount) => `${wordOf(side, say)} ${say.full(amount)}`,
  (side, amount) => `${wordOf(side, say)} ${say.bare(amount)}`,
  (side, amount) => `${wordOf(side, say)} ${say.short(amount)}`,
  (_, amount) => say.bare(amount),
  (_, amount) => say.short(amount),
];

/** What the words of a limit keep from the line they stand at, and from the next one. */
export const INSET = 6;
const NEXT = 4;
/** Most of the 20px between the plot and the columns beside it. */
const GAP = 14;
/** How wide the plot is on a phone of 390px, in a card: what the words of a range are chosen for. */
const PHONE = 318;
/** The least it is drawn at: words that would meet there, and not only give way, are chosen for it. */
const NARROWEST = 280;
/**
 * The widths of a narrow plot, in px, from each of which on its words may be longer. Up to the next
 * one a row says what has room at this one, so no word begins before the tick it belongs to.
 */
export const STEPS = [240, 260, 280, 300, PHONE, 330, 342, 354, 372] as const;

export type Caption = {
  /** The line it stands at, as a share of the plot. */
  share: number;
  /** Whether it ends at that line, as what is left of good does. */
  isBefore: boolean;
  /** Whether the line is a tick of its own, where fair turns to poor, and not the band's edge. */
  hasTick: boolean;
  /** What all past it is, in a row that has nothing between good and poor: „schlecht“. */
  verdict?: string;
  /** The bound itself: „über 8 Std.“; null where this side has none. */
  words: string | null;
};

/** A bound and the room it has, in px, before it is known how full all of a row's are said. */
type Bound = Omit<Caption, "words"> & { side: Side; amount: number | undefined; room: number };

/**
 * What stands under the plot of a row: in each column beside good the bound it begins at, „über
 * 8 Std.“ under „mittel“. Said as a bound, so nobody takes it for something measured. Where one of
 * them has no room, all of the row are said shorter.
 */
export function captionsOf(limits: Limits, columns: Columns, say: Say): Caption[] {
  const { sided, hasFair, poorTo, goodFrom, goodTo, fairTo, least } = columns;

  const boundsOn = (side: Side): Bound[] => {
    const isBefore = sided && side === "under";
    const [inner, outer, edge] = isBefore ? [goodFrom, poorTo, 0] : [goodTo, fairTo, 1];
    const [goodEnd, fairEnd] = endsOn(limits, side);
    const bound = (amount: number, from: number, to: number, hasTick: boolean): Bound => ({
      share: from,
      isBefore,
      hasTick,
      side,
      amount,
      // What stands at the end of the plot may run on into the gap after it.
      room: Math.abs(to - from) * least - INSET + (to === edge ? GAP : -NEXT),
    });
    if (goodEnd === undefined) {
      return [{ share: inner, isBefore, hasTick: false, side, amount: undefined, room: Infinity }];
    }
    if (fairEnd !== undefined) {
      return [bound(goodEnd, inner, outer, false), bound(fairEnd, outer, edge, true)];
    }
    const only = bound(goodEnd, inner, edge, false);
    if (!hasFair) return [only];
    // Poor at once, under the head of a stretch this row doesn't have: it says so.
    const verdict = sided ? say[side] : say.poor;
    return [{ ...only, verdict, room: only.room - widthOf(`${verdict} `) }];
  };

  const bounds = sided
    ? [...boundsOn("under"), ...boundsOn("over")]
    : boundsOn(limits.good.to === undefined ? "under" : "over");
  const form = firstWithRoom(formsOf(say), (write) =>
    bounds.flatMap(({ side, amount, room }) =>
      amount === undefined ? [] : [[write(side, amount), room] as const],
    ),
  );
  return bounds.map(({ side, amount, room: _room, ...caption }) => ({
    ...caption,
    words: amount === undefined ? null : form(side, amount),
  }));
}

/** Where good is, in words: „gut bis 8 Std.“, „gut ab 94 %“, „gut 19 bis 23 °C“. */
function goodPhrase(
  { good: { from, to } }: Limits,
  say: Say,
  write = say.full,
  first = say.bare,
): string {
  if (from !== undefined && to !== undefined) {
    return `${say.good} ${first(from)} ${say.to} ${write(to)}`;
  }
  return to !== undefined
    ? `${say.good} ${say.upTo} ${write(to)}`
    : `${say.good} ${say.from} ${write(from!)}`;
}

/** The most an amount takes under a name, in px, which on a small phone has little more. */
const UNDER_NAME = 60;

/**
 * The same under the name of a row, a long amount said short. It may break, but never inside an
 * amount or after „gut“, which alone under a name would be a verdict.
 */
export function goodUnderName(limits: Limits, say: Say): string {
  const { from, to } = limits.good;
  const amounts = [from, to].filter((amount) => amount !== undefined);
  const forms = [
    { last: say.full, first: say.bare },
    { last: say.short, first: say.short },
    { last: say.bare, first: say.bare },
  ];
  const { last, first } = firstWithRoom(
    forms,
    (form) => amounts.map((amount) => [form.last(amount), UNDER_NAME]),
    trueWidthOf,
  );
  const whole = (write: Say["full"]) => (amount: number) => write(amount).replaceAll(" ", "\u00a0");
  return goodPhrase(limits, say, whole(last), whole(first)).replace(
    `${say.good} `,
    `${say.good}\u00a0`,
  );
}

/** Where poor begins, in words: „schlecht über 16 Std.“; null where it begins where good ends. */
function poorPhrase(limits: Limits, side: Side, sided: boolean, say: Say): string | null {
  const [, end] = endsOn(limits, side);
  if (end === undefined) return null;
  return `${sided ? say[side] : say.poor} ${wordOf(side, say)} ${say.full(end)}`;
}

/** What the estimate of a width may be off by, which nobody sees. */
const SLACK = 1.5;

/** From this width on the bound at a tick of a range also has its verdict: „zu warm über 26“. */
const WITH_VERDICT = 300;

/** What a row says under its plot on a phone. */
export type NarrowPhrases = {
  /** Where good is, and the line of the band it begins or ends at, or the middle it stands under. */
  good: { words: string; share: number; align: "start" | "middle" | "end" };
  /** Where poor begins, from a tick to the end of the plot; null in a list of ranges. */
  poor: string | null;
  /** What stands at the band's other end: poor at once, or in a list of ranges no limit there. */
  beside: { share: number; isBefore: boolean; words: string } | null;
  /** In a list of ranges the bound at each of its ticks, for poor on two sides. */
  outer: readonly { share: number; verdict?: string; words: string }[];
};

/**
 * The limits of a row on a plot `width` px wide, in the first form that has the room: first the
 * units go, then long amounts are said short, then a tick keeps its bound alone.
 */
export function narrowPhrases(
  limits: Limits,
  columns: Columns,
  say: Say,
  width: number = PHONE,
): NarrowPhrases {
  const { sided, hasFair, poorTo, goodFrom, goodTo, fairTo } = columns;
  const isOpenAbove = limits.good.to === undefined;

  if (!sided) {
    const side = isOpenAbove ? "under" : "over";
    const [goodEnd, fairEnd] = endsOn(limits, side);
    // The rows around it have a stretch after the band that is fair; this one says it has none.
    const isPoorAtOnce = hasFair && fairEnd === undefined;
    // Beside the band there is always as much room as there is at a tick on the widest plot.
    const poorRoom = (onPlot: number) =>
      (1 - fairTo) * (isPoorAtOnce ? STEPS.at(-1)! : onPlot) + SLACK;
    const goodRoom = (goodTo - goodFrom) * Math.min(width, PHONE);
    const poor = (write: Say["full"], verdict = `${say.poor} `) =>
      `${verdict}${wordOf(side, say)} ${write((fairEnd ?? goodEnd)!)}`;
    const full = goodPhrase(limits, say);
    // What a wide phone says in full keeps its unit here at good: only the words that lack the
    // room are shorter.
    const keepsUnit =
      trueWidthOf(full) <= goodRoom &&
      (!hasFair || trueWidthOf(poor(say.full)) <= poorRoom(STEPS.at(-1)!));
    const good = (write: Say["full"]) => (keepsUnit ? full : goodPhrase(limits, say, write));
    const said = firstWithRoom(
      [
        { good: full, poor: poor(say.full) },
        { good: good(say.bare), poor: poor(say.bare) },
        { good: good(say.short), poor: poor(say.short) },
        // „55,555555 Mio.“ is no shorter than its digits.
        ...[say.short, say.bare]
          .map((write) => ({ good: good(write), poor: poor(write, "") }))
          .sort((a, b) => trueWidthOf(a.poor) - trueWidthOf(b.poor)),
      ],
      (form) => [
        [form.good, goodRoom],
        ...(hasFair ? [[form.poor, poorRoom(width)] as const] : []),
      ],
      trueWidthOf,
    );
    return {
      good: { words: said.good, share: goodTo, align: "end" },
      poor: fairEnd === undefined ? null : said.poor,
      beside: isPoorAtOnce ? { share: goodTo, isBefore: false, words: said.poor } : null,
      outer: [],
    };
  }

  const band = (goodTo - goodFrom) * PHONE;
  const outside = (1 - fairTo) * PHONE;
  const isBetween = isRange(limits);
  // A range stands under the middle of its band and may reach past it, up to what is at the ticks.
  const goodRoom = isBetween ? (fairTo - poorTo) * PHONE - (hasFair ? outside : 0) : band;
  const phrases = [
    goodPhrase(limits, say),
    // Short before bare: what it leaves is the room of the words at the ticks.
    goodPhrase(limits, say, say.short, say.short),
    goodPhrase(limits, say, say.bare),
  ];
  const good = firstWithRoom(phrases, (phrase) => [[phrase, goodRoom]]);

  // What is said at a tick is centred there, between the plot's end and what good says.
  const roomIn = (width: number) => {
    const inside = isBetween
      ? (0.5 - poorTo) * width - widthOf(good) / 2
      : (goodFrom - poorTo) * width;
    return 2 * Math.min(poorTo * width, inside - NEXT);
  };
  const ends = (["under", "over"] as const).flatMap((side) => {
    const [, limit] = endsOn(limits, side);
    return limit === undefined ? [] : [{ side, limit }];
  });
  // A tick has no room for a unit.
  const write = firstWithRoom(formsOf(say).slice(1), (form) =>
    ends.map(({ side, limit }) => [form(side, limit), roomIn(NARROWEST)]),
  );
  const hasVerdict =
    width >= WITH_VERDICT &&
    ends.every(
      ({ side, limit }) => widthOf(`${say[side]} ${write(side, limit)}`) <= roomIn(WITH_VERDICT),
    );
  // Long ones would touch what good says: „1,6 Mio.“ and „gut 1,9 Mio. bis 2,6 Mio.“ on the
  // smallest phone, what a function writes, which nobody can shorten, on others too.
  const hasOuter =
    !isBetween ||
    ends.every(
      ({ side, limit }) =>
        (trueWidthOf(write(side, limit)) + trueWidthOf(good)) / 2 + SLACK <= (0.5 - poorTo) * width,
    );
  const isRoomBeside =
    !isBetween && width >= NARROWEST && widthOf(good) <= (goodTo - goodFrom) * NARROWEST;
  return {
    good: isBetween
      ? { words: good, share: 0.5, align: "middle" }
      : {
          words: good,
          share: isOpenAbove ? goodFrom : goodTo,
          align: isOpenAbove ? "start" : "end",
        },
    poor: null,
    beside: isRoomBeside
      ? { share: isOpenAbove ? goodTo : goodFrom, isBefore: !isOpenAbove, words: say.noLimit }
      : null,
    outer: (hasOuter ? ends : []).map(({ side, limit }) => ({
      share: side === "under" ? poorTo : fairTo,
      verdict: hasVerdict ? say[side] : undefined,
      words: write(side, limit),
    })),
  };
}

/** All limits of a row in one sentence, for whoever hears the list. */
export const limitsSentence = (limits: Limits, sided: boolean, say: Say): string =>
  [
    goodPhrase(limits, say),
    poorPhrase(limits, "under", sided, say),
    poorPhrase(limits, "over", sided, say),
  ]
    .filter((phrase) => phrase !== null)
    .join(", ");
