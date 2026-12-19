import { type ComponentProps, Fragment, type ReactNode } from "react";

import { Badge } from "@/components/badge/badge";
import { Text } from "@/components/text/text";
import { cn } from "@/lib/cn";
import { Localized, LocalizedNumber, LocalizedSentence } from "@/locale/localized";

/** What a line of a hunk is: in both versions, only in the newer one, or only in the older one. */
export type DiffLineKind = "equal" | "add" | "remove";

/** One line of a hunk, with its number (from 1) in the older version, the newer one, or both. */
export type DiffLine = {
  kind: DiffLineKind;
  text: string;
  /** In the older version; left out for an added line. */
  oldLine?: number;
  /** In the newer version; left out for a removed line. */
  newLine?: number;
};

/**
 * A run of changes with their context, numbered as `diff -u` writes `@@ -oldStart,oldLines
 * +newStart,newLines @@`: a start is the hunk's first line in that version (from 1), or, when the
 * version has none of its lines, the line before it (0 at the top of the file).
 */
export type DiffHunk = {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  lines: readonly DiffLine[];
};

/** One file that differs: its path, how, how many lines were added and removed, and its hunks. */
export type FileDiff = {
  path: string;
  status: "added" | "removed" | "changed";
  added: number;
  removed: number;
  /**
   * Empty for a changed file whose lines are the same (only its final line break came or went),
   * and for an empty file that was added or removed: the file then says which in words.
   */
  hunks: readonly DiffHunk[];
};

/** The words a `DiffView` says on its own (`words`). */
export type DiffViewWords = {
  /** A file's kind of change, in its badge: „Neu“, „Entfernt“, „Geändert“. */
  added: string;
  removed: string;
  changed: string;
  /** The unchanged lines folded between two hunks: „12 unveränderte Zeilen“. */
  folded: (lines: number) => string;
  /** A changed file without hunks: only its final line break came or went. */
  onlyNewline: string;
  /** An added or removed file without hunks: it is empty. */
  emptyFile: string;
  /** What assistive tech hears for the sign of an added and of a removed line. */
  lineAdded: string;
  lineRemoved: string;
};

export type DiffViewProps = Omit<ComponentProps<"div">, "children"> & {
  /** The files that differ, in the order they are shown. Computing the diff is the caller's. */
  files: readonly FileDiff[];
  /**
   * The view's own words, for one view worded without a `LocaleProvider`. Each one left out is
   * the provider's.
   */
  words?: Partial<DiffViewWords>;
  /**
   * How a file's counts of added and removed lines are written. Left out, they are written the
   * way the nearest `LocaleProvider` writes numbers.
   */
  formatNumber?: (value: number) => string;
};

/** The sign of a removed line: a minus, not a hyphen. */
const MINUS = "\u2212";

/** A file's badge tone per kind of change. */
const STATUS_TONE = { added: "success", removed: "danger", changed: "neutral" } as const;

/** A line number's cell, before its tone: as wide as the file's widest number (`--diff-number`). */
const NUMBER = "w-(--diff-number) shrink-0 pr-2 text-right tabular-nums select-none";

/**
 * How many digits the file's line numbers take, as a class per count from 3 (written out, so
 * Tailwind finds each). A number cell is 2rem wide (2.5rem from `sm`) and grows only past that,
 * with the gap after its digits.
 */
const DIGITS = [
  "[--diff-digits:3ch]",
  "[--diff-digits:4ch]",
  "[--diff-digits:5ch]",
  "[--diff-digits:6ch]",
  "[--diff-digits:7ch]",
] as const;
const NUMBER_WIDTH =
  "[--diff-number:max(2rem,calc(var(--diff-digits)+0.5rem))] sm:[--diff-number:max(2.5rem,calc(var(--diff-digits)+0.5rem))]";

/** The class for the digits of the highest line number the hunks show, in either version. */
export function digitsOf(hunks: readonly DiffHunk[]): (typeof DIGITS)[number] {
  const last = Math.max(
    0,
    ...hunks.map((hunk) =>
      Math.max(hunk.oldStart + hunk.oldLines - 1, hunk.newStart + hunk.newLines - 1),
    ),
  );
  const digits = String(last).length;
  return DIGITS[Math.min(Math.max(digits, 3), 7) - 3] ?? DIGITS[0];
}

/** A hunk's first line in the older version: its start, or the line after when it has none there. */
const oldBegin = (hunk: DiffHunk): number =>
  hunk.oldLines === 0 ? hunk.oldStart + 1 : hunk.oldStart;

/**
 * How many unchanged lines of the older version stand before a hunk and after the one before it
 * (from the top of the file for the first hunk): what the fold above the hunk counts. Lines after
 * the last hunk are not known from the hunks, so they are not folded or counted.
 */
export function foldedBefore(hunk: DiffHunk, previous: DiffHunk | undefined): number {
  return oldBegin(hunk) - (previous ? oldBegin(previous) + previous.oldLines : 1);
}

/**
 * What changed between two versions as a unified diff, read rather than edited: a section per
 * file under its path, its kind and its counts, then its hunks on the code's face, each line with
 * its number in the older and the newer version, its sign, and the code's washes for added and
 * removed lines. The unchanged stretches between hunks stay folded, with how many lines they
 * hold. Long lines break rather than scroll, so a phone reads them too.
 *
 * It only draws: the caller works out the hunks (Myers on lines, three lines of context, as
 * `diff -u`). It has no frame of its own; put it in a `Card` or under a bar that counts the
 * whole change. Server-safe.
 */
