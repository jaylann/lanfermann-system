/**
 * The reviews of a made-up bakery's shop, for the stories of a rating: the stars somebody gave,
 * one review without any and one whose stars nobody knows; and its goods with their averages.
 */
import type {
  DatabaseItem,
  DatabaseProperty,
  DatabaseRatingProperty,
  DatabaseViewConfig,
} from "./types";

export const STARS: DatabaseRatingProperty = {
  id: "sterne",
  label: "Sterne",
  type: "rating",
  unknown: ({ values }) =>
    values.alt === true ? { word: "k. A.", reason: "Im alten Laden gab es keine Sterne" } : null,
};

export const REVIEW_PROPERTIES: DatabaseProperty[] = [
  STARS,
  {
    id: "ware",
    label: "Ware",
    type: "select",
    options: [
      { id: "brot", label: "Holzofenbrot", color: "brown" },
      { id: "kuchen", label: "Obstkuchen", color: "pink" },
      { id: "abo", label: "Brotkiste im Abo", color: "yellow" },
    ],
  },
  {
    id: "antwort",
    label: "Antwort",
    type: "status",
    options: [
      { id: "offen", label: "Offen", color: "gray", phase: "todo" },
      { id: "entwurf", label: "Entwurf", color: "blue", phase: "doing" },
      { id: "fertig", label: "Beantwortet", color: "green", phase: "done" },
    ],
  },
  { id: "von", label: "Von", type: "text" },
  { id: "am", label: "Geschrieben am", type: "date" },
  { id: "hilfreich", label: "Hilfreich", type: "number" },
];

/** The same reviews as a shop shows them: written by its customers, changed by nobody. */
export const READ_ONLY_PROPERTIES = REVIEW_PROPERTIES.map((property) => ({
  ...property,
  readOnly: property.id !== "antwort",
}));

function review(
  id: string,
  title: string,
  sterne: number | null,
  ware: string,
  antwort: string,
  von: string,
  am: string,
  hilfreich: number,
): DatabaseItem {
  return { id, title, values: { sterne, ware, antwort, von, am, hilfreich } };
}

const OLD = review(
  "alt",
  "Seit der Eröffnung dabei",
  null,
  "brot",
  "fertig",
  "Ute Barth",
  "2026-12-13",
  0,
);

export const REVIEWS: DatabaseItem[] = [
  review("kruste", "Kruste wie früher", 5, "brot", "fertig", "Klara Moser", "2026-12-18", 14),
  review("druck", "Kam zerdrückt an", 2, "abo", "offen", "Timo Reiter", "2026-12-18", 9),
  review("klein", "Gut, aber klein", 4, "brot", "entwurf", "Ayla Demir", "2026-12-17", 3),
  review("jahr", "Seit einem Jahr zufrieden", 5, "abo", "fertig", "Paul Senft", "2026-12-17", 21),
  review("sorte", "Falsche Sorte geliefert", 1, "abo", "offen", "Greta Lindner", "2026-12-16", 6),
  review("sauer", "Zwetschgen etwas sauer", 3, "kuchen", "fertig", "Nils Arendt", "2026-12-15", 0),
  review("ohne", "Ohne Sterne, nur Text", null, "brot", "offen", "Hanna Vogt", "2026-12-15", 1),
  review("woche", "Hält eine Woche frisch", 5, "brot", "fertig", "Jan Opitz", "2026-12-14", 11),
  { ...OLD, values: { ...OLD.values, alt: true } },
  review("beste", "Bester Kuchen der Stadt", 5, "kuchen", "fertig", "Samir Aziz", "2026-12-12", 17),
  review("dunkel", "Zu dunkel gebacken", 3, "brot", "entwurf", "Lotte Kern", "2026-12-12", 2),
  review(
    "pause",
    "Abo lässt sich nicht pausieren",
    2,
    "abo",
    "offen",
    "Emil Stark",
    "2026-12-11",
    8,
  ),
  review("karton", "Verpackung ist viel besser", 4, "abo", "fertig", "Ida Wolff", "2026-12-10", 4),
  review("kinder", "Kinder lieben ihn", 4, "kuchen", "fertig", "Marek Nowak", "2026-12-09", 5),
];

