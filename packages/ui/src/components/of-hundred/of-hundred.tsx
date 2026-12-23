"use client";

import type { ComponentProps, ReactNode } from "react";

import { useMasked } from "@/components/masked/mask-context";
import { MaskedGlyphs } from "@/components/masked/masked-glyphs";
import { Muted, Text } from "@/components/text/text";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { MarkKey, Picture, type PictureSize } from "./picture";
import { type MarkKind, shareOf, things } from "./share";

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
     * More than `of` is written as it is given, beside marks that are all full.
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
     * What `value` is made of, two at most. For three or more parts use a `SegmentedBar`. Left out
     * where they do not add up to `value`, where a single mark counts, which cannot be divided,
     * where there are too few, and where there are too many to draw.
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
    picture: "my-2.5",
    words: "gap-3",
  },
  lg: {
    box: "flex flex-col gap-4 @min-[26rem]:flex-row @min-[26rem]:gap-8",
    picture: "my-3.5",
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
 * the real figures under them, and the parts add up to the figure. Less than one of a hundred is
 * told as one in so many („1 von je 480“). There are always as many marks as the sentence is out
 * of; past a thousand it stands alone. None, not known, too few and not yet decided all look
 * different.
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
  const several = typeof says === "string" ? says : says.other;
  const whole = of !== null && Number.isFinite(of) ? things(of) : undefined;
  const known = whole !== undefined && value !== null && Number.isFinite(value);

  let shown: ReactNode;
  if (known && !masked) {
    const few = (tooFew === true ? words.tooFew : tooFew) || undefined;
    const share = shareOf({
      value,
      of: whole,
      parts: few === undefined ? parts?.map((part) => part.value) : undefined,
      open: open?.value,
    });
    const figure = share.under ? words.under : number(share.figure);
    const outOf = (share.rate ? words.ofEvery : words.of)(number(share.whole));
    const one = !share.under && new Intl.PluralRules(tag).select(share.figure) === "one";
    const told = one && typeof says !== "string" ? says.one : several;
    const exact = share.rate ? words.exact(number(things(value)), number(whole)) : undefined;
    const names: Record<MarkKind, string | undefined> = {
      lit: share.divided ? parts?.[0].name : undefined,
      later: parts?.[1].name,
      open: open?.name,
      rest,
    };
    // None and all are what the sentence says already, and so is the one in so many: only a part of
    // them or those who are still open have a name of their own.
    const [first, ...others] = share.runs;
    const said = others.length === 0 && !share.divided && first?.kind !== "open";
    const legend =
      share.rare || said
        ? []
        : share.runs.flatMap(({ kind, count, trace }) => {
            const name = names[kind];
            return name === undefined
              ? []
              : [{ kind, trace, count: trace ? words.lessThanOne : number(count), name }];
          });
    // As one string, which is read in one go. The parts stand right after the figure they are of,
    // and before the real one.
    const listed = legend.map(({ count, name }) => `${count} ${name}`).join(", ");
    const sentence = [
      `${figure} ${outOf} ${noun} ${told}`,
      listed && `: ${listed}`,
      exact && `${listed ? ";" : ","} ${exact}`,
    ]
      .filter(Boolean)
      .join("");
    shown = (
      <div className={share.runs.length > 0 ? layouts[size].box : undefined}>
        {share.runs.length > 0 && (
          <Picture
            runs={share.runs}
            size={size}
            few={few !== undefined}
            className={layouts[size].picture}
          />
        )}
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
            // Three columns for the whole list, so the counts end and the names begin on one line.
            <ul
              aria-hidden
              data-slot="of-hundred-legend"
              className={cn(
                "grid grid-cols-[auto_auto_minmax(0,1fr)] gap-x-2 gap-y-0.5",
                type[size].legend,
              )}
            >
              {legend.map(({ kind, trace, count, name }) => (
                <li key={kind} className="col-span-3 grid grid-cols-subgrid">
                  {/* A pixel less than the line: digits stand above its middle. */}
                  <span className="flex h-[calc(1lh-1px)] items-center">
                    <MarkKey
                      runs={share.runs}
                      kind={kind}
                      trace={trace}
                      few={few !== undefined}
                      size={size}
                    />
                  </span>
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
              {known ? (
                <>
                  <span className="sr-only">{messages.masked.hidden}</span>
                  <MaskedGlyphs />
                </>
              ) : (
                (unknown ?? words.unknown)
              )}
            </span>
          </span>
          {`${howMany} ${noun} ${several}?`}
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
      {(quiet || note) && (
        <div className="flex flex-col gap-1">
          {quiet && (
            <div aria-hidden className="contents">
              {quiet}
            </div>
          )}
          {note && (
            <div data-slot="of-hundred-note" className="text-sm text-fg-muted">
              {note}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
