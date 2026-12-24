import type { ExpectationData } from "./reading";

/** What a shoe shop tries out and what it expects of it. All of it is invented. */
export type Trial = ExpectationData & {
  title: string;
  /** The figure it is about, and where it is in its days: what a page says of it beside its title. */
  figure: string;
  when: string;
  /** What is expected, as the row of a list writes it. */
  expects: string;
};

/** The same numbers on every machine (mulberry32). */
function dice(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One throw of a bell curve. */
const bell = (next: () => number) =>
  Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());

type Course = { seed: number; to: number; through?: number; gaps?: readonly number[] };

/**
 * The change so far, day by day, as it wanders when single days swing as `chance` says. It ends on
 * `to` after `through` days.
 */
function courseOf(
  { days, chance }: { days: number; chance: number },
  { seed, to, through = days, gaps = [] }: Course,
): (number | null)[] {
  const next = dice(seed);
  const swing = (chance * Math.sqrt(days)) / 1.96;
  const daily = Array.from({ length: through }, () => to + swing * bell(next));
  const off = daily.reduce((sum, day) => sum + day, 0) / through - to;
  let sum = 0;
  return daily.map((day, index) => {
    sum += day - off;
    return gaps.includes(index + 1) ? null : sum / (index + 1);
  });
}

/** How far chance reaches after all days, as single days that are free of each other swing. */
const swingOf = ({ chance }: Omit<Trial, "measured">) =>
  typeof chance === "number" ? chance : 0.06;

const make = (base: Omit<Trial, "measured">, course?: Course): Trial => ({
  ...base,
  measured: course ? courseOf({ days: base.days, chance: swingOf(base) }, course) : [],
});

/** Not begun: the day it could be told is what there is to say. */
export const planned = make({
  title: "Größenberater auf der Produktseite",
  figure: "Retouren",
  when: "ab 23.\u00a0Nov.",
  expects: "-15\u00a0%",
  from: "2026-11-23",
  days: 28,
  expected: -0.15,
  chance: 0.082,
});

/** Under way, the ninth of 28 days, still within chance. */
export const running = make(
  {
    title: "Versand frei ab 40 € statt ab 60 €",
    figure: "Bestellungen",
    when: "Tag 9 von 28",
    expects: "+12\u00a0%",
    from: "2026-11-09",
    days: 28,
    expected: 0.12,
    chance: 0.089,
  },
  { seed: 11, to: 0.07, through: 9 },
);

/** Two days old: the first days swing far and say nothing. */
export const fresh = make(
  {
    title: "Schnürsenkel als Zugabe",
    figure: "Bestellungen",
    when: "Tag 2 von 28",
    expects: "+12\u00a0%",
    from: "2026-11-16",
    days: 28,
    expected: 0.12,
    chance: 0.07,
  },
  { seed: 2, to: 0.19, through: 2 },
);

/** Over, and it came. */
export const came = make(
  {
    title: "Fotos am Fuß statt vor weißem Grund",
    figure: "Bestellungen",
    when: "12.\u00a0Okt.\u00a0–\u00a08.\u00a0Nov.",
    expects: "+10\u00a0%",
    from: "2026-10-12",
    days: 28,
    expected: 0.1,
    chance: 0.058,
  },
  { seed: 5, to: 0.126 },
);

/** Clear after two days, and a fall is the good news. */
export const early = make(
  {
    title: "Kasse ohne Kundenkonto",
    figure: "Abbrüche an der Kasse",
    when: "5.\u00a0Okt.\u00a0–\u00a01.\u00a0Nov.",
    expects: "-30\u00a0%",
    from: "2026-10-05",
    days: 28,
    expected: -0.3,
    chance: 0.075,
  },
  { seed: 3, to: -0.26 },
);

/** Too small to ever leave chance, before it begins. */
export const tiny = make({
  title: "Newsletter am Donnerstag statt am Montag",
  figure: "Bestellungen",
  when: "ab 23.\u00a0Nov.",
  expects: "+5\u00a0%",
  from: "2026-11-23",
  days: 14,
  expected: 0.05,
  chance: 0.125,
});

/** Too small, and over: nobody can say. */
export const untold = make(
  {
    title: "Lieferzeit in Tagen neben dem Preis",
    figure: "Bestellungen",
    when: "26.\u00a0Okt.\u00a0–\u00a08.\u00a0Nov.",
    expects: "+6\u00a0%",
    from: "2026-10-26",
    days: 14,
    expected: 0.06,
    chance: 0.11,
  },
  { seed: 21, to: 0.035 },
);

/** It went the other way. */
export const opposite = make(
  {
    title: "Schuhe zum Anprobieren nach Hause liefern und erst nach sieben Tagen abrechnen",
    figure: "Behaltene Paare je Bestellung im ersten Monat",
    when: "21.\u00a0Sept.\u00a0–\u00a01.\u00a0Nov.",
    expects: "+12\u00a0%",
    from: "2026-09-21",
    days: 42,
    expected: 0.12,
    chance: 0.06,
  },
  { seed: 43, to: -0.098 },
);

