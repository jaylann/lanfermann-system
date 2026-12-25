import type { FunnelRiverProps } from "./funnel-river";

// Sample flows of the `FunnelRiver` stories that run across. All of it is made up.

type Flow = Pick<FunnelRiverProps, "doors" | "data" | "ends">;

/** A door of one step: across the river it is one stream. */
const door = (name: string, value: number, kept?: number) => ({
  name,
  data: [{ name: "Eingang", value }],
  ...(kept !== undefined && { kept }),
});

/** A lost property office: most is never claimed, and from then on hardly anything is lost. */
export const lost: Flow = {
  doors: [
    door("Straßenbahn", 1_040, 187),
    door("Bahnhof", 870, 322),
    door("Bürgerhäuser", 610, 433),
    door("Schwimmbäder", 540, 151),
    door("Taxis", 210, 147),
  ],
  data: [
    { key: "in", name: "Abgegeben", value: 3_270, remark: "Depot Süd fehlt noch" },
    {
      key: "owner",
      name: "Besitzer gefunden",
      value: 1_240,
      left: [{ name: "ohne Hinweis", value: 2_030 }],
    },
    {
      key: "answer",
      name: "Geantwortet",
      value: 790,
      left: [{ name: "keine Antwort", value: 450 }],
    },
    {
      key: "fetched",
      name: "Abgeholt",
      value: 760,
      left: [{ name: "liegt noch bereit", value: 30, waits: true }],
    },
  ],
  ends: {
    name: "Bis zur Abholung",
    figure: "3 Tage",
    data: [
      { name: "Taschen", value: 241, figure: "3 Tage" },
      { name: "Ausweise", value: 207, figure: "2 Tage" },
      { name: "Handys", value: 188, figure: "1 Tag" },
      { name: "Schlüssel", value: 96, figure: "6 Tage" },
      { name: "Kleidung", value: 28, figure: "11 Tage" },
    ],
  },
};

/** The half year before it: fewer came in, and more of them were claimed. */
export const lostBefore: Flow = {
  doors: [
    door("Straßenbahn", 640, 205),
    door("Bahnhof", 710, 341),
    door("Bürgerhäuser", 380, 262),
    door("Schwimmbäder", 95, 38),
    door("Taxis", 265, 194),
  ],
  data: [
    { key: "in", name: "Abgegeben", value: 2_090 },
    {
      key: "owner",
      name: "Besitzer gefunden",
      value: 1_040,
      left: [{ name: "ohne Hinweis", value: 1_050 }],
    },
    {
      key: "answer",
      name: "Geantwortet",
      value: 905,
      left: [{ name: "keine Antwort", value: 135 }],
    },
    {
      key: "fetched",
      name: "Abgeholt",
      value: 860,
      left: [{ name: "liegt noch bereit", value: 45, waits: true }],
    },
  ],
  ends: {
    name: "Bis zur Abholung",
    figure: "4 Tage",
    data: [
      { name: "Taschen", value: 198, figure: "4 Tage" },
      { name: "Ausweise", value: 264, figure: "2 Tage" },
      { name: "Handys", value: 131, figure: "2 Tage" },
      { name: "Schlüssel", value: 177, figure: "5 Tage" },
      { name: "Kleidung", value: 90, figure: "9 Tage" },
    ],
  },
};

/** A town's new trees: two steps early on that nobody counts, a fault, the great loss late. */
export const trees: Flow = {
  doors: [door("Baumschulen", 630), door("Stadtgärtnerei", 214), door("Spenden", 68)],
  data: [
    { name: "Bestellt", value: 912 },
    { name: "Geprüft", value: null, figure: "zählt ab April" },
    { name: "Gelagert", value: null, figure: "zählt ab April" },
    {
      name: "Gepflanzt",
      value: 774,
      left: [
        { name: "noch unterwegs", value: 91, waits: true },
        { name: "ohne Standort", value: 38 },
        { name: "mit Pilzbefall", value: 9, tone: "warning" },
      ],
    },
    { name: "Angewachsen", value: 433, left: [{ name: "vertrocknet", value: 341 }] },
    { name: "Im zweiten Jahr", value: 411, left: [{ name: "abgebrochen", value: 22 }] },
  ],
  ends: {
    data: [
      { name: "kräftig", value: 148 },
      { name: "mittel", value: 86 },
      { name: "schwach", value: 77 },
      { name: "krank", value: 10, tone: "warning", remark: "5 davon Linden" },
      { name: "nicht angesehen", value: 90, unknown: true },
    ],
  },
};

