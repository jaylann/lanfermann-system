import type { SparklineProps, SparklineStretch } from "./sparkline";

/** One time something stood out: a window of days around it, and what the row says. Invented. */
export type Entry = {
  key: string;
  /** What was going on then; null where nothing is noted. */
  title: string | null;
  days: string;
  data: (number | null)[];
  usual: (number | null)[];
  /** The days beyond chance. */
  stretch: SparklineStretch;
  /** How many of the last days are still being counted. */
  counting?: number;
};

/** Every row shows as many days, so a narrow shape was a short one. */
export const DAYS = 21;

// A small museum's website: about sixty visits a day, fewer on Mondays, more at the weekend.
const week = [0.72, 0.9, 1, 0.98, 1.06, 1.24, 1.18];

function noise(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647 - 0.5;
  };
}

/** Ordinary days with `event` laid over them from day `from` on: each day as a multiple of its usual. */
function entry(
  seed: number,
  level: number,
  from: number,
  event: readonly (number | null)[],
  after: readonly number[] = [],
) {
  const random = noise(seed);
  const usual = Array.from({ length: DAYS }, (_, day) =>
    Math.round(level * week[(day + seed) % 7]! * (1 + day * 0.002)),
  );
  const data = usual.map((one, day) => {
    const own = event[day - from];
    if (own === null) return null;
    const tail = after[day - from - event.length] ?? 1;
    return Math.round(one * (own ?? tail + random() * 0.3));
  });
  return { usual, data, stretch: { from, to: from + event.length - 1 } };
}

export const entries: Entry[] = [
  {
    key: "ferien",
    title: "Winterferien: Führungen für Kinder, jetzt online buchbar",
    days: "17. bis 21. Dezember",
    ...entry(11, 60, 16, [1.32, 1.45, 1.38, 1.7, 1.52]),
    counting: 2,
  },
  {
    key: "turmuhr",
    title: "Fernsehbeitrag über die Restaurierung der alten Turmuhr",
    days: "28. November bis 2. Dezember",
    ...entry(5, 62, 7, [7.4, 10.3, 4.1, 2.3, 1.7], [1.3, 1.22]),
  },
  {
    key: "november",
    title: null,
    days: "6. bis 15. November",
    ...entry(23, 61, 6, [0.8, 0.86, 0.74, 0.7, 0.88, 0.79, 0.84, 0.76, 0.9, 0.8], [0.92]),
  },
  {
    key: "nacht",
    title: "Lange Nacht der Museen",
    days: "17. Oktober",
    ...entry(4, 58, 10, [4.6], [1.35]),
  },
  {
    key: "umzug",
    title: "Umzug der Website: Buchung für Gruppen nicht erreichbar",
    days: "14. bis 27. September",
    ...entry(
      8,
      64,
      4,
      [0.62, 0.41, 0.38, 0.5, 0.44, 0.35, 0.72, 0.58, 0.4, 0.33, 0.47, 0.52, 0.61, 0.7],
      [0.9],
    ),
  },
  {
    key: "august",
    title: null,
    days: "2. bis 9. August",
    ...entry(19, 57, 6, [1.6, 2.1, 1.35, 0.94, 1.2, 1.9, 2.4, 1.5]),
  },
  {
    key: "glas",
    title: "Sonderausstellung „Glas aus dem Bayerischen Wald“ eröffnet",
    days: "4. bis 15. Juli",
    ...entry(
      3,
      63,
      5,
      [1.8, 2.4, 2.2, 2.05, 2.3, 1.95, 2.1, 2.25, 1.9, 1.75, 1.8, 1.6],
      [1.4, 1.25],
    ),
  },
  {
    key: "neu",
    title: "Erste Wochen der Seite für den Museumsladen",
    days: "3. bis 23. Juni",
    ...entry(
      14,
      22,
      0,
      [
        0.3, 0.5, 0.45, 0.8, 0.9, 0.75, 1.1, 1.3, 0.9, 1.2, 1.35, 1.1, 1.5, 1.8, 1.4, 1.35, 1.7,
        1.5, 1.6, 2.1, 1.9,
      ],
    ),
    usual: Array.from({ length: DAYS }, () => null),
  },
  {
    key: "pfingsten",
    title: "Pfingstferien",
    days: "23. Mai bis 1. Juni",
    ...entry(27, 60, 5, [1.4, 1.55, 1.7, null, null, 1.8, 1.65, 1.42, 1.5, 1.38]),
  },
  {
    key: "sperrung",
    title: "Gesperrte Zufahrt, Museum und Café geschlossen",
    days: "8. bis 14. April",
    ...entry(9, 59, 7, [0.5, 0.2, 0, 0, 0.1, 0.35, 0.6], [0.88]),
  },
];

/** What a row says in figures, over the days of its stretch that were counted. */
export type Sums = {
  /** All that was counted; null where no day was. */
  counted: number | null;
  /** What is usual for the same days; null where nobody knows. */
  usual: number | null;
  /** The days of the stretch nobody counted. */
  missing: number;
};

