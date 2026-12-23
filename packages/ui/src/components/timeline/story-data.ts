import {
  Alert02Icon,
  FileEditIcon,
  Image01Icon,
  Mail01Icon,
  Megaphone01Icon,
  News01Icon,
  Tag01Icon,
  Wrench01Icon,
} from "@hugeicons/core-free-icons";

import type { IconSvgElement } from "@/components/icon/icon";
import { dateFormatter, formatNumber } from "@/lib/format";

/**
 * An invented year of an invented nursery's shop, as uneven as a real one: some fifty things done,
 * six of them with something to show for it, one day ten times its usual, months in which nothing
 * brought anything, and one rise nobody has an explanation for.
 */

export const kinds = {
  press: { name: "Presse", icon: News01Icon },
  mail: { name: "Newsletter", icon: Mail01Icon },
  price: { name: "Preis", icon: Tag01Icon },
  campaign: { name: "Aktion", icon: Megaphone01Icon },
  content: { name: "Inhalt", icon: FileEditIcon },
  pictures: { name: "Bilder", icon: Image01Icon },
  change: { name: "Änderung", icon: Wrench01Icon },
  outage: { name: "Störung", icon: Alert02Icon },
} as const satisfies Record<string, { name: string; icon: IconSvgElement }>;

export type Kind = keyof typeof kinds;

/** What stood out: how much more or less than usual, over which days, and the days around them. */
export type Moved = {
  state: "moved";
  /** More or less than usual over its days, in euros. */
  value: number;
  /** What its days bring usually, all together, and how many they are. */
  against: number;
  days: number;
  /** Each day in euros, from seven before to thirteen after, and what is usual for one of them. */
  data: (number | null)[];
  usual: number;
  stretch: { from: number; to: number };
  /** How many of the last days are still being counted, and of how many it is measured in all. */
  counting?: { last: number; of: number };
};

export type Result =
  | Moved
  | { state: "measuring"; day: number; of: number }
  | { state: "chance" }
  | { state: "unknown" }
  | { state: "shared"; with: string };

export type Entry = {
  key: string;
  day: string;
  /** Null for a rise nobody wrote anything down for. */
  kind: Kind | null;
  title: string | null;
  result: Result;
  /** It has no figure yet, or shares its days with one that is still being counted. */
  open: boolean;
};

/** The days every curve shows, and the place of the day itself among them. */
export const WINDOW = 21;
export const AT = 7;

const sum = (values: readonly (number | null)[]) =>
  values.reduce<number>((all, one) => all + (one ?? 0), 0);

/**
 * Days that stood out, each as a multiple of its usual, `before` days after the thing itself. The
 * days around them are ordinary ones, off their usual as days are; `tail` are the first after it.
 */
function moved(
  seed: number,
  usual: number,
  own: readonly (number | null)[],
  {
    before = 0,
    tail = [],
    counting,
  }: { before?: number; tail?: number[]; counting?: Moved["counting"] } = {},
): Moved {
  let state = seed * 7919 + 17;
  const random = () => ((state = (state * 16807) % 2147483647) / 2147483647 - 0.5) * 0.24;
  const from = AT + before;
  const all = Array.from({ length: counting ? from + own.length : WINDOW }, (_, day) => {
    const event = own[day - from];
    return event === undefined ? 1 + (tail[day - from - own.length] ?? random()) : event;
  });
  const counted = own.filter((one) => one !== null).length;
  return {
    state: "moved",
    value: Math.round((sum(own) - counted) * usual),
    against: Math.round(usual * counted),
    days: own.length,
    data: all.map((one) => (one === null ? null : one * usual)),
    usual,
    stretch: { from, to: from + own.length - 1 },
    counting,
  };
}

const unknown: Result = { state: "unknown" };

const SHOW = "Gartensendung";

// Day, kind, title, and what came of it: without one, no more than chance explains.
type Row = [day: string, kind: Kind | null, title: string | null, result?: Result, open?: boolean];