/** Two steps and no door: nothing but who was asked and who came. */
export const blood: Flow = {
  data: [
    { name: "Eingeladen", value: 1_870 },
    { name: "Gespendet", value: 790, left: [{ name: "nicht gekommen", value: 1_080 }] },
  ],
};

/** Almost nothing is left, and that little falls into seven parts. */
export const thin: Flow = {
  data: [
    { name: "Ausgesät", value: 9_400 },
    { name: "Gekeimt", value: 512, left: [{ name: "nicht gekeimt", value: 8_888 }] },
  ],
  ends: {
    data: [
      { name: "Roggen", value: 171 },
      { name: "Hafer", value: 122 },
      { name: "Linsen", value: 88 },
      { name: "Mohn", value: 61 },
      { name: "Lein", value: 43 },
      { name: "Dill", value: 20 },
      { name: "Raps", value: 7 },
    ],
  },
};

/** The longest names, nine doors of which one brings almost nothing, and a last step at nought. */
export const longest: Flow = {
  doors: [
    door("Stellenportal der Bundesagentur für Arbeit", 3_412),
    door("Eigene Karriereseite", 1_208),
    door("Empfehlung aus dem Kollegium", 655),
    door("Hochschulmessen", 512),
    door("Berufsnetzwerke", 498),
    door("Initiativbewerbung", 212),
    door("Personalvermittlung", 96),
    door("Aushang", 41),
    door("Radio", 2),
  ],
  data: [
    { name: "Eingegangen", value: 6_780 },
    {
      name: "Unterlagen vollständig und gelesen",
      value: 5_240,
      left: [{ name: "Unterlagen unvollständig", value: 1_540 }],
    },
    {
      name: "Zum Gespräch eingeladen",
      value: 412,
      left: [
        { name: "Absage nach Aktenlage", value: 4_817 },
        { name: "Einladung nicht zustellbar", value: 11, tone: "warning" },
      ],
    },
    {
      name: "Vertrag unterschrieben",
      value: 0,
      left: [{ name: "noch keine Entscheidung", value: 412, waits: true }],
    },
  ],
};

/** Nothing has come yet. */
export const nothing: Flow = {
  doors: [door("Briefe", 0), door("Website", 0)],
  data: [
    { name: "Angesprochen", value: 0 },
    { name: "Zugesagt", value: 0 },
    { name: "Gespendet", value: 0 },
  ],
};

/**
 * A tool library: a step entered from elsewhere as well, one that counts nobody, one with more than
 * the step before, and losses that say no reason or only a part of it.
 */
export const tools: Flow = {
  data: [
    { name: "Im Katalog angesehen", value: 2_310 },
    { name: "Termin gebucht", value: 940, rate: false, remark: "auch am Telefon" },
    {
      name: "Abgeholt",
      value: 872,
      left: [{ name: "nicht erschienen", value: 45, href: "#nicht-erschienen" }],
    },
    { name: "Ausleihe", value: false, figure: "4,5 Tage" },
    { name: "Zurückgegeben", value: 803 },
    { name: "Wieder bereit", value: 846, rate: false, remark: "mit Neuzugängen" },
    {
      name: "Neu verliehen",
      value: 512,
      left: [
        { name: "in Reparatur", value: 118, tone: "warning", remark: "meist Akkus" },
        { name: "verschollen", value: 7, tone: "danger" },
      ],
    },
  ],
};

