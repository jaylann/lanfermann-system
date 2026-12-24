"use client";

import {
  createContext,
  type CSSProperties,
  type Dispatch,
  type FocusEvent,
  Fragment,
  type PointerEvent,
  type ReactNode,
  type SetStateAction,
  useContext,
  useEffect,
  useState,
} from "react";

import { MaskedValue } from "@/components/masked/masked-glyphs";
import { fixed } from "@/internal/chart/fixed";
import { tabular, textWidth } from "@/internal/text-width";
import { cn } from "@/lib/cn";
import type { Messages } from "@/locale/messages";

import { amountOf, BAR, endWith, type Gap, isAbout, type Step, sumOf } from "./gap";
import { css, px, stretch } from "./shapes";
import { type Look, tiered, variants } from "./tiers";

/** The font sizes its words stand in, in px: `text-xs`, `text-sm` and, the figure of a line, `text-lg`. */
export const TYPE = { xs: 12, sm: 13.5, lg: 20 } as const;

/** The words a `Shortfall` says on its own (`words`). */
export type ShortfallWords = Messages["shortfall"];

/** What a `Shortfall` can leave out, as something beside it says it already (`omit`). */
export type ShortfallPart = "goal" | "missing" | "rest" | "end";

/**
 * What is read: a piece or a chip by its key, and the steps it stands for. `by` is the element that reads
 * it, where several stand for the same place, each at a width of its own.
 */
type Reading = { key: string; steps: readonly Step[]; by?: object };

const ReadingContext = createContext<Reading | null>(null);
const OnReadContext = createContext<Dispatch<SetStateAction<Reading | null>>>(() => {});

/**
 * Holds what is read, apart from the rest: as the pointer passes a step, only the paint of its piece and
 * band and the words that speak of it are drawn again, and no layout is worked out anew.
 */
export function Readable({ children }: { children: ReactNode }) {
  const [read, onRead] = useState<Reading | null>(null);
  return (
    <OnReadContext value={onRead}>
      <ReadingContext value={read}>{children}</ReadingContext>
    </OnReadContext>
  );
}

/**
 * The piece or chip the pointer or the keyboard is on, with the steps it stands for as they are now:
 * new data may have changed or taken them while it stands there.
 */
export function useReading({ steps }: Pick<View, "steps">): Reading | null {
  const read = useContext(ReadingContext);
  if (!read) return null;
  const now = steps.filter(({ key }) => read.steps.some((step) => step.key === key));
  return now.length > 0 ? { key: read.key, steps: now } : null;
}

/**
 * Ends the reading of a piece or chip that goes: the browser then says nothing about leaving it. With `by`
 * only what that element has read, as others stand for the same place at other widths.
 */
export function useReadToTheEnd({ key, by }: Pick<Reading, "key" | "by">) {
  const onRead = useContext(OnReadContext);
  useEffect(
    () => () =>
      onRead((read) => (read?.key === key && (by === undefined || read.by === by) ? null : read)),
    [key, by, onRead],
  );
}

/** Reads a piece or chip while the mouse is over it; a finger that lands on something picks it. */
export function useReadsOver({ key, steps, by }: Reading) {
  const onRead = useContext(OnReadContext);
  return {
    onPointerEnter: (event: PointerEvent) => {
      if (event.pointerType === "mouse") onRead({ key, steps, by });
    },
    onPointerLeave: () => onRead(null),
  };
}

/** Which steps these are, for `variants`. */
export const idOf = (steps: readonly Step[]) => JSON.stringify(steps.map(({ key }) => key));

/**
 * Laid into a piece or band that stands for others of the steps at other widths: the one of the width
 * there is says which. The pointer enters it after the part it lies in, so this is what counts.
 */
export function ReadsWithin({ at }: { at: readonly (Reading | undefined)[] }) {
  const found = variants(at, ({ steps }) => idOf(steps));
  if (found.length < 2) return null;
  return found.map(({ key, item, at: where }) => (
    <ReadsOver key={key} read={item} at={where.map((read) => read && {})} />
  ));
}

function ReadsOver({ read, at }: { read: Reading; at: readonly (Look | undefined)[] }) {
  return (
    <span className="absolute inset-0 shortfall-tiered" {...tiered(at)} {...useReadsOver(read)} />
  );
}

