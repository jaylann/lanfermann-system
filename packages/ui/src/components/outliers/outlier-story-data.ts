import type { OutlierPart } from "./outliers";
import type { OutlierProps } from "./use-outliers";

// Sample figures of the `OutlierPlot` and `OutlierList` stories, all of them made up: the seats of a
// community college's courses and how many of them were taken, and parcels sent back by branch.

type Raw = [name: string, of: number, went: number | null, more?: Partial<OutlierPart>];

/**
 * Each part against all the others together. Chance reaches 19 of 20 for a handful of parts; among
 * many it would let every twentieth out by luck, so there it is 99 of 100. A part is judged only where
 * at least five of its cases were to be expected.
 */
function against(raw: readonly Raw[]): OutlierPart[] {
  const known = raw.filter((row): row is [string, number, number] => row[2] !== null);
  const all = known.reduce((sum, row) => sum + row[1], 0);
  const went = known.reduce((sum, row) => sum + row[2], 0);
  const z = raw.length > 10 ? 2.58 : 1.96;
  return raw.map(([name, of, own, more]) => {
    const others = own === null ? went / all : all === of ? null : (went - own) / (all - of);
    const swing = others === null ? 0 : z * Math.sqrt((others * (1 - others)) / of);
    return {
      name,
      of,
      rate: own === null ? null : own / of,
      others,
      chance:
        own === null || others === null || of * others < 5
          ? null
          : [Math.max(0, others - swing), Math.min(1, others + swing)],
      href: `#${encodeURIComponent(name)}`,
      ...more,
    };
  });
}

/** The courses that really differ: five were fuller than the others, two emptier. */
const loud: Raw[] = [
  ["Yoga am Morgen", 1180, 366],
  ["Fotografieren mit dem Smartphone", 760, 479],
  ["Italienisch für die Reise", 610, 365],
  ["Buchhaltung am Abend", 540, 190],
  ["Töpfern", 214, 138],
  ["Schwimmen für Erwachsene", 268, 152],
  ["Kochen ohne Fleisch", 92, 60],
];

/** Too few seats to judge, among them a rate of nought, and two courses nobody counted. */
const open: Raw[] = [
  ["Kräuterwanderung", 9, 0],
  ["Segelschein, Theorie", 10, 2],
  ["Imkern", 8, 5],
  ["Glasblasen", 6, 3],
  ["Schach", 120, null],
  ["Papierschöpfen", 64, null],
];

const names =
  "Gitarre Englisch Aquarell Nähen Pilates Latein Holzwerken Klavier Französisch Zeichnen Chor Brotbacken Rhetorik Bildhauen Türkisch Meditation Häkeln Portugiesisch Gartenpflege Salsa Kalligrafie Theater Polnisch Goldschmieden Stricken Bogenschießen Dänisch Akkordeon Selbstverteidigung Buchbinden Griechisch Jonglieren Weben Ahnenforschung Filzen Norwegisch Blockflöte Korbflechten Arabisch Rudern Gedächtnistraining".split(
    " ",
  );

/** The same row of numbers in every picture, spread as chance spreads them (mean 0, spread 1). */
function spread(count: number, seed = 1729): number[] {
  let state = seed;
  const next = () => (state = (state * 48271) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => {
    const one = Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next());
    return Math.max(-1.7, Math.min(1.7, one));
  });
}

/** Everyday courses, each off by no more than chance. */
const usual = 0.46;
const noise = spread(names.length);
const quiet: Raw[] = names.map((name, at) => {
  const of = Math.round(430 * Math.exp(-at / 15) + 41);
  const rate = usual + noise[at]! * Math.sqrt((usual * (1 - usual)) / of);
  return [name, of, Math.round(of * rate)];
});

export const seats = { one: "Platz", other: "Plätze" };
const bookings = { one: "Buchung", other: "Buchungen" };
const courseWords = { rate: "Belegt", worth: "Unterschied in Buchungen" };

export const courses = against([...loud, ...open, ...quiet]);
/**
 * Three right on the edge of their ranges. The page's own rule counts the edge as differing, and it says
 * so for two of them; the third is left to its range, within which it is.
 */
