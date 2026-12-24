import type { WithinLimitsItem, WithinLimitsWords } from "./within-limits";

const hours = { style: "unit", unit: "hour", maximumFractionDigits: 0 } as const;
const percent = { style: "percent", maximumFractionDigits: 1 } as const;

/** Five values without a unit in common, two of them better the more there is, one nobody knows. */
export const delivery: WithinLimitsItem[] = [
  {
    name: "Antwort auf Anfragen",
    other: 5,
    value: 3,
    limits: { good: { to: 8 }, fair: { to: 16 } },
    format: hours,
  },
  {
    name: "Pünktlich zugestellt",
    other: 0.98,
    value: 0.905,
    limits: { good: { from: 0.94 }, fair: { from: 0.88 } },
    max: 1,
    format: percent,
  },
  {
    name: "Schäden je Tausend",
    other: 2,
    value: 11,
    limits: { good: { to: 4 }, fair: { to: 8 } },
  },
  { name: "Verlorene Pakete", other: 1, value: 0, limits: { good: { to: 2 }, fair: { to: 5 } } },
  {
    name: "Sterne im Schnitt",
    other: 4.7,
    value: null,
    limits: { good: { from: 4.2 }, fair: { from: 3.4 } },
    max: 5,
  },
];

/** The same with everything good: nothing leaves the band, so nothing has a colour. */
export const calm: WithinLimitsItem[] = delivery.map((item, index) => ({
  ...item,
  other: [6, 0.98, 2, 0, 4.7][index]!,
  value: [4, 0.966, 1, 1, 4.5][index]!,
}));

/** Twelve values with an end on either side, two labs that mostly agree, one far past everything. */
export const blood: WithinLimitsItem[] = [
  {
    name: "Hämoglobin",
    unit: "g/dl",
    other: 14.1,
    value: 14,
    limits: { good: { from: 13.5, to: 17.5 } },
  },
  {
    name: "Leukozyten",
    unit: "Tsd./µl",
    other: 11.6,
    value: 12.1,
    limits: { good: { from: 4, to: 10 } },
  },
  {
    name: "Thrombozyten",
    unit: "Tsd./µl",
    other: 251,
    value: 248,
    limits: { good: { from: 150, to: 400 } },
  },
  {
    name: "C-reaktives Protein",
    unit: "mg/l",
    other: 142,
    value: 148,
    limits: { good: { to: 5 } },
  },
  {
    name: "Ferritin",
    unit: "µg/l",
    other: 34,
    value: 22,
    limits: { good: { from: 30, to: 400 } },
  },
  {
    name: "Vitamin D (25-Hydroxy-Vitamin D3)",
    unit: "nmol/l",
    other: 52,
    value: 71,
    limits: { good: { from: 50 } },
  },
  { name: "TSH", unit: "mU/l", other: 1.8, value: 1.8, limits: { good: { from: 0.4, to: 4 } } },
  {
    name: "Alanin-Aminotransferase",
    unit: "U/l",
    other: 48,
    value: null,
    limits: { good: { to: 50 } },
  },
  {
    name: "Kreatinin",
    unit: "mg/dl",
    other: 0.9,
    value: 0.92,
    limits: { good: { from: 0.7, to: 1.2 } },
  },
  {
    name: "Kalium",
    unit: "mmol/l",
    other: 4.4,
    value: 5.2,
    limits: { good: { from: 3.6, to: 5.2 } },
  },
  { name: "Basophile", unit: "%", other: 0, value: 0, limits: { good: { to: 2 } } },
  {
    name: "Nüchternglukose",
    unit: "mg/dl",
    other: null,
    value: null,
    limits: { good: { from: 70, to: 99 } },
  },
];

export const bloodWords = {
  good: "im Rahmen",
  missing: "nicht bestimmt",
} satisfies Partial<WithinLimitsWords>;

/**
 * Two labs of which one measures some values otherwise, or never, and the other has not sent all of
 * them yet.
 */
export const labs: WithinLimitsItem[] = [
  {
    name: "Hämoglobin",
    unit: "g/dl",
    other: 14.1,
    value: 13.1,
    limits: { good: { from: 13.5, to: 17.5 } },
  },
  {
    name: "Vitamin D",
    unit: "nmol/l",
    other: 38,
    value: 71,
    limits: { good: { from: 50 } },
    unrated: { other: "anders gemessen" },
  },
  {
    name: "Nüchternglukose",
    unit: "mg/dl",
    other: 104,
    value: 131,
    limits: { good: { from: 70, to: 99 } },
    unrated: { value: "nicht nüchtern" },
  },
  {
    name: "Kalium",
    unit: "mmol/l",
    other: 4.4,
    value: null,
    limits: { good: { from: 3.6, to: 5.2 } },
    missing: { value: "noch im Labor" },
  },
  {
    name: "Selen",
    unit: "µg/l",
    other: null,
    value: null,
    limits: { good: { from: 50, to: 120 } },
    missing: { other: "misst das nie", value: "noch im Labor" },
  },
];

