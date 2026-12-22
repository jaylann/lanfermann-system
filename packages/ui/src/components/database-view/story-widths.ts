/**
 * The records the width stories of a `DatabaseView` show: a studio's channels with twelve
 * figures each, and the posts it plans, with chips and texts in several lengths. Story code
 * only; not exported.
 */
import {
  Bookmark02Icon,
  ChartLineData01Icon,
  Coins01Icon,
  Comment01Icon,
  Cursor01Icon,
  FavouriteIcon,
  InstagramIcon,
  Linkedin01Icon,
  Mail01Icon,
  RepeatIcon,
  Timer02Icon,
  UserAdd01Icon,
  UserMultiple02Icon,
  ViewIcon,
  YoutubeIcon,
} from "@hugeicons/core-free-icons";

import type { DatabaseItem, DatabaseProperty, DatabaseViewConfig } from "./types";

const AGAINST = "Gegenüber den 30 Tagen davor";

/** A count with its change against the 30 days before. */
const count = (
  id: string,
  label: string,
  icon: DatabaseProperty["icon"],
  more: Partial<Extract<DatabaseProperty, { type: "number" }>> = {},
): DatabaseProperty => ({
  id,
  label,
  type: "number",
  icon,
  readOnly: true,
  change: { from: `${id}Davor`, context: AGAINST },
  ...more,
});

/** Twelve figures, each with its change. */
export const FIGURES: DatabaseProperty[] = [
  count("aufrufe", "Aufrufe", ViewIcon),
  count("reichweite", "Reichweite", UserMultiple02Icon),
  count("follower", "Follower", UserAdd01Icon),
  count("likes", "Likes", FavouriteIcon),
  count("antworten", "Antworten", Comment01Icon),
  count("geteilt", "Geteilt", RepeatIcon),
  count("gemerkt", "Gemerkt", Bookmark02Icon),
  count("klicks", "Klicks", Cursor01Icon),
  count("besuche", "Profilbesuche", ViewIcon),
  count("rate", "Interaktionsrate", ChartLineData01Icon, { format: "percent" }),
  count("dauer", "Ansehdauer", Timer02Icon, { format: "duration" }),
  count("kosten", "Kosten je Beitrag", Coins01Icon, {
    format: "money",
    change: { from: "kostenDavor", good: "down", context: AGAINST },
  }),
];

/** What the channels hold, in the order of `FIGURES`: now, and the 30 days before. */
type Channel = [title: string, now: number[], before: (number | null)[]];

const CHANNELS: Channel[] = [
  [
    "Bäckerei Lindenhof am Viktualienmarkt",
    [18_420, 11_208, 4312, 912, 58, 23, 141, 1204, 388, 0.0534, 754, 4.2],
    [12_960, 9870, 4120, 871, 61, 9, 96, 1377, 341, 0.044, 811, 5.6],
  ],
  [
    "Freiwillige Feuerwehr Oberammergau",
    [104_317, 61_940, 12_870, 6240, 388, 1207, 512, 2041, 1893, 0.0812, 3125, 1.9],
    [71_052, 48_200, 11_034, 4180, 402, 640, 377, 2204, 1240, 0.0671, 2890, 2.4],
  ],
  [
    "Kulturverein Alte Ziegelei",
    [6240, 4180, 1920, 288, 14, 31, 42, 176, 95, 0.0268, 412, 2.75],
    [6180, 4302, 1871, 240, 19, 12, 42, 203, 88, 0.034, 398, 2.75],
  ],
  // Begun twelve days ago: nothing to be held against.
  [
    "Schreinerei Huber und Söhne",
    [842, 590, 212, 37, 6, 4, 11, 29, 40, 0.0558, 96, 0.8],
    [null, null, null, null, null, null, null, null, null, null, null, null],
  ],
  [
    "Buchhandlung Seitenweise, Lesekreis am Donnerstag",
    [31_054, 20_118, 7405, 1960, 212, 341, 688, 902, 614, 0.0961, 1840, 3.1],
    [39_870, 24_006, 7390, 2215, 187, 402, 540, 1130, 702, 0.0934, 2012, 2.6],
  ],
  [
    "Naturfreibad Waldsee",
    [9120, 7015, 2604, 540, 73, 118, 64, 233, 310, 0.0412, 268, 0.95],
    [3105, 2480, 2190, 196, 22, 41, 12, 87, 104, 0.0298, 151, 1.3],
  ],
];

/** Who runs each of them, in the order of `CHANNELS`. */
const RUN_BY = ["betrieb", "ehrenamt", "ehrenamt", "betrieb", "betrieb", "gemeinde"];

/** The figures after an option: a chip that must hold its own beside values that are never cut. */
export const RUN_FIGURES: DatabaseProperty[] = [
  {
    id: "traeger",
    label: "Träger",
    type: "select",
    options: [
      { id: "betrieb", label: "Familienbetrieb", color: "blue" },
      { id: "ehrenamt", label: "Ehrenamt", color: "green" },
      { id: "gemeinde", label: "Gemeinde Waldsee", color: "yellow" },
    ],
  },
  ...FIGURES,
];

export const CHANNEL_ITEMS: DatabaseItem[] = CHANNELS.map(([title, now, before], row) => ({
  id: `kanal-${row}`,
  title,
  values: {
    traeger: RUN_BY[row] ?? null,
    ...Object.fromEntries(
      FIGURES.flatMap(({ id }, index) => [
        [id, now[index] ?? null],
        [`${id}Davor`, before[index] ?? null],
      ]),
    ),
  },
}));

