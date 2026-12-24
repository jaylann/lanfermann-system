import type { TrackRecordChance, TrackRecordKind, TrackRecordTry } from "./judge";

/**
 * Invented tries of several kinds, each held against what is usual. As uneven as real ones: one kind
 * tried thirteen times, one tried once, one that never moved anything, and the largest success of all
 * in a kind that mostly fails.
 */

/** What a sample says of one try: its value, nobody knows it, or why it is not judged. */
type Brought = number | null | { open: number | null } | { few: number };

/** Days through a year, evenly uneven. */
const dayOf = (seed: number) =>
  new Date(Date.UTC(2026, 0, 9 + ((seed * 53) % 340))).toISOString().slice(0, 10);

/** Tries out of their figures; `names` are used in turn. */
const tries = (
  seed: number,
  names: readonly string[],
  values: readonly Brought[],
): TrackRecordTry[] =>
  values.map((value, index) => {
    const base = { name: names[index % names.length]!, date: dayOf(seed * 7 + index) };
    if (value === null || typeof value === "number") return { ...base, value };
    return "open" in value
      ? { ...base, value: value.open, incomplete: true }
      : { ...base, value: value.few, chance: null };
  });

const schools = [
  "Berufsschule am Weiher",
  "Fachoberschule Lindach",
  "Schule für Pflege",
  "Berufsschule Holzbau",
  "Abendschule Mitte",
  "Technikerschule Ost",
];
const firms = ["Möbelwerk Harms", "Druckerei Vogt", "Gießerei am Kanal", "Spedition Brandl"];
const towns = ["Oberried", "Lindach", "Weiherstadt", "Neukamp", "Hainbach"];
const talks = ["Morgensendung", "Nachrichten um zwölf", "Gespräch mit einer Empfängerin"];

export const donations = { one: "Spende", other: "Spenden" };
/** How far an ordinary day is from the usual number of donations. */
export const luck: TrackRecordChance = [-16, 16];

const poster = {
  name: "Plakate an Haltestellen",
  tries: tries(2, towns, [5, -11, 13, 0, -2, 5, 8, -7, null]),
};
const radio = {
  name: "Aufruf im Radio",
  tries: tries(3, talks, [9, 4, 262, -14, 15, 1, -5, 4, -9, 12, -3, -19]),
};
const school = {
  name: "Termin in der Berufsschule",
  tries: tries(1, schools, [44, 74, 12, 29, 61, 21, 37, 52, 31, 6, 43, 24, 58]),
};
const night = { name: "Termin bis Mitternacht", tries: tries(8, ["Oberried"], [{ open: 23 }]) };
const firm = {
  name: "Spendenmobil vor dem Betrieb",
  tries: tries(4, firms, [7, 36, -21, 14, 2, 56, -6, 26, 10, -1, 19]),
};
const cinema = {
  name: "Kinogutschein",
  tries: tries(6, towns, [-13, 6, -29, 11, -2, 8, -7, { few: 9 }]),
};
export const letter = {
  name: "Brief an frühere Spender",
  tries: tries(5, towns, [33, 11, 48, 22, -8, 39, 20, 3, 27, { open: 34 }]),
};
const match = {
  name: "Fußball auf der Leinwand",
  tries: tries(9, ["Vereinsheim Hainbach"], [41]),
};
const meal = { name: "Essen vom Wirtshaus", tries: tries(7, towns, [28, -34, 9, -27, 20, -6]) };

/** What brings more people to give blood: donations on a day, against what is usual there. */
export const drives: readonly TrackRecordKind[] = [
  poster,
  radio,
  school,
  night,
  firm,
  cinema,
  letter,
  match,
  meal,
];

/** The same with what each kind came to, and what fits none of them last. */
export const summed: readonly TrackRecordKind[] = [
  {
    name: "Alles andere",
    last: true,
    tries: tries(10, ["Tombola", "Chorabend", "Sommerfest"], [24, 3, 19, -12, 31]),
  },
  ...drives,
].map((kind) => {
  const known = kind.tries.flatMap(({ value }) => value ?? []);
  return { ...kind, sum: known.reduce((sum, value) => sum + value, 0) };
});

/** Thirty tries of one kind, many of them equal, among a dozen kinds, some with long names. */
export const dozen: readonly TrackRecordKind[] = [
  radio,
  school,
  night,
  firm,
  cinema,
  letter,
  match,
  meal,
  {
    name: "Persönlicher Anruf bei allen, die im letzten Jahr gespendet haben",
    tries: tries(
      11,
      towns,
      [
        18, 18, 18, 22, 22, 22, 22, 19, 24, 24, 31, 27, 27, 18, 21, 5, 5, 5, 5, 0, 0, 0, 8, 8, 12,
        12, -3, -3, -18, 35,
      ],
    ),
  },
  {
    name: "Plakate an Haltestellen und in Arztpraxen",
    tries: tries(12, towns, [5, -11, 13, 0, -2, 5, 8, -7, null, null, 0, 0, 5, 3]),
  },
  { name: "Stand auf dem Stadtfest", tries: tries(13, towns, [20, -20, 17, -4]) },
  { name: "Erinnerung aufs Handy", tries: tries(14, towns, [25, 30, 21, 19, 33, 28, 11]) },
];