export function DiffView({ files, words, formatNumber, className, ...props }: DiffViewProps) {
  const number = (value: number): ReactNode =>
    formatNumber ? formatNumber(value) : <LocalizedNumber value={value} />;
  // Worked out once for the whole view: every changed line says one of the two.
  const signs: Signs = {
    equal: null,
    add: words?.lineAdded ?? <Localized ns="codeBlock" name="added" />,
    remove: words?.lineRemoved ?? <Localized ns="codeBlock" name="removed" />,
  };
  return (
    <div data-slot="diff-view" className={cn("flex flex-col", className)} {...props}>
      {files.map((file) => (
        <FileSection key={file.path} file={file} words={words} number={number} signs={signs} />
      ))}
    </div>
  );
}

/** What assistive tech hears for each kind of line's sign; nothing for an unchanged one. */
type Signs = Record<DiffLineKind, ReactNode>;

function FileSection({
  file,
  words,
  number,
  signs,
}: {
  file: FileDiff;
  words: Partial<DiffViewWords> | undefined;
  number: (value: number) => ReactNode;
  signs: Signs;
}) {
  return (
    <section
      data-slot="diff-view-file"
      data-status={file.status}
      className="border-t border-hairline first:border-t-0"
    >
      <header
        data-slot="diff-view-file-head"
        className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-code-head px-5 py-2.5"
      >
        <Text as="span" size="sm" mono weight="medium" className="min-w-0 wrap-anywhere">
          {file.path}
        </Text>
        <Badge tone={STATUS_TONE[file.status]}>
          {words?.[file.status] ?? <Localized ns="diffView" name={file.status} />}
        </Badge>
        <span data-slot="diff-view-file-counts" className="ml-auto flex gap-2">
          <Text as="span" size="sm" tone="success" numeric>
            +{number(file.added)}
          </Text>
          <Text as="span" size="sm" tone="danger" numeric>
            {MINUS}
            {number(file.removed)}
          </Text>
        </span>
      </header>
      {file.hunks.length === 0 ? (
        <Text
          data-slot="diff-view-file-note"
          size="sm"
          tone="muted"
          className="bg-code-face px-5 py-3"
        >
          {file.status === "changed"
            ? (words?.onlyNewline ?? <Localized ns="diffView" name="onlyNewline" />)
            : (words?.emptyFile ?? <Localized ns="diffView" name="emptyFile" />)}
        </Text>
      ) : (
        <div
          data-slot="diff-view-lines"
          className={cn(
            "bg-code-face py-1 font-mono text-xs/5 text-code-text [font-variant-ligatures:none]",
            NUMBER_WIDTH,
            digitsOf(file.hunks),
          )}
        >
          {file.hunks.map((hunk, at) => {
            const folded = foldedBefore(hunk, file.hunks[at - 1]);
            return (
              <Fragment key={`${hunk.oldStart}-${hunk.newStart}`}>
                {folded > 0 ? <Folded lines={folded} folded={words?.folded} /> : null}
                {hunk.lines.map((line) => (
                  <Line
                    key={`${line.oldLine ?? ""}-${line.newLine ?? ""}`}
                    line={line}
                    signs={signs}
                  />
                ))}
              </Fragment>
            );
          })}
        </div>
      )}
    </section>
  );
}

/**
 * The unchanged lines between two hunks, folded to a line that counts them. It starts where the
 * lines' text does; it is set in mono so that the numbers' width before it, measured in digits,
 * is the lines' own.
 */
function Folded({ lines, folded }: { lines: number; folded: DiffViewWords["folded"] | undefined }) {
  return (
    <div
      data-slot="diff-view-folded"
      className="my-1 border-y border-hairline bg-code-head py-1 pl-[calc(2*var(--diff-number)+1rem)] font-mono text-xs text-fg-muted"
    >
      <span className="font-sans">
        {folded ? folded(lines) : <LocalizedSentence ns="diffView" name="folded" args={[lines]} />}
      </span>
    </div>
  );
}

/**
 * How each kind of line looks: its row's edge and wash, its sign, and the tone of its sign and
 * numbers. A changed line has a number only in the version it changes, so that one takes the tone.
 */
const LINE_LOOK: Record<DiffLineKind, { row: string; sign: string; tone: string }> = {
  equal: { row: "border-transparent", sign: "", tone: "text-fg-muted" },
  add: { row: "border-success bg-code-added", sign: "+", tone: "text-success" },
  remove: { row: "border-danger bg-code-removed", sign: MINUS, tone: "text-danger" },
};

/**
 * One line: its numbers, its sign (said in words to assistive tech, never copied), its text. The
 * row keeps a line's height when the text is empty, so nothing is put in its place to be copied.
 */
function Line({ line, signs }: { line: DiffLine; signs: Signs }) {
  const look = LINE_LOOK[line.kind];
  const sign = signs[line.kind];
  return (
    <div
      data-slot="diff-view-line"
      data-kind={line.kind}
      className={`flex min-h-5 border-l-2 ${look.row}`}
    >
      <span data-slot="diff-view-old-line" className={`${NUMBER} ${look.tone}`}>
        {line.oldLine}
      </span>
      <span data-slot="diff-view-new-line" className={`${NUMBER} ${look.tone}`}>
        {line.newLine}
      </span>
      <span aria-hidden className={`w-5 shrink-0 text-center select-none ${look.tone}`}>
        {look.sign}
      </span>
      {sign === null ? null : <span className="sr-only select-none">{sign}</span>}
      <span
        data-slot="diff-view-line-text"
        className="min-w-0 flex-1 pr-4 wrap-anywhere whitespace-pre-wrap"
      >
        {line.text}
      </span>
    </div>
  );
}
