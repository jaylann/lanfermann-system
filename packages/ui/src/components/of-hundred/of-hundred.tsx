"use client";

import type { ComponentProps, ReactNode } from "react";

import { useMasked } from "@/components/masked/mask-context";
import { Masked } from "@/components/masked/masked";
import { Muted, Text } from "@/components/text/text";
import { drawn } from "@/internal/drawn";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { MarkKey, Picture, type PictureSize } from "./picture";
import { hasPicture, type MarkKind, shareOf, things } from "./share";

/** One kind of the things, by its name and how many there are: „mit einem Leihrad“, 138. */
export type OfHundredPart = { name: string; value: number };

type Others =
  | { open?: undefined; rest?: string }
  | {
      /** Those of whom it is not decided yet: „noch ohne Antwort“. Drawn as dashed rings. */
      open?: OfHundredPart;
      /**
       * The name of all the others, for the legend: „abgesagt“. It reads after its count, which can
       * be „unter 1“. Without a name they have no line there, which only two kinds of mark can do
       * without: with `open` it is needed.
       */
      rest: string;
    };

export type OfHundredProps = Omit<ComponentProps<"div">, "children"> &
  Others & {
    /**
     * How many of them: the real amount in whole numbers, never a percentage. `null` where nobody
     * knows: the part then says so and asks the question instead of drawing a nought nobody counted.
     * More than `of` (more came back this month than was lent in it) is written as it is given, with
     * how many more; each mark is then one of these, and all are full.
     */
    value: number | null;
    /**
     * Out of how many. Up to a hundred, each mark is one of them; more are drawn as a hundred. `null`
     * where nobody knows. Where there are none at all, say that in the part's place.
     */
    of: number | null;
    /**
     * What is counted, as it reads after the figure: „Gästen“ for „35 von je 100 Gästen“. Give a long
     * compound a soft hyphen (`\u00AD`): not every browser knows where to divide it.
     */
    noun: string;
    /**
     * The rest of the sentence, without a full stop: „kamen mit dem Rad“. It must also read as a
     * question after „Wie viele von 860 Gästen“, for a `value` that is not known. Where the verb
     * depends on the figure the sentence begins with, both of its forms:
     * `{ one: "wurde nicht abgeholt", other: "wurden nicht abgeholt" }`.
     */
    says: string | { one: string; other: string };
    /**
     * What `value` is made of, in two parts. For three or more parts use a `SegmentedBar`. Left out
     * where they do not add up to `value`, where a single mark counts, which cannot be divided, and
     * where there are too few. Where there are too many to draw, they are told without their marks.
     */
    parts?: readonly [OfHundredPart, OfHundredPart];
    /**
     * Whether there are too few to conclude anything from. The marks are small and pale, and the
     * part says so in words; a string takes the place of its own („Zu wenige für eine Aussage“),
     * without a full stop.
     */
    tooFew?: boolean | string;
    /** In the place of the figure where nobody knows it: „Nicht bekannt“ unless given. */
    unknown?: string;
    /**
     * A quiet line at the end: where the figure comes from, until when it can change. It stays where
     * the figures are hidden, so it repeats none of them.
     */
    note?: ReactNode;
    /** `md` in a card beside others; `lg` for the one figure a view is about. */
    size?: PictureSize;
    /**
     * Whether the figures are hidden. Glyphs take their place, and the marks go, since they can be
     * counted. Left out, it follows the nearest `MaskProvider`.
     */
    masked?: boolean;
  };

/** The picture beside the words where there is room for both, over them where there is not. */
const layouts = {
  md: {
    box: "flex flex-col gap-3 @min-[18rem]:flex-row @min-[18rem]:gap-6",
    words: "gap-3",
  },
  lg: {
    box: "flex flex-col gap-4 @min-[26rem]:flex-row @min-[26rem]:gap-8",
    words: "gap-4",
  },
} as const;

/**
 * Only a word of fifteen letters and more is divided, never an ordinary one at the end of a line.
 * Safari cannot tell the two apart, so a word there breaks at a soft hyphen of the copy, or where
 * it must.
 */
