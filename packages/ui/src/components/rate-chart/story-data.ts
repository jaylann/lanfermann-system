import { Megaphone01Icon, News01Icon, Rocket01Icon, Tag01Icon } from "@hugeicons/core-free-icons";

import type { ChartMarker } from "@/internal/chart/markers";

import type { RateStretch } from "./rate-reading";

/** The stories' numbers: a small coffee roastery with an order page. All of it is made up. */

const DAY = 86_400_000;
const iso = (time: number) => new Date(time).toISOString().slice(0, 10);

type Counts = readonly [part: number | null, whole: number | null];

/** Stretches of `days` from `start` on, each with what was counted. */
const course = (start: string, days: number, counts: readonly Counts[]): RateStretch[] =>
  counts.map(([part, whole], index) => {
    const from = Date.parse(`${start}T00:00:00Z`) + index * days * DAY;
    return { from: iso(from), to: iso(from + (days - 1) * DAY), part, whole };
  });

/** `rate` percent of `whole`, in whole orders. */
const orders = (whole: number, rate: number): Counts => [Math.round((whole * rate) / 100), whole];

/** Four weeks at a time: visits uneven from stretch to stretch, a few orders each. */
export const shop = course("2026-01-19", 28, [
  orders(640, 8.1),
  orders(212, 13.2),
  orders(388, 9.9),
  orders(905, 10.6),
  orders(861, 9.4),
  orders(1240, 5.6),
  orders(730, 8.3),
  orders(704, 8),
  orders(1180, 6.2),
  orders(655, 7.3),
  orders(590, 5.9),
  orders(498, 7.5),
]);

/** The same with many visits: chance has little room, and most stretches differ. */
export const busy = course("2026-01-19", 28, [
  orders(5210, 12.6),
  orders(1840, 19.4),
  orders(2960, 16.1),
  orders(4870, 17.2),
  orders(4390, 14.8),
  orders(6650, 10.1),
  orders(5480, 12.9),
  orders(4720, 12.4),
  orders(6310, 10.8),
  orders(4900, 10.4),
  orders(4180, 9.7),
  orders(4560, 11.3),
]);

const calmVisits = [410, 230, 365, 520, 480, 610, 395, 450, 575, 430, 380, 340];

/** Nothing happened that chance doesn't explain. */
export const calm = course(
  "2026-01-19",
  28,
  [7.4, 9.1, 6.8, 8.3, 8.8, 7.1, 7.9, 9.4, 7.7, 8.1, 6.9, 8.6].map((rate, index) =>
    orders(calmVisits[index]!, rate),
  ),
);

/** Nought, not known, too few to say, and the last stretch still being counted. */
export const holes = course("2026-01-19", 28, [
  orders(640, 8.1),
  [null, null],
  [null, null],
  orders(905, 10.6),
  [2, 9],
  orders(1240, 5.6),
  orders(730, 8.3),
  [0, 164],
  orders(1180, 8.2),
  orders(655, 7.3),
  orders(590, 5.4),
  orders(131, 9.2),
]);

/** So few visits that no stretch says anything. */
export const sparse = course("2026-08-31", 14, [
  [1, 14],
  [0, 9],
  [2, 21],
  [1, 11],
  [0, 17],
  [1, 12],
]);

/** Shares of a tenth of a percent: cancelled orders among very many. */
export const tiny = course(
  "2026-01-19",
  28,
  [0.11, 0.09, 0.31, 0.12, 0.1, 0.08, 0.02, 0.09, 0.11, 0.1, 0.12, 0.09].map((rate, index) =>
    orders(38_000 + ((index * 5310) % 14_000), rate),
  ),
);

/** Two years of weeks, one of them with ten times the visits. */
export const weeks = course(
  "2025-01-06",
  7,
  Array.from({ length: 103 }, (_, index) => {
    const wave = Math.sin(index * 1.7) * 1.1 + Math.sin(index * 0.61) * 0.9;
    const level = index < 40 ? 8.6 : index < 70 ? 11.6 : 7.4;
    return index === 58
      ? orders(2900, level + wave - 5)
      : orders(180 + ((index * 97) % 230), Math.max(0.5, level + wave));
  }),
);

/** Whole months, which need no `to`: cancellations among the orders. */
export const months: RateStretch[] = [
  [41, 1310],
  [38, 1204],
  [44, 1390],
  [72, 1400],
  [47, 1366],
  [40, 1295],
  [22, 1341],
  [39, 1188],
].map(([part, whole], index) => ({
  from: `2026-${String(index + 4).padStart(2, "0")}-01`,
  part: part!,
  whole: whole!,
}));

/** Parcels that came back, week by week, and those of the one week before a new box. */
export const parcels = course("2026-09-07", 7, [
  [31, 236],
  [27, 214],
  [24, 251],
  [33, 228],
  [25, 243],
  [14, 209],
  [26, 262],
  [16, 247],
]);
export const parcelsBefore = { part: 39, whole: 262 };

/** Repairs of a bicycle rental, month by month: some wheels come in twice, so there may be more of them. */
export const repairs: RateStretch[] = [
  [129, 118],
  [121, 126],
  [146, 131],
  [139, 134],
  [234, 140],
  [198, 143],
  [181, 144],
  [150, 139],
  [109, 137],
  [94, 128],
].map(([part, whole], index) => ({
  from: `2026-${String(index + 3).padStart(2, "0")}-01`,
  part: part!,
  whole: whole!,
}));

const press = { kind: "Presse", icon: News01Icon };
const price = { kind: "Preis", icon: Tag01Icon };
const start = { kind: "Start", icon: Rocket01Icon };
const campaign = { kind: "Kampagne", icon: Megaphone01Icon };

export const events: ChartMarker[] = [
  {
    at: "2026-01-27",
    label: "Bericht in der Stadtzeitung über die neue Rösterei am Hafen",
    short: "Stadtzeitung",
    ...press,
  },
  { at: "2026-01-29", label: "Interview im Lokalradio", ...press },
  { at: "2026-02-03", label: "Nachdruck in zwei Wochenblättern", ...press },
  {
    at: "2026-02-18",
    label: "Probierpaket mit drei Sorten im Newsletter",
    short: "Probierpaket",
    ...campaign,
  },
  { at: "2026-03-24", label: "Versand ab 35 € frei", short: "Versand frei", ...price },
  { at: "2026-06-11", label: "Preis je Kilo um 2 € erhöht", short: "Preis erhöht", ...price },
  { at: "2026-06-15", label: "Test in einem Verbrauchermagazin", ...press },
  { at: "2026-09-08", label: "Neuer Bestellweg in zwei Schritten", short: "Bestellweg", ...start },
  { at: "2026-09-21", label: "Abo startet", ...start },
  { at: "2026-11-24", label: "Bericht über Geschenke aus der Region", ...press },
];

/** The same, told apart: what the shop did itself counts, what others wrote is there for the record. */
export const weighed: ChartMarker[] = events.map((event) => ({
  ...event,
  minor: event.kind === "Presse",
}));
