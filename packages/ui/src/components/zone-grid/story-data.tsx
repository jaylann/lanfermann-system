import { buttonVariants } from "@/components/button/button-variants";
import { cn } from "@/lib/cn";

import type {
  ZoneGridCell,
  ZoneGridColumn,
  ZoneGridRow,
  ZoneGridStep,
  ZoneGridZone,
} from "./zone-grid";

/*
 * Invented throughout, for the stories and the tests: a maker of bicycle bags, the words people
 * look for, and the place its shop has in the search of five countries.
 */

export const searchZones: ZoneGridZone[] = [
  { key: "top", label: "Platz 1 bis 3" },
  { key: "first", label: "4 bis 10" },
  { key: "below", label: "ab 11" },
  { key: "none", label: "Nicht gelistet", none: true },
];

const names: Record<string, string> = {
  DE: "Deutschland",
  AT: "Österreich",
  CH: "Schweiz",
  FR: "Frankreich",
  IT: "Italien",
  NL: "Niederlande",
  BE: "Belgien",
  ES: "Spanien",
  PT: "Portugal",
  DK: "Dänemark",
  SE: "Schweden",
  NO: "Norwegen",
  FI: "Finnland",
  PL: "Polen",
  CZ: "Tschechien",
  SK: "Slowakei",
  HU: "Ungarn",
  IE: "Irland",
  GB: "Vereinigtes Königreich",
  LU: "Luxemburg",
};
export const twentyCountries: ZoneGridColumn[] = Object.entries(names).map(([key, name]) => ({
  key,
  label: key,
  name,
}));
export const countries = twentyCountries.slice(0, 5);

/** What a step's key opens: why, and the button that does it. */
export const why = (reason: string, action: string) => (
  <>
    <p className="text-pretty text-fg">{reason}</p>
    <a
      href="#seite"
      className={cn(buttonVariants({ variant: "primary", size: "sm" }), "self-start")}
    >
      {action}
    </a>
  </>
);

export const inTitle: ZoneGridStep = {
  label: "Im Titel ergänzen",
  content: why("Das Wort fehlt auf der Seite, die dort gefunden werden soll.", "Seite bearbeiten"),
};
export const newPage: ZoneGridStep = {
  label: "Seite anlegen",
  content: why("Dafür hat der Laden dort noch keine Seite.", "Neue Seite"),
};
export const translate: ZoneGridStep = {
  label: "Text übersetzen",
  content: why("Die Seite steht dort nur auf Deutsch.", "Übersetzung öffnen"),
};

/** A cell by its place: `null` is not listed, `undefined` nobody knows. */
export const at = (place: number | null | undefined, step?: ZoneGridStep): ZoneGridCell => ({
  zone:
    place === undefined
      ? null
      : place === null
        ? "none"
        : place <= 3
          ? "top"
          : place <= 10
            ? "first"
            : "below",
  value: place ?? undefined,
  step,
});

const search = (
  label: string,
  detail: number | null,
  cells: Record<string, ZoneGridCell>,
): ZoneGridRow => ({ key: label, label, detail, cells });

/** Well spread. */
export const spread: ZoneGridRow[] = [
  search("fahrradtasche", 92, { DE: at(3), AT: at(8), CH: at(2) }),
  search("packtasche", 77, { DE: at(1), FR: at(null, newPage), IT: at(16) }),
  search("gepäckträgertasche wasserdicht", 74, { AT: at(5), CH: at(13) }),
  search("lenkertasche", 53, { DE: at(6), AT: at(2), CH: at(10), FR: at(29, translate) }),
  search("rahmentasche", 39, { FR: at(7), IT: at(33) }),
  search("rucksack wasserdicht", 22, {
    DE: at(17, inTitle),
    AT: at(9),
    CH: at(4),
    IT: at(null, newPage),
  }),
  search("satteltasche klein", 9, { DE: at(14) }),
];

