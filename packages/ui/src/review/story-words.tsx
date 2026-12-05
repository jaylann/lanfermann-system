import { Badge } from "@/components/badge/badge";
import { BreakAt } from "@/components/break-at/break-at";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table/table";
import {
  exampleDate,
  exampleMoment,
  exampleRange,
  exampleTimedRange,
  formatDate,
  parseIsoDate,
} from "@/internal/iso-date";
import { getMessages } from "@/locale/messages";

/**
 * Review/Words (5 Dec): interface words that wait for Justin, each with what stands today and
 * what is proposed, in German and English. Today's words of the kit are read from its locale
 * table (`getMessages`), so the page cannot drift from it; the proposals are written here.
 */

/** One text: where it stands, and its words today and as proposed. */
export type WordRow = {
  /** Its key in the locale table, or where it lives today. */
  key: string;
  /** What the text is for, in German. */
  where: string;
  /** German today (`undefined`: no word yet) and as proposed. */
  de: [today: string | undefined, proposed: string];
  /** English today and as proposed. */
  en: [today: string | undefined, proposed: string];
  /** Why, or the other candidate. */
  note?: string;
  /** A key the table does not have yet. */
  fresh?: boolean;
};

function Words({ today, proposed }: { today: string | undefined; proposed: string }) {
  const changed = today !== proposed;
  return (
    <>
      <TableCell className="align-top text-pretty">
        {today ?? <span className="text-fg-muted">kein Wort</span>}
      </TableCell>
      <TableCell className="align-top text-pretty">
        {changed ? (
          <span className="font-medium text-fg">{proposed}</span>
        ) : (
          <span className="text-fg-muted">unverändert</span>
        )}
      </TableCell>
    </>
  );
}

