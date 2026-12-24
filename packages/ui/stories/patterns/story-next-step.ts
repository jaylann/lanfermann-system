// A school that wants to use less energy, and what it could do for it. All of it is invented.

/**
 * What proves a step, drawn beside its words. `short` says the same in a line of the list, in some 24
 * characters, or it goes under the drawing.
 */
export type Proof = { short: string } & (
  | { kind: "place"; place: number; of: number; reach?: number | readonly [number, number] }
  /** „13 Stunden Licht“ over the bar, „von 24 am Tag“ under it. */
  | { kind: "share"; value: number; of: number; words: string; ofWords: string }
  /** „66 m³ je Woche“ over its bar and the other one's, „39 m³ vor den Ferien“ under them. */
  | { kind: "pair"; value: number; words: string; other: number; otherWords: string }
);

/** What a step brings, or takes: „spart“ „bis zu“ „15.600 kWh“ „im Jahr“. */
export type Brings =
  | {
      verb: string;
      /** How sure it is: „bis zu“, „etwa“. */
      bound?: string;
      value: string;
      after?: string;
      /** Nobody has checked it. */
      unchecked?: boolean;
    }
  /** What nobody knows: „Ersparnis“. */
  | { unknown: string };

export type Step = {
  key: string;
  title: string;
  /**
   * Why, in one sentence that says what the drawing cannot. One that stands higher than its amount
   * says why here. Once a step is done it is not said any more.
   */
  why: string;
  proof?: Proof;
  brings: Brings;
  /** The main key, which says what happens: „Hausmeister beauftragen“. */
  action: string;
  /** Nothing while it is open; `begun` once somebody is at it. */
  state?: "begun" | "done";
};

const saves = (kwh: string, unchecked = false): Brings => ({
  verb: "spart",
  bound: "bis\u00a0zu",
  value: `${kwh}\u00a0kWh`,
  after: "im\u00a0Jahr",
  unchecked,
});
const unknown: Brings = { unknown: "Ersparnis" };

export const steps: readonly Step[] = [
  {
    key: "lueftung",
    title: "Die Lüftung der\u00a0Turnhalle nachts und am\u00a0Wochenende abstellen",
    why: "Sie läuft durch, seit die Zeitschaltuhr kaputt ist.",
    action: "Hausmeister beauftragen",
    proof: {
      kind: "pair",
      value: 4,
      words: "kW nachts",
      other: 5,
      otherWords: "kW im Unterricht",
      short: "nachts 4 kW, sonst 5",
    },
    brings: saves("15.600"),
  },
  {
    key: "heizkessel",
    title: "Den Heizkessel neu einstellen lassen",
    why: "Kaum eine Schule in der Stadt braucht so viel Gas.",
    action: "Heizungsbauer beauftragen",
    proof: { kind: "place", place: 12, of: 14, reach: 7, short: "Platz 12 von 14 Schulen" },
    brings: saves("3.900"),
  },
  {
    key: "wasser",
    title: "Herausfinden, warum seit den\u00a0Ferien so viel Wasser läuft",
    why: "Ist ein Rohr undicht, wird es mit jeder Woche teurer.",
    action: "Installateur rufen",
    proof: {
      kind: "pair",
      value: 66,
      words: "m³ je Woche",
      other: 39,
      otherWords: "m³ vor den Ferien",
      short: "66 statt 39 m³ je Woche",
    },
    brings: unknown,
  },
  {
    key: "flure",
    title: "Bewegungsmelder in\u00a0den\u00a0Fluren einbauen",
    why: "Die meiste Zeit ist dort niemand.",
    action: "Elektriker beauftragen",
    proof: {
      kind: "share",
      value: 13,
      of: 24,
      words: "Stunden Licht",
      ofWords: "von 24 am Tag",
      short: "13 von 24 Stunden Licht",
    },
    brings: saves("2.700", true),
  },
  {
    key: "fenster",
    title: "Die Fenster im Altbau abdichten",
    why: "Bei Wind zieht es in vier Klassenzimmern.",
    action: "Hausmeister beauftragen",
    proof: {
      kind: "share",
      value: 9,
      of: 24,
      words: "undicht",
      ofWords: "von 24 Fenstern",
      short: "9 von 24 undicht",
    },
    brings: saves("1.550"),
  },
  {
    key: "rohre",
    title: "Rohre dämmen",
    why: "Im Heizungskeller liegen sie frei.",
    action: "Hausmeister beauftragen",
    brings: saves("1.340"),
  },
  {
    key: "computer",
    title: "Die Computer nach dem Unterricht ausschalten",
    why: "Niemand ist dafür zuständig.",
    action: "Kollegium anschreiben",
    proof: {
      kind: "share",
      value: 26,
      of: 30,
      words: "Computer laufen nachts",
      ofWords: "von 30",
      short: "26 von 30 laufen nachts",
    },
    brings: saves("980", true),
  },
  {
    key: "warmwasser",
    title: "Das Warmwasser nachts abschalten",
    why: "Andere Schulen brauchen weniger davon.",
    action: "Hausmeister beauftragen",
    proof: { kind: "place", place: 9, of: 14, reach: 5, short: "Platz 9 von 14 Schulen" },
    brings: saves("730"),
  },
  {
    key: "kuehlschrank",
    title: "Den Kühlschrank im Lehrerzimmer ersetzen",
    why: "Er ist über zwanzig Jahre alt.",
    action: "Neuen bestellen",
    proof: {
      kind: "pair",
      value: 380,
      words: "kWh im Jahr",
      other: 140,
      otherWords: "kWh ein neuer",
      short: "380 kWh, ein neuer 140",
    },
    brings: saves("240"),
    state: "begun",
  },
  {
    key: "waermepumpe",
    title: "Klären, ob sich für den Anbau eine Wärmepumpe eignet",
    why: "Die Therme dort muss bald ersetzt werden.",
    action: "Beratung anfragen",
    brings: unknown,
  },
  {
    key: "thermostate",
    title: "Die Thermostate im Erdgeschoss begrenzen",
    why: "Viele stehen auf der höchsten Stufe.",
    action: "Hausmeister beauftragen",
    brings: saves("2.050"),
    state: "done",
  },
];