/** The expected size is ruled out: it did not come. */
export const missed = make(
  {
    title: "Rabatt auf das zweite Paar",
    figure: "Paare je Bestellung",
    when: "28.\u00a0Sept.\u00a0–\u00a025.\u00a0Okt.",
    expects: "+18\u00a0%",
    from: "2026-09-28",
    days: 28,
    expected: 0.18,
    chance: 0.08,
  },
  { seed: 17, to: 0.02 },
);

/** Days nobody counted in the middle of it. */
export const gap = make(
  {
    title: "Öffnungszeiten am Samstag bis 18 Uhr",
    figure: "Besuche im Laden",
    when: "Tag 23 von 28",
    expects: "+14\u00a0%",
    from: "2026-10-26",
    days: 28,
    expected: 0.14,
    chance: 0.085,
  },
  { seed: 9, to: 0.11, through: 23, gaps: [10, 11, 12, 13] },
);

/** Four days. */
export const short = make(
  {
    title: "Schaufenster nur mit Winterstiefeln",
    figure: "Besuche im Laden",
    when: "14.\u00a0–\u00a017.\u00a0Nov.",
    expects: "+25\u00a0%",
    from: "2026-11-14",
    days: 4,
    expected: 0.25,
    chance: 0.2,
  },
  { seed: 4, to: 0.31 },
);

/** Sixty days. */
export const long = make(
  {
    title: "Bezahlen auf Rechnung",
    figure: "Bestellungen",
    when: "Tag 51 von 60",
    expects: "+8\u00a0%",
    from: "2026-09-28",
    days: 60,
    expected: 0.08,
    chance: 0.045,
  },
  { seed: 13, to: 0.061, through: 51 },
);

/** Under way, and it goes the other way. */
export const turning = make(
  {
    title: "Anprobe nur noch mit Termin",
    figure: "Verkaufte Paare",
    when: "Tag 17 von 28",
    expects: "+9\u00a0%",
    from: "2026-11-01",
    days: 28,
    expected: 0.09,
    chance: 0.055,
  },
  { seed: 23, to: -0.094, through: 17 },
);

/** A new figure: nobody knows yet how far it swings by itself. */
export const unknown: Trial = {
  ...running,
  title: "Abholen im Laden",
  figure: "Abgeholte Paare",
  chance: null,
};

/** Over, and nobody counted one of its days. */
export const blank: Trial = {
  ...running,
  title: "Zettel im Schuhkarton",
  figure: "Bewertungen",
  when: "2.\u00a0–\u00a015.\u00a0Nov.",
  expects: "+20\u00a0%",
  from: "2026-11-02",
  days: 14,
  expected: 0.2,
  chance: 0.12,
  measured: Array.from({ length: 14 }, () => null),
};

/**
 * How far chance reaches on each evening where a day hangs on the one before (`hold`, 0 for not at all):
 * the mean of so many such days, `one` for a single one.
 */
const wanderingOf = (days: number, one: number, hold: number): number[] =>
  Array.from({ length: days }, (_, index) => {
    const n = index + 1;
    let shared = 1;
    for (let apart = 1; apart < n; apart++) shared += 2 * (1 - apart / n) * hold ** apart;
    return Math.round(one * Math.sqrt(shared / n) * 100) / 100;
  });

/** A place in a list wanders: chance hardly narrows, so it is given for each day. Fewer is better. */
export const wandering: Trial = {
  title: "Ratgeber zur Schuhpflege neu gegliedert",
  figure: "Platz in der Suche",
  when: "Tag 23 von 28",
  expects: "-6 Plätze",
  from: "2026-10-26",
  days: 28,
  expected: -6,
  chance: wanderingOf(28, 7.4, 0.86),
  measured: [
    ...[3, 1.5, 0.3, -1.2, -2.4, -3.8, -4.4, -4.6, -5.3, -5.5, -5.2, -5.4, -5.7, -5.9, -5.8, -6.1],
    ...[-6.3, -6.2, -6.4, -6.6, -6.5, -6.7, -6.6],
  ],
};

/** Three days that swing far: beyond chance on each of them, and nothing to be said before a week. */
export const hasty: Trial = {
  title: "Pflegespray zu jedem Lederschuh vorschlagen",
  figure: "Verkauftes Spray",
  when: "Tag 3 von 28",
  expects: "+12\u00a0%",
  from: "2026-11-15",
  days: 28,
  expected: 0.12,
  chance: 0.05,
  judgedFrom: 7,
  measured: [0.34, 0.29, 0.24],
};

/** The same one ten days on. */
export const judged: Trial = {
  ...hasty,
  when: "Tag 13 von 28",
  from: "2026-11-05",
  measured: [0.34, 0.29, 0.24, 0.21, 0.19, 0.2, 0.18, 0.17, 0.175, 0.16, 0.155, 0.16, 0.158],
};

/** A figure too new to say how far it swings, but surely no less than those of the shops nearby. */
export const least: Trial = {
  ...running,
  title: "Abholen am Abend bis 20 Uhr",
  figure: "Abgeholte Paare",
  chance: { atLeast: 0.06 },
};

/** The same, and more than chance does at the least: whether it is chance nobody can say. */
export const beyondLeast: Trial = {
  ...came,
  title: "Tüte aus Papier statt aus Stoff",
  figure: "Mitgenommene Tüten",
  chance: { atLeast: 0.05 },
};
