import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { type DiffHunk, DiffView, digitsOf, type FileDiff, foldedBefore } from "./diff-view";

const equal = (oldLine: number, newLine: number, text = "") =>
  ({ kind: "equal", text, oldLine, newLine }) as const;

/** A hunk of `lines` unchanged lines from the given starts, for counting folds. */
const hunk = (oldStart: number, oldLines: number, newStart = oldStart, newLines = oldLines) =>
  ({ oldStart, oldLines, newStart, newLines, lines: [] }) satisfies DiffHunk;

/** A file changed in two places: line 5 replaced, then a line inserted after line 30. */
const CHANGED: FileDiff = {
  path: "folien/02-zahlen.tsx",
  status: "changed",
  added: 2,
  removed: 1,
  hunks: [
    {
      oldStart: 2,
      oldLines: 7,
      newStart: 2,
      newLines: 7,
      lines: [
        equal(2, 2, "import { Zahl } from"),
        equal(3, 3),
        equal(4, 4, "export function Zahlen() {"),
        { kind: "remove", text: '  const titel = "Umsatz 2025";', oldLine: 5 },
        { kind: "add", text: '  const titel = "Umsatz 2026";', newLine: 5 },
        equal(6, 6, "  return ("),
        equal(7, 7, "    <Folie>"),
        equal(8, 8, "      <Zahl />"),
      ],
    },
    {
      oldStart: 28,
      oldLines: 6,
      newStart: 28,
      newLines: 7,
      lines: [
        equal(28, 28),
        equal(29, 29),
        equal(30, 30),
        { kind: "add", text: "      <Quelle />", newLine: 31 },
        equal(31, 32),
        equal(32, 33),
        equal(33, 34),
      ],
    },
  ],
};

/** What the parts with the given slot hold, in order, without their markup. */
const slotTexts = (html: string, slot: string) =>
  [...html.matchAll(new RegExp(`data-slot="${slot}"[^>]*>(.*?)</div>`, "g"))].map((match) =>
    (match[1] ?? "").replaceAll(/<[^>]*>/g, ""),
  );

/** Each line's numbers in the older and the newer version, as `old/new`. */
const numbersOf = (html: string) =>
  [
    ...html.matchAll(
      /data-slot="diff-view-old-line"[^>]*>(\d*)<\/span><span data-slot="diff-view-new-line"[^>]*>(\d*)<\/span>/g,
    ),
  ].map((match) => `${match[1] ?? ""}/${match[2] ?? ""}`);

describe("the folds between hunks", () => {
  it("count the lines before the first hunk from the top of the file", () => {
    expect(foldedBefore(hunk(1, 4), undefined)).toBe(0);
    expect(foldedBefore(hunk(12, 7), undefined)).toBe(11);
  });

  it("count the lines between the end of one hunk and the start of the next", () => {
    expect(foldedBefore(hunk(28, 6), hunk(2, 7))).toBe(19);
    expect(foldedBefore(hunk(9, 3), hunk(2, 7))).toBe(0);
  });

  it("read a hunk with no older lines as starting after the line it names", () => {
    // An added file: `@@ -0,0 +1,3 @@` stands before line 1, and nothing is folded.
    expect(foldedBefore(hunk(0, 0, 1, 3), undefined)).toBe(0);
    // Lines inserted after line 20, the hunk before ending at line 9: lines 10 to 20 are folded.
    expect(foldedBefore(hunk(20, 0, 22, 2), hunk(3, 7))).toBe(11);
    // A hunk after one that only inserted after line 4: that one ends where it began, at 5.
    expect(foldedBefore(hunk(12, 3), hunk(4, 0, 4, 2))).toBe(7);
  });

  it("are drawn only where lines are left out, each with its count", () => {
    const html = renderToStaticMarkup(<DiffView files={[CHANGED]} />);
    expect(slotTexts(html, "diff-view-folded")).toEqual([
      "Eine unveränderte Zeile",
      "19 unveränderte Zeilen",
    ]);
  });

  it("say their count in the caller's words and the provider's language", () => {
    const own = renderToStaticMarkup(
      <DiffView files={[CHANGED]} words={{ folded: (lines) => `${lines} Zeilen gleich` }} />,
    );
    expect(slotTexts(own, "diff-view-folded")).toEqual(["1 Zeilen gleich", "19 Zeilen gleich"]);
    const english = renderToStaticMarkup(
      <LocaleProvider locale="en">
        <DiffView files={[CHANGED]} />
      </LocaleProvider>,
    );
    expect(slotTexts(english, "diff-view-folded")).toEqual([
      "One unchanged line",
      "19 unchanged lines",
    ]);
  });
});