/** The same while the keyboard is on it: a finger leaves the focus on what it pressed, and has gone. */
export function useReadsFocus({ key, steps, by }: Reading) {
  const onRead = useContext(OnReadContext);
  return {
    onFocus: ({ currentTarget }: FocusEvent<HTMLElement>) => {
      if (currentTarget.matches(":focus-visible")) onRead({ key, steps, by });
    },
    onBlur: () => onRead(null),
  };
}

/** What every drawing of a `Shortfall` reads. */
export type View = {
  gap: Gap;
  steps: readonly Step[];
  picked: ReadonlySet<string>;
  toggle: (key: string) => void;
  words: ShortfallWords;
  /** The figure and the words that go with it. */
  said: Said;
  says: (part: ShortfallPart) => boolean;
  /** An amount as it is written, and as assistive tech hears it in a name. */
  write: (value: number) => string;
  masked: { hidden: string; unit: { before: string; after: string } } | undefined;
  /** Names one after the other, as the language does it. */
  names: Intl.ListFormat;
  /** Whether it has stood for a frame: what comes in from then on fades in at its place. */
  live: boolean;
};

type Written = Pick<View, "gap" | "words" | "write" | "masked">;

/** Whether an amount is a single place in a ranking, which German says in the singular; not of a hidden one. */
const isOnePlace = ({ gap, write, masked }: Written, value: number) =>
  gap.ranks && !masked && write(value) === write(1);

/**
 * What stands after how far two places in a ranking lie apart („4,5 Plätze“), or after such a distance
 * that follows an „of“ („von 4,5 Plätzen“): a number alone would be read as a place. Nothing after
 * amounts, whose format says what they are.
 */
const countedIn = (view: Written, value: number, { of = false } = {}) => {
  if (!view.gap.ranks) return "";
  const { places, ofPlaces } = view.words;
  return `\u00a0${(of ? ofPlaces : places)(isOnePlace(view, value) ? 1 : 2)}`;
};

/** A distance as it is written: what a step brings, what is missing; `of` after that word. */
export const writeFar = (view: Written, value: number, at?: { of?: boolean }) =>
  view.write(value) + countedIn(view, value, at);

/** An amount, or glyphs in its place; `far` for a distance and not a level, `"of"` after that word. */
export function Amount({
  view,
  value,
  far = false,
}: {
  view: Written;
  value: number;
  far?: boolean | "of";
}) {
  const { masked, write } = view;
  const after = far ? countedIn(view, value, { of: far === "of" }) : "";
  if (!masked) return write(value) + after;
  return (
    <>
      <span className="sr-only">{masked.hidden}</span>
      <MaskedValue unit={{ ...masked.unit, after: masked.unit.after + after }} count={3} />
    </>
  );
}

/**
 * What stands before what steps bring together: „bis“, or „etwa“ where one of them is an estimate, so
 * that their sum is no limit either. Nothing before nought.
 */
export const boundOf = ({ words }: Pick<View, "words">, steps: readonly Step[]): string =>
  sumOf(steps) > 0 ? `${isAbout(steps) ? words.about : words.upTo} ` : "";

/** What steps bring together: „bis 148 €“, or that nobody knows. */
export const brought = (view: View, steps: readonly Step[]): string =>
  steps.every(({ value }) => value === null)
    ? view.words.unknown
    : boundOf(view, steps) + writeFar(view, sumOf(steps));

/** The same for a name that is only heard. */
export const spoken = (view: View, steps: readonly Step[]): string =>
  view.masked && steps.some(({ value }) => value !== null)
    ? view.masked.hidden
    : brought(view, steps);

/** The same as it is seen. */
export function Brings({ view, steps }: { view: View; steps: readonly Step[] }) {
  if (steps.every(({ value }) => value === null)) return <i>{view.words.unknown}</i>;
  return (
    <span className="whitespace-nowrap">
      {boundOf(view, steps)}
      <Amount view={view} value={sumOf(steps)} far />
    </span>
  );
}

export const pickedOf = ({ steps, picked }: Pick<View, "steps" | "picked">) =>
  steps.filter(({ key }) => picked.has(key));

/** „3 weitere“, or „3 weitere Schritte“. */
export const moreOf = ({ words }: View, count: number, full = false) =>
  `${count} ${count === 1 ? words.moreOne : words.more}${full ? ` ${count === 1 ? words.step : words.steps}` : ""}`;