export const onTheEdge: OutlierPart[] = courses.flatMap((part) => {
  const [low, high] = part.chance ?? [];
  if (part.name === "Gitarre") return [{ ...part, rate: high!, unusual: true }];
  if (part.name === "Englisch") return [{ ...part, rate: low!, unusual: true }];
  if (part.name === "Aquarell") return [{ ...part, rate: high! }];
  return ["Yoga am Morgen", "Töpfern", "Nähen"].includes(part.name) ? [part] : [];
});
/** One of each kind, and one that is still being counted. */
export const kinds: OutlierPart[] = courses
  .filter(({ name }) =>
    [
      "Yoga am Morgen",
      "Fotografieren mit dem Smartphone",
      "Töpfern",
      "Kochen ohne Fleisch",
      "Gitarre",
      "Kräuterwanderung",
      "Imkern",
      "Schach",
    ].includes(name),
  )
  .map((part) => (part.name === "Töpfern" ? { ...part, incomplete: true } : part));
export const single = against([loud[0]!]);
export const pair = against([
  ["Vormittags", 420, 231],
  ["Abends", 610, 268],
]);
/** Nobody can be judged yet: the first days of a new term. */
export const tooEarly = against([
  ["Yoga am Morgen", 7, 3],
  ["Gitarre", 6, 1],
  ["Schach", 4, null],
]);

/** Many parts, a tiny rate, one giant, two in the same place, and more that differ than have room. */
export const many: OutlierPart[] = against(
  spread(200, 4711).map((off, at): Raw => {
    const base = 0.024;
    const of = at === 0 ? 96_000 : Math.round(9_400 * Math.exp(-at / 38) + 230);
    const wide = Math.sqrt((base * (1 - base)) / of);
    const loudness =
      at === 0 ? -5 : at % 11 === 3 ? 4.6 + (at % 5) * 0.7 : at % 23 === 7 ? -4 : off;
    const rate = Math.max(0, base + loudness * wide);
    return [`Automat ${String(at + 101)}`, of, Math.round(of * rate)];
  }),
);

/** Its range as wide as a share of the others' rate at the least. */
function atLeast(share: number, part: OutlierPart): OutlierPart {
  const { chance, others } = part;
  if (chance === null || others === null) return part;
  const [low, high] = chance;
  const [least, most] = [others * (1 - share), others * (1 + share)];
  return { ...part, chance: [Math.min(low, least), Math.max(high, most)] };
}
export const atLeastAQuarter = (part: OutlierPart) => atLeast(1 / 4, part);

/** Long names, two parts on nearly the same spot, and one worth far more than the rest. */
export const longNames = against([
  ["Rechtschreibung und Zeichensetzung für den Beruf", 5200, 3536],
  ["Erste Hilfe für Eltern und Großeltern von kleinen Kindern", 480, 312],
  ["Selbstverteidigungsgrundkurs", 470, 303],
  ["Smartphone und Tablet verstehen, Fortsetzung", 150, 102],
  ["Gitarre", 6100, 2720],
  ["Englisch", 5400, 2460],
  ["Aquarell", 2600, 1180],
  ["Nähen", 820, 370],
  ["Pilates", 390, 171],
  ["Polnisch", 210, 99],
  ["Holzwerken", 120, 53],
  ["Klavier", 96, 45],
]);

/**
 * Two parts of nearly one size, off by a third of the others' rate at the least: their ranges are of
 * different widths at nearly one height of the plot, and say nothing of how chance goes on from there.
 */
const landings = against([
  ["Seebrücke", 640, 198],
  ["Alter Hafen", 610, 73],
]).map((part) => atLeast(1 / 3, part));

/**
 * Seeds that came up, by variety. Most were sown in trays of 400, so those that differ stand beside each
 * other at one height of the plot, where only the outermost has room for its name.
 */
const seeds = against([
  ["Moneymaker", 1200, 861],
  ["Rheinlands Ruhm", 810, 590],
  ["Goldene Königin", 640, 452],
  ["Ochsenherz", 400, 366],
  ["Gelbe Birne", 400, 349],
  ["Schwarze Krim, zweite Aussaat", 390, 331],
  ["Berner Rose", 400, 214],
  ["Harzfeuer", 380, 233],
  ["Tigerella", 400, 296],
  ["Matina", 400, 281],
  ["Ruthje", 360, 263],
  ["Zuckertraube", 300, 209],
  ["Sibirisches Birnchen", 240, 178],
  ["Weißer Pfirsich", 120, 88],
  ["Andenhorn", 90, 63],
]);

/** Parcels that came back: here less is the good news. */
const branches = against([
  ["Lindenplatz", 640, 176],
  ["Hafen", 410, 201],
  ["Altstadt", 520, 205],
  ["Südring", 380, 139],
  ["Messe", 296, 116],
  ["Waldheim", 233, 84],
  ["Kanalstraße", 171, 101],
  ["Gartenfeld", 148, 57],
  ["Bahnhof", 122, 44],
]);