describe("the lines of a hunk", () => {
  it("carry their number in each version they are in", () => {
    const html = renderToStaticMarkup(<DiffView files={[CHANGED]} />);
    expect(numbersOf(html)).toEqual([
      "2/2",
      "3/3",
      "4/4",
      "5/",
      "/5",
      "6/6",
      "7/7",
      "8/8",
      "28/28",
      "29/29",
      "30/30",
      "/31",
      "31/32",
      "32/33",
      "33/34",
    ]);
  });

  it("say their sign in words to assistive tech, never copied", () => {
    const html = renderToStaticMarkup(<DiffView files={[CHANGED]} />);
    expect(html.match(/<span class="sr-only select-none">hinzugefügt<\/span>/g)).toHaveLength(2);
    expect(html.match(/<span class="sr-only select-none">entfernt<\/span>/g)).toHaveLength(1);
  });

  it("put nothing in place of an empty line's text", () => {
    const html = renderToStaticMarkup(<DiffView files={[CHANGED]} />);
    expect(html).toContain(
      'data-slot="diff-view-line-text" class="min-w-0 flex-1 pr-4 wrap-anywhere whitespace-pre-wrap"></span>',
    );
    expect(html).not.toContain("\u200b");
  });
});

describe("the number columns", () => {
  it("make room for three digits at least", () => {
    expect(digitsOf([])).toBe("[--diff-digits:3ch]");
    expect(digitsOf([hunk(2, 7)])).toBe("[--diff-digits:3ch]");
    expect(digitsOf([hunk(990, 10)])).toBe("[--diff-digits:3ch]");
  });

  it("grow with the highest number either version shows", () => {
    expect(digitsOf([hunk(990, 11)])).toBe("[--diff-digits:4ch]");
    expect(digitsOf([hunk(2, 3), hunk(9990, 4, 9998, 3)])).toBe("[--diff-digits:5ch]");
    expect(digitsOf([hunk(1, 2, 1, 1_000_000)])).toBe("[--diff-digits:7ch]");
    expect(digitsOf([hunk(1, 2, 1, 100_000_000)])).toBe("[--diff-digits:7ch]");
  });

  it("are as wide as the file's own numbers", () => {
    const far = { ...CHANGED, hunks: [hunk(1201, 5)] };
    const html = renderToStaticMarkup(<DiffView files={[CHANGED, far]} />);
    expect(html.match(/\[--diff-digits:3ch\]/g)).toHaveLength(1);
    expect(html.match(/\[--diff-digits:4ch\]/g)).toHaveLength(1);
  });
});

describe("a file", () => {
  it("writes its counts with the caller's numbers", () => {
    const big = { ...CHANGED, added: 1204, removed: 3 };
    const html = renderToStaticMarkup(
      <DiffView files={[big]} formatNumber={(value) => value.toLocaleString("en-US")} />,
    );
    expect(html).toContain("+1,204");
    expect(html).toContain("\u22123");
  });

  it("writes its counts as the provider writes numbers without them", () => {
    const html = renderToStaticMarkup(<DiffView files={[{ ...CHANGED, added: 1204 }]} />);
    expect(html).toContain("+1.204");
  });

  it("says in words why it has no lines", () => {
    const newline: FileDiff = {
      path: "folien.json",
      status: "changed",
      added: 0,
      removed: 0,
      hunks: [],
    };
    const empty: FileDiff = { path: "leer.md", status: "added", added: 0, removed: 0, hunks: [] };
    const html = renderToStaticMarkup(<DiffView files={[newline, empty]} />);
    expect(html).toContain("Nur der Zeilenumbruch am Ende hat sich geändert.");
    expect(html).toContain("Die Datei ist leer.");
    expect(html).not.toContain('data-slot="diff-view-lines"');
  });

  it("names its kind of change in its badge", () => {
    const files: FileDiff[] = [
      { path: "a.md", status: "added", added: 0, removed: 0, hunks: [] },
      { path: "b.md", status: "removed", added: 0, removed: 0, hunks: [] },
      CHANGED,
    ];
    const html = renderToStaticMarkup(<DiffView files={files} words={{ removed: "Gelöscht" }} />);
    const badges = [...html.matchAll(/data-slot="badge"[^>]*>(?:<[^>]*>)*([^<]+)</g)].map(
      (match) => match[1],
    );
    expect(badges).toEqual(["Neu", "Gelöscht", "Geändert"]);
  });
});