export const channelView = (figures: number): DatabaseViewConfig => ({
  id: "liste",
  label: "Kanäle",
  type: "list",
  shown: FIGURES.slice(0, figures).map(({ id }) => id),
});

/** The posts a studio plans: a state, where it goes, its themes, and what is still open. */
export const POST_PROPERTIES: DatabaseProperty[] = [
  {
    id: "stand",
    label: "Stand",
    type: "status",
    options: [
      { id: "idee", label: "Idee", color: "gray", phase: "todo" },
      { id: "rueckmeldung", label: "Wartet auf Rückmeldung", color: "yellow", phase: "doing" },
      { id: "freigabe", label: "In Freigabe", color: "orange", phase: "doing" },
      { id: "fertig", label: "Veröffentlicht", color: "green", phase: "done" },
    ],
  },
  {
    id: "kanal",
    label: "Kanal",
    type: "select",
    options: [
      { id: "instagram", label: "Instagram", color: "pink", icon: InstagramIcon },
      { id: "linkedin", label: "LinkedIn Unternehmensseite", color: "blue", icon: Linkedin01Icon },
      { id: "newsletter", label: "Newsletter", color: "purple", icon: Mail01Icon },
      { id: "youtube", label: "YouTube", color: "red", icon: YoutubeIcon },
    ],
  },
  {
    id: "themen",
    label: "Themen",
    type: "multiSelect",
    options: [
      { id: "rezepte", label: "Rezepte", color: "orange" },
      { id: "nachhaltig", label: "Nachhaltigkeit", color: "green" },
      { id: "kulissen", label: "Hinter den Kulissen", color: "brown" },
      { id: "termine", label: "Veranstaltungen", color: "purple" },
    ],
  },
  { id: "notiz", label: "Noch offen", type: "text" },
  { id: "erscheint", label: "Erscheint", type: "date", time: true },
  {
    id: "wer",
    label: "Zuständig",
    type: "person",
    multiple: true,
    people: [
      { id: "maria", name: "Maria Huber" },
      { id: "jonas", name: "Jonas Weiß" },
      { id: "lena", name: "Lena Aigner" },
    ],
  },
  count("aufrufe", "Aufrufe", ViewIcon),
  count("rate", "Interaktionsrate", ChartLineData01Icon, { format: "percent" }),
  {
    id: "art",
    label: "Art",
    type: "select",
    options: [
      { id: "foto", label: "Foto", color: "default" },
      { id: "kurzfilm", label: "Kurzfilm", color: "default" },
      { id: "text", label: "Text", color: "default" },
    ],
  },
  { id: "seite", label: "Zielseite", type: "url" },
  { id: "geprueft", label: "Geprüft", type: "checkbox" },
];

type Post = [
  title: string,
  stand: string,
  kanal: string,
  themen: string[],
  notiz: string | null,
  erscheint: string | null,
  wer: string[],
  aufrufe: [number, number | null] | null,
  rate: [number, number | null] | null,
  art: string,
  seite: string | null,
  geprueft: boolean,
];

const POSTS: Post[] = [
  [
    "Warum die Herbstkarte ohne Kürbissuppe auskommt",
    "freigabe",
    "instagram",
    ["rezepte", "nachhaltig"],
    "Bildrechte mit der Fotografin klären",
    "2026-12-28T09:30",
    ["maria", "jonas"],
    [18_420, 12_960],
    [0.0534, 0.044],
    "foto",
    "https://lindenhof.example/herbst",
    true,
  ],
  [
    "Ein Tag in der Backstube",
    "fertig",
    "youtube",
    ["kulissen"],
    null,
    "2026-12-19T17:00",
    ["lena"],
    [104_317, 71_052],
    [0.0812, 0.0671],
    "kurzfilm",
    "https://alte-ziegelei.example/backstube",
    true,
  ],
  [
    "Einladung zum Adventssingen auf dem Marktplatz",
    "rueckmeldung",
    "newsletter",
    ["termine", "kulissen", "nachhaltig"],
    "Uhrzeit vom Kulturverein bestätigen lassen",
    "2026-12-23T08:00",
    ["maria"],
    null,
    null,
    "text",
    "https://alte-ziegelei.example/advent",
    false,
  ],
  [
    "Wir suchen eine Auszubildende für das Büro",
    "rueckmeldung",
    "linkedin",
    [],
    "Gehaltsspanne ergänzen",
    "2027-01-07T10:00",
    ["jonas", "lena"],
    [842, null],
    [0.0558, null],
    "text",
    "https://huber-soehne.example/ausbildung",
    false,
  ],
  [
    "Sauerteig in drei Schritten",
    "idee",
    "instagram",
    ["rezepte"],
    null,
    null,
    [],
    null,
    null,
    "kurzfilm",
    null,
    false,
  ],
];

export const POST_ITEMS: DatabaseItem[] = POSTS.map(
  (
    [title, stand, kanal, themen, notiz, erscheint, wer, aufrufe, rate, art, seite, geprueft],
    row,
  ) => ({
    id: `beitrag-${row}`,
    title,
    values: {
      stand,
      kanal,
      themen,
      notiz,
      erscheint,
      wer,
      aufrufe: aufrufe?.[0] ?? null,
      aufrufeDavor: aufrufe?.[1] ?? null,
      rate: rate?.[0] ?? null,
      rateDavor: rate?.[1] ?? null,
      art,
      seite,
      geprueft,
    },
  }),
);

export const POSTS_TABLE: DatabaseViewConfig = {
  id: "tabelle",
  label: "Beiträge",
  type: "table",
  shown: POST_PROPERTIES.map(({ id }) => id),
};
