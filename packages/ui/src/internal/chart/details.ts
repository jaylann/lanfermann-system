/**
 * The lines a caller adds to a chart's readout: facts about what is read there that no mark
 * draws (who the day's messages came from, how many failed). They are data, not a rendered
 * node: the same lines stand in the readout, in the table behind the chart and in what the
 * keyboard says, and a masked chart can hide their figures.
 *
 * Pure and server-safe.
 */

import type { ReadoutContent } from "./readout";

/** A line of the caller's own as a readout draws it. */
export type ReadoutDetail = {
  key: string;
  label: string;
  value?: string;
  /** As a row's: glyphs with this unit are drawn in the place of `value`. */
  masked?: { before: string; after: string };
  tone?: "warning" | "danger";
};

/** The longest texts of all places a readout is shown for, which it keeps room for. */
export type ReadoutWidest = {
  /** Whether its values are keyed by a short line, which is wider than a swatch. */
  lines: boolean;
  titles: readonly string[];
  values: readonly string[];
  /** What stands beside the glyphs of a hidden figure, once each; none where all are shown. */
  masked: readonly { before: string; after: string }[];
  /** The names after the figures: of the series and of the caller's lines. */
  names: readonly string[];
  /** Words that stand across the figures' column and the names'. */
  across: readonly string[];
  notes: readonly string[];
};

/** One line of the caller's own under the values of a chart's readout (`details`). */
export type ChartDetail = {
  /**
   * What it is, worded for the reader: „Nicht zugestellt“. A long one wraps. A masked chart
   * hides the `value` and leaves these words, so keep a figure out of them.
   */
  label: string;
  /**
   * How much. A number is written as the chart's values are (`format`); text stands as it is
   * given („12 €“ beside a chart of visits). It stands in the column of the chart's figures, so
   * keep it to a figure or two or three words, and a sentence to the `label`. Without it the
   * label is the whole line („Versand pausiert“).
   */
  value?: number | string;
  /**
   * Something is wrong: the line takes the symbol of a warning or of an error. Colour and
   * symbol only point at it, so word the label to say it („Nicht zugestellt“, not „Status“).
   */
  tone?: "warning" | "danger";
};

/** How many lines a readout lists before it folds the rest into one („3 weitere“). */
export const MOST_DETAILS = 8;

/** How a chart writes the figures of its details, and what stands for them while it is masked. */
export type DetailWriting = {
  value: (number: number) => string;
  /** The words for a hidden figure and the unit beside its glyphs; undefined where it is shown. */
  masked?: { words: string; unit: { before: string; after: string } };
};

/** The lines as a readout draws them, every one of them. */
export function writeDetails(
  details: readonly ChartDetail[],
  { value, masked }: DetailWriting,
): ReadoutDetail[] {
  return details.map((detail, index) => {
    const line: ReadoutDetail = { key: String(index), label: detail.label, tone: detail.tone };
    if (detail.value === undefined) return line;
    if (masked) {
      const unit = typeof detail.value === "number" ? masked.unit : { before: "", after: "" };
      return { ...line, value: masked.words, masked: unit };
    }
    return {
      ...line,
      value: typeof detail.value === "number" ? value(detail.value) : detail.value,
    };
  });
}

/**
 * About `MOST_DETAILS` lines: where there are more, the last plain ones become one line that
 * counts them. A line with a tone is never folded, so what is wrong is always read, nor is a
 * single line, whose place its count would take.
 */
export function foldDetails(
  lines: readonly ReadoutDetail[],
  others: (count: number) => string,
): readonly ReadoutDetail[] {
  if (lines.length <= MOST_DETAILS) return lines;
  const toned = lines.filter((line) => line.tone !== undefined).length;
  let room = Math.max(0, MOST_DETAILS - 1 - toned);
  const kept: ReadoutDetail[] = [];
  let folded = 0;
  let at = 0;
  for (const line of lines) {
    if (line.tone === undefined && room === 0) {
      if (folded === 0) at = kept.length;
      folded += 1;
      continue;
    }
    if (line.tone === undefined) room -= 1;
    kept.push(line);
  }
  if (folded < 2) return lines;
  kept.splice(at, 0, { key: "__others", label: others(folded) });
  return kept;
}

/** The lines as one sentence, for the table and the keyboard: „Nicht zugestellt 12, …“. */
export function sayDetails(lines: readonly ReadoutDetail[]): string {
  return lines
    .map((line) => (line.value === undefined ? line.label : `${line.label} ${line.value}`))
    .join(", ");
}

/**
 * What the keys say of a point, part by part. One that ends in an abbreviation („2,9 Sek.“) has its
 * full stop already.
 */
export function sayParts(parts: readonly (string | undefined)[]): string {
  return parts
    .filter((part) => part)
    .reduce<string>(
      (said, part) => (said ? `${said}${said.endsWith(".") ? "" : "."} ${part}` : part!),
      "",
    );
}

/** How many of the longest texts size a column: letters differ in width, so one is not enough. */
const LONGEST = 12;

export const longest = (texts: readonly (string | undefined)[]): string[] =>
  [...new Set(texts.filter((text) => text !== undefined))]
    .sort((a, b) => b.length - a.length)
    .slice(0, LONGEST);

/** Whether a line's words stand right after its symbol: something is wrong, and no figure says it. */
export const standsAcross = (line: ReadoutDetail): boolean =>
  line.tone !== undefined && line.value === undefined;

/**
 * What a readout keeps room for, so that its width and its columns stand still while the reader
 * goes along the chart: the longest texts of all its places, and the glyphs of a hidden figure,
 * which are as wide for each.
 */
export function widestOf(places: readonly ReadoutContent[]): ReadoutWidest {
  const rows = places.flatMap((place) => place.rows ?? []);
  const details = places.flatMap((place) => place.details ?? []);
  const notes = places.flatMap((place) => place.notes ?? []);
  const units = [...rows, ...details].flatMap((line) => line.masked ?? []);
  return {
    lines: rows.some((row) => row.mark === "line" || row.mark === "dots"),
    titles: longest(places.map((place) => place.title)),
    values: longest([
      // A series' value never wraps, as a caller's text does.
      ...rows.map((row) =>
        row.quiet || row.masked ? undefined : row.value.replaceAll(" ", "\u00a0"),
      ),
      ...details.map((line) => (line.masked ? undefined : line.value)),
    ]),
    masked: [...new Map(units.map((unit) => [unit.before + unit.after, unit])).values()],
    names: longest([
      ...rows.map((row) => (row.quiet ? undefined : row.label)),
      ...details.map((line) => (standsAcross(line) ? undefined : line.label)),
    ]),
    across: longest([
      ...rows.map((row) => (row.quiet ? `${row.label} ${row.value}` : undefined)),
      ...details.map((line) => (standsAcross(line) ? line.label : undefined)),
    ]),
    notes: longest(
      notes.map(({ label, kind, when, value }) =>
        [label, kind && `· ${kind}`, when && `· ${when}`, value].filter(Boolean).join(" "),
      ),
    ),
  };
}
