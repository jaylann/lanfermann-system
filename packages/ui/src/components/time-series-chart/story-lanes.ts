/*
 * Invented: the orders of a shop for bicycle parts by the way they came in, over 47 weeks. As uneven
 * as real data is: a first week ten times the rest, one way with more than half of all, one with a
 * few a week, a title of sixty characters, and stretches nobody noted anything for.
 */
import {
  DiscountTag01Icon,
  File02Icon,
  News01Icon,
  RefreshIcon,
  Rocket01Icon,
} from "@hugeicons/core-free-icons";

import type { TimeSeriesChartStretch } from "./time-series-chart-group";

export type OrderWeek = {
  woche: string;
  /** Null: nobody counted. */
  bestellungen: number | null;
  /** Null: too early to say what is usual. */
  ueblich: number | null;
  /** Chance does not explain it. */
  auffaellig: boolean;
};

/** A way orders came in on. */
export type OrderWay = { name: string; weeks: readonly OrderWeek[] };

const WEEKS = 47;
const DAY = 86_400_000;
const START = Date.UTC(2025, 10, 3);
/** The first weeks after the start, which nobody can hold against anything yet. */
const NEW = 5;

/** A row of numbers that looks like chance and is the same every time. */
function chance(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296 - 0.5;
  };
}

type Plan = {
  name: string;
  seed: number;
  launch: readonly number[];
  /** The usual level at a few weeks; between them it runs straight. */
  usual: readonly (readonly [week: number, level: number])[];
  /** How far chance moves a week, as a share of the usual. */
  noise: number;
  bumps: readonly (readonly [from: number, extras: readonly number[]])[];
};

function levelAt(points: Plan["usual"], week: number): number {
  const next = points.findIndex(([at]) => at >= week);
  if (next <= 0) return points[0]![1];
  const [[a, low], [b, high]] = [points[next - 1]!, points[next]!];
  return low + ((week - a) / (b - a)) * (high - low);
}

function wayOf(plan: Plan, size = 1): OrderWay {
  const random = chance(plan.seed);
  const weeks = Array.from({ length: WEEKS }, (_, week): OrderWeek => {
    const level = levelAt(plan.usual, week);
    const swing = 1 + plan.noise * random() * 2;
    const bump = plan.bumps.find(([from, extras]) => week >= from && week < from + extras.length);
    const orders = plan.launch[week] ?? (bump ? level + bump[1][week - bump[0]]! : level * swing);
    return {
      woche: new Date(START + week * 7 * DAY).toISOString().slice(0, 10),
      bestellungen: Math.max(0, Math.round(orders * size)),
      ueblich: week < NEW ? null : Math.round(level * size),
      auffaellig: bump !== undefined,
    };
  });
  return { name: plan.name, weeks };
}

const plans: readonly Plan[] = [
  {
    name: "Suche",
    seed: 7,
    noise: 0.085,
    launch: [2310, 640, 236, 208],
    usual: [
      [0, 210],
      [9, 240],
      [20, 470],
      [30, 640],
      [38, 690],
      [46, 660],
    ],
    bumps: [
      [6, [46, 88, 61]],
      [11, [118, 286, 342, 204, 72]],
      [22, [96, 262, 188, 54]],
      [27, [-88, -196, -214, -152, -66]],
      [34, [74, 168, 246, 131]],
    ],
  },
  {
    name: "Partnerläden",
    seed: 31,
    noise: 0.15,
    launch: [3920, 1180, 262, 171],
    usual: [
      [0, 120],
      [12, 128],
      [28, 176],
      [46, 184],
    ],
    bumps: [
      [12, [38, 54, 31]],
      [17, [128, 264, 96]],
      [34, [36, 72, 48]],
      [42, [-28, -64, -71]],
    ],
  },
  {
    name: "Newsletter",
    seed: 53,
    noise: 0.13,
    launch: [1240, 390, 92, 64],
    usual: [
      [0, 58],
      [16, 74],
      [26, 132],
      [46, 158],
    ],
    bumps: [
      [17, [34, 58, 26]],
      [40, [42, 88, 76, 30]],
    ],
  },
  {
    name: "Empfehlungen",
    seed: 71,
    noise: 0.3,
    launch: [1410, 402, 118, 74],
    usual: [
      [0, 38],
      [10, 24],
      [24, 19],
      [46, 21],
    ],
    bumps: [
      [7, [-14, -17, -11]],
      [17, [31, 146, 42]],
      [28, [14, 33, 21]],
    ],
  },
];

const sumOf = (values: readonly (number | null)[]) =>
  values.reduce<number>((sum, value) => sum + (value ?? 0), 0);