/** Nothing is reached anywhere, and a few places have something to do. */
export const atTheBottom: ZoneGridRow[] = [
  search("fahrradtasche", 92, { DE: at(null), AT: at(null), CH: at(null) }),
  search("packtasche", 77, { DE: at(null), FR: at(null, newPage), IT: at(null) }),
  search("gepäckträgertasche wasserdicht", 74, { AT: at(null), CH: at(null, inTitle) }),
  search("lenkertasche", 53, {
    DE: at(null, inTitle),
    AT: at(null),
    CH: at(null),
    FR: at(null),
  }),
  search("rahmentasche", 39, { FR: at(null), IT: at(null) }),
  search("rucksack wasserdicht", 22, {
    DE: at(null),
    AT: at(null),
    CH: at(null),
    IT: at(null, translate),
  }),
  search("satteltasche klein", 9, { DE: at(null) }),
];

/** Places nobody could look up, a row of them, and one whose detail is not known either. */
export const partlyKnown: ZoneGridRow[] = [
  search("fahrradtasche", 92, { DE: at(4), AT: at(undefined), CH: at(null, inTitle) }),
  search("packtasche", null, { DE: at(undefined), AT: at(undefined) }),
  search("lenkertasche", 53, { DE: at(1), AT: at(2), CH: at(11) }),
];

/** A row with an entry in every one of twenty columns, and one with three. */
export const twentyWide: ZoneGridRow[] = [
  search(
    "fahrradtasche",
    92,
    Object.fromEntries(
      twentyCountries.map(({ key }, index) => {
        const place = index % 7 === 0 ? 2 + (index % 9) : index % 5 === 1 ? 12 + index : null;
        return [key, at(place, [3, 8, 11].includes(index) ? inTitle : undefined)];
      }),
    ),
  ),
  search("rahmentasche", 39, { FR: at(null), IT: at(null, translate), ES: at(null) }),
];

const kinds = ["fahrradtasche", "lenkertasche", "rahmentasche", "satteltasche", "rucksack"];
const extras = ["", "wasserdicht", "klein", "gravel", "mit schultergurt", "leder", "20 liter"];
/** Thirty-five rows, most of them with nothing reached. */
export const manyRows: ZoneGridRow[] = Array.from({ length: 35 }, (_, index) => {
  const label = `${kinds[index % 5]} ${extras[Math.floor(index / 5)]}`.trim();
  const cells = countries.slice(0, 1 + ((index * 3) % 5)).map(({ key }, order) => {
    const draw = (index * 13 + order * 29) % 23;
    const place = draw < 3 ? draw + 1 : draw < 6 ? draw + 2 : draw < 9 ? 11 + draw : null;
    return [key, at(place, draw === 11 || draw === 7 ? inTitle : undefined)] as const;
  });
  return search(label, 92 - 2 * index - ((index * index) % 3), Object.fromEntries(cells));
});

/** Something else: open positions by office, and how far the applications came. No figures. */
export const rounds: ZoneGridZone[] = [
  { key: "offer", label: "Angebot" },
  { key: "second", label: "Zweitgespräch", short: "Zweites" },
  { key: "first", label: "Erstgespräch", short: "Erstes" },
  { key: "open", label: "Ohne Antwort", none: true },
];
export const offices: ZoneGridColumn[] = [
  { key: "koeln", label: "Köln" },
  { key: "bremen", label: "Bremen" },
  { key: "leipzig", label: "Leipzig" },
];
const answer: ZoneGridStep = { label: "Antwort schreiben", href: "#antwort" };
export const positions: ZoneGridRow[] = [
  {
    key: "werkstatt",
    label: "Werkstattleitung",
    cells: {
      koeln: { zone: "second", step: { label: "Termin bestätigen", href: "#termin" } },
      bremen: { zone: "open" },
      leipzig: { zone: "first" },
    },
  },
  {
    key: "naeherei",
    label: "Näherei, Teilzeit",
    cells: { koeln: { zone: "open", step: answer }, bremen: { zone: "open" } },
  },
  {
    key: "versand",
    label: "Versand und Lager",
    cells: {
      koeln: { zone: "offer" },
      bremen: { zone: "first" },
      leipzig: { zone: "open", step: answer },
    },
  },
  { key: "laden", label: "Verkauf im Laden", cells: { leipzig: { zone: "open" } } },
];

