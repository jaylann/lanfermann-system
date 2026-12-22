/**
 * The records the stories with unknown numbers show: the pages of a tree nursery's website, each
 * with its figures over 28 days. Many rates are far below one percent, and real zeros, unknown
 * numbers and empty ones stand next to each other. The nursery and its figures are made up.
 * Story code only; not exported.
 */
import type {
  DatabaseItem,
  DatabaseNumberProperty,
  DatabaseProperty,
  DatabaseUnknown,
  DatabaseViewConfig,
} from "./types";

/** Why a figure is missing, by the code its record keeps beside it (`klickrateGrund`). */
const REASONS = {
  wenige: { word: "zu wenige", reason: "Unter 10 Klicks im Zeitraum" },
  ohne: { word: "k. A.", reason: "Auf dieser Seite wird nicht gemessen" },
  quelle: { word: "k. A.", reason: "Die Quelle hat nicht geantwortet" },
} satisfies Record<string, DatabaseUnknown>;
type Reason = keyof typeof REASONS;
const isReason = (code: unknown): code is Reason => typeof code === "string" && code in REASONS;

const reasonKey = (id: string) => `${id}Grund`;

const figure = (
  id: string,
  label: string,
  more: Partial<Omit<DatabaseNumberProperty, "id" | "label" | "type">> = {},
): DatabaseNumberProperty => ({
  id,
  label,
  type: "number",
  readOnly: true,
  unknown: ({ values }) => {
    const code = values[reasonKey(id)];
    return isReason(code) ? REASONS[code] : null;
  },
  ...more,
});

const AREA: DatabaseProperty = {
  id: "bereich",
  label: "Bereich",
  type: "select",
  options: [
    { id: "sortiment", label: "Sortiment", color: "green" },
    { id: "ratgeber", label: "Ratgeber", color: "blue" },
    { id: "betrieb", label: "Betrieb", color: "brown" },
  ],
};

const against = { context: "Gegenüber den 28 Tagen davor" };

/** The 14 figures of a page, in the order of their columns. */
export const FIGURES: DatabaseNumberProperty[] = [
  figure("klicks", "Klicks"),
  figure("klickrate", "Klickrate", {
    format: "percent",
    decimals: 2,
    change: { from: "klickrateDavor", ...against },
  }),
  figure("position", "Position", { decimals: 1 }),
  figure("anfragequote", "Anfragequote", { format: "percent", decimals: 2 }),
  figure("anfragen", "Anfragen"),
  figure("einblendungen", "Einblendungen"),
  figure("besuche", "Besuche"),
  figure("absprungrate", "Absprungrate", { format: "percent" }),
  figure("verweildauer", "Verweildauer", { format: "duration" }),
  figure("umsatz", "Umsatz", { format: "money", decimals: 0 }),
  figure("fehlerquote", "Fehlerquote", { format: "percent", decimals: 2 }),
  figure("ladezeit", "Ladezeit", { format: "duration", unit: "ms" }),
  figure("verweise", "Verweise"),
  figure("downloads", "Downloads"),
];

export const PAGE_PROPERTIES: DatabaseProperty[] = [AREA, ...FIGURES];

/** The same with a word as long as one gets, for figures that cannot be worked out. */
export const PAGE_PROPERTIES_LONG: DatabaseProperty[] = [
  AREA,
  ...FIGURES.map((property): DatabaseNumberProperty => ({
    ...property,
    unknown: (item) => {
      const said = property.unknown?.(item);
      return said ? { ...said, word: "nicht auswertbar" } : null;
    },
  })),
];

/** The same without a word for what is missing: every such cell is empty. */
export const PAGE_PROPERTIES_WITHOUT: DatabaseProperty[] = [
  AREA,
  ...FIGURES.map((property) => ({ ...property, unknown: undefined })),
];

/** A figure of a page: a number, why it is unknown, or `null` where there is simply none. */
type Cell = number | Reason | null;

const page = (
  id: string,
  title: string,
  bereich: string,
  cells: readonly Cell[],
  before: number | null = null,
): DatabaseItem => {
  const values: Record<string, string | number | null> = { bereich, klickrateDavor: before };
  FIGURES.forEach((property, index) => {
    const cell = cells[index] ?? null;
    if (typeof cell === "string") values[reasonKey(property.id)] = cell;
    else values[property.id] = cell;
  });
  return { id, title, values };
};

