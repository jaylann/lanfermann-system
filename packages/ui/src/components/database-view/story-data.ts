/**
 * The records the stories of a `DatabaseView` show: the jobs of a joinery, Schreinerei Huber,
 * from the first enquiry to the paid invoice. Story code only; not exported.
 */
import {
  CookingPotIcon,
  Door01Icon,
  DrawingCompassIcon,
  Sofa01Icon,
  Stairs01Icon,
  Tree06Icon,
  Wrench01Icon,
} from "@hugeicons/core-free-icons";

import type { DatabaseItem, DatabaseProperty, DatabaseViewConfig } from "./types";

export const STATUS: DatabaseProperty = {
  id: "status",
  label: "Status",
  type: "status",
  options: [
    { id: "anfrage", label: "Anfrage", color: "gray", phase: "todo" },
    { id: "angebot", label: "Angebot", color: "blue", phase: "todo" },
    { id: "arbeit", label: "In Arbeit", color: "orange", phase: "doing" },
    { id: "abnahme", label: "Abnahme", color: "purple", phase: "doing" },
    { id: "fertig", label: "Abgeschlossen", color: "green", phase: "done" },
  ],
};

export const KIND: DatabaseProperty = {
  id: "art",
  label: "Art",
  type: "select",
  options: [
    { id: "moebel", label: "Möbel", color: "brown", icon: Sofa01Icon },
    { id: "kueche", label: "Küche", color: "yellow", icon: CookingPotIcon },
    { id: "treppe", label: "Treppe", color: "purple", icon: Stairs01Icon },
    { id: "tueren", label: "Fenster und Türen", color: "blue", icon: Door01Icon },
    { id: "aussen", label: "Außen", color: "green", icon: Tree06Icon },
    { id: "reparatur", label: "Reparatur", color: "red", icon: Wrench01Icon },
  ],
};

export const TAGS: DatabaseProperty = {
  id: "hinweise",
  label: "Hinweise",
  type: "multiSelect",
  options: [
    { id: "eilt", label: "Eilt", color: "red" },
    { id: "aufmass", label: "Aufmaß fehlt", color: "yellow" },
    { id: "material", label: "Material bestellt", color: "green" },
    { id: "montage", label: "Montage geplant", color: "pink" },
  ],
};

export const PEOPLE: DatabaseProperty = {
  id: "wer",
  label: "Zuständig",
  type: "person",
  multiple: true,
  people: [
    { id: "maria", name: "Maria Huber" },
    { id: "jonas", name: "Jonas Weiß" },
    { id: "lena", name: "Lena Aigner" },
    { id: "tobias", name: "Tobias Brandner" },
  ],
};

export const CUSTOMER: DatabaseProperty = { id: "kunde", label: "Kunde", type: "text" };
export const DUE: DatabaseProperty = { id: "termin", label: "Termin", type: "date" };
export const AMOUNT: DatabaseProperty = {
  id: "betrag",
  label: "Betrag",
  type: "number",
  format: "money",
};
export const PAID: DatabaseProperty = { id: "bezahlt", label: "Bezahlt", type: "checkbox" };
export const PLAN: DatabaseProperty = {
  id: "plan",
  label: "Zeichnung",
  type: "url",
  icon: DrawingCompassIcon,
};

export const PROPERTIES: DatabaseProperty[] = [
  STATUS,
  CUSTOMER,
  PEOPLE,
  DUE,
  KIND,
  TAGS,
  AMOUNT,
  PAID,
  PLAN,
];

type Row = [
  id: string,
  title: string,
  status: string | null,
  customer: string,
  people: string[],
  due: string | null,
  kind: string | null,
  tags: string[],
  amount: number | null,
  paid?: boolean,
];