/** What a search for „brot“ finds: one title longer than a phone, and one review without stars. */
export const BREAD_REVIEWS: DatabaseItem[] = [
  review("bestes", "Bestes Brot seit Jahren", 5, "brot", "fertig", "Klara Moser", "2026-12-18", 14),
  review(
    "urlaub",
    "Brotkiste lässt sich im Urlaub nicht pausieren und kam trotzdem",
    1,
    "abo",
    "offen",
    "Emil Stark",
    "2026-12-17",
    9,
  ),
  review("brot", "Brot kam zerdrückt an", 2, "abo", "entwurf", "Timo Reiter", "2026-12-16", 6),
  review(
    "frage",
    "Frage zum glutenfreien Brot",
    null,
    "brot",
    "offen",
    "Hanna Vogt",
    "2026-12-15",
    0,
  ),
  review(
    "dinkel",
    "Dinkelbrot gut, aber klein",
    4,
    "brot",
    "fertig",
    "Ayla Demir",
    "2026-12-14",
    3,
  ),
  review("roggen", "Roggenbrot zu dunkel", 3, "brot", "offen", "Lotte Kern", "2026-12-12", 2),
];

/** The same given out of ten, one as an average. */
export const BREAD_REVIEWS_OF_TEN: DatabaseItem[] = BREAD_REVIEWS.map((item) => {
  const { sterne } = item.values;
  const ofTen = item.id === "brot" ? 4.6 : typeof sterne === "number" ? sterne * 2 - 1 : null;
  return { ...item, values: { ...item.values, sterne: ofTen } };
});

const ALL = REVIEW_PROPERTIES.map(({ id }) => id);

export const REVIEW_VIEWS: DatabaseViewConfig[] = [
  { id: "alle", label: "Alle", type: "table", shown: ALL },
  { id: "sterne", label: "Nach Sternen", type: "table", groupBy: "sterne", shown: ALL },
  {
    id: "schlechte",
    label: "Schlechte",
    type: "table",
    shown: ALL,
    filters: [{ property: "sterne", values: ["1", "2"] }],
  },
  {
    id: "tafel",
    label: "Tafel",
    type: "board",
    groupBy: "sterne",
    shown: ["ware", "antwort", "von"],
  },
  {
    id: "antworten",
    label: "Antworten",
    type: "board",
    groupBy: "antwort",
    shown: ["sterne", "ware", "am"],
  },
  { id: "liste", label: "Liste", type: "list", shown: ["ware", "sterne", "am"] },
];

/** The averages of many reviews, which need the number beside the stars. */
export const GOODS_PROPERTIES: DatabaseProperty[] = [
  { id: "schnitt", label: "Sterne", type: "rating", readOnly: true },
  { id: "zahl", label: "Schnitt", type: "number", readOnly: true },
  { id: "menge", label: "Bewertungen", type: "number", readOnly: true },
];

const goods: readonly (readonly [id: string, title: string, average: number, count: number])[] = [
  ["brot", "Holzofenbrot", 4.95, 1284],
  ["roggen", "Roggenlaib", 5, 12],
  ["seelen", "Dinkelseelen", 4.7, 389],
  ["kiste", "Brotkiste im Abo", 4.4, 962],
  ["blech", "Obstkuchen vom Blech", 4.05, 218],
  ["ecken", "Nussecken", 4, 41],
  ["datschi", "Zwetschgendatschi", 3.6, 97],
  ["glutenfrei", "Glutenfreies Brot", 2.3, 58],
];

export const GOODS: DatabaseItem[] = goods.map(([id, title, average, count]) => ({
  id,
  title,
  values: { schnitt: average, zahl: average, menge: count },
}));