export const PAGE_ITEMS: DatabaseItem[] = [
  // prettier-ignore
  page("start", "Startseite", "betrieb",
    [1284, 0.0342, 4.2, 0.0121, 15, 37_544, 4210, 0.41, 96, 8420, 0.0004, 1180, 212, 0], 0.0318),
  // prettier-ignore
  page("obst", "Obstbäume für kleine Gärten", "sortiment",
    [212, 0.0008, 11.4, 0.000004, 1, 265_000, 640, 0.58, 142, 1290, 0, 1640, 38, null], 0.0004),
  // prettier-ignore
  page("hecke", "Heckenpflanzen", "sortiment",
    [96, 0.0004, 18.7, 0, 0, 240_000, 310, 0.63, 88, 0, 0.0012, 2310, 12, null], 0.0009),
  // prettier-ignore
  page("schnitt", "Obstbaumschnitt im Winter", "ratgeber",
    [7, "wenige", 32.1, "wenige", 0, 9120, 24, "wenige", 203, null, 0, 1420, 3, 118]),
  // prettier-ignore
  page("boden", "Boden vorbereiten", "ratgeber",
    [0, 0, 64.8, "wenige", 0, 1870, 3, "wenige", "wenige", null, 0, 990, 0, 0], 0),
  // prettier-ignore
  page("giessen", "Richtig gießen im ersten Jahr", "ratgeber",
    ["quelle", "quelle", "quelle", 0.0009, "ohne", "quelle", 1130, 0.37, 251, null, 0.0007, 1210, 19, 64]),
  // prettier-ignore
  page("team", "Unser Team", "betrieb",
    [31, 0.0156, 7.9, "ohne", "ohne", 1987, "ohne", "ohne", "ohne", "ohne", "ohne", 1080, 5, null], 0.0156),
  // Nothing is known of it yet, and the page says so of nothing.
  page("neu", "Beerensträucher", "sortiment", []),
];

const PLANTS = [
  "Apfel",
  "Birne",
  "Quitte",
  "Felsenbirne",
  "Hainbuche",
  "Liguster",
  "Eibe",
  "Flieder",
];
const TOPICS = ["pflanzen", "schneiden", "düngen", "umsetzen", "im Topf", "am Hang", "als Hecke"];

/** A number from 0 up to 1 that depends on its seed alone, so every run draws the same table. */
const chance = (seed: number) => {
  const wave = Math.sin(seed * 12.9898) * 43_758.5453;
  return wave - Math.floor(wave);
};

/** The most a figure of the many pages takes, in the order of `FIGURES`. */
const MOST = [900, 0.02, 80, 0.01, 12, 90_000, 2400, 0.9, 400, 4800, 0.004, 4200, 90, 300];

/** A page's position is a mean from 1 on, never 0; the other large figures are counts. */
const POSITION = FIGURES.findIndex(({ id }) => id === "position");

/**
 * As many pages as a large site has: about a third of their figures unknown, or the share given,
 * and a tenth 0.
 */
export const manyPages = (count: number, unknown = 0.32): DatabaseItem[] =>
  Array.from({ length: count }, (_, row) => {
    const cells = MOST.map((most, column): Cell => {
      const draw = chance(row * 31 + column * 7 + 1);
      if (draw < unknown * 0.625) return "wenige";
      if (draw < unknown) return "ohne";
      if (draw < unknown + 0.1 && column !== POSITION) return 0;
      if (draw < unknown + 0.15) return null;
      const value = chance(row * 17 + column * 13 + 5) * most;
      return most <= 1 ? value : column === POSITION ? Math.max(1, value) : Math.round(value);
    });
    const plant = PLANTS[row % PLANTS.length] ?? "";
    const topic = TOPICS[row % TOPICS.length] ?? "";
    const area = ["sortiment", "ratgeber", "betrieb"][row % 3] ?? "betrieb";
    return page(`seite-${row}`, `${plant} ${topic}, Teil ${row + 1}`, area, cells);
  });

const ALL = FIGURES.map(({ id }) => id);

export const PAGE_VIEWS: DatabaseViewConfig[] = [
  { id: "tabelle", label: "Seiten", type: "table", shown: ALL.slice(0, 6) },
  { id: "alle", label: "Alle Zahlen", type: "table", shown: ALL },
  {
    id: "gruppen",
    label: "Nach Bereich",
    type: "table",
    groupBy: "bereich",
    shown: ALL.slice(0, 6),
  },
  { id: "liste", label: "Liste", type: "list", shown: ALL.slice(0, 4) },
  { id: "tafel", label: "Tafel", type: "board", groupBy: "bereich", shown: ALL.slice(0, 6) },
];