export function WordTable({
  label,
  todayLabel = "heute",
  rows,
}: {
  /** The table's name. */
  label: string;
  /** What „today“ means for these words: in the kit, or in the hub. */
  todayLabel?: string;
  rows: WordRow[];
}) {
  return (
    <Table aria-label={label} className="w-full">
      <TableHeader>
        <TableRow>
          <TableHead className="w-[17%]">Text</TableHead>
          <TableHead className="w-[15%]">Deutsch {todayLabel}</TableHead>
          <TableHead className="w-[15%]">Deutsch vorgeschlagen</TableHead>
          <TableHead className="w-[14%]">Englisch {todayLabel}</TableHead>
          <TableHead className="w-[14%]">Englisch vorgeschlagen</TableHead>
          <TableHead>Anmerkung</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.key}>
            <TableCell className="align-top">
              <span className="block text-fg">{row.where}</span>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <code className="font-mono text-sm text-fg-muted">
                  <BreakAt text={row.key} at="id" />
                </code>
                {row.fresh ? <Badge>neu</Badge> : null}
              </span>
            </TableCell>
            <Words today={row.de[0]} proposed={row.de[1]} />
            <Words today={row.en[0]} proposed={row.en[1]} />
            <TableCell className="align-top text-sm text-pretty text-fg-muted">
              {row.note}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/**
 * PR #186: the words of `PlayerControls`, new to the kit. Today they stand in the hub's replay
 * (`integrations/umami/messages/replays.ts`); the PR takes them over and renames one.
 */
export const playerControlsWords: WordRow[] = [
  {
    key: "playerControls.play",
    where: "Erste Taste, solange angehalten",
    de: ["Abspielen", "Abspielen"],
    en: ["Play", "Play"],
    note: "Aus dem Replay des Hubs übernommen.",
  },
  {
    key: "playerControls.pause",
    where: "Erste Taste, solange es läuft",
    de: ["Anhalten", "Anhalten"],
    en: ["Pause", "Pause"],
  },
  {
    key: "playerControls.restart",
    where: "Taste, die von vorn beginnt",
    de: ["Von vorn", "Von vorn"],
    en: ["Start over", "Start over"],
  },
  {
    key: "playerControls.speed",
    where: "Name der Tempi",
    de: ["Tempo", "Tempo"],
    en: ["Speed", "Speed"],
  },
  {
    key: "playerControls.skip",
    where: "Taste, die den Leerlauf überspringt",
    de: ["Leerlauf überspringen", "Leerlauf überspringen"],
    en: ["Skip idle time", "Skip idle time"],
  },
  {
    key: "playerControls.position",
    where: "Name des Schiebers",
    de: ["Stelle der Aufzeichnung", "Stelle der Wiedergabe"],
    en: ["Position in the recording", "Playback position"],
    note: "Die Leiste weiß nicht, was sie abspielt: auch ein Audio (hub#1018) ist keine Aufzeichnung.",
  },
  {
    key: "playerControls.at",
    where: "Was der Schieber vorliest",
    de: ["0:42 von 3:10", "0:42 von 3:10"],
    en: ["0:42 of 3:10", "0:42 of 3:10"],
  },
];

const de = getMessages("de");
const en = getMessages("en");

/** A day the way a field writes its limits. */
const day = (iso: string, locale: "de" | "en") => formatDate(parseIsoDate(iso)!, locale);

/**
 * The values the messages are handed, made by the same builders the fields use, so each reads as
 * it would in a field: its example of what it reads, and its limits.
 */
const sample = {
  de: {
    date: exampleDate("de"),
    dateTime: exampleMoment("de"),
    range: exampleRange("de"),
    timedRange: exampleTimedRange("de"),
  },
  en: {
    date: exampleDate("en"),
    dateTime: exampleMoment("en"),
    range: exampleRange("en"),
    timedRange: exampleTimedRange("en"),
  },
  min: { de: day("2026-12-01", "de"), en: day("2026-12-01", "en") },
  max: { de: day("2026-12-31", "de"), en: day("2026-12-31", "en") },
};

const informal = "Gleiche Form wie die anderen Fehler: „Gib …“ oder „Wähle …“.";

/**
 * hub#954: words of the locale table the hub found while moving onto the kit's
 * `LocaleProvider`. Today's are read from the table; the proposals follow the issue and its
 * comment of 2026-12-03.
 */
export const localeWords: WordRow[] = [
  {
    key: "breadcrumbs.label",
    where: "Name der Brotkrumen für Screenreader",
    de: [de.breadcrumbs.label, "Pfad"],
    en: [en.breadcrumbs.label, "Path"],
    note: "„Breadcrumb“ ist ein Wort der Entwickler; „Path“ entspricht „Pfad“.",
  },
  {
    key: "combobox.clear",
    where: "Taste, die die Wahl einer Combobox leert",
    de: [de.combobox.clear, "Auswahl aufheben"],
    en: [en.combobox.clear, "Clear selection"],
    note: "Ein Wort für beide. „Aufheben“, weil nichts gelöscht wird; der andere Kandidat ist „Auswahl löschen“ für beide.",
  },
  {
    key: "actionBar.clear",
    where: "Taste, die die Auswahl einer Liste aufhebt",
    de: [de.actionBar.clear, "Auswahl aufheben"],
    en: [en.actionBar.clear, "Clear selection"],
  },
  {
    key: "relativeTime.justNow",
    fresh: true,
    where: "Vor weniger als einer Minute",
    de: ["gerade eben", "gerade eben"],
    en: ["now", "just now"],
    note: "Heute fest in formatRelativeTime; Englisch nimmt das „now“ von Intl für beide Richtungen. Mit den Wörtern in der Tabelle kann das Age des Hubs seine eigenen streichen.",
  },
  {
    key: "relativeTime.soon",
    fresh: true,
    where: "In weniger als einer Minute",
    de: ["gleich", "gleich"],
    en: ["now", "soon"],
    note: "„soon“ wie im Hub; der andere Kandidat ist „in a moment“.",
  },
  {
    key: "dateField.invalid",
    where: "Fehler: kein Datum lesbar",
    de: [
      de.dateField.invalid(sample.de.date),
      `Gib ein Datum ein, zum Beispiel ${sample.de.date}.`,
    ],
    en: [en.dateField.invalid(sample.en.date), en.dateField.invalid(sample.en.date)],
    note: `Die Fehler der Felder siezen, der Rest des Kits duzt oder spricht niemanden an. Der andere Kandidat behält „Bitte“: „Bitte gib ein Datum ein, …“.`,
  },
  {
    key: "dateField.invalidWithTime",
    where: "Fehler: Datum und Uhrzeit nicht lesbar",
    de: [
      de.dateField.invalidWithTime(sample.de.dateTime),
      `Gib Datum und Uhrzeit ein, zum Beispiel ${sample.de.dateTime}.`,
    ],
    en: [
      en.dateField.invalidWithTime(sample.en.dateTime),
      en.dateField.invalidWithTime(sample.en.dateTime),
    ],
  },
  {
    key: "dateField.limits.between",
    where: "Fehler: Datum außerhalb der Grenzen",
    de: [
      de.dateField.limits.between(sample.min.de, sample.max.de),
      `Wähle ein Datum zwischen dem ${sample.min.de} und dem ${sample.max.de}.`,
    ],
    en: [
      en.dateField.limits.between(sample.min.en, sample.max.en),
      en.dateField.limits.between(sample.min.en, sample.max.en),
    ],
  },
  {
    key: "dateField.limits.from",
    where: "Fehler: Datum vor dem frühesten",
    de: [de.dateField.limits.from(sample.min.de), `Wähle ein Datum ab dem ${sample.min.de}.`],
    en: [en.dateField.limits.from(sample.min.en), en.dateField.limits.from(sample.min.en)],
  },
  {
    key: "dateField.limits.until",
    where: "Fehler: Datum nach dem spätesten",
    de: [de.dateField.limits.until(sample.max.de), `Wähle ein Datum bis zum ${sample.max.de}.`],
    en: [en.dateField.limits.until(sample.max.en), en.dateField.limits.until(sample.max.en)],
  },
  {
    key: "dateRangeField.invalid",
    where: "Fehler: kein Zeitraum lesbar",
    de: [
      de.dateRangeField.invalid(sample.de.range),
      `Gib einen Zeitraum ein, zum Beispiel ${sample.de.range}.`,
    ],
    en: [en.dateRangeField.invalid(sample.en.range), en.dateRangeField.invalid(sample.en.range)],
  },
  {
    key: "dateRangeField.invalidWithTime",
    where: "Fehler: Beginn und Ende nicht lesbar",
    de: [
      de.dateRangeField.invalidWithTime(sample.de.timedRange),
      `Gib Beginn und Ende ein, zum Beispiel ${sample.de.timedRange}.`,
    ],
    en: [
      en.dateRangeField.invalidWithTime(sample.en.timedRange),
      en.dateRangeField.invalidWithTime(sample.en.timedRange),
    ],
  },
  {
    key: "timeField.invalid",
    where: "Fehler: keine Uhrzeit lesbar",
    de: [de.timeField.invalid("09:30"), "Gib eine Uhrzeit ein, zum Beispiel 09:30."],
    en: [en.timeField.invalid("09:30"), en.timeField.invalid("09:30")],
  },
  {
    key: "timeField.between",
    where: "Fehler: Uhrzeit außerhalb der Grenzen",
    de: [de.timeField.between("08:00", "18:00"), "Wähle eine Uhrzeit zwischen 08:00 und 18:00."],
    en: [en.timeField.between("08:00", "18:00"), en.timeField.between("08:00", "18:00")],
  },
  {
    key: "timeField.from",
    where: "Fehler: Uhrzeit vor der frühesten",
    de: [de.timeField.from("08:00"), "Wähle eine Uhrzeit ab 08:00."],
    en: [en.timeField.from("08:00"), en.timeField.from("08:00")],
  },
  {
    key: "timeField.until",
    where: "Fehler: Uhrzeit nach der spätesten",
    de: [de.timeField.until("18:00"), "Wähle eine Uhrzeit bis 18:00."],
    en: [en.timeField.until("18:00"), en.timeField.until("18:00")],
  },
  {
    key: "colorField.invalid",
    where: "Fehler: keine Farbe lesbar",
    de: [de.colorField.invalid, "Gib eine Farbe als Hex-Wert ein, zum Beispiel #5b4fcf."],
    en: [en.colorField.invalid, "Enter a color as a hex value, for example #5b4fcf."],
    note: `${informal} Im Englischen ist es der einzige Fehler mit „Please“.`,
  },
];
