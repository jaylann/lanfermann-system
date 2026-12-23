/**
 * An invented year of an invented town museum: five figures by the day and sixty things that
 * happened. It is as uneven as a real one: nearly nothing for five weeks, a rank that begins late and
 * falls at first, two figures that begin in September, one of them with a day ten times its usual, nine
 * things on one day, and whole weeks without any.
 */

import {
  Alert02Icon,
  Coins01Icon,
  Exchange01Icon,
  FileEditIcon,
  HelpCircleIcon,
  Image01Icon,
  Megaphone01Icon,
  News01Icon,
  Rocket01Icon,
} from "@hugeicons/core-free-icons";

import type { IconSvgElement } from "@/components/icon/icon";

import type { TimeSeriesChartMarker } from "./time-series-chart";

const KINDS = {
  opening: { name: "Ausstellung", icon: Image01Icon },
  press: { name: "Presse", icon: News01Icon },
  launch: { name: "Start", icon: Rocket01Icon },
  campaign: { name: "Aktion", icon: Megaphone01Icon },
  price: { name: "Preis", icon: Coins01Icon },
  outage: { name: "Ausfall", icon: Alert02Icon },
  change: { name: "Änderung", icon: Exchange01Icon },
  content: { name: "Inhalt", icon: FileEditIcon },
  unexplained: { name: "Ungeklärt", icon: HelpCircleIcon },
} as const satisfies Record<string, { name: string; icon: IconSvgElement }>;

type Kind = keyof typeof KINDS;

type YearMarker = TimeSeriesChartMarker;

const on = (
  kind: Kind,
  at: string,
  label: string,
  { told = false, ...more }: Partial<YearMarker> & { told?: boolean } = {},
): YearMarker => ({
  kind: KINDS[kind].name,
  icon: KINDS[kind].icon,
  at: `2026-${at}`,
  label,
  minor: !told,
  ...more,
});