/** All ways together. A week stands out where what its ways brought beyond their usual counts. */
export function allOf(ways: readonly OrderWay[]): OrderWay {
  const weeks = (ways[0]?.weeks ?? []).map(({ woche }, week): OrderWeek => {
    // Held against the usual of the ways that were counted, or a gap in one would look like a fall.
    const counted = ways.map((way) => way.weeks[week]!).filter((one) => one.bestellungen !== null);
    if (counted.length === 0)
      return { woche, bestellungen: null, ueblich: null, auffaellig: false };
    const bestellungen = sumOf(counted.map((one) => one.bestellungen));
    const ueblich = counted.some((one) => one.ueblich === null)
      ? null
      : sumOf(counted.map((one) => one.ueblich));
    const far = ueblich !== null && Math.abs(bestellungen - ueblich) > 0.08 * ueblich;
    return {
      woche,
      bestellungen,
      ueblich,
      auffaellig: far && counted.some((one) => one.auffaellig),
    };
  });
  return { name: "Alle Wege", weeks };
}

export const ways = plans.map((plan) => wayOf(plan));

/** The same shop in weeks nothing stood out in. */
export const quietWays = plans.map((plan) => wayOf({ ...plan, bumps: [] }));

/** Nine ways with long names, one that brought nothing and one nobody counted for a while. */
export const manyWays = [
  "Preisvergleiche und Anzeigen in Suchmaschinen",
  "Partnerläden mit eigener Werkstatt",
  "Newsletter für Stammkundinnen und Stammkunden",
  "Empfehlungen",
  "Messen",
  "Telefon",
  "Marktplätze",
  "Vereine",
  "Schulen und Verleihe",
].map((name, index): OrderWay => {
  const plan = { ...plans[index % plans.length]!, name, seed: 11 * index + 5 };
  const way = wayOf(plan, index > 3 ? 1 / (index * 2) : 1);
  return {
    name,
    weeks: way.weeks.map((week, at) => {
      if (name === "Telefon")
        return { ...week, bestellungen: 0, ueblich: at < NEW ? null : 0, auffaellig: false };
      if (name === "Marktplätze" && at > 18 && at < 25)
        return { ...week, bestellungen: null, ueblich: null, auffaellig: false };
      return week;
    }),
  };
});

export const happened: readonly TimeSeriesChartStretch[] = [
  {
    from: "2025-12-15",
    to: "2026-01-03",
    icon: Rocket01Icon,
    label: "Versand am selben Tag bis Heiligabend",
  },
  {
    from: "2026-01-21",
    to: "2026-02-20",
    icon: File02Icon,
    href: "#anleitungen",
    label: "Acht neue Anleitungen: Ketten, Ritzel und Schaltungen einstellen",
  },
  {
    from: "2026-03-04",
    to: "2026-03-19",
    icon: News01Icon,
    href: "#vereinsheft",
    label: "Bericht im Heft eines Radwandervereins",
  },
  { from: "2026-04-08", to: "2026-05-02" },
  {
    from: "2026-05-11",
    to: "2026-06-12",
    icon: DiscountTag01Icon,
    href: "#versand",
    label: "Versandkosten auf 5,90\u202f€ angehoben, Abholung bleibt kostenlos",
  },
  { from: "2026-07-01", to: "2026-07-25" },
  {
    from: "2026-08-12",
    to: "2026-09-10",
    icon: RefreshIcon,
    label: "Newsletter jetzt jede Woche statt jeden Monat",
  },
];

/** What came back, by where it was bought: more of it is bad news. */
export const returns: readonly OrderWay[] = [
  {
    name: "Onlineshop",
    seed: 19,
    noise: 0.1,
    launch: [],
    usual: [
      [0, 64],
      [24, 82],
      [46, 88],
    ] as const,
    bumps: [
      [13, [18, 39, 46, 22]],
      [31, [-16, -31, -34, -20]],
    ] as const,
  },
  {
    name: "Partnerläden",
    seed: 43,
    noise: 0.16,
    launch: [],
    usual: [
      [0, 21],
      [46, 26],
    ] as const,
    bumps: [[13, [7, 15, 11]]] as const,
  },
].map((plan) => wayOf(plan));

export const cameBack: readonly TimeSeriesChartStretch[] = [
  {
    from: "2026-02-03",
    to: "2026-02-28",
    icon: File02Icon,
    href: "#masse",
    label: "Falsche Maße in der Tabelle für Ritzel",
  },
  {
    from: "2026-06-08",
    to: "2026-07-04",
    icon: RefreshIcon,
    label: "Zeichnung mit Maßen bei jedem Ritzel",
  },
];
