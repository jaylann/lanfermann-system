import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type TableShowFrom,
  tableShowFromClass,
  TableSkeleton,
} from "./table";

/** The class names of every row in the markup, in order. */
function rowClasses(html: string): string[][] {
  return [...html.matchAll(/<tr\b[^>]*\bclass="([^"]*)"/g)].map((match) =>
    (match[1] ?? "").split(" "),
  );
}

function rows(live: boolean): string[][] {
  return rowClasses(
    renderToStaticMarkup(
      <table>
        <TableBody live={live}>
          <TableRow key="hero" selected>
            <TableCell>hero.webp</TableCell>
          </TableRow>
          <TableRow key="thumbnail" selected>
            <TableCell>thumbnail.webp</TableCell>
          </TableRow>
          <TableRow key="badge">
            <TableCell>badge_neu.webp</TableCell>
          </TableRow>
        </TableBody>
      </table>,
    ),
  );
}

const run = "data-selected:has-[+[data-selected]]";

describe("TableBody", () => {
  it("leaves the lines between rows to the table when it is plain", () => {
    for (const row of rows(false)) {
      expect(row).toContain("border-hairline");
      expect(row).toContain(`${run}:border-b-tint`);
    }
  });

  // A table draws its lines where the rows are laid out, so a row that glides by a transform
  // would leave its line behind, and its text would slide through the lines (#170).
  it("has every row of a live body draw its own line, and the table none", () => {
    const live = rows(true);
    expect(live).toHaveLength(3);
    for (const row of live) {
      expect(row).toContain("border-transparent");
      expect(row).toContain(`${run}:border-b-transparent`);
      expect(row).not.toContain("border-hairline");
      expect(row).not.toContain(`${run}:border-b-tint`);
      expect(row).toContain("*:shadow-(color:--row-line)");
      expect(row).toContain("[--row-line:var(--lf-hairline)]");
      expect(row).toContain(`${run}:[--row-line:var(--lf-tint)]`);
    }
  });
});

const MAPPING: [TableShowFrom, string][] = [
  ["sm", "max-sm:hidden"],
  ["md", "max-md:hidden"],
  ["lg", "max-lg:hidden"],
  ["xl", "max-xl:hidden"],
  ["2xl", "max-2xl:hidden"],
  ["@sm", "@max-sm:hidden"],
  ["@md", "@max-md:hidden"],
  ["@lg", "@max-lg:hidden"],
  ["@xl", "@max-xl:hidden"],
  ["@2xl", "@max-2xl:hidden"],
  ["@3xl", "@max-3xl:hidden"],
  ["@4xl", "@max-4xl:hidden"],
];

/** The classes of the first element with this `data-slot`. */
function classesOf(html: string, slot: string): string[] {
  const element = new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0];
  if (!element) throw new Error(`no ${slot} in the markup`);
  const classes = /class="([^"]*)"/.exec(element)?.[1] ?? "";
  return classes.split(" ");
}

