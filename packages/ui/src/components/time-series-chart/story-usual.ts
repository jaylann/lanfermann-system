/*
 * Invented: the visits a small museum's website had each day over twelve weeks, and what is usual on
 * such a day. As uneven as real ones: the usual level goes with the weekday and has decimals, nobody
 * knows it for the first two weeks, and two days nobody counted.
 */
import { Alert02Icon, News01Icon, Tag01Icon } from "@hugeicons/core-free-icons";

import type { TimeSeriesChartMarker } from "./time-series-chart";

export type UsualDay = {
  tag: string;
  /** Null: nobody counted. */
  besuche: number | null;
  /** Null: too early to say what is usual. */
  ueblich: number | null;
  /** Chance does not explain it. */
  auffaellig: boolean;
};

const DAY = 86_400_000;
const START = Date.UTC(2026, 7, 24);
const DAYS = 84;
/** The first days, which nobody can hold against anything yet. */
const NEW = 14;
/** What is usual from Monday to Sunday. */
const WEEK = [118.4, 109.2, 121.7, 127.6, 134.3, 171.8, 188.5];

export const dayAt = (index: number) => new Date(START + index * DAY).toISOString().slice(0, 10);

/** The small steps of single days: always the same ones, so a picture can be compared. */
const wobble = (at: number) => Math.sin(at * 1.7) * 0.05 + Math.sin(at * 2.9 + 1) * 0.04;

type Turn = { from: number; values: readonly number[] };

function usualDays({
  days = DAYS,
  turns,
  lost = [],
}: {
  days?: number;
  /** Days chance does not explain, by what they had. */
  turns: readonly Turn[];
  lost?: readonly number[];
}): UsualDay[] {
  return Array.from({ length: days }, (_, at): UsualDay => {
    const usual = WEEK[at % 7]! * (1 + at / 900);
    const turn = turns.find(({ from, values }) => at >= from && at < from + values.length);
    const ueblich = Number(usual.toFixed(1));
    return {
      tag: dayAt(at),
      besuche: lost.includes(at)
        ? null
        : (turn?.values[at - turn.from] ?? Math.round(usual * (1 + wobble(at)))),
      ueblich: at < NEW ? null : ueblich,
      auffaellig: turn !== undefined,
    };
  });
}

const radio: Turn = { from: 31, values: [521, 468, 402, 344, 226, 187] };
const closed: Turn = { from: 58, values: [64, 41, 38, 71] };

/** A rise, a gap and a fall. */
export const visits = usualDays({ turns: [radio, closed], lost: [46, 47] });
/** The same, and a rise that still runs. */
export const stillRising = usualDays({
  days: 45,
  turns: [{ from: 40, values: [214, 366, 431, 452, 398] }],
});
/** Nothing stood out. */
export const asEver = usualDays({ turns: [] });
/** It began with ten times the visits of any later day, which nobody can hold against anything. */
export const launch = usualDays({ turns: [{ from: 0, values: [2140, 690, 288] }, radio] });
/** A rise on the level it stands on, up to the last day somebody counted: weeks ago. */
export const passed = visits
  .slice(0, 35)
  .map((day, at) => ({ ...day, ueblich: at < radio.from ? null : day.ueblich }));

export const happened: TimeSeriesChartMarker[] = [
  {
    kind: "Presse",
    icon: News01Icon,
    label: "Beitrag im Regionalradio",
    at: dayAt(31),
    until: dayAt(36),
    value: "+1.180",
    valueTone: "success",
  },
  { kind: "Start", icon: Tag01Icon, label: "Neue Seite für Schulklassen", at: dayAt(43) },
  {
    kind: "Ausfall",
    icon: Alert02Icon,
    label: "Startseite nur über Umwege erreichbar",
    at: dayAt(58),
    until: dayAt(61),
  },
];

/** Five days one after the other on which something happened, and the holidays all of them lie in. */
export const inOneSpan: TimeSeriesChartMarker[] = [
  { at: dayAt(40), until: dayAt(56), label: "Herbstferien im ganzen Land", flag: false },
  { icon: News01Icon, label: "Führung für Familien angekündigt", at: dayAt(48) },
  { icon: Tag01Icon, label: "Eintritt für Kinder frei", at: dayAt(49) },
  { icon: News01Icon, label: "Bericht in der Lokalzeitung", at: dayAt(50) },
  { icon: Alert02Icon, label: "Anmeldung am Vormittag gestört", at: dayAt(51) },
  { icon: Tag01Icon, label: "Zweite Führung am Nachmittag", at: dayAt(52) },
  { icon: News01Icon, label: "Hinweis im Newsletter der Stadt", at: dayAt(52) },
];
