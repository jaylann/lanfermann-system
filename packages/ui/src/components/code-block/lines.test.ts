import { describe, expect, it } from "vitest";

import { highlightLines } from "./highlight";
import {
  codeFileName,
  copyText,
  cutRuns,
  indentColumns,
  leadLength,
  lineKinds,
  parseLines,
  trimCode,
} from "./lines";

describe("codeFileName", () => {
  it("takes the title when it is a file's name, without the folders before it", () => {
    expect(codeFileName("README.md", "md")).toBe("README.md");
    expect(codeFileName("app/api/route.ts", "ts")).toBe("route.ts");
    expect(codeFileName(".env", "env")).toBe(".env");
  });

  it("names the file after the language when the title is none", () => {
    expect(codeFileName("PowerShell", "powershell")).toBe("code.ps1");
    expect(codeFileName(undefined, "sh")).toBe("code.sh");
    expect(codeFileName(undefined)).toBe("code.txt");
  });
});

describe("parseLines", () => {
  it("reads a number, a string of ranges and a list", () => {
    expect([...parseLines(3)]).toEqual([3]);
    expect([...parseLines("2-4, 7")]).toEqual([2, 3, 4, 7]);
    expect([...parseLines([1, [5, 6]])]).toEqual([1, 5, 6]);
  });

  it("ignores what is not a line", () => {
    expect([...parseLines("0, x, -1")]).toEqual([]);
    expect([...parseLines(undefined)]).toEqual([]);
  });

  it("reads a range written backwards", () => {
    expect([...parseLines("4-2")]).toEqual([2, 3, 4]);
  });

  it("stops a range at the last line of the code, so it may be open", () => {
    expect([...parseLines([[2, Infinity]], 4)]).toEqual([2, 3, 4]);
    expect([...parseLines([[-Infinity, 2]], 4)]).toEqual([1, 2]);
    expect([...parseLines("3-999999999999", 4)]).toEqual([3, 4]);
  });
});

describe("copyText", () => {
  it("leaves out the removed lines and the last line break", () => {
    expect(copyText("a\nb\nc\n", "2")).toBe("a\nc");
  });

  it("keeps every line when nothing was removed", () => {
    expect(copyText("a\r\nb")).toBe("a\nb");
  });

  it("takes a range that is open at its end", () => {
    expect(copyText("a\nb\nc", [[2, Infinity]])).toBe("a");
  });
});

describe("lineKinds", () => {
  it("lets a change win over a mark", () => {
    expect(lineKinds(3, { marked: "1-3", added: 2, removed: 3 })).toEqual([
      "marked",
      "added",
      "removed",
    ]);
  });

  it("marks to the end of the code for a range that is open", () => {
    expect(lineKinds(3, { marked: [[2, Infinity]] })).toEqual([undefined, "marked", "marked"]);
  });
});

describe("highlightLines", () => {
  const samples = {
    tsx: 'export const a = <Button variant="primary">Hi</Button>;',
    ts: "const total: number = 3;",
    jsx: "const a = <a href={url}>x</a>;",
    js: "const a = 1;",
    json: '{ "a": true }',
    css: ".a { color: red; }",
    html: '<a href="/">x</a>',
    sh: "bun add @lanfermann/ui",
    swift: 'let title: String = "Kino"',
    py: "def total(): return 1",
    yaml: "name: CI",
    sql: "SELECT 1;",
    md: "# Titel",
    diff: "+ a",
  } as const;

  it.each(Object.entries(samples))("colours %s", (language, code) => {
    const [line] = highlightLines(code, language as keyof typeof samples);
    expect(line?.map((token) => token.content).join("")).toBe(code);
    // More than one colour: the grammar was found and the engine could read it.
    expect(new Set(line?.map((token) => token.color)).size).toBeGreaterThan(1);
  });

  it("keeps empty lines and plain text", () => {
    expect(highlightLines("a\n\nb", "text")).toEqual([[{ content: "a" }], [], [{ content: "b" }]]);
    expect(trimCode("a\n")).toBe("a");
  });
});

describe("indentColumns", () => {
  it("counts the spaces before a line's text", () => {
    expect(indentColumns('  src="https://analytics.lanfermann.dev/script.js"')).toBe(2);
    expect(indentColumns("<script")).toBe(0);
    expect(indentColumns("")).toBe(0);
  });

  it("runs a tab to its next stop, two columns apart", () => {
    expect(indentColumns("\t\tdefer")).toBe(4);
    expect(indentColumns(" \tdefer")).toBe(2);
    expect(indentColumns("\t defer")).toBe(3);
  });

  it("stops at the first character that is no space or tab", () => {
    expect(indentColumns("    a  b")).toBe(4);
    expect(indentColumns("\u00a0text")).toBe(0);
  });
});

describe("leadLength", () => {
  it("is the indent and the first character after it", () => {
    expect(leadLength('  src="https://analytics.lanfermann.dev/script.js"')).toBe(3);
    expect(leadLength("\t\tdefer")).toBe(3);
  });

  it("keeps a character's accents with it", () => {
    expect(leadLength("  e\u0301tat")).toBe(4);
  });

  it("is the whole of a line that is only indent, and nothing without one", () => {
    expect(leadLength("    ")).toBe(4);
    expect(leadLength("<script")).toBe(0);
    expect(leadLength("")).toBe(0);
  });
});

describe("cutRuns", () => {
  const runs = [
    { content: "  ", color: "a" },
    { content: "src", color: "b" },
    { content: '="…"', color: "c" },
  ];

  it("cuts a run in two, both halves in its colour", () => {
    expect(cutRuns(runs, 3)).toEqual([
      [
        { content: "  ", color: "a" },
        { content: "s", color: "b" },
      ],
      [
        { content: "rc", color: "b" },
        { content: '="…"', color: "c" },
      ],
    ]);
  });

  it("leaves the runs whole at their edges and at the ends", () => {
    expect(cutRuns(runs, 2)).toEqual([[runs[0]], [runs[1], runs[2]]]);
    expect(cutRuns(runs, 0)).toEqual([[], runs]);
    expect(cutRuns(runs, 9)).toEqual([runs, []]);
  });

  it("keeps what else a run carries", () => {
    const [before, after] = cutRuns([{ content: "  neu", fresh: true as const }], 3);
    expect(before).toEqual([{ content: "  n", fresh: true }]);
    expect(after).toEqual([{ content: "eu", fresh: true }]);
  });
});