/** The names of steps in one sentence, the first `most` of them and how many there are besides. */
export function namesOf(view: View, steps: readonly Step[], most: number): ReactNode {
  // One more than fits takes the place that would only say so.
  const shown = steps.length === most + 1 && most > 1 ? steps : steps.slice(0, most);
  const more = steps.length - shown.length;
  const names = [...shown.map(({ name }) => name), ...(more > 0 ? [moreOf(view, more)] : [])];
  let place = 0;
  return view.names.formatToParts(names).map(({ type, value }, index) => {
    const lang = type === "element" ? shown[place++]?.lang : undefined;
    return lang === undefined ? (
      <Fragment key={index}>{value}</Fragment>
    ) : (
      <span key={index} lang={lang}>
        {value}
      </span>
    );
  });
}

/**
 * What the texts speak of: what is picked, or the steps of a chip that is only looked at and of which
 * none is picked (`own`). A chip that is lit already leaves the words as they are.
 */
export function useSpoken(view: View): { steps: readonly Step[]; own: boolean } {
  const read = useReading(view);
  const own = read !== null && !read.steps.some(({ key }) => view.picked.has(key));
  return { steps: own ? read.steps : pickedOf(view), own };
}

/** The figure of a `Shortfall` and the words that go with it, by how steps and gap compare. */
export type Said = {
  figure: ReactNode;
  /** The figure as a text, to leave it its room. */
  text: string;
  /** Under the figure; `brief` in a narrow column. */
  under: string;
  brief: string;
  /** Before the figure in a line, in full, where the line is short and where it is shorter, and after it. */
  before: string;
  short: string;
  least: string;
  behind: string;
  /** The words that lead to the goal's amount, where the goal has no name of its own. */
  goal: string | undefined;
};

export function sayRest(view: Omit<View, "said">): Said {
  const { gap, steps, words } = view;
  const plain = (text: string, behind: string, goal: string): Said => ({
    figure: text,
    text,
    under: behind,
    brief: behind,
    before: "",
    short: "",
    least: "",
    behind,
    goal,
  });
  if (gap.state === "reached")
    return plain(words.reached, words.reachedBy, `${words.reachedBy}, ${words.goal}`);
  if (gap.state === "exact") {
    // From an estimate nothing is exact.
    const to = isAbout(steps) ? words.roughly(words.enoughFor) : words.enoughFor;
    return plain(words.enough, to, `${to} ${words.of}`);
  }
  const amount = (bound = ""): Pick<Said, "figure" | "text"> => ({
    figure: (
      <>
        {bound}
        <Amount view={view} value={gap.rest} far />
      </>
    ),
    text: bound + writeFar(view, gap.rest),
  });
  if (gap.state === "over")
    return {
      ...plain("", words.above, `${words.aboveGoal} ${words.of}`),
      ...amount(boundOf(view, steps)),
    };
  const known = gap.total > 0 && steps.some(({ value }) => value === null);
  const said =
    gap.total <= 0
      ? words.missing
      : known
        ? words.missingKnown
        : steps.length === 1
          ? words.missingOne
          : words.missingAll;
  const fit = (text: string) => {
    // It is at least so much only where every step brings at most what it says.
    const told = isAbout(steps) ? words.roughly(text) : text;
    return isOnePlace(view, gap.rest) ? words.onePlace(told) : told;
  };
  return {
    under: fit(said.under),
    brief: fit(said.brief),
    before: fit(said.before),
    short: fit(said.short),
    least: fit(said.least),
    // Those words name no least, as nobody knows what the others bring: so it stands at the figure.
    ...amount(known && isAbout(steps) ? `${words.about} ` : ""),
    behind: "",
    goal: undefined,
  };
}

/** What the line of a lying part says: the figure with its words, and all that is missing. */
export type RestLine = {
  /** Whether all that is missing is said after it. */
  missing: boolean;
  /** What begins a second line, where one does not hold it all. */
  split?: "figure" | "missing";
  /** About how wide it is. */
  wide: number;
};

/** Whether there is an amount to say besides what stays missing: all that is missing to the goal. */
export const saysMissing = ({ gap, says }: View) =>
  gap.state === "open" && gap.total > 0 && says("missing");

/** About how wide the figure is in a line or in a slim column. */
export const figureWidth = ({ text }: Said) => textWidth(tabular(text), TYPE.lg);

/** About how wide „4.020 € bis zum Ziel“ is, with `of` as it stands after that word. */
export const missingWidth = (view: View, at?: { of?: boolean }) =>
  textWidth(`${writeFar(view, view.gap.missing, at)} ${view.words.toGoal}`, TYPE.sm);