const breaking =
  "break-words [hyphenate-limit-chars:15_6_5] supports-[hyphenate-limit-chars:15]:hyphens-auto";

const type = {
  md: {
    sentence: "text-base leading-6",
    figure: "text-xl leading-none",
    legend: "text-sm leading-5",
  },
  lg: {
    sentence: "text-lg leading-8",
    figure: "text-2xl leading-none",
    legend: "text-base leading-6",
  },
} as const;

/**
 * A share as people or things one can count: „35 von je 100 Gästen kamen mit dem Rad“, and beside
 * the sentence a hundred marks, ten to a row, 35 of them full.
 *
 * **In most cases a `Meter` does this better.** It is as clear for an ordinary share, a third lower,
 * and in a list of shares nothing beats it. This part is worth its room for the one figure a view
 * is about, where the reader should picture how many of a hundred it is: a very small share (one of
 * a hundred is a sliver of a `Meter`), a few real things (5 of 9 rehearsals), and people of whom
 * some have not decided yet. Not in a list, not for storage, money or time, where nothing can be
 * counted, and not for three or more parts (`SegmentedBar`).
 *
 * Give it the real amounts; the sentence is worked out from them. Up to a hundred things, each mark
 * is one of them: „5 von 9 Proben“. Of more, a hundred marks stand for all („35 von je 100“), with
 * the real figures under them, and the parts add up to the figure. None and all keep their real
 * number („620 von 620“), unless some have not decided. Less than one of a hundred is told as one
 * in so many („1 von je 480“). There are as many marks as the sentence is out of, or as the figure
 * where that is more; past a thousand the words stand alone. None, not known, too few and not yet
 * decided all look different.
 *
 * Assistive tech reads one sentence with everything in it. Read, not operated: flat, and it
 * stands still.
 */