/** What only the first of the two labs measures, one of it not finished yet. */
export const onlyNorth: WithinLimitsItem[] = [
  { name: "Eisen", unit: "µmol/l", value: 17.4, limits: { good: { from: 10, to: 28 } } },
  { name: "Kupfer", unit: "µmol/l", value: 27.5, limits: { good: { from: 11, to: 22 } } },
  {
    name: "Folsäure",
    unit: "nmol/l",
    value: 19,
    counting: true,
    limits: { good: { from: 10, to: 42 } },
  },
];

/** Planned and measured, on both sides of nought, each with a stretch that is only a little off. */
export const rooms: WithinLimitsItem[] = [
  {
    name: "Backstube",
    other: 21,
    value: 21.4,
    limits: { good: { from: 19, to: 23 }, fair: { from: 17, to: 26 } },
  },
  {
    name: "Kühlraum",
    other: 4,
    value: 7.6,
    limits: { good: { from: 2, to: 6 }, fair: { from: 1, to: 8 } },
  },
  {
    name: "Tiefkühler im Keller",
    other: -20,
    value: -12.4,
    limits: { good: { to: -18 }, fair: { to: -15 } },
  },
  {
    name: "Gärschrank",
    other: 27,
    value: 23.2,
    limits: { good: { from: 25, to: 30 }, fair: { from: 24, to: 32 } },
  },
];

export const degrees = { style: "unit", unit: "celsius", maximumFractionDigits: 1 } as const;

export const roomWords = {
  over: "zu warm",
  under: "zu kalt",
} satisfies Partial<WithinLimitsWords>;

/** What can be the matter with a row, each named after it. */
export const hard: WithinLimitsItem[] = [
  {
    name: "Genau auf der Grenze",
    other: 7,
    value: 8,
    limits: { good: { to: 8 }, fair: { to: 16 } },
  },
  { name: "Null von beiden", other: 0, value: 0, limits: { good: { to: 3 }, fair: { to: 6 } } },
  {
    name: "Weit hinter der letzten Grenze",
    other: 260,
    value: 1900,
    limits: { good: { to: 40 }, fair: { to: 90 } },
  },
  {
    name: "Noch nicht fertig gezählt",
    other: 12,
    value: 31,
    counting: true,
    limits: { good: { to: 20 }, fair: { to: 45 } },
  },
  {
    name: "Nur gut oder schlecht",
    other: 5,
    value: 9,
    limits: { good: { to: 6 } },
  },
  { name: "Ohne Grenzen", other: 312, value: 288 },
  {
    name: "Zu wenig, um etwas zu sagen",
    other: 0.97,
    value: null,
    missing: "zu wenige Fahrten",
    format: percent,
    max: 1,
    limits: { good: { from: 0.92 }, fair: { from: 0.83 } },
  },
  {
    name: "Durchschnittliche Bearbeitungszeit einer Rücksendung bis zur Gutschrift",
    other: 30,
    value: 52,
    format: hours,
    limits: { good: { to: 48 }, fair: { to: 72 } },
  },
];

/** How long each step of a call takes, from seconds to hours, one a hair past its limit. */
export const calls: WithinLimitsItem[] = [
  {
    name: "Ansage vor dem Klingeln",
    other: 6.8,
    value: 7.53,
    limits: { good: { to: 7.5 }, fair: { to: 12 } },
  },
  {
    name: "Bis jemand abhebt",
    other: 47,
    value: 24,
    limits: { good: { to: 30 }, fair: { to: 60 } },
  },
  { name: "Gespräch", other: 205, value: 260, limits: { good: { to: 300 }, fair: { to: 480 } } },
  {
    name: "Rückruf des Arztes",
    other: 9000,
    value: 16_200,
    limits: { good: { to: 7200 }, fair: { to: 14_400 } },
  },
];

/** Parts held against their drawing: written to a tenth, two of them are only just past a limit. */
export const parts: WithinLimitsItem[] = [
  { name: "Welle", other: 25.04, value: 25.104, limits: { good: { from: 24.9, to: 25.1 } } },
  { name: "Nut", other: 4.02, value: 4.1, limits: { good: { from: 3.9, to: 4.1 } } },
  { name: "Platte", other: 7.896, value: 7.93, limits: { good: { from: 7.9, to: 8.1 } } },
  { name: "Bohrung", other: 14.3, value: 14.21, limits: { good: { from: 13.9, to: 14.1 } } },
];

export const millimetres = { style: "unit", unit: "millimeter", maximumFractionDigits: 1 } as const;