export function sumsOf({ data, usual, stretch }: Entry): Sums {
  const sums: Sums = { counted: null, usual: null, missing: 0 };
  for (let day = stretch.from; day <= stretch.to; day++) {
    const [value, one] = [data[day], usual[day]];
    if (value == null) {
      sums.missing++;
      continue;
    }
    sums.counted = (sums.counted ?? 0) + value;
    if (one != null) sums.usual = (sums.usual ?? 0) + one;
  }
  return sums;
}

const flat = (value: number | null) => Array.from({ length: DAYS }, () => value);

/** What a list meets sooner or later. */
export const hardest: Entry[] = [
  {
    key: "zero",
    title: "Kein einziger Besuch in drei Wochen",
    days: "1. bis 21. Mai",
    data: flat(0),
    usual: flat(60),
    stretch: { from: 0, to: 20 },
  },
  {
    key: "unknown",
    title: "Zählung ausgefallen",
    days: "10. bis 30. April",
    data: flat(null),
    usual: flat(60),
    stretch: { from: 0, to: 20 },
  },
  {
    key: "alone",
    title: "Ein bekannter Tag zwischen zwei Lücken",
    days: "12. März",
    data: flat(null).map((_, day) =>
      day === 10 ? 140 : day < 6 || day > 14 ? 58 + (day % 3) * 4 : null,
    ),
    usual: flat(60),
    stretch: { from: 10, to: 10 },
  },
  {
    key: "same",
    title: "Genau wie üblich, trotzdem genannt",
    days: "3. bis 9. März",
    data: flat(60),
    usual: flat(60),
    stretch: { from: 5, to: 11 },
  },
  {
    key: "new",
    title: "Vorher gab es nichts: üblich war null",
    days: "8. bis 21. Februar",
    data: flat(0).map((_, day) => (day > 6 ? 20 + day * 3 : 0)),
    usual: flat(0),
    stretch: { from: 7, to: 20 },
  },
  {
    key: "long",
    title: "Donaudampfschifffahrts\u00ADgesellschafts\u00ADkapitäns\u00ADausstellung",
    days: "2. bis 5. Februar",
    data: flat(60).map((_, day) => (day > 7 && day < 12 ? 900 : 60 + (day % 4) * 3)),
    usual: flat(60),
    stretch: { from: 8, to: 11 },
  },
];

/** What a curve against its usual is told. */
export type AgainstUsual = Pick<SparklineProps, "data" | "usual" | "stretch">;

/** The days before and after stand out as well, only less: chance explains them. */
export const cutOut: AgainstUsual = {
  data: [
    41, 38, 40, 37, 44, 60, 96, 128, 150, 152, 161, 158, 149, 131, 120, 98, 60, 48, 41, 43, 40,
  ],
  usual: 41,
  stretch: [{ from: 7, to: 12 }],
};

/** A rise, and people who came early and were missing later. */
export const turned: AgainstUsual = {
  data: [61, 57, 64, 59, 66, 92, 118, 104, 71, 58, 49, 31, 24, 28, 39, 55, 61, 58, 63, 60, 57],
  usual: 60,
  stretch: [
    { from: 5, to: 7 },
    { from: 11, to: 14 },
  ],
};

/** A figure that never doubles: systolic, in mmHg. */
export const bloodPressure: AgainstUsual = {
  data: [
    129, 131, 128, 132, 130, 127, 133, 139, 144, 148, 146, 143, 138, 133, 130, 128, 131, 129, 130,
    132, 129,
  ],
  usual: 130,
  stretch: [{ from: 7, to: 12 }],
};

/** Another: a room in °C, whose heating failed for five days. */
export const room: AgainstUsual = {
  data: [
    21.1, 20.9, 21, 21.2, 20.8, 21, 20.9, 19.2, 17.6, 16.8, 17.1, 18.9, 20.6, 21, 21.1, 20.9, 21,
    20.8, 21.2, 21, 21,
  ],
  usual: 21,
  stretch: [{ from: 7, to: 11 }],
};

/** Three weeks of a shop that gets a handful of orders a day, the middle one with five every day. */
const middle = (days: readonly number[], usual: readonly number[]): AgainstUsual => ({
  data: [...usual, ...days, ...usual],
  usual: [...usual, ...usual, ...usual],
  stretch: { from: 7, to: 13 },
});
export const handful = middle([5, 5, 5, 5, 5, 5, 5], [1, 1, 2, 1, 1, 3, 1]);
/** Closed at the weekend, and one came on the Sunday all the same. */
export const closed = middle([11, 11, 11, 11, 11, 0, 1], [8, 8, 8, 8, 8, 0, 0]);
/** Nothing came for five days, and one on a Sunday that usually has none. */
export const nothing = middle([0, 0, 0, 0, 0, 0, 1], [8, 5, 6, 8, 8, 0, 0]);
