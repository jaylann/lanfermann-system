/**
 * Invented figures for the way to a target: what a small pottery studio took in, each day over the 30
 * days up to it, and where that goes. As uneven as real ones: a peak that once stood over the target,
 * a rise that is gone within days, a next step of a fiftieth of what is missing.
 */

import { slopesOf } from "@/internal/chart/path";

export type WayDay = {
  tag: string;
  /** Measured, up to today. */
  summe: number | null;
  /** The same days a year before. */
  vorjahr?: number;
  /** The level without the rise that will pass, on the days it stands. */
  ohne?: number;
  /** Ahead: where it goes if nothing changes, between which two levels, and with the next step. */
  weiter?: number;
  tief?: number;
  hoch?: number;
  mitSchritt?: number;
};

export type WaySample = {
  label: string;
  format: Intl.NumberFormatOptions;
  days: WayDay[];
  target: number;
};

const DAY = 86_400_000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

type Knots = readonly (readonly [day: number, value: number])[];

/** The kit's own monotone curve through knots, read day by day: no corners, nothing overshot. */
function through(knots: Knots, at: number): number {
  const next = knots.findIndex(([day]) => day >= at);
  if (next === -1) return knots.at(-1)![1];
  if (next === 0) return knots[0]![1];
  const slopes = slopesOf(knots.map(([x, y]) => ({ x, y })));
  const [[a, from], [b, to]] = [knots[next - 1]!, knots[next]!];
  const [width, t] = [b - a, (at - a) / (b - a)];
  const [t2, t3] = [t * t, t * t * t];
  return (
    (2 * t3 - 3 * t2 + 1) * from +
    (t3 - 2 * t2 + t) * width * slopes[next - 1]! +
    (3 * t2 - 2 * t3) * to +
    (t3 - t2) * width * slopes[next]!
  );
}

/** The small steps of single days: always the same ones, so a picture can be compared. */
const wobble = (at: number) =>
  Math.sin(at * 1.7) * 0.5 + Math.sin(at * 0.61 + 2) * 0.8 + Math.sin(at * 2.9 + 1) * 0.35;

type Made = {
  start: string;
  past: number;
  ahead: number;
  knots: Knots;
  /** From this day on a rise stands on the level the knots give. */
  rise?: { from: number; extra: Knots };
  /** Knots by days after today. */
  middle?: Knots;
  low?: Knots;
  high?: Knots;
  step?: Knots;
  /** The year before, the days ahead included. */
  before?: Knots;
  target: number;
  rough?: number;
  label?: string;
  format?: Intl.NumberFormatOptions;
  /** Days nobody measured. */
  lost?: readonly [number, number];
};

const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

function make({
  rough = 60,
  label = "Einnahmen der letzten 30 Tage",
  format = euro,
  ...of
}: Made): WaySample {
  const start = Date.parse(`${of.start}T00:00:00Z`);
  const last = of.past - 1;
  const days = Array.from({ length: of.past }, (_, at): WayDay => {
    // The last day stands exactly on its knot, so the words and the line say the same.
    const calm = at > last - 4 ? (last - at) / 4 : 1;
    const level = Math.round(through(of.knots, at) + wobble(at) * rough * calm);
    const extra = of.rise && at >= of.rise.from ? through(of.rise.extra, at - of.rise.from) : 0;
    const lost = of.lost && at >= of.lost[0] && at <= of.lost[1];
    return {
      tag: iso(start + at * DAY),
      summe: lost ? null : level + Math.round(extra),
      ...(of.rise && at >= of.rise.from - 1 ? { ohne: level } : {}),
    };
  });
  const now = days[last]!.summe ?? 0;
  for (let after = 1; after <= of.ahead; after++) {
    const at = (knots: Knots | undefined) =>
      knots && Math.round(through([[0, now], ...knots], after));
    days.push({
      tag: iso(start + (last + after) * DAY),
      summe: null,
      weiter: at(of.middle),
      tief: at(of.low),
      hoch: at(of.high),
      mitSchritt: at(of.step),
    });
  }
  const before = of.before;
  if (before)
    days.forEach((day, at) => {
      day.vorjahr = Math.round(through(before, at) + wobble(at + 40) * rough);
    });
  return { label, format, days, target: of.target };
}