/** Everything a missing verdict can mean, and a kind nobody tried yet. */
export const unsettled: readonly TrackRecordKind[] = [
  { name: "Brief an frühere Spender", tries: tries(21, towns, [33, 22, 0, { open: 34 }]) },
  { name: "Kinogutschein", tries: tries(22, towns, [0, 0, -9, { few: 12 }, null]) },
  { name: "Fußball auf der Leinwand", tries: tries(23, towns, [41]) },
  { name: "Termin bis Mitternacht", tries: tries(24, towns, [{ open: 23 }]) },
  { name: "Stand auf dem Stadtfest", tries: tries(26, towns, [{ few: 6 }, { few: 19 }]) },
  { name: "Aushang im Rathaus", tries: tries(25, towns, [null, null]) },
  { name: "Lastenrad vor dem Markt", tries: [] },
];

/** Three kinds with tries still open, and the same ones a week later. */
export const awaited: readonly TrackRecordKind[] = [
  letter,
  { name: "Kinogutschein", tries: tries(27, towns, [-13, 6, { open: 5 }, 11, -2]) },
  { name: "Stand auf dem Stadtfest", tries: tries(28, towns, [27, { open: 8 }, { open: 12 }]) },
];
export const resultsIn: readonly TrackRecordKind[] = [
  { name: letter.name, tries: tries(5, towns, [33, 11, 48, 22, -8, 39, 20, 3, 27, 46]) },
  { name: "Kinogutschein", tries: tries(27, towns, [-13, 6, -24, 11, -2]) },
  { name: "Stand auf dem Stadtfest", tries: tries(28, towns, [27, 31, 19]) },
];

/** One far beyond all others on either side. */
export const outliers: readonly TrackRecordKind[] = [
  { name: "Aufruf im Radio", tries: tries(31, talks, [9, 4, 262, -14, 24, 1, -5]) },
  { name: "Kinogutschein", tries: tries(32, towns, [-13, 6, 19, 11, -188, 8, -7]) },
  { name: "Essen vom Wirtshaus", tries: tries(33, towns, [28, -31, 9, 22]) },
];

/** What was usual changed over the years, so the older tries carry the range they were made in. */
export const overYears: readonly TrackRecordKind[] = [
  {
    name: "Termin in der Berufsschule",
    tries: [
      ...tries(41, schools, [44, 29, 61, 21]),
      ...tries(42, schools, [12, 14, 9]).map((one) => ({
        ...one,
        chance: [-6, 6] as const,
      })),
    ],
  },
  {
    name: "Aufruf im Radio",
    tries: [
      ...tries(43, talks, [9, 4, -14, 12]),
      ...tries(44, talks, [27, -23]).map((one) => ({ ...one, chance: [-30, 30] as const })),
    ],
  },
];

/** What lowers the blood pressure: mmHg after eight weeks. Here less is the good news. */
export const exercises: readonly TrackRecordKind[] = [
  {
    name: "Wandsitzen",
    tries: tries(2, ["Anna", "Jan", "Mira", "Paul"], [-9, -11, -7, -3, -8, -12, -10]),
  },
  {
    name: "Laufen",
    tries: tries(3, ["Anna", "Jan", "Mira", "Paul"], [-6, 1, -5, -2, -7, 0, -3, -8]),
  },
  { name: "Yoga", tries: tries(4, ["Anna", "Jan", "Mira"], [-1, 2, -3, 1]) },
  { name: "Schweres Heben", tries: tries(5, ["Anna", "Jan", "Mira"], [6, -2, 3, -5, 7, 1]) },
  { name: "Schwimmen", tries: tries(6, ["Paul"], [-9, -6]) },
];

/** What brings a bakery more on a day, in euros. */
export const offers: readonly TrackRecordKind[] = [
  {
    name: "Brotverkostung am Samstag",
    tries: tries(51, ["Filiale am Tor", "Filiale Nordbad"], [410, 285, 640, 120, 530]),
  },
  {
    name: "Rabatt nach sechs",
    tries: tries(52, ["Filiale am Tor", "Filiale Nordbad"], [-240, 60, -95, -310, 35, -180]),
  },
  {
    name: "Stempelkarte",
    tries: tries(53, ["Filiale am Tor", "Filiale Nordbad"], [90, -40, 165, 75]),
  },
];

/** The same nine kinds of blood drive for an English page. */
const names: Record<string, string> = {
  "Plakate an Haltestellen": "Posters at bus stops",
  "Aufruf im Radio": "Appeal on the radio",
  "Termin in der Berufsschule": "Session at a vocational school",
  "Termin bis Mitternacht": "Session until midnight",
  "Spendenmobil vor dem Betrieb": "Donation bus outside a firm",
  Kinogutschein: "Cinema voucher",
  "Brief an frühere Spender": "Letter to former donors",
  "Fußball auf der Leinwand": "Football on the big screen",
  "Essen vom Wirtshaus": "A meal from the inn",
};
export const drivesInEnglish: readonly TrackRecordKind[] = drives.map((kind) => ({
  ...kind,
  name: names[kind.name]!,
}));