/** Suppliers by plant and grade: a figure with a decimal, sums in the head, no step at all. */
export const grades: ZoneGridZone[] = [
  { key: "good", label: "Gut" },
  { key: "fair", label: "Ausreichend" },
  { key: "poor", label: "Gesperrt", none: true },
];
export const plants: ZoneGridColumn[] = [
  { key: "nord", label: "Nord", name: "Werk Nord" },
  { key: "sued", label: "Süd", name: "Werk Süd" },
  { key: "ost", label: "Ost", name: "Werk Ost" },
];
export const suppliers: ZoneGridRow[] = [
  {
    key: "stoffe",
    label: "Stoffe Hallmann",
    detail: "48.200 €",
    cells: {
      nord: { zone: "good", value: 1.4, href: "#stoffe-nord" },
      sued: { zone: "good", value: 1.9, href: "#stoffe-sued" },
      ost: { zone: "fair", value: 3.2, href: "#stoffe-ost" },
    },
  },
  {
    key: "schnallen",
    label: "Schnallen Voss",
    detail: "9.350 €",
    cells: {
      nord: { zone: "fair", value: 2.8, href: "#schnallen-nord" },
      ost: { zone: "poor", href: "#schnallen-ost" },
    },
  },
  {
    key: "garne",
    label: "Garne Lindqvist",
    detail: "2.100 €",
    cells: { sued: { zone: "good", value: 1.2, href: "#garne-sued" } },
  },
];

/**
 * All a head can have to say at once: six rows, eight places, every zone and what nobody knows, and
 * somewhere the longest names of all meet the longest zone.
 */
export const approvals: ZoneGridZone[] = [
  { key: "good", label: "Sehr gut" },
  { key: "fair", label: "Ausreichend" },
  { key: "limited", label: "Nur mit Auflagen" },
  { key: "barred", label: "Nicht zugelassen", none: true },
];
export const eightPlants: ZoneGridColumn[] = [
  { key: "HB", label: "HB", name: "Bremen" },
  { key: "KL", label: "KL", name: "Kaiserslautern" },
  { key: "L", label: "L", name: "Leipzig" },
  { key: "MS", label: "MS", name: "Münster" },
  { key: "KS", label: "KS", name: "Kassel" },
  { key: "WÜ", label: "WÜ", name: "Würzburg" },
  { key: "CB", label: "CB", name: "Cottbus" },
  { key: "HRO", label: "HRO", name: "Rostock" },
];
/** A cell by its grade: `null` is not approved, `undefined` nobody knows. */
const graded = (grade: number | null | undefined, step?: ZoneGridStep): ZoneGridCell => ({
  zone:
    grade === undefined
      ? null
      : grade === null
        ? "barred"
        : grade < 2
          ? "good"
          : grade < 3.5
            ? "fair"
            : "limited",
  value: grade ?? undefined,
  step,
});
const samples: ZoneGridStep = { label: "Muster anfordern", href: "#muster" };
const audit: ZoneGridStep = { label: "Prüfung ansetzen", href: "#pruefung" };
export const deliveries: ZoneGridRow[] = [
  {
    key: "reissverschluesse",
    label: "Reißverschlüsse Kern",
    detail: "31.900 €",
    cells: {
      HB: graded(1.7),
      KL: graded(null, samples),
      L: graded(2.6),
      MS: graded(3.9),
      WÜ: graded(undefined),
      HRO: graded(null),
    },
  },
  {
    key: "stoffe",
    label: "Stoffe Hallmann",
    detail: "26.400 €",
    cells: { HB: graded(1.2), KL: graded(1.4), L: graded(1.9), MS: graded(2.3), KS: graded(1.1) },
  },
  {
    key: "gurte",
    label: "Gurtbänder Ohlendorf",
    detail: "9.050 €",
    cells: { KL: graded(3.7, audit), KS: graded(4.2), CB: graded(null) },
  },
  {
    key: "schnallen",
    label: "Schnallen Voss",
    detail: "4.700 €",
    cells: { L: graded(2.9), WÜ: graded(2.1), CB: graded(undefined), HRO: graded(3.6, audit) },
  },
  {
    key: "garne",
    label: "Garne Lindqvist",
    detail: "2.300 €",
    cells: { HB: graded(1.5), MS: graded(null, samples) },
  },
  {
    key: "etiketten",
    label: "Etiketten Brandt",
    detail: "850 €",
    cells: { KS: graded(undefined), CB: graded(4.4), HRO: graded(2.7) },
  },
];
