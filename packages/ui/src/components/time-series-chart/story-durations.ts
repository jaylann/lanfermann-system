/*
 * Invented: how long the book search of a small library takes to answer, how long callers wait on its
 * phone, and how long that phone is in use a week, by what the calls are about.
 */
import { Calendar03Icon, News01Icon } from "@hugeicons/core-free-icons";

import { type ChartFormatFunction } from "@/internal/chart/format";
import { formatDuration } from "@/lib/format";

import { make } from "./story-way";
import type { TimeSeriesChartStretch } from "./time-series-chart-group";

/** Seconds with two decimals, and beside a line of the axis with as many as it needs. */
export const exact: ChartFormatFunction = (seconds, { locale, decimals = 2 }) =>
  formatDuration(seconds, { locale, decimals });

/** Of a value in minutes, so that a line of the axis stands at round ones. */
export const minutes: ChartFormatFunction = (amount, options) =>
  formatDuration(amount * 60, options);

const DAY = 86_400_000;
const dayFrom = (start: string, days: number) =>
  new Date(Date.parse(start) + days * DAY).toISOString().slice(0, 10);

/** The small steps of single days, between -1 and 1: always the same, so a picture can be compared. */
const wobble = (at: number) => Math.sin(at * 1.7) * 0.6 + Math.sin(at * 2.9 + 1) * 0.4;

export type Span = { tag: string; dauer: number };
const spans = (length: number, secondsAt: (at: number) => number, digits = 0) =>
  Array.from({ length }, (_, at): Span => ({
    tag: dayFrom("2026-11-02", at),
    dauer: Number(secondsAt(at).toFixed(digits)),
  }));

/** Seconds to the first hit. */
export const answers = spans(28, (at) => 2.9 - at * 0.035 + wobble(at) * 0.32, 2);
/** The same, before the search had an index: ten times as long. */
export const slowAnswers = spans(28, (at) => 24.6 - at * 0.12 + wobble(at) * 3.1, 1);
/** Seconds a caller waits. */
export const waits = spans(28, (at) => 118 + wobble(at) * 46 - Math.max(0, at - 16) * 4);
/** By how many seconds that is more or less than in the week before. */
export const changes = spans(28, (at) => wobble(at) * 38 - Math.max(0, at - 14) * 1.5 + 9);

/** On its way to a minute. */
export const waiting = make({
  label: "Wartezeit am Telefon, Mittel der letzten 30 Tage",
  start: "2026-08-20",
  past: 92,
  ahead: 60,
  knots: [
    [0, 205],
    [30, 188],
    [60, 146],
    [91, 134],
  ],
  middle: [
    [30, 112],
    [60, 98],
  ],
  low: [
    [30, 96],
    [60, 72],
  ],
  high: [
    [30, 131],
    [60, 127],
  ],
  target: 60,
  rough: 6,
});

export type CallWeek = {
  woche: string;
  /** Minutes on the phone. */
  telefon: number;
  ueblich: number;
  auffaellig: boolean;
};
export type CallTopic = { name: string; weeks: readonly CallWeek[] };

const WEEKS = 24;
const topic = (
  name: string,
  usual: number,
  turn: number,
  bumps: Readonly<Record<number, number>>,
): CallTopic => ({
  name,
  weeks: Array.from({ length: WEEKS }, (_, week) => {
    const ueblich = Math.round(usual * (1 + week / 200));
    const extra = bumps[week];
    return {
      woche: dayFrom("2026-06-15", week * 7),
      telefon: ueblich + (extra ?? Math.round(wobble(week + turn) * usual * 0.12)),
      ueblich,
      auffaellig: extra !== undefined,
    };
  }),
});

export const topics: readonly CallTopic[] = [
  topic("Ausleihe verlängern", 26, 3, { 7: 12, 8: 23, 9: 14, 19: -9, 20: -13, 21: -11 }),
  topic("Bücher vorbestellen", 14, 11, { 8: 8, 9: 9 }),
  // One week with more than an hour, for which the axis of its lane gives way.
  topic("Öffnungszeiten", 6, 19, { 19: 9, 20: 95, 21: 14 }),
];

/** All of them together, week by week. */
export const everyCall: readonly CallWeek[] = topics[0]!.weeks.map(({ woche }, week) => {
  const of = topics.map(({ weeks }) => weeks[week]!);
  const sum = (key: "telefon" | "ueblich") => of.reduce((all, each) => all + each[key], 0);
  const [telefon, ueblich] = [sum("telefon"), sum("ueblich")];
  return { woche, telefon, ueblich, auffaellig: Math.abs(telefon - ueblich) > ueblich / 5 };
});

export const callStretches: TimeSeriesChartStretch[] = [
  { from: "2026-08-03", to: "2026-08-23", label: "Rückgabe nach den Ferien", icon: Calendar03Icon },
  { from: "2026-10-26", to: "2026-11-15", label: "Neue Öffnungszeiten", icon: News01Icon },
];
