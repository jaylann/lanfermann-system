/**
 * An invented year of an invented coffee roastery: what its shop took each day, what is usual for a
 * day, and everything that was done. As uneven as a real one: nothing for five weeks, a first day ten
 * times the later usual, a restless line, two rises that touch, one nobody can explain, and most of what
 * was done without any trace.
 */
import {
  Coffee02Icon,
  Exchange01Icon,
  FileEditIcon,
  Megaphone01Icon,
  News01Icon,
  Rocket01Icon,
} from "@hugeicons/core-free-icons";

import type { IconSvgElement } from "@/components/icon/icon";

import type { ImpactDay, ImpactEvent, ImpactResult } from "./impact";

const KINDS = {
  launch: { name: "Start", icon: Rocket01Icon },
  press: { name: "Presse", icon: News01Icon },
  roast: { name: "Sorte", icon: Coffee02Icon },
  campaign: { name: "Aktion", icon: Megaphone01Icon },
  content: { name: "Beitrag", icon: FileEditIcon },
  change: { name: "Änderung", icon: Exchange01Icon },
} as const satisfies Record<string, { name: string; icon: IconSvgElement }>;

type Kind = keyof typeof KINDS;

/** One thing of the year. Without a title nobody noted what it was. */
type Thing = {
  /** The place of its day in the year's days. */
  day: number;
  title?: string;
  short?: string;
  kind?: Kind;
  result: ImpactResult;
  /** The days that are its own, both included. */
  from: number;
  to: number;
  href?: string;
  incomplete?: boolean;
};

type Day = { at: string; value: number; usual: number };
type Things = { days: readonly Day[]; things: readonly Thing[] };

/** A year as an `ImpactStairs` and an `ImpactFan` take it. */
export type Year = { data: readonly ImpactDay[]; events: readonly ImpactEvent[] };

const START = Date.UTC(2026, 0, 1);
const DAY = 86_400_000;
const dayAt = (index: number) => new Date(START + index * DAY).toISOString().slice(0, 10);
const indexOf = (day: string) => Math.round((Date.parse(`2026-${day}`) - START) / DAY);

