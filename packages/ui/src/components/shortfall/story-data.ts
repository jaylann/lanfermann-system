import type { ShortfallStep, ShortfallWords } from "./shortfall";

// Invented: a small pottery studio, „Einnahmen im Monat“. The shape is what counts: ten steps that
// together fill a tenth of what is missing, the largest a third of them, the last one nothing.

export const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

const names = [
  "Warteliste des Samstagskurses anschreiben",
  "Gutscheine auf die Startseite setzen",
  "Kurs am Mittwochabend wieder anbieten",
  "Ferienkurs für Kinder in den Kalender der Stadt eintragen lassen",
  "Fotos der fertigen Stücke zeigen",
  "Frühbucherpreis nennen",
  "Absagen am selben Tag nachbesetzen",
  "Telefonnummer oben auf jede Seite",
  "Rechnung als PDF anhängen",
  "Öffnungszeiten auf der Karte berichtigen",
  "Mit dem Café nebenan gemeinsam werben",
];

/** Steps with these values, by the names above; past their end the names begin again. */
export const stepsOf = (values: readonly (number | null)[]): ShortfallStep[] =>
  values.map((value, index) => ({
    key: `s${index + 1}`,
    name: names[index % names.length]! + (index < names.length ? "" : `, Teil ${index + 1}`),
    value,
  }));

/** A dozen, half of them small, and one nobody can size: more than any width has chips for. */
export const dozen = stepsOf([420, 310, 240, 180, 150, 120, 60, 24, 12, 9, 4, null]);

/** Two that are only estimated, one of them with a name in another language than the page's. */
export const estimated: ShortfallStep[] = [
  { key: "e1", name: "Warteliste des Samstagskurses anschreiben", value: 480 },
  { key: "e2", name: "Open studio on the first Friday", lang: "en", value: 320, kind: "about" },
  { key: "e3", name: "Gutscheine auf die Startseite setzen", value: 260 },
  { key: "e4", name: "Mit dem Café nebenan gemeinsam werben", value: 140, kind: "about" },
];

export const usual = stepsOf([148, 96, 61, 44, 28, 19, 9, 4, 2, 0]);

/** Where the month ends without a step, and the goal. */
export const month = { from: 4380, to: 8400 } as const;

export const cases = {
  "Reicht genau": stepsOf([1620, 1180, 760, 460]),
  "Mehr als nötig": stepsOf([1900, 1380, 900, 640]),
  "Nur ein Schritt": stepsOf([148]),
  "Ein winziger": stepsOf([22]),
  "Vierzig Schritte": stepsOf([
    310, 190, 140, 120, 90, 75, 60, 52, 44, 38, 33, 29, 25, 22, 19, 17, 15, 13, 11, 10, 9, 8, 7, 6,
    5, 4, 3, 3, 2, 2, 2, 2, 1, 1, 1, 1, 1, 0, 0, 0,
  ]),
  "Zwei ohne Schätzung": stepsOf([148, 96, null, 44, null]),
  "Nur ohne Schätzung": stepsOf([null, null]),
  "Kein Schritt": [],
} satisfies Record<string, ShortfallStep[]>;

/** The days of the studio's income, each the thirty days up to it, and where they lead. */
const past = [
  7020, 7180, 6990, 7240, 7160, 7420, 7390, 7610, 7580, 7890, 8120, 8060, 8390, 8640, 8580, 8610,
  8330, 8110, 8180, 7820, 7540, 7610, 7300, 7120, 6890, 6940, 6610, 6480, 6190, 6240, 5980, 5760,
  5820, 5510, 5290, 5340, 5060, 4890, 4930, 4760, 5620, 5840, 5790, 6020, 5960, 5930,
];
const ahead = [5880, 5790, 4990, 4720, 4560, 4470, 4420, 4395, ...Array<number>(12).fill(4380)];

const DAY = 86_400_000;
const start = Date.UTC(2026, 6, 25);

export const course = [...past, ...ahead].map((income, index) => ({
  day: new Date(start + index * 2.5 * DAY).toISOString().slice(0, 10),
  income,
}));
/** From the first estimate on. */
export const estimatedFrom = course[past.length]!.day;

/** Every word that names a step, for a page that calls it something else. */
export const measures = {
  step: "Maßnahme",
  steps: "Maßnahmen",
  moreOne: "weitere",
  without: "ohne Maßnahmen",
  withOne: "mit der gewählten Maßnahme",
  withMany: "mit den gewählten Maßnahmen",
  withThis: "mit dieser Maßnahme",
  withThese: "mit diesen Maßnahmen",
  reachedBy: "auch ohne Maßnahmen",
  missingAll: {
    under: "fehlen mindestens, auch mit allen Maßnahmen",
    brief: "fehlen mit allen Maßnahmen",
    before: "mit allen Maßnahmen fehlen mindestens",
    short: "mit allen fehlen mindestens",
    least: "mit allen fehlen",
  },
  missingOne: {
    under: "fehlen mindestens, auch mit dieser Maßnahme",
    brief: "fehlen mit dieser Maßnahme",
    before: "danach fehlen mindestens",
    short: "danach fehlen mindestens",
    least: "danach fehlen",
  },
} satisfies Partial<ShortfallWords>;
