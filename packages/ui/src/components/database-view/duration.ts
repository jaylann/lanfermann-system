/**
 * A length of time as someone types it into a field: what the field opens with, and what is typed
 * read back into seconds. No hooks and no client code.
 */

import { formatDuration, formatNumber } from "@/lib/format";

const unitSeconds: Record<string, number> = {
  ms: 0.001,
  s: 1,
  sec: 1,
  sek: 1,
  m: 60,
  min: 60,
  h: 3600,
  hr: 3600,
  std: 3600,
  d: 86_400,
  t: 86_400,
  tg: 86_400,
};

/**
 * What the field of a length of time opens with, as `formatDuration` writes it. Where the column
 * fixes its decimals (`exact`), one under a minute has every digit instead, as any other number's
 * field has: the column's own „0,9 s“ or „< 0,1 s“ is rounded, and nothing to type on from.
 */
export function durationField(seconds: number, locale: string, exact: boolean): string {
  const text =
    exact && seconds >= 0 && seconds < 60
      ? `${formatNumber(seconds, { locale, maximumFractionDigits: 10 })} s`
      : formatDuration(seconds, { locale });
  return text.replaceAll("\u00a0", " ");
}

/** A number as it is typed in either language: „2,4“ and „2.4“ are the same. */
function amountOf(text: string): number {
  return Number(text.replace(",", "."));
}

/**
 * What a typed length of time comes to in seconds, or `null` where it cannot be read. It takes
 * what `durationField` writes („1 h 5 min“, „2,4 s“, „850 ms“), a clock („12:34“ is twelve
 * minutes and 34 seconds, „1:02:03“ an hour more), the units' German and English short forms
 * („Std.“, „Sek.“, „hr“), and a bare number, which counts in `bare` (the seconds one of the
 * property's own unit holds: 1, or 0.001 for milliseconds). Nothing below zero.
 */
export function readDuration(text: string, bare = 1): number | null {
  const typed = text.trim().toLowerCase();
  if (typed === "") return null;
  if (/^\d+(?:[.,]\d+)?$/.test(typed)) return amountOf(typed) * bare;
  const clock = /^(?:(\d+):)?(\d{1,2}):(\d{2})$/.exec(typed);
  if (clock) {
    const [, hours = "0", minutes = "0", seconds = "0"] = clock;
    return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
  }
  const part = /(\d+(?:[.,]\d+)?)[\s\p{Zs}]*([a-z]+)\.?/gu;
  let total = 0;
  let read = "";
  for (const [whole, amount = "", unit = ""] of typed.matchAll(part)) {
    const seconds = unitSeconds[unit];
    if (seconds === undefined) return null;
    total += amountOf(amount) * seconds;
    read += whole;
  }
  // Every character but the space between the parts has to belong to one of them.
  if (read === "" || read.length !== typed.replace(/[\s\p{Zs}]+(?=\d)/gu, "").length) return null;
  return total;
}