/** A number from 0 to 1 that is always the same for the same seed (mulberry32). */
function dice(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

type Wave = { from: string; extra: readonly number[] };

const waves = {
  opened: { from: "02-03", extra: [640, 415, 220, 150, 125, 90, 112, 74, 58, 41, 36, 22, 24, 9] },
  roasts: { from: "03-06", extra: [58, 96, 31, 72, 108, 116, 62, 28, 24, 12] },
  tested: { from: "05-04", extra: [44, 98, 72, 168, 121, 92, 38] },
  filmed: { from: "05-12", extra: [396, 162, 111, 24, 38, 19, 31] },
  postage: { from: "07-02", extra: [-36, -52, -61, -34, -48, -46, -29, -22, -37, -16] },
  denmark: { from: "08-29", extra: [84, 61, 27] },
  advent: { from: "11-29", extra: [188, 73, 61, 12, 36, 52, 31, 19] },
} as const satisfies Record<string, Wave>;

type WaveName = keyof typeof waves;

const TODAY = indexOf("12-21");
const OPENED = indexOf("02-03");

/** What is usual on a day: nothing before the shop opened, most in early summer. */
function usualOn(index: number): number {
  if (index < OPENED) return 0;
  const since = index - OPENED;
  const grown = 92 * (1 - Math.exp(-since / 60));
  const tired = Math.max(0, index - 190) * 0.24;
  return Math.max(8, grown - tired);
}

const daysWith = (names: readonly WaveName[], seed: number, last = TODAY): Day[] => {
  const roll = dice(seed);
  let mood = 0;
  return Array.from({ length: last + 1 }, (_, index) => {
    const usual = usualOn(index);
    const extra = names.reduce((sum, name) => {
      const { from, extra: list } = waves[name];
      return sum + ((list as readonly number[])[index - indexOf(from)] ?? 0);
    }, 0);
    mood = mood * 0.35 + (roll() - 0.5) * 0.62;
    const noise = extra !== 0 || usual === 0 ? 0 : mood * usual;
    return {
      at: dayAt(index),
      value: Math.max(0, Math.round(usual + extra + noise)),
      usual: Math.round(usual),
    };
  });
};

type Entry = [
  day: string,
  kind: Kind | undefined,
  title: string | undefined,
  result?: ImpactResult | WaveName,
  short?: string,
  href?: string,
];

const entries: readonly Entry[] = [
  ["01-12", "change", "Rechnungen kommen jetzt als PDF mit der Bestätigung", "unknown"],
  ["01-26", "content", "Seite über die Rösterei mit Bildern vom Trommelröster", "unknown"],
  [
    "02-03",
    "launch",
    "Online-Shop mit Versand am selben Tag eröffnet",
    "opened",
    "Online-Shop eröffnet",
    "#shop",
  ],
  ["02-05", "press", "Stadtblatt: Kaffee aus der alten Schmiede", "shared"],
  ["02-09", "press", "Radio Westufer: Fünf Minuten über Bohnen", "shared"],
  ["02-20", "change", "Warenkorb bleibt sieben Tage erhalten", "chance"],
  ["02-26", "press", "Magazin „Röstgrad“: Porträt der Gründerin", "chance"],
  [
    "03-06",
    "roast",
    "Drei neue Röstungen: Äthiopien, Peru und ein Espresso ohne Koffein",
    "roasts",
    "Drei neue Röstungen",
    "#roestungen",
  ],
  ["03-08", "content", "Anleitung: Filterkaffee von Hand in vier Schritten", "shared"],
  ["03-11", "roast", "Probierpaket mit fünf mal 60 Gramm", "shared"],
  ["03-19", "roast", "Hausmischung auch als Kilobeutel", "chance"],
  ["03-24", "campaign", "Geschenkpaket mit Schokolade aus der Nachbarschaft", "chance"],
  ["03-31", "press", "Podcast „Tasse voll“: Was Bohnen kosten dürfen", "chance"],
  ["04-01", "change", "Startseite zeigt die Röstung der Woche", "chance"],
  ["04-14", "content", "Mahlgrad: Welche Stufe zu welcher Kanne passt", "chance"],
  ["04-27", "change", "Zahlung auf Rechnung für Büros", "chance"],
  [
    "05-04",
    "press",
    "Verbrauchermagazin: Testsieger unter zwölf Hofröstereien",
    "tested",
    "Testsieger im Magazin",
    "#test",
  ],
  ["05-07", "roast", "Kaltbrüh-Mischung für den Sommer", "shared"],
  [
    "05-12",
    "press",
    "Regionalfernsehen: Ein Morgen in der Rösterei",
    "filmed",
    "Regionalfernsehen",
    "#fernsehen",
  ],
  ["05-22", "press", "Fachblatt: Nachhaltige Beutel im Vergleich", "chance"],
  ["06-09", "change", "Suche findet auch Herkunftsländer", "chance"],
  ["06-18", "content", "Eiskaffee ohne Zucker: drei Rezepte", "chance"],
  ["06-24", "press", "Blog „Morgenmahlwerk“: Peru im Blindtest", "chance"],
  [
    "07-02",
    "change",
    "Versand erst ab 45\u202f€ kostenlos statt ab 25\u202f€",
    "postage",
    "Freier Versand erst ab 45\u202f€",
    "#versand",
  ],
  ["07-06", "content", "Warum Kaffee teurer wird, in fünf Grafiken", "shared"],
  ["07-21", "roast", "Kolumbien aus einer einzigen Lage, 200 Beutel", "chance"],
  ["08-05", "press", "Reisebeilage: Werkstätten zum Zuschauen", "chance"],
  ["08-17", "campaign", "Rabatt von 10\u202f% für neue Kunden", "chance"],
  ["08-29", undefined, undefined, "denmark"],
  ["09-08", "change", "Neue Fotos von allen Beuteln", "chance"],
  ["09-16", "content", "Entkalken: Was der Maschine wirklich hilft", "chance"],
  ["09-23", "launch", "Abo: alle zwei oder vier Wochen frischer Kaffee", "chance"],
  ["10-02", "campaign", "Tag des Kaffees mit offener Rösterei", "chance"],
  ["10-06", "roast", "Herbstmischung mit Haselnussnote", "chance"],
  ["10-14", "content", "Woran man alte Bohnen erkennt", "chance"],
  ["10-22", "roast", "Decaf aus Mexiko in kleiner Auflage", "chance"],
  ["11-04", "campaign", "Herbstpost an alle Stammkunden", "chance"],
  ["11-12", "change", "Lieferung an Packstationen", "chance"],
  [
    "11-29",
    "press",
    "Wochenzeitung: Acht Adventskalender mit Kaffee",
    "advent",
    "Wochenzeitung",
    "#wochenzeitung",
  ],
  ["12-01", "change", "Geschenkpapier zum Dazubestellen", "shared"],
  ["12-04", "roast", "Weihnachtsröstung mit Orangenschale", "shared"],
  ["12-17", "content", "42 Rezepte aus unserem Verkostungskurs", "measuring"],
  ["12-20", "change", "Bestellstatus auf einer Seite statt per E\u2011Mail", "measuring"],
];

/** How long what came of nothing is looked at: up to the day another one's days begin. */
const LOOKED = 14;

function thingsOf(list: readonly Entry[], days: readonly Day[]): Things {
  const own = (result: Entry[3]) =>
    result !== undefined && result in waves ? waves[result as WaveName] : undefined;
  return {
    days,
    things: list
      .filter(([day]) => indexOf(day) < days.length)
      .map(([day, kind, title, result = "chance", short, href]): Thing => {
        const wave = own(result);
        const from = indexOf(day);
        return {
          ...{ day: from, title, short, kind, href, from },
          to: wave ? from + wave.extra.length - 1 : from,
          result: wave ? "moved" : (result as ImpactResult),
        };
      }),
  };
}

/** As the components take it. */
function yearOf({ days, things }: Things): Year {
  const moved = things.filter(({ result }) => result === "moved");
  return {
    data: days,
    events: things.map(({ day, title, short, kind, href, from, to, incomplete, ...thing }) => {
      // On the days of another one that moved it, nobody can say what was its own doing.
      const beside = moved.some((own) => own.from <= day && day <= own.to);
      const result = thing.result === "chance" && beside ? "shared" : thing.result;
      let last = to;
      if (result === "chance") {
        const next = Math.min(...moved.map((own) => (own.to >= day ? own.from : Infinity)));
        last = Math.max(day, Math.min(day + LOOKED - 1, days.length - 1, next - 1));
      }
      const event: ImpactEvent = {
        at: days[day]!.at,
        ...(result === "moved" || result === "chance"
          ? { from: days[from]!.at, to: days[last]!.at }
          : {}),
        ...{ result, label: title, short, href, incomplete },
        ...(kind && { kind: KINDS[kind].name, icon: KINDS[kind].icon }),
      };
      return event;
    }),
  };
}

const allWaves = Object.keys(waves) as WaveName[];
const movedNothing = entries
  .filter(([, kind]) => kind !== undefined)
  .map(([day, kind, title, result, ...rest]): Entry =>
    result && result in waves ? [day, kind, title, "chance"] : [day, kind, title, result, ...rest],
  );

/** What pressed it, in the order of their days. */
const losses: readonly [kind?: Kind, title?: string, short?: string, href?: string][] = [
  ["change", "Umzug der Rösterei in die neue Halle", "Umzug der Rösterei", "#umzug"],
  ["roast", "Hausmischung zehn Tage ausverkauft", "Hausmischung ausverkauft", "#hausmischung"],
  ["press", "Verbrauchermagazin: Note vier für den Espresso", "Note vier im Magazin", "#test"],
  [
    "change",
    "Preise für alle Röstungen um 9\u202f% erhöht",
    "Preise um 9\u202f% erhöht",
    "#preise",
  ],
  [
    "change",
    "Versand erst ab 45\u202f€ kostenlos statt ab 25\u202f€",
    "Freier Versand erst ab 45\u202f€",
    "#versand",
  ],
  [],
  ["change", "Bezahlen mit Karte gestört", "Kartenzahlung gestört", "#karten"],
];

/** Something more that moved it: its first day, what it was, and what each of its days brought. */
type More = readonly [
  day: string,
  kind: Kind,
  title: string,
  short: string,
  extra: readonly number[],
];

const soldOut: More = [
  "12-08",
  "roast",
  "Adventskalender ausverkauft, der nächste kommt erst im Januar",
  "Adventskalender ausverkauft",
  [-38, -46, -51, -44, -40, -36, -28],
];
const small: readonly More[] = [
  ["02-22", "content", "Newsletter mit einem Rezept für Espresso-Eis", "Newsletter", [62, 48, 35]],
  [
    "03-20",
    "campaign",
    "Offene Rösterei am ersten Frühlingstag",
    "Offene Rösterei",
    [174, 121, 58, 27],
  ],
  ["04-08", "roast", "Ostermischung in der blauen Dose", "Ostermischung", [44, 71, 66, 52, 23, 12]],
  ["04-20", "change", "Warenkorb zwei Tage lang gestört", "Warenkorb gestört", [-61, -58, -31]],
  [
    "06-02",
    "campaign",
    "Paket für Büros ab fünf Kilo",
    "Paket für Büros",
    [96, 132, 118, 84, 61, 29],
  ],
  [
    "07-20",
    "change",
    "Betriebsferien: eine Woche ohne Versand",
    "Betriebsferien",
    [-52, -63, -66, -58, -49, -37],
  ],
  ["09-12", "campaign", "Stand auf dem Herbstmarkt", "Herbstmarkt", [138, 87, 34]],
  soldOut,
];

const main = thingsOf(entries, daysWith(allWaves, 11));
export const years = {
  year: yearOf(main),
  /** Nothing of it moved anything. */
  still: yearOf(
    thingsOf(
      movedNothing.map(([a, b, c, d]): Entry => [a, b, c, d === "shared" ? "chance" : d]),
      daysWith([], 11),
    ),
  ),
  /** One thing was done, and it moved the figure. */
  one: yearOf(
    thingsOf(
      entries.filter(([, , , result]) => result === "opened"),
      daysWith(["opened"], 11),
    ),
  ),
  /** Nothing was done at all. */
  none: yearOf(thingsOf([], daysWith([], 11))),
  /** The same year, each of them looked at on its own day alone. */
  days: {
    data: main.days,
    events: yearOf(main).events.map(({ from: _, to: __, ...event }): ImpactEvent => event),
  },
  /** Only losses. */
  falls: yearOf(fallen(main)),
  /** Right after its highest step it falls once more. */
  topped: yearOf(withMore(main, [soldOut])),
  /** Fifteen things moved it, large ones and small ones, up and down. */
  fifteen: yearOf(withMore(main, small)),
  /** Four times as many things, and nineteen of them moved it. */
  many: yearOf(crowded(main)),
  /** Seen on a day in the spring: what the last of them brings is still growing. */
  growing: yearOf(growing()),
} as const satisfies Record<string, Year>;

/** The same year on the day the television was there four days ago. */
function growing(): Things {
  const today = indexOf("05-16");
  const { days, things } = thingsOf(entries, main.days.slice(0, today + 1));
  return {
    days,
    things: things.map((thing) =>
      thing.to > today ? { ...thing, to: today, incomplete: true } : thing,
    ),
  };
}

/** The same year with more that moved it. */
function withMore({ days, things }: Things, more: readonly More[]): Things {
  const values = days.map((day) => ({ ...day }));
  const added = more.map(([on, kind, title, short, extra]): Thing => {
    const from = indexOf(on);
    extra.forEach((beyond, at) => {
      const day = values[from + at]!;
      day.value = Math.max(0, day.usual + beyond);
    });
    return {
      ...{ day: from, title, short, kind, from },
      ...{ to: from + extra.length - 1, result: "moved" },
    };
  });
  return { days: values, things: [...things, ...added].toSorted((a, b) => a.day - b.day) };
}

/** The same year turned over: every rise a fall. */
function fallen({ days, things }: Things): Things {
  const own = things.filter(({ result }) => result === "moved");
  const usual = 220;
  return {
    days: days.map((day, index) => {
      const pressed = own.some(({ from, to }) => index >= from && index <= to);
      return {
        ...day,
        usual,
        value: pressed
          ? Math.max(4, Math.round(usual - Math.abs(day.value - day.usual) * 0.36))
          : Math.round(usual * (1 + (day.usual ? (day.value / day.usual - 1) * 0.12 : 0))),
      };
    }),
    things: things.map((thing) => {
      const place = own.indexOf(thing);
      if (place === -1) return thing;
      const [kind, title, short, href] = losses[place] ?? [];
      return { ...thing, kind, title, short, href };
    }),
  };
}

/** The year with three more things after each, and small moves of their own for a dozen of them. */
function crowded({ days, things }: Things): Things {
  const roll = dice(5);
  const values = days.map((day) => ({ ...day }));
  const taken = things.filter(({ result }) => result === "moved");
  const more: Thing[] = [];
  const told = new Map<Kind, number>();
  const nameOf = (kind: Kind): string => {
    const names = things.filter((thing) => thing.kind === kind && thing.result !== "moved");
    const next = told.get(kind) ?? 0;
    told.set(kind, next + 1);
    return names[next % names.length]!.title!;
  };
  for (let at = 48; at < days.length - 8; at += 3) {
    const kind = (["content", "change", "press", "roast", "campaign"] as const)[
      Math.floor(roll() * 5)
    ]!;
    const free = taken.every(({ from, to }) => at + 6 < from || at > to + 1);
    const moves = free && at % 4 === 0;
    const thing: Thing = {
      ...{ day: at, kind, title: nameOf(kind) },
      ...{ from: at, to: moves ? at + 3 : at, result: moves ? "moved" : "chance" },
    };
    if (moves) {
      const size = 62 + Math.round(roll() * 60);
      const way = roll() < 0.2 ? -0.9 : 1;
      [1, 0.7, 0.4, 0.2].forEach((share, step) => {
        const day = values[at + step]!;
        day.value = Math.max(0, day.usual + Math.round(size * share * way));
      });
      taken.push(thing);
    }
    more.push(thing);
  }
  return { days: values, things: [...things, ...more].toSorted((a, b) => a.day - b.day) };
}