/** Machines by how often one stops in a shift: no share, and what differs is worth hours. */
const machines: OutlierPart[] = (
  [
    ["Drehbank 1", 340, 37, -28],
    ["Fräse 2", 212, 71, 24.5],
    ["Fräse 1", 205, 37],
    ["Säge", 180, 39],
    ["Lackierstraße", 96, 22],
  ] satisfies [name: string, shifts: number, stops: number, hours?: number][]
).map(([name, of, stops, worth], _, all) => {
  const total = (at: 1 | 2) => all.reduce((sum, row) => sum + row[at], 0);
  const others = (total(2) - stops) / (total(1) - of);
  const swing = 1.96 * Math.sqrt(others / of);
  return { name, of, rate: stops / of, others, chance: [others - swing, others + swing], worth };
});

/** A subject as a story sets it: its card's name and period, its parts and what they are counted in. */
export type Subject = Omit<OutlierProps, "label" | "data"> & {
  title?: string;
  period?: string;
  data?: readonly OutlierPart[];
};

export const courseArgs = {
  title: "Belegte Plätze nach Kurs",
  period: "2026",
  data: courses,
  unit: seats,
  worthUnit: bookings,
  words: courseWords,
} satisfies Subject;

/** What a seat costs in each course, in euros. */
const fees = [12, 38, 25, 9, 45, 18, 30];
/**
 * The same courses by what the taken seats bring: money, which is more private than how many seats
 * there are.
 */
export const feeArgs = {
  ...courseArgs,
  title: "Einnahmen nach Kurs",
  data: courses.map((part, at) => ({
    ...part,
    worth:
      part.rate === null || part.others === null
        ? null
        : Math.round((part.rate - part.others) * part.of) * fees[at % fees.length]!,
  })),
  worthUnit: undefined,
  format: { style: "currency", currency: "EUR", maximumFractionDigits: 0 },
  words: { rate: "Belegt", worth: "Unterschied in Einnahmen" },
} satisfies Subject;

/** Eight courses, none of them off by more than chance. */
export const alikeArgs = {
  data: against(quiet.slice(0, 8)),
  words: { ...courseWords, nobody: "Kein Kurs weicht mehr ab, als der Zufall hergibt." },
} satisfies Subject;

const parcels = { one: "Paket", other: "Pakete" };
export const branchArgs = {
  title: "Zurückgeschickte Pakete nach Filiale",
  data: branches,
  unit: parcels,
  worthUnit: parcels,
  words: { rate: "Zurück", worth: "Unterschied in Paketen" },
  better: "less",
} satisfies Subject;

export const seedArgs = {
  title: "Gekeimte Samen nach Sorte",
  period: "Frühjahr 2026",
  data: seeds,
  unit: { one: "Samen", other: "Samen" },
  worthUnit: { one: "Keimling", other: "Keimlinge" },
  words: { rate: "Gekeimt", worth: "Unterschied in Keimlingen" },
} satisfies Subject;

const departures = { one: "Abfahrt", other: "Abfahrten" };
export const landingArgs = {
  title: "Verspätete Abfahrten nach Anleger",
  period: "Sommer 2026",
  data: landings,
  unit: departures,
  worthUnit: departures,
  words: { rate: "Verspätet", worth: "Unterschied in Abfahrten" },
  better: "less",
} satisfies Subject;

export const machineArgs = {
  title: "Stillstand nach Anlage",
  period: "November 2026",
  data: machines,
  unit: { one: "Schicht", other: "Schichten" },
  rateFormat: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
  format: { style: "unit", unit: "hour", maximumFractionDigits: 1 },
  better: "less",
  words: { rate: "Störungen je Schicht", worth: "Unterschied in Stunden" },
} satisfies Subject;

export const manyArgs = {
  title: "Reklamationen nach Automat",
  data: many,
  unit: { one: "Verkauf", other: "Verkäufe" },
  worthUnit: { one: "Reklamation", other: "Reklamationen" },
  words: { rate: "Reklamiert", worth: "Unterschied in Reklamationen" },
  better: "less",
} satisfies Subject;

/** The switches both figures have in the workshop. */
export const argTypes = {
  colors: { control: "inline-radio", options: ["status", "accent"] },
  better: { control: "inline-radio", options: ["more", "less", "neither"] },
  masked: { control: "boolean" },
  data: { control: false },
} as const;