export function OfHundred({
  value,
  of,
  noun,
  says,
  parts,
  open,
  rest,
  tooFew = false,
  unknown,
  note,
  size = "md",
  masked: maskedProp,
  className,
  ...props
}: OfHundredProps) {
  const { tag, messages } = useLocale();
  const words = messages.ofHundred;
  const masked = useMasked(maskedProp);
  const number = (amount: number) =>
    formatNumber(amount, { locale: tag, maximumFractionDigits: 0 });
  const verb = typeof says === "string" ? { one: says, other: says } : says;
  const whole = of !== null && Number.isFinite(of) ? things(of) : undefined;
  const known = whole !== undefined && value !== null && Number.isFinite(value);

  let shown: ReactNode;
  if (known && !masked) {
    const few = (tooFew === true ? words.tooFew : tooFew) || undefined;
    const share = shareOf({
      value,
      of: whole,
      parts: few === undefined && parts ? [parts[0].value, parts[1].value] : undefined,
      open: open?.value,
    });
    const figure = share.under ? words.under : number(share.figure);
    const outOf = (share.rate ? words.ofEvery : words.of)(number(share.whole));
    const single = !share.under && new Intl.PluralRules(tag).select(share.figure) === "one";
    const told = single ? verb.one : verb.other;
    const counted = things(value);
    /** Beside a rate the real figures; and that more than all of them is no mistake. */
    const exact = share.rate
      ? words.exact(number(counted), number(whole))
      : counted > whole
        ? words.moreThan(number(counted - whole), number(whole))
        : undefined;
    const isDrawn = hasPicture(share.runs);
    const names: Record<MarkKind, string | undefined> = {
      lit: share.divided ? parts?.[0].name : undefined,
      later: parts?.[1].name,
      open: open?.name,
      // None, all and the one in so many are what the sentence says already.
      rest: share.rare || share.runs.length === 1 ? undefined : rest,
    };
    const legend = share.runs.flatMap(({ kind, count, trace }) => {
      const name = names[kind];
      return name === undefined
        ? []
        : [{ kind, trace, count: trace ? words.lessThanOne : number(count), name }];
    });
    // As one string, which is read in one go. The parts stand right after the figure they are of;
    // the others are none of it, so they do not follow the colon. The real figure comes last.
    const listed = (counts: boolean) =>
      legend
        .filter(({ kind }) => (kind === "lit" || kind === "later") === counts)
        .map(({ count, name }) => `${count} ${name}`)
        .join(", ");
    const [made, others] = [listed(true), listed(false)];
    const sentence = [
      `${figure} ${outOf} ${noun} ${told}`,
      made && `: ${made}`,
      others && `; ${others}`,
      exact && `${legend.length > 0 ? ";" : ","} ${exact}`,
    ].join("");
    shown = (
      <div className={isDrawn ? layouts[size].box : undefined}>
        {isDrawn && <Picture runs={share.runs} size={size} few={few !== undefined} />}
        <Words
          size={size}
          note={note}
          quiet={
            (exact || few) && (
              <>
                {exact && <Muted data-slot="of-hundred-exact">{exact}</Muted>}
                {few && <Muted data-slot="of-hundred-few">{few}</Muted>}
              </>
            )
          }
        >
          <span className="sr-only select-none">{`${sentence}.${few ? ` ${few}.` : ""}`}</span>
          <Text
            aria-hidden
            data-slot="of-hundred-sentence"
            className={cn("text-pretty", breaking, type[size].sentence)}
          >
            <span
              className={cn(
                "me-0.5 font-medium whitespace-nowrap tabular-nums",
                type[size].figure,
                few === undefined ? "text-fg" : "text-fg-muted",
              )}
            >
              {figure}
            </span>{" "}
            <span className="whitespace-nowrap">{outOf}</span> {noun} {told}
          </Text>
          {legend.length > 0 && (
            // The same columns for the whole list, so the counts end and the names begin on one line.
            <ul
              aria-hidden
              data-slot="of-hundred-legend"
              className={cn(
                "grid gap-x-2 gap-y-0.5",
                isDrawn ? "grid-cols-[auto_auto_minmax(0,1fr)]" : "grid-cols-[auto_minmax(0,1fr)]",
                type[size].legend,
              )}
            >
              {legend.map(({ kind, trace, count, name }) => (
                <li key={kind} className="col-span-full grid grid-cols-subgrid">
                  {isDrawn && (
                    // A pixel less than the line: digits stand above its middle.
                    <span className="flex h-[calc(1lh-1px)] items-center">
                      <MarkKey
                        runs={share.runs}
                        kind={kind}
                        trace={trace}
                        few={few !== undefined}
                        size={size}
                      />
                    </span>
                  )}
                  <span className="text-end font-medium text-fg tabular-nums">{count}</span>
                  <span className={cn("min-w-0 text-fg-body", breaking)}>{name}</span>
                </li>
              ))}
            </ul>
          )}
        </Words>
      </div>
    );
  } else {
    const howMany =
      masked || whole === undefined ? words.howManyOfThem : words.howMany(number(whole));
    shown = (
      <Words size={size} note={note}>
        <Text className={cn("text-pretty", breaking, type[size].sentence)}>
          {/* A line of the same height as a sentence's first, so the two stand level in a row. */}
          <span className="block">
            <span
              data-slot="of-hundred-unknown"
              className={cn("text-fg-muted", type[size].figure, known || "italic")}
            >
              {known ? <Masked masked /> : (unknown ?? words.unknown)}
            </span>
          </span>
          {`${howMany} ${noun} ${verb.other}?`}
        </Text>
      </Words>
    );
  }

  return (
    <div
      data-slot="of-hundred"
      data-size={size}
      className={cn("@container w-full min-w-0", className)}
      {...props}
    >
      {shown}
    </div>
  );
}

/** What is read beside the picture: the sentence, and at the end the quiet lines. */
function Words({
  size,
  quiet,
  note,
  children,
}: {
  size: PictureSize;
  /** The part's own quiet lines, which are in the sentence assistive tech reads. */
  quiet?: ReactNode;
  note: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={cn("relative flex min-w-0 flex-1 flex-col", layouts[size].words)}>
      {children}
      {(quiet || drawn(note)) && (
        <div className="flex flex-col gap-1">
          {quiet && (
            <div aria-hidden className="contents">
              {quiet}
            </div>
          )}
          {drawn(note) && (
            <div data-slot="of-hundred-note" className="text-sm text-fg-muted">
              {note}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