function table(showFrom: TableShowFrom | undefined, { stack = false } = {}) {
  return renderToStaticMarkup(
    <Table aria-label="Angebote" stack={stack}>
      <TableHeader>
        <TableRow>
          <TableHead showFrom={showFrom}>Leistung</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell showFrom={showFrom} label="Leistung">
            Website und Google-Profil
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
}

describe("a column shown from a width", () => {
  it.each(MAPPING)("hides below %s with %s", (showFrom, hidden) => {
    expect(tableShowFromClass(showFrom)).toBe(hidden);
  });

  it("has no class without a width, so it shows at every width", () => {
    expect(tableShowFromClass(undefined)).toBeUndefined();
    const html = table(undefined);
    for (const slot of ["table-head", "table-cell"]) {
      expect(classesOf(html, slot).filter((name) => name.endsWith(":hidden"))).toEqual([]);
    }
  });

  it.each(MAPPING)("puts %s on the heading and the cell", (showFrom, hidden) => {
    const html = table(showFrom);
    expect(classesOf(html, "table-head")).toContain(hidden);
    expect(classesOf(html, "table-cell")).toContain(hidden);
  });

  it("writes every class out whole, where an app's Tailwind can find it", () => {
    // hub#871: a class the kit's built JavaScript does not hold as one string is never
    // generated in an app.
    const source = readFileSync(new URL("./table.tsx", import.meta.url), "utf8");
    for (const [, hidden] of MAPPING) expect(source).toContain(`"${hidden}"`);
  });
});

describe("the table's box", () => {
  it("is the container its `@…` columns measure, loading or not", () => {
    expect(classesOf(table("@md"), "table-container")).toContain("@container");
    const skeleton = renderToStaticMarkup(
      <TableSkeleton>
        <TableBody>
          <TableRow>
            <TableCell showFrom="@md" />
          </TableRow>
        </TableBody>
      </TableSkeleton>,
    );
    expect(classesOf(skeleton, "table-container")).toContain("@container");
    expect(classesOf(skeleton, "table-cell")).toContain("@max-md:hidden");
  });
});

describe("the box a table scrolls in", () => {
  it("is a named group the keyboard stops at, and no landmark", () => {
    const html = table(undefined);
    const box = /<[^>]*data-slot="table-scroll"[^>]*>/.exec(html)?.[0] ?? "";
    expect(box).toContain('role="group"');
    expect(box).toContain('aria-label="Angebote"');
    expect(box).toContain('tabindex="0"');
    expect(html).not.toContain('role="region"');
  });

  it("has no role, no name and no stop while the table is only a shape", () => {
    const html = renderToStaticMarkup(
      <TableSkeleton>
        <TableBody>
          <TableRow>
            <TableCell />
          </TableRow>
        </TableBody>
      </TableSkeleton>,
    );
    const box = /<[^>]*data-slot="table-scroll"[^>]*>/.exec(html)?.[0] ?? "";
    expect(box).not.toMatch(/role=|aria-label|tabindex/);
  });
});

describe("a heading without visible words", () => {
  const head = (hideLabel: boolean, Box: typeof Table | typeof TableSkeleton = Table) =>
    renderToStaticMarkup(
      <Box aria-label="Angebote">
        <TableHeader>
          <TableRow>
            <TableHead hideLabel={hideLabel}>Aktionen</TableHead>
          </TableRow>
        </TableHeader>
      </Box>,
    );

  it("keeps its words for assistive tech, visually hidden", () => {
    expect(head(true)).toMatch(
      /<th\b[^>]*>(<!-- -->)?<span class="sr-only">Aktionen<\/span><\/th>/,
    );
  });

  it("keeps them in a table that is still loading", () => {
    expect(head(true, TableSkeleton)).toContain('<span class="sr-only">Aktionen</span>');
  });

  it("draws its words otherwise", () => {
    expect(head(false)).toMatch(/<th\b[^>]*>Aktionen<\/th>/);
  });
});

describe("the rhythm of a pane", () => {
  const tableTag = (html: string) => /<table\b[^>]*>/.exec(html)![0];

  it("is asked for, of a table and of its shape while it loads", () => {
    const rows = <TableBody />;
    expect(tableTag(renderToStaticMarkup(<Table aria-label="Seiten">{rows}</Table>))).not.toContain(
      "data-rhythm",
    );
    for (const html of [
      renderToStaticMarkup(
        <Table aria-label="Seiten" density="pane">
          {rows}
        </Table>,
      ),
      renderToStaticMarkup(<TableSkeleton density="pane">{rows}</TableSkeleton>),
    ]) {
      expect(tableTag(html)).toContain('data-rhythm="pane"');
    }
  });

  it("leaves a caller's own room beside a cell", () => {
    const html = renderToStaticMarkup(
      <Table aria-label="Seiten">
        <TableBody>
          <TableRow>
            <TableCell className="px-0">Kontakt</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    const classes = classesOf(html, "table-cell");
    expect(classes).toContain("px-0");
    expect(classes.filter((name) => name.startsWith("px-["))).toEqual([]);
  });
});

describe("a stacked table", () => {
  // Below `sm` a stacked cell is a block; that `block` comes after `max-sm:hidden` in the
  // stylesheet and would show the column again on the phone that was to fold it away.
  it.each(["sm", "md", "2xl"] as const)(
    "leaves a cell the screen hides from %s out of the stack",
    (showFrom) => {
      const classes = classesOf(table(showFrom, { stack: true }), "table-cell");
      expect(classes).toContain(tableShowFromClass(showFrom));
      expect(classes).not.toContain("in-data-stack:max-sm:block");
    },
  );

  it("stacks a cell its box hides, whose class comes later and wins", () => {
    const classes = classesOf(table("@xl", { stack: true }), "table-cell");
    expect(classes).toContain("@max-xl:hidden");
    expect(classes).toContain("in-data-stack:max-sm:block");
  });

  it("stacks a cell shown at every width", () => {
    expect(classesOf(table(undefined, { stack: true }), "table-cell")).toContain(
      "in-data-stack:max-sm:block",
    );
  });
});