const step = (key: string) => steps.find((one) => one.key === key)!;

/** One alone: twelve characters, nothing that proves it, and nobody knows what it brings. */
export const alone: readonly Step[] = [{ ...step("rohre"), brings: unknown }];

/** One alone that was just done. */
export const finished: readonly Step[] = [{ ...step("fenster"), state: "done" }];

/** A place as the large one's proof, and two after it, of which one has none. */
export const few: readonly Step[] = [
  {
    ...step("heizkessel"),
    proof: { kind: "place", place: 12, of: 14, reach: [4, 7], short: "Platz 12 von 14 Schulen" },
  },
  step("fenster"),
  step("rohre"),
];

/** Where nobody saves energy: a course, a bill, a set-up, a machine. */
export const elsewhere: readonly Step[] = [
  {
    key: "kommas",
    title: "Kommas in langen Sätzen üben",
    why: "Vor „weil“ und „dass“ fehlten sie meist.",
    action: "Üben",
    proof: {
      kind: "share",
      value: 7,
      of: 12,
      words: "Sätze ohne Komma",
      ofWords: "von 12 am Montag",
      short: "7 von 12 ohne Komma",
    },
    brings: { verb: "dauert", bound: "etwa", value: "10\u00a0Minuten" },
  },
  {
    key: "druckerei",
    title: "Die Rechnung der Druckerei bezahlen",
    why: "Nach Freitag kostet sie den vollen Betrag.",
    action: "Bezahlen",
    proof: {
      kind: "share",
      value: 8,
      of: 10,
      words: "Tage vorbei",
      ofWords: "von 10 mit Skonto",
      short: "8 von 10 Tagen vorbei",
    },
    brings: { verb: "spart", value: "23,60\u202f€" },
  },
  {
    key: "logo",
    title: "Das Logo hochladen",
    why: "Mit ihm sieht man sofort, von wem ein Angebot kommt.",
    action: "Hochladen",
    proof: {
      kind: "share",
      value: 5,
      of: 6,
      words: "Angebote ohne Logo",
      ofWords: "von 6 in diesem Monat",
      short: "5 von 6 ohne Logo",
    },
    brings: { verb: "dauert", value: "eine Minute" },
  },
  {
    key: "kompressor",
    title: "Den Kompressor warten lassen",
    why: "Seine Filter setzen sich langsam zu.",
    action: "Termin anfragen",
    proof: {
      kind: "share",
      value: 460,
      of: 500,
      words: "Stunden gelaufen",
      ofWords: "von 500 bis zur Wartung",
      short: "460 von 500 Stunden",
    },
    brings: { verb: "verhindert", bound: "bis\u00a0zu", value: "2\u00a0Tage", after: "Stillstand" },
  },
];