/** Falling since autumn, on a rise that will pass, with the target far off. */
export const pottery = make({
  start: "2026-06-01",
  past: 171,
  ahead: 133,
  knots: [
    [0, 6900],
    [18, 6760],
    [34, 7180],
    [48, 7050],
    [66, 7780],
    [82, 8560],
    [90, 8600],
    [97, 8010],
    [108, 7420],
    [121, 6480],
    [133, 5540],
    [144, 5120],
    [150, 4870],
    [157, 4560],
    [163, 4730],
    [170, 4760],
  ],
  rise: {
    from: 151,
    extra: [
      [0, 180],
      [2, 760],
      [6, 1010],
      [12, 1220],
      [19, 1170],
    ],
  },
  middle: [
    [9, 5880],
    [15, 5120],
    [22, 4560],
    [31, 4390],
    [48, 4380],
    [133, 4380],
  ],
  low: [
    [9, 5760],
    [15, 4920],
    [22, 4410],
    [31, 4262],
    [48, 4250],
    [133, 4250],
  ],
  high: [
    [9, 6040],
    [15, 5760],
    [22, 5480],
    [31, 5362],
    [48, 5350],
    [133, 5350],
  ],
  // A course that starts in January, with a second one in March.
  step: [
    [9, 5880],
    [15, 5120],
    [22, 4560],
    [31, 4390],
    [44, 4400],
    [58, 5630],
    [92, 5710],
    [104, 6900],
    [133, 6980],
  ],
  before: [
    [0, 5200],
    [60, 5900],
    [120, 5480],
    [180, 6610],
    [205, 7240],
    [240, 5020],
    [303, 5360],
  ],
  target: 8400,
});

/** Close to it, and closer by the end. */
export const almost = make({
  start: "2026-06-01",
  past: 171,
  ahead: 133,
  knots: [
    [0, 3120],
    [30, 3380],
    [60, 3310],
    [95, 4020],
    [130, 4480],
    [170, 4960],
  ],
  middle: [
    [30, 5240],
    [60, 5420],
    [133, 5480],
  ],
  low: [
    [30, 5010],
    [60, 5060],
    [133, 5080],
  ],
  high: [
    [30, 5430],
    [60, 5760],
    [133, 5900],
  ],
  target: 6000,
});

/** It gets past the target on the way, and may still fall short. */
export const past = make({
  start: "2026-06-01",
  past: 171,
  ahead: 133,
  knots: [
    [0, 3920],
    [40, 4260],
    [80, 4540],
    [120, 5030],
    [170, 5410],
  ],
  middle: [
    [30, 5800],
    [70, 6320],
    [133, 6700],
  ],
  low: [
    [30, 5520],
    [70, 5740],
    [133, 5890],
  ],
  high: [
    [30, 6040],
    [70, 6900],
    [133, 7420],
  ],
  target: 6000,
});

/** It is there already, and stays whatever happens. */
export const there = make({
  start: "2026-06-01",
  past: 171,
  ahead: 133,
  knots: [
    [0, 4380],
    [50, 4910],
    [110, 5520],
    [160, 5960],
    [170, 6120],
  ],
  middle: [
    [40, 6240],
    [133, 6280],
  ],
  low: [
    [40, 6050],
    [133, 6010],
  ],
  high: [
    [40, 6420],
    [133, 6590],
  ],
  target: 6000,
});

/** Eighteen days, three of them not measured: too little to say where it goes. */
export const young = make({
  start: "2026-11-01",
  past: 18,
  ahead: 133,
  knots: [
    [0, 5200],
    [9, 5480],
    [17, 5930],
  ],
  target: 8400,
  lost: [6, 8],
});

/** A target to stay under: the waste a small café has taken away, in a unit that is no money. */
export const waste = make({
  label: "Restabfall der letzten 30 Tage",
  start: "2026-06-01",
  past: 171,
  ahead: 133,
  format: { style: "unit", unit: "kilogram", maximumFractionDigits: 0 },
  knots: [
    [0, 640],
    [50, 410],
    [100, 460],
    [135, 1080],
    [170, 1890],
  ],
  middle: [
    [40, 2640],
    [80, 2790],
    [133, 2420],
  ],
  low: [
    [40, 2290],
    [80, 2330],
    [133, 1950],
  ],
  high: [
    [40, 2950],
    [80, 3240],
    [133, 2860],
  ],
  target: 1800,
  rough: 26,
});

/** The members of a club by month, two years of them, and the year ahead. */
export const members = Array.from({ length: 36 }, (_, at) => {
  const monat = `${2025 + Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}`;
  const level = through(
    [
      [0, 212],
      [5, 224],
      [11, 219],
      [17, 251],
      [23, 268],
    ],
    at,
  );
  const known = at < 24;
  const after = at - 23;
  return {
    monat,
    mitglieder: known ? Math.round(level + wobble(at) * 3) : null,
    weiter: known ? undefined : 268 + after * 2.4,
    tief: known ? undefined : 268 + after * 0.4,
    hoch: known ? undefined : 268 + after * 4.6,
  };
});
