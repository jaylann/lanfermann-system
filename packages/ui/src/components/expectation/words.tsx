import { memo, type ReactNode } from "react";

import { forcedBox, forcedChance, forcedFill, forcedStroke } from "@/internal/chart/forced-colors";
import { dotted } from "@/internal/chart/usual-marks";
import { cn } from "@/lib/cn";

import { type Look, spoken, widthOf, Written } from "./look";
import type { Moment } from "./plot";
import { pinPlaces, type PinSentence, reachOf, shownIn } from "./room";

// The words of an `Expectation` around its plot: over the marked day, in the row of dates, with their
// marks under a narrow plot, and in the table nobody sees.

/** Stands for a date in a sentence that is told around it. */
export const DAY = "\uE001";

/** The marked day in words: its date stands over its pin, and the sentence around it as far as it has room. */
export function PinWords({
  look,
  moment,
  nowDay,
}: {
  look: Look;
  moment: Moment;
  nowDay: number | null;
}) {
  const { reading, words, day, change } = look;
  const { stage, size, now } = reading;
  const expected = change(size);
  const ahead = nowDay === null ? 0 : moment.n - nowDay;
  const isPast = stage === "done" || (now !== null && moment.n <= now.n);
  const options =
    stage === "planned"
      ? // The answer over it says the rest.
        [words.onDay(DAY, moment.n)]
      : moment.standing !== "within"
        ? [words.since(DAY), words.sinceTurned(DAY)]
        : isPast
          ? [
              words.told(expected, DAY),
              words.toldEarly(expected, DAY),
              words.toldLate(expected, DAY),
              words.toldBare(expected, DAY),
              words.toldBareEarly(expected, DAY),
            ]
          : [
              ...(ahead > 0 ? [words.tellsIn(expected, DAY, ahead)] : []),
              words.tells(expected, DAY),
              words.tellsEarly(expected, DAY),
              words.tellsLate(expected, DAY),
              words.tellsBare(expected, DAY),
              words.tellsBareEarly(expected, DAY),
            ];
  const sentences = [...options, DAY].map((text): PinSentence => {
    const [before = "", after = ""] = text.split(DAY);
    const date = day(moment.n);
    return {
      ...{ before, day: date, after },
      widths: [widthOf(look, before), widthOf(look, date), widthOf(look, after)],
    };
  });
  const { x } = moment.at;
  const isLate = x > 0.5;
  return pinPlaces(x, sentences).map(({ sentence, shown }) => {
    const before = <Written look={look}>{sentence.before}</Written>;
    const after = <Written look={look}>{sentence.after}</Written>;
    const pin = `${x * 100}cqw`;
    return (
      <div key={`${sentence.before}${sentence.after}`} className={shownIn(shown)}>
        <p
          // As wide to the one side of the date as to the other, whatever stands there: so half of it is
          // the middle of the date, which goes over its pin or as near to it as the words leave it.
          className={cn(
            "absolute bottom-0 grid w-max grid-cols-[1fr_auto_1fr] leading-5 whitespace-pre",
            isLate ? "right-0" : "left-0",
          )}
          style={{
            translate: isLate
              ? `min(0px, max(${pin}, ${reachOf(sentence, "before")}rem) - 100cqw + 50%)`
              : `max(0px, min(${pin}, 100cqw - ${reachOf(sentence, "after")}rem) - 50%)`,
          }}
        >
          {!isLate && <span>{before}</span>}
          <span className="relative col-start-2">
            {isLate && <span className="absolute right-full">{before}</span>}
            <span className="font-medium text-fg">{sentence.day}</span>
            {!isLate && <span className="absolute left-full">{after}</span>}
          </span>
          {isLate && <span>{after}</span>}
        </p>
      </div>
    );
  });
}

/** Words centred on a place across their container, and moved along at its ends so that they stay in it. */
export const Along = ({
  x,
  className,
  children,
}: {
  x: number;
  className?: string;
  children: ReactNode;
}) => (
  <span
    className={cn("absolute left-0", className)}
    style={{ translate: `clamp(0px, ${x * 100}cqw - 50%, 100cqw - 100%)` }}
  >
    {children}
  </span>
);

/** What stands at the last day, by what it is said of. */
export type End = "expected" | "before" | "chance" | "change";

/** The mark a word of the last day has where it stands under the plot and not at its line. */
export function EndMark({
  of,
  ink,
  isDone,
}: {
  of: End;
  ink: string | undefined;
  isDone: boolean;
}) {
  const marks: Record<End, ReactNode> = {
    expected: (
      // Aslant, as it runs in the picture, or it would look like the line of as before.
      <svg width={16} height={10} className={cn("stroke-fg-muted", forcedStroke.quiet)} aria-hidden>
        <path d="M1,9L15,1" strokeWidth={1.5} strokeLinecap="round" />
      </svg>
    ),
    before: <span className={cn("h-px w-full bg-line", forcedBox.quiet)} />,
    chance: <span className={cn("size-3 rounded-[3px] bg-chance", forcedChance)} />,
    change: (
      <svg width={16} height={10} aria-hidden style={{ color: ink }} className="text-fg">
        {isDone ? (
          <circle cx={8} cy={5} r={5} fill="currentColor" className={forcedFill.text} />
        ) : (
          <path
            d="M1,5H15"
            strokeWidth={2}
            strokeLinecap="round"
            strokeDasharray={dotted(2)}
            stroke="currentColor"
            className={forcedStroke.text}
          />
        )}
      </svg>
    ),
  };
  return marks[of];
}

/** A mark and what it stands for. */
export const Key = ({
  mark,
  className,
  children,
}: {
  mark: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <li className={className}>
    <span className="flex items-center gap-1.5 leading-5 whitespace-nowrap">
      <span aria-hidden className="flex w-4 shrink-0 items-center justify-center">
        {mark}
      </span>
      <span>{children}</span>
    </span>
  </li>
);

/** How far chance reaches to either side on one day: „±15,7 %“, or at least that. */
export function eitherWayOf({ reading, words, reach }: Look, edge: number): string {
  const said = words.eitherWay(reach(edge, true));
  return reading.isLeast ? words.atLeast(said) : said;
}

/** Every day in figures, for who cannot point at one. Kept while a day is read: a year is 1,100 cells. */
export const DayTable = memo(function DayTable({
  look,
  label,
  head,
  notYet,
}: {
  look: Look;
  label: string;
  head: string;
  notYet: string;
}) {
  const { reading, words, day, change } = look;
  return (
    <div className="sr-only">
      <table>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th scope="col">{head}</th>
            <th scope="col">{words.change}</th>
            <th scope="col">{words.byChance}</th>
          </tr>
        </thead>
        <tbody>
          {reading.days.map(({ n, change: value, edge, missing }) => (
            <tr key={n}>
              <th scope="row">{day(n)}</th>
              <td>
                {missing
                  ? words.uncounted
                  : value === null
                    ? notYet
                    : spoken(look, change(value, true))}
              </td>
              <td>
                {missing || !(reading.isKnown || reading.isLeast)
                  ? "–"
                  : spoken(look, eitherWayOf(look, edge))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
});