export const happened: YearMarker[] = [
  // The ones that count, first: a chart shows the first ones' symbols.
  on("press", "11-30", "Wochenmagazin: Das leiseste Museum der Stadt", {
    told: true,
    href: "#wochenmagazin",
    short: "Wochenmagazin",
  }),
  on("launch", "09-14", "Tickets und Audioguide gibt es jetzt online", {
    told: true,
    short: "Tickets online",
  }),
  on("opening", "05-08", "Sonderausstellung „Stadt am Fluss“ eröffnet", {
    told: true,
    short: "„Stadt am Fluss“ eröffnet",
  }),
  on("press", "03-03", "Regionalfernsehen: Ein Tag im Depot", {
    told: true,
    short: "Regionalfernsehen",
  }),
  on("outage", "07-11", "Website und Kasse sechs Stunden ausgefallen", {
    told: true,
    short: "Website fällt aus",
  }),
  on("launch", "01-28", "Neue Website mit Kalender und Sammlung", {
    told: true,
    short: "Neue Website",
  }),
  on("price", "12-05", "Jahreskarte für 29\u202f€ statt 36\u202f€", {
    told: true,
    short: "Jahreskarte für 29\u202f€",
  }),
  on("opening", "12-19", "Krippen aus vier Jahrhunderten eröffnet", {
    told: true,
    short: "Krippen eröffnet",
  }),
  // Everything else.
  on("campaign", "10-05", "Herbstferien: freier Eintritt für Kinder", { until: "2026-11-01" }),
  on("campaign", "02-09", "Winterabende: donnerstags bis 21 Uhr", { until: "2026-02-17" }),
  on("campaign", "06-01", "Plakate an allen Haltestellen der Innenstadt", { until: "2026-06-05" }),
  on("change", "01-14", "Öffnungszeiten auf allen Karten berichtigt"),
  on("content", "01-28", "120 Objekte der Sammlung mit Bildern online"),
  on("change", "02-03", "Startseite lädt ihre Bilder erst beim Scrollen"),
  on("content", "02-03", "Seite „Anfahrt“ mit Fahrplan und Stufenplan"),
  on("change", "02-05", "Kalender zeigt nur noch kommende Termine"),
  on("content", "02-06", "Führungen in Leichter Sprache beschrieben"),
  on("change", "03-02", "Suche findet auch Schreibweisen mit ae und ue"),
  on("content", "03-07", "14 Porträts: Wer im Museum arbeitet"),
  on("unexplained", "03-15", "Doppelt so viele Besuche wie sonst"),
  on("change", "03-19", "Alte Adressen führen auf die neuen Seiten"),
  on("content", "03-20", "Sammlung: 60 Objekte aus dem Mittelalter"),
  on("change", "03-21", "Bilder stehen in der Suche mit Titel und Jahr"),
  on("change", "03-27", "Formular für Schulklassen auf eine Seite gekürzt"),
  on("press", "04-02", "Stadtanzeiger: Schulklassen forschen im Archiv"),
  on("content", "04-07", "Osterprogramm für Familien veröffentlicht"),
  on("change", "04-12", "Kontrast und Schriftgröße lassen sich einstellen"),
  on("content", "04-13", "Zeitleiste: Die Stadt von 1158 bis heute"),
  on("press", "04-24", "Kulturradio kündigt „Stadt am Fluss“ an"),
  on("press", "05-08", "Stadtanzeiger: Ein Fluss zieht ins Museum"),
  on("press", "05-08", "Abendschau berichtet von der Eröffnung"),
  on("campaign", "05-08", "Newsletter an 4.200 Abonnenten verschickt"),
  on("content", "05-08", "Rundgang durch die Ausstellung in 24 Bildern"),
  on("content", "05-08", "Begleitheft als PDF in drei Sprachen"),
  on("change", "05-08", "Startseite führt mit der Ausstellung auf"),
  on("price", "05-08", "Kombikarte für beide Häuser zu 14\u202f€"),
  on("change", "05-08", "Öffnungszeiten bis 20 Uhr verlängert"),
  on("content", "05-26", "Fünf Kurzfilme über den Hafen"),
  on("press", "05-29", "Fachzeitschrift bespricht den Katalog"),
  on("content", "06-15", "Sommerprogramm im Innenhof veröffentlicht"),
  on("content", "07-02", "Sammlung: 200 Karten und Stadtpläne"),
  on("change", "07-11", "Kasse und Website laufen auf getrennten Servern"),
  on("change", "07-22", "Seiten laden auf dem Telefon halb so lange"),
  on("press", "08-13", "Reiseblog: Zehn Häuser abseits der Schlangen"),
  on("unexplained", "09-02", "Impressionen ein Drittel über dem Üblichen"),
  on("content", "09-17", "Audioguide: 38 Stationen auf Deutsch und Englisch"),
  on("change", "09-18", "Kasse merkt sich den Warenkorb für eine Stunde"),
  on("price", "10-04", "Gruppen ab zehn Personen zahlen 6\u202f€"),
  on("change", "10-21", "Audioguide startet ohne Anmeldung"),
  on("press", "11-10", "Podcast: Wie man ein Depot umzieht"),
  on("content", "11-14", "Sammlung: 80 Fotografien der Nachkriegszeit"),
  on("change", "11-17", "Kalender lässt sich nach Alter filtern"),
  on("content", "11-20", "Adventsprogramm veröffentlicht"),
  on("change", "11-22", "Tickets lassen sich verschenken"),
  on("campaign", "11-27", "Newsletter: Das Jahr geht zu Ende, die Krippen kommen"),
  on("change", "12-01", "Mehr Plätze auf dem Server nach dem Bericht"),
  on("content", "12-08", "Krippen: Vorschau mit sieben Bildern"),
  on("change", "12-11", "Hinweis auf ausverkaufte Tage im Kalender"),
  on("content", "12-14", "Öffnungszeiten über die Feiertage"),
  on("change", "12-21", "Seiten zeigen sofort, was noch frei ist"),
];

export type YearDay = {
  tag: string;
  impressionen: number | null;
  position: number | null;
  besuche: number | null;
  tickets: number | null;
  audioguide: number | null;
};

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const START = Date.UTC(2026, 0, 1);
const dayOf = (iso: string) =>
  Math.round((Date.parse(`2026-${iso}T00:00:00Z`) - START) / 86_400_000);

/** A day that brings `height` more, gone again after about `days`. */
const lift = (index: number, at: string, height: number, days: number) => {
  const since = index - dayOf(at);
  return since < 0 ? 0 : height * Math.exp(-since / days);
};

