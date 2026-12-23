"use client";

import type { ReactNode } from "react";

import { numberFormatter } from "@/lib/format";
import { useLocale } from "@/locale/locale";

import { decimalsOf, type RankSize, type Standing } from "./rank-layout";

/*
 * The words of a `Rank` in the language of the nearest `LocaleProvider`. Client leaves, so the
 * drawing itself stays server-safe. Internal.
 */

type Said = Omit<Standing, "reach"> & { format?: Intl.NumberFormatOptions };

function useWords(format?: Intl.NumberFormatOptions) {
  const { tag, messages } = useLocale();
  const own = numberFormatter(tag, { maximumFractionDigits: decimalsOf(format), ...format });
  const whole = numberFormatter(tag, { maximumFractionDigits: 0 });
  return {
    words: messages.rank,
    place: (value: number) => own.format(value),
    count: (value: number) => whole.format(value),
  };
}

/**
 * The place as it is written: „6,4“, „hinter Platz 10“, short „> 10“, or „unbekannt“. At `md` the
 * number has its word („Platz 6,4“): `lg` numbers its places, a table names its column.
 */
export function RankFigure({ of, place: at, format, size }: Said & { size: RankSize }): ReactNode {
  const { words, place, count } = useWords(format);
  if (at === null) return words.unknown;
  if (at === "beyond") return size === "sm" ? `>\u00a0${count(of)}` : words.beyond(count(of));
  if (size !== "md") return place(at);
  return (
    <>
      <span className="text-sm font-normal text-fg-muted">{words.word}</span> {place(at)}
    </>
  );
}

/** What assistive tech hears of the place: „Platz 6,4 von 10“, and past the end „Platz 27“ alone. */
export function RankLabel({ of, place: at, isPast, format }: Said): string {
  const { words, place, count } = useWords(format);
  if (at === null) return words.placeUnknown;
  if (at === "beyond") return words.beyond(count(of));
  return isPast ? `${words.word} ${place(at)}` : words.place(place(at), count(of));
}

/** What is within reach: „Platz 3 erreichbar“, „Platz 1 bis 4 erreichbar“. */
export function RankReachWords({ best, last }: { best: number; last: number }): string {
  const { words, count } = useWords();
  return words.reach(count(best), last === best ? undefined : count(last));
}