/**
 * That line, for so much room; with `all`, what is missing in all is said as well. Its words are never
 * shortened: where they are too long they break, before what is missing in all or before the figure.
 */
export function restLine(view: View, room: number, all: boolean): RestLine | undefined {
  const { said } = view;
  const missing = all && saysMissing(view);
  if (!view.says("rest")) return missing ? { missing, wide: missingWidth(view) } : undefined;
  const words = said.before ? textWidth(said.before, TYPE.sm) + 6 : 0;
  const figure = figureWidth(said) + (said.behind ? 6 + textWidth(said.behind, TYPE.sm) : 0);
  const tail = missing
    ? 6 + textWidth(`${view.words.of} `, TYPE.sm) + missingWidth(view, { of: true })
    : 0;
  const wide = words + figure + tail;
  if (wide <= room) return { missing, wide };
  if (words + figure > room && words > 0) return { missing, split: "figure", wide: words };
  return missing ? { missing, split: "missing", wide: words + figure } : { missing, wide };
}

/**
 * That line: the figure is in the text colour, all else is quiet. `split` says where it may break; it
 * does so only where it has no room, since the widths it is reckoned with are a little generous.
 */
export function RestText({
  view,
  line: { missing, split },
  before = view.said.before,
}: {
  view: View;
  line: Pick<RestLine, "missing" | "split">;
  /** The words before the figure, where they are not the full ones. */
  before?: string;
}) {
  const { words, says, said } = view;
  const line = "flex flex-wrap items-baseline justify-end gap-x-1.5";
  const figure = says("rest") && (
    <>
      <span
        data-slot="shortfall-figure"
        className="text-lg leading-6 font-medium tracking-tight whitespace-nowrap text-fg tabular-nums"
      >
        {said.figure}
      </span>
      {said.behind}
    </>
  );
  const all = missing && <Missing view={view} of={says("rest") ? words.of : undefined} />;
  const text = says("rest") && before && <span>{before}</span>;
  return (
    <div className={cn(line, "text-end text-fg-muted")}>
      {split === "figure" && text}
      <div className={line}>
        {split !== "figure" && text}
        {figure}
        {split !== "missing" && all}
      </div>
      {split === "missing" && all}
    </div>
  );
}

/** All that is missing, with the goal it is missing to: „4.020 € bis zum Ziel“. */
export function Missing({ view, of }: { view: View; of?: string }) {
  return (
    <span className="whitespace-nowrap">
      {of && `${of} `}
      <Amount view={view} value={view.gap.missing} far={of ? "of" : true} /> {view.words.toGoal}
    </span>
  );
}

/** The figure, as large as what the part is about, and under it its words. */
export function Figure({
  view,
  narrow,
  children,
}: {
  view: View;
  narrow: boolean;
  /** The words. */
  children: ReactNode;
}) {
  // A digit keeps room at its left, which would set the figure in from its words.
  const { gap, said } = view;
  const digits = gap.state === "open" && said.text === writeFar(view, gap.rest);
  return (
    <>
      <div
        data-slot="shortfall-figure"
        className={cn(
          "leading-tight font-medium tracking-tight whitespace-nowrap text-fg tabular-nums",
          narrow ? ["text-lg", digits && "-ms-px"] : ["text-xl", digits && "-ms-0.5"],
        )}
      >
        {said.figure}
      </div>
      <div className={cn("text-balance text-fg-muted", narrow ? "text-xs" : "text-sm")}>
        {children}
      </div>
    </>
  );
}

/** What a slim column needs for the figure and the goal's name, beside its bar. */
export const slimWidth = ({ gap, said, words, write }: View) =>
  BAR.up + 12 + Math.max(figureWidth(said), textWidth(`${words.goal} ${write(gap.to)}`, TYPE.xs));

/** The goal by its name: „Ziel 8.400 €“. */
export const GoalName = ({ view }: { view: View }) => (
  <>
    {view.words.goal} <Amount view={view} value={view.gap.to} />
  </>
);

/** What is cut out of a box by an outline, moving to a new one. */
export const moves =
  "transition-[clip-path,background-color,opacity] spring-settle motion-reduce:transition-[background-color,opacity]";

/**
 * What stands at a place on the scale and has to follow it to another one when the data changes: at
 * the pace of the outlines (`clip-path`), and of the goal's line in a chart beside it.
 */