/** From 0 to 1 over the days from `from` to `to`. */
const rise = (index: number, from: string, to: string) => {
  const t = Math.min(1, Math.max(0, (index - dayOf(from)) / (dayOf(to) - dayOf(from))));
  return t * t * (3 - 2 * t);
};

/** 1 January to 21 December. */
export const year: YearDay[] = (() => {
  const random = seeded(41);
  const noise = (share: number) => 1 + (random() - 0.5) * 2 * share;
  return Array.from({ length: dayOf("12-21") + 1 }, (_, index) => {
    const date = new Date(START + index * 86_400_000);
    const weekend = date.getUTCDay() % 6 === 0;
    const open = index >= dayOf("01-28");
    const sold = index >= dayOf("09-14");
    const down = index === dayOf("07-11");
    const seen =
      260 * rise(index, "01-28", "02-20") +
      1150 * rise(index, "02-20", "05-01") +
      7400 * rise(index, "05-01", "08-01") +
      3600 * rise(index, "08-20", "10-01") +
      lift(index, "05-08", 2100, 6) +
      lift(index, "11-30", 9200, 9) +
      lift(index, "03-03", 700, 4);
    const visits =
      18 +
      70 * rise(index, "01-28", "03-10") +
      240 * rise(index, "04-25", "08-15") +
      90 * rise(index, "09-14", "10-20") +
      lift(index, "03-03", 420, 2.2) +
      lift(index, "05-08", 520, 4) +
      lift(index, "11-30", 960, 3.4) +
      lift(index, "12-19", 260, 3);
    return {
      tag: date.toISOString().slice(0, 10),
      impressionen: open ? Math.round(seen * noise(0.09) * (weekend ? 0.93 : 1)) : 0,
      position:
        index < dayOf("01-30")
          ? null
          : Math.round(
              10 *
                Math.max(
                  1.2,
                  2 +
                    35 * rise(index, "01-31", "02-08") -
                    20 * rise(index, "02-10", "03-01") -
                    9 * rise(index, "05-01", "07-10") +
                    (random() - 0.5) * 2.4,
                ),
            ) / 10,
      besuche: down ? 21 : Math.round(visits * noise(0.17) * (weekend ? 1.22 : 1)),
      tickets: sold
        ? Math.round(
            (34 + lift(index, "11-30", 130, 3) + lift(index, "12-19", 60, 3)) *
              noise(0.24) *
              (weekend ? 1.7 : 1),
          )
        : null,
      audioguide: sold
        ? Math.round((6 + lift(index, "11-30", 64, 1.1)) * noise(0.45) * (weekend ? 1.5 : 1))
        : null,
    };
  });
})();

/** The gifts of the last thirty days, by the day from 20 August to 21 December, in euros. */
export const gifts: { tag: string; summe: number }[] = (() => {
  const random = seeded(7);
  const from = dayOf("08-20");
  let drift = 0;
  return Array.from({ length: dayOf("12-21") - from + 1 }, (_, step) => {
    const index = from + step;
    drift = drift * 0.86 + (random() - 0.5) * 52;
    const sum =
      1180 +
      430 * rise(index, "08-20", "09-24") -
      640 * rise(index, "10-01", "11-24") +
      610 * rise(index, "11-29", "12-10") +
      140 * rise(index, "09-14", "09-18") * (1 - rise(index, "10-02", "10-14"));
    return {
      tag: new Date(START + index * 86_400_000).toISOString().slice(0, 10),
      summe: Math.round(sum + drift),
    };
  });
})();

/** What happened over the same days: two that moved the sum, one that lowered it, and the rest. */
export const giftMarks: YearMarker[] = happened
  .filter(({ at }) => String(at) >= "2026-08-20")
  .map((marker) => {
    const day = String(marker.at).slice(5);
    if (day === "11-30") return { ...marker, value: "+610\u202f€", valueTone: "success" };
    if (day === "09-14") return { ...marker, value: "+320\u202f€", valueTone: "success" };
    if (day === "10-04")
      return {
        ...{ ...marker, minor: false, short: "6\u202f€ für Gruppen" },
        ...{ value: "\u2212180\u202f€", valueTone: "danger" },
      };
    return marker;
  });