const year: Row[] = [
  [
    "12-22",
    "campaign",
    "Gutscheine zum Ausdrucken, bis Heiligabend mittags",
    { state: "measuring", day: 0, of: 14 },
  ],
  [
    "12-19",
    "content",
    "48 Pflanzenporträts neu geschrieben: Stauden, Gräser, Farne und Kletterpflanzen für den Halbschatten",
    { state: "measuring", day: 3, of: 14 },
  ],
  [
    "12-07",
    "price",
    "Versandkostenfrei ab 60\u202f€ statt ab 80\u202f€",
    { state: "shared", with: SHOW },
  ],
  ["12-04", "mail", "Newsletter: Zimmerpflanzen für dunkle Ecken", { state: "shared", with: SHOW }],
  [
    "11-29",
    "press",
    "Gartensendung stellt unseren Adventskalender mit Samen vor",
    moved(29, 171, [6.1, 10.4, 5.2, 3.1, 2.2, 1.8, 2.4, 1.7, 1.5], { tail: [0.22, 0.14] }),
  ],
  ["11-21", "pictures", "Neue Fotos für alle Gehölze"],
  ["11-17", "change", "Kasse merkt sich die Lieferadresse"],
  ["11-12", "mail", "Newsletter: Was jetzt noch in die Erde darf"],
  ["11-03", "content", "Ratgeber: Rosen anhäufeln und einpacken"],
  ["10-27", "price", "Knollen und Zwiebeln um 20\u202f% gesenkt"],
  ["10-19", "content", "Ratgeber: Laub, Kompost, Mulch", unknown],
  ["10-08", "change", "Suche versteht auch botanische Namen"],
  ["10-02", "change", "Bestellungen lassen sich ohne Konto verfolgen"],
  ["09-24", null, null, moved(24, 158, [1.9, 2.5, 1.7])],
  ["09-16", "mail", "Newsletter: Zwiebelblumen bestellen"],
  ["09-10", "pictures", "Kurze Filme zum Umtopfen"],
  ["09-07", "campaign", "Stand auf dem Herbstmarkt mit Karten für den Shop"],
  ["08-31", "content", "Pflanzkalender für September bis November"],
  ["08-26", "price", "Töpfe aus Ton im Dreierpack"],
  ["08-20", "change", "Seiten laden auf dem Handy doppelt so schnell", unknown],
  ["08-14", "content", "Ratgeber: Hecken schneiden, wann und wie weit"],
  ["08-10", "mail", "Newsletter: Urlaub und Gießen"],
  ["08-07", "change", "Rechnung kommt als Datei in der Bestätigung"],
  [
    "08-01",
    "outage",
    "Kartenzahlung gestört, fünf Tage nur auf Rechnung",
    moved(1, 149, [0.31, 0.12, 0.2, 0.44, 0.78], { tail: [-0.16] }),
  ],
  ["07-24", "campaign", "Sommerschluss für Balkonpflanzen", unknown],
  ["07-13", "content", "Ratgeber: Tomaten ausgeizen"],
  ["06-29", "pictures", "Bewertungen mit Bildern von Kundinnen und Kunden"],
  ["06-18", "mail", "Newsletter: Beeren für den Topf"],
  ["06-11", "price", "Staffelpreise für Bodendecker ab 24 Stück"],
  ["06-03", "change", "Neue Übersicht nach Standort und Boden"],
  ["05-25", "content", "Ratgeber: Schnecken ohne Gift"],
  ["05-15", "mail", "Newsletter: Nach den Eisheiligen"],
  [
    "05-06",
    "campaign",
    "Vlies und Hauben gegen die Eisheiligen, zwei Tage vor dem letzten Frost",
    moved(6, 236, [1.6, 1.8, 2.3, 2.6, 2.1, 1.9, 1.5, 1.4], { tail: [0.2] }),
  ],
  ["05-03", "change", "Lieferung am Wunschtag"],
  [
    "04-21",
    "price",
    "Versand probeweise für 6,90\u202f€, Abholung kostenlos",
    moved(21, 243, [0.72, 0.66, 0.8, 0.71, 0.77, 0.69, 0.82, 0.78, 0.84], {
      before: 1,
      tail: [-0.12],
    }),
  ],
  ["04-14", "content", "Ratgeber: Rasen lüften, düngen, nachsäen"],
  ["04-09", "pictures", "Neue Startseite mit Pflanzen der Woche"],
  ["04-02", "mail", "Newsletter: Kräuter für die Fensterbank"],
  ["03-29", "content", "Pflegehinweise auf jeder Produktseite"],
  ["03-25", "change", "Warenkorb bleibt eine Woche erhalten"],
  [
    "03-14",
    "campaign",
    "Frühjahrskatalog an 4.000 Haushalte verschickt",
    moved(14, 212, [1.4, 1.9, 2.4, 2.2, 2.5, 2, 1.8, 1.6, 1.5], { before: 1, tail: [0.24, 0.12] }),
  ],
  ["03-08", "content", "Ratgeber: Aussaat auf der Fensterbank"],
  ["03-03", "mail", "Newsletter: Die ersten Stauden sind da"],
  ["02-24", "price", "Samentüten einzeln statt im Paket"],
  ["02-16", "pictures", "Bilder von Wurzelballen und Topfgrößen"],
  ["02-11", "change", "Hinweis, wann eine Sorte wieder da ist"],
  ["02-05", "content", "Ratgeber: Obstbäume schneiden", unknown],
  ["01-29", "press", "Interview im Heft des Kleingartenvereins"],
  ["01-22", "change", "Neues Lager: Pakete gehen am selben Tag raus"],
  ["01-15", "mail", "Newsletter: Gartenplanung im Januar"],
  ["01-09", "content", "Häufige Fragen zu Versand und Anwachsen"],
  ["01-05", "price", "Winterpreise für Gehölze ohne Ballen"],
];