/** Doors of every kind: one that does not join, one nobody has counted, one that leads on. */
export const choir: Flow = {
  doors: [
    { name: "Aushang", data: [{ name: "Gelesen", value: null }] },
    { ...door("Newsletter", 164, 92), data: [{ name: "Klicks", value: 164, href: "#newsletter" }] },
    {
      ...door("Mitglieder", 231, 180),
      data: [{ name: "Zusagen", value: 231, remark: "zwei Chöre" }],
    },
    { ...door("Straßenfest", 88), joins: false },
  ],
  data: [
    { name: "Angemeldet", value: 431 },
    { name: "Zur Probe gekommen", value: 305 },
    { name: "Dabeigeblieben", value: 274, left: [{ name: "falsche Stimmlage", value: 19 }] },
  ],
};

/** Steps with no unit in common: each as wide as its share of what is usual. */
export const usual: Flow = {
  data: [
    { name: "Plakate gesehen", value: 61_000, width: 1 },
    { name: "Seite geöffnet", value: 1_480, width: 0.62, rate: false },
    { name: "Tickets gekauft", value: 133, width: 0.35 },
    { name: "Gekommen", value: 121, width: 0.4 },
  ],
};

/**
 * A music school: five steps with long names, every one but the first with reasons, and notes. It has
 * room across a page and none beside an opened pane, where it stands closer.
 */
export const lessons: Flow = {
  data: [
    { key: "asked", name: "Probestunde angefragt", value: 1_460, remark: "auch am Telefon" },
    {
      key: "booked",
      name: "Termin vereinbart",
      value: 1_022,
      left: [
        { name: "Instrument nicht im Angebot", value: 236 },
        { name: "kein Termin gefunden", value: 202 },
      ],
    },
    {
      key: "came",
      name: "Zur Probestunde gekommen",
      value: 871,
      left: [
        { name: "nicht erschienen", value: 87 },
        { name: "kurzfristig abgesagt", value: 64 },
      ],
    },
    {
      key: "signed",
      name: "Unterricht begonnen",
      value: 468,
      remark: "ohne Leihinstrumente",
      left: [
        { name: "noch in Bedenkzeit", value: 171, waits: true },
        { name: "zu weit entfernt", value: 118 },
        { name: "Beitrag zu hoch", value: 114, tone: "warning" },
      ],
    },
    {
      key: "stayed",
      name: "Nach einem Jahr dabei",
      value: 391,
      left: [{ name: "Unterricht gekündigt", value: 77 }],
    },
  ],
};

/** The same with where they come from, and what the last step falls into. */
export const lessonsWhole: Flow = {
  doors: [door("Tag der offenen Tür", 702), door("Website", 540), door("Empfehlung", 218)],
  data: lessons.data.slice(0, 4),
  ends: {
    data: [
      { name: "Klavier und Orgel", value: 192 },
      { name: "Gitarre", value: 141 },
      { name: "Geige", value: 88 },
      { name: "Gesang", value: 47 },
    ],
  },
};

/**
 * A bicycle workshop: under the names and the counts stand notes whose words are longer than any of
 * them, and what is written over the end is wider than its parts.
 */
export const notes: Flow = {
  doors: [
    {
      ...door("Laden", 412, 301),
      data: [{ name: "Anfragen", value: 412, remark: "samt Samstagssprechstunden" }],
    },
    door("Telefon", 268, 154),
  ],
  data: [
    { name: "Gefragt", value: 680, remark: "mit Vorbestellungen" },
    {
      name: "Geprüft",
      value: 455,
      remark: "ohne Ratenzahlungen",
      left: [{ name: "zu teuer", value: 225 }],
    },
    {
      name: "Bestellt",
      value: 390,
      remark: "ohne Selbstabholer",
      left: [{ name: "kein Teil", value: 65 }],
    },
    {
      name: "Fertig",
      value: 352,
      left: [{ name: "doppelt angefragt", value: 38, remark: "auch Doppelbestellungen" }],
    },
  ],
  ends: {
    name: "Zusage",
    figure: "12 Monate 14 Tage",
    data: [
      { name: "Bremsen", value: 214 },
      { name: "Licht", value: 138, remark: "samt Nabendynamowechsel" },
    ],
  },
};