export const travels =
  "transition-[translate,opacity] spring-settle motion-reduce:transition-[opacity]";

/**
 * The entrance of what new data brings, while the others move to make place: it fades in where it will
 * stand. What was there from the start stands still, also where a new width shows it for the first
 * time, so this is asked when the element comes in and not by its place in the page. `tiers` says at
 * which widths a lying part has it (`tiered`): new data brings it to a width by changing these.
 */
export function useEntrance({ live }: View, tiers?: string): string | undefined {
  const [first] = useState({ live, tiers });
  return first.live || first.tiers !== tiers ? "starting:opacity-0" : undefined;
}

/** A `translate` that puts the middle of a line of text at a level, in px from the top. */
export const middleAt = (y: number) => `0px calc(${fixed(y)}px - 50%)`;

/** The same for the name of a level, whose digits stand a hair over the middle of their line. */
export const levelAt = (y: number) => middleAt(y + 1);

/** The strong mark at the goal, the one line of the part in the text colour: on its level, standing. */
export function GoalMark({ y, width }: { y: number; width: number }) {
  return (
    <span
      aria-hidden
      data-slot="shortfall-goal"
      className={cn(
        "absolute top-0 -left-[3px] h-0.5 bg-fg forced-colors:bg-[CanvasText]",
        // There the pieces it may stand on are nearly as dark as it is.
        "forced-colors:outline forced-colors:outline-[Canvas]",
        travels,
      )}
      // Centred on its level, as the line of a chart beside it is.
      style={{ translate: `0px ${css(px(y - 1))}`, width }}
    />
  );
}

/** The same, lying: cut out of a box as long as the bar, as its pieces are, so it moves with them. */
export function LyingGoalMark({
  at,
  className,
}: {
  /** The share of the bar the goal is at. */
  at: number;
  /** How high it is. */
  className: string;
}) {
  // The box begins the mark's width before the bar, where it stands if nothing is missing.
  const edge = 2 * (1 - at);
  const cut = (more: number) =>
    stretch({ share: at, px: edge - 2 - more }, { share: at, px: edge + more }, "along");
  const box = cn("absolute right-0 -left-0.5", moves, className);
  return (
    <>
      {/* There the pieces it may stand on are nearly as dark as it is. */}
      <span
        aria-hidden
        className={cn(box, "hidden forced-colors:block forced-colors:bg-[Canvas]")}
        style={{ clipPath: cut(1) }}
      />
      <span
        aria-hidden
        data-slot="shortfall-goal"
        className={cn(box, "bg-fg forced-colors:bg-[CanvasText]")}
        style={{ clipPath: cut(0) }}
      />
    </>
  );
}

/** Where it ends without a step, and where with what is picked, or with what is looked at. */
export function Ends({
  view,
  className,
  style,
}: {
  view: View;
  className?: string;
  style?: CSSProperties;
}) {
  const { gap, steps, words, says } = view;
  const { steps: spoken, own } = useSpoken(view);
  const lift = sumOf(spoken);
  const one = spoken.length === 1;
  const unknown = spoken.some(({ value }) => value === null);
  const chosen = one ? words.withOne : words.withMany;
  const looked = one ? words.withThis : words.withThese;
  return (
    <div data-slot="shortfall-ends" className={cn("tabular-nums", className)} style={style}>
      {says("end") && (
        <div className="text-fg-muted">
          <Amount view={view} value={gap.from} />
          {steps.length > 0 && ` ${words.without}`}
        </div>
      )}
      {lift > 0 && (
        <div className="text-fg-muted">
          <span className="text-fg">
            <Amount view={view} value={endWith(gap, lift)} />
          </span>{" "}
          {unknown ? words.withKnown : own ? looked : chosen}
        </div>
      )}
    </div>
  );
}

/** The paint of what is picked, on the bar and before its name. */
export const litPaint = "bg-accent forced-colors:bg-[Highlight]";

/** The paint of what is not: `rest`, or darker while it is looked at. */
export const quietPaint = (read: boolean, rest: string) =>
  cn(read ? "bg-fg-muted" : rest, "forced-colors:bg-[GrayText]");

/** Whether steps bring anything that is drawn, so there is a stretch a key can stand for. */
export const isDrawn = (steps: readonly Step[]) => steps.some((step) => amountOf(step) > 0);