const entryOf = ([
  day,
  kind,
  title,
  result = { state: "chance" },
  open = result.state === "measuring",
]: Row): Entry => ({
  key: `${day} ${title}`,
  day: `2026-${day}`,
  kind,
  title,
  result,
  open,
});

export const entries: Entry[] = year.map(entryOf);

/** It has a figure, or one is still to come: it stands by itself. */
export const stands = ({ result, open }: Entry) => result.state === "moved" || open;

/** Everything that is hard about it: long names, gaps, one day, nothing left, a run of forty. */
export const hardest: Entry[] = [
  ...(
    [
      [
        "12-22",
        "price",
        "Großbestellungsvorauskasserabatt für Gärtnereien, Hausverwaltungen, Friedhöfe, Schulen und Vereine, wenn die ganze Palette an eine Adresse geht",
        { state: "measuring", day: 0, of: 14 },
      ],
      [
        "12-15",
        "campaign",
        "Weihnachtsbäume im Topf",
        moved(15, 171, [2.4, 2.9, 3.3, 2.8, 3.1, 2.2, 2.6], { counting: { last: 2, of: 14 } }),
      ],
      [
        "12-15",
        "mail",
        "Newsletter: Weihnachtsbäume im Topf",
        { state: "shared", with: "Weihnachtsbäume im Topf" },
        true,
      ],
      ["11-24", "campaign", "Aktionswoche", moved(24, 171, [12, 24, 31, 22, 14, 8, 4.5])],
      ["11-18", "outage", "Shop zwei Tage nicht erreichbar", moved(18, 164, [0, 0])],
      ["11-05", null, null, moved(5, 158, [1.9, 2.4, null, null, 2.2, 1.7])],
    ] satisfies Row[]
  ).map(entryOf),
  ...entries.filter((entry) => !stands(entry) && entry.day < "2026-11-05"),
];

/** One entry alone, and a year in which nothing moved anything. */
export const alone: Entry[] = entries.slice(4, 5);
export const calm: Entry[] = entries.filter((entry) => !stands(entry)).slice(2);

/** The entries as a list shows them: those that stand by themselves, and between them the rest. */
export function partsOf(all: readonly Entry[]): (Entry | Entry[])[] {
  const parts: (Entry | Entry[])[] = [];
  for (const entry of all) {
    const last = parts.at(-1);
    if (stands(entry)) parts.push(entry);
    else if (Array.isArray(last)) last.push(entry);
    else parts.push([entry]);
  }
  return parts;
}

export const euro = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;

export const dayOf = (day: string) =>
  dateFormatter("de-DE", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${day}T00:00Z`),
  );

/** How long it lasted, and what these days bring usually. */
export function noteOf({ days, against, data, stretch, counting }: Moved): string {
  const counted = data.slice(stretch.from, stretch.to + 1).filter((one) => one !== null).length;
  const usual = `\u00a0${formatNumber(against, euro)}`;
  if (counting) return `Tag ${days} von ${counting.of}, üblich bisher${usual}`;
  if (counted < days) return `${counted} von ${days} Tagen gezählt, üblich${usual}`;
  return `${days === 1 ? "an einem Tag" : `in ${days} Tagen`}, üblich${usual}`;
}

/** What a `TimelineResult` takes to show it. */
export const shown = (result: Moved) => ({
  value: result.value,
  format: euro,
  note: noteOf(result),
  data: result.data,
  usual: result.usual,
  stretch: result.stretch,
  incomplete: result.counting,
  ahead: WINDOW - result.data.length,
  at: AT,
});

const movedOn = (list: readonly Entry[], day: string) =>
  list.find((entry) => entry.day === day)!.result as Moved;

/** One of each for a story of its own: a rise, a fall, a rise nobody explains, one still counted. */
export const more = movedOn(entries, "2026-11-29");
export const less = movedOn(entries, "2026-08-01");
export const unexplained = movedOn(entries, "2026-09-24");
export const counting = movedOn(hardest, "2026-12-15");

/** A month as a day writes it: „Dez.“, „Sept.“, and „März“ without a stop. */
const monthOf = (month: string) => dayOf(`${month}-15`).replace(/^\D*\d+\.?\s*/, "");

/** The months a run lies in, the first and the last as people say them. */
export function monthsOf(run: readonly Entry[]): string {
  const months = [...new Set(run.map(({ day }) => day.slice(0, 7)))].sort();
  if (months.length < 3) return months.map(monthOf).join(" und ");
  return `${monthOf(months[0]!)} bis ${monthOf(months.at(-1)!)}`;
}