const ROWS: Row[] = [
  [
    "a1",
    "Esstisch aus Eiche, 2,40 m",
    "arbeit",
    "Familie Brandl",
    ["maria", "jonas"],
    "2026-12-12",
    "moebel",
    ["material"],
    3480,
  ],
  [
    "a2",
    "Theke für das Café Kornblume",
    "angebot",
    "Café Kornblume",
    ["lena"],
    "2026-12-18",
    "moebel",
    [],
    6200,
  ],
  [
    "a3",
    "Treppe ölen und zwei Stufen tauschen",
    "anfrage",
    "Familie Öztürk",
    [],
    null,
    "treppe",
    ["aufmass"],
    null,
  ],
  [
    "a4",
    "Haustür einpassen",
    "abnahme",
    "Praxis Dr. Sommer",
    ["tobias"],
    "2026-12-05",
    "tueren",
    ["montage"],
    2150,
  ],
  [
    "a5",
    "Kinderbett mit Rausfallschutz",
    "fertig",
    "Familie Weber",
    ["maria"],
    "2026-11-28",
    "moebel",
    [],
    890,
    true,
  ],
  [
    "a6",
    "Schiebetüren für den Flur",
    "arbeit",
    "Familie Lindner",
    ["jonas", "tobias"],
    "2026-12-09",
    "tueren",
    ["eilt"],
    1740,
  ],
  [
    "a7",
    "Bücherregal über Eck",
    "angebot",
    "Buchhandlung Seidl",
    ["lena"],
    "2026-12-20",
    "moebel",
    [],
    2980,
  ],
  [
    "a8",
    "Fensterläden streichen",
    "anfrage",
    "Gasthof zur Post",
    [],
    "2027-01-15",
    "reparatur",
    [],
    null,
  ],
  [
    "a9",
    "Küchenfronten erneuern",
    "arbeit",
    "Familie Brandl",
    ["maria"],
    "2026-12-16",
    "kueche",
    ["material", "montage"],
    4120,
  ],
  [
    "a10",
    "Garderobe nach Maß",
    "fertig",
    "Kanzlei Ritter",
    ["lena"],
    "2026-11-20",
    "moebel",
    [],
    1380,
    true,
  ],
  [
    "a11",
    "Wasserschaden am Parkett",
    "anfrage",
    "Familie Huber",
    ["tobias"],
    null,
    "reparatur",
    ["eilt"],
    null,
  ],
  [
    "a12",
    "Terrassendielen aus Lärche",
    "angebot",
    "Familie Kaya",
    ["jonas"],
    "2027-01-09",
    "aussen",
    ["aufmass"],
    5400,
  ],
  [
    "a13",
    "Schreibtisch mit Kabelkanal",
    "abnahme",
    "Agentur Blau",
    ["jonas"],
    "2026-12-04",
    "moebel",
    [],
    1960,
  ],
  [
    "a14",
    "Waschtischunterschrank",
    "fertig",
    "Familie Roth",
    ["tobias"],
    "2026-11-26",
    "moebel",
    [],
    740,
  ],
];

export const ITEMS: DatabaseItem[] = ROWS.map(
  ([id, title, status, customer, people, due, kind, tags, amount, paid = false]) => ({
    id,
    title,
    values: {
      status,
      kunde: customer,
      wer: people,
      termin: due,
      art: kind,
      hinweise: tags,
      betrag: amount,
      bezahlt: paid,
      plan: id === "a1" ? "https://www.huber-holz.de/plaene/esstisch-brandl.pdf" : null,
    },
  }),
);

export const VIEWS: DatabaseViewConfig[] = [
  {
    id: "board",
    label: "Board",
    type: "board",
    groupBy: "status",
    shown: ["kunde", "hinweise", "wer", "termin"],
  },
  {
    id: "liste",
    label: "Liste",
    type: "list",
    groupBy: "status",
    shown: ["art", "wer", "termin", "betrag"],
  },
  {
    id: "tabelle",
    label: "Tabelle",
    type: "table",
    shown: ["status", "art", "wer", "termin", "betrag", "bezahlt"],
  },
];
