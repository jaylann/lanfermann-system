import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ReflowGrid } from "./reflow-grid";
import { reflowGridColumns } from "./reflow-grid-columns";
import { ReflowGridSkeleton } from "./reflow-grid-skeleton";

/** The classes of the first element whose `data-slot` is `slot`, sorted. */
const classesOf = (html: string, slot: string) =>
  (new RegExp(`data-slot="${slot}"[^>]*class="([^"]*)"`).exec(html)?.[1]?.split(" ") ?? []).sort();

const sorted = (classes: string) => classes.split(" ").sort();

describe("the columns of a reflow grid", () => {
  it("are one column, two from sm and three from lg, 1rem apart", () => {
    expect(sorted(reflowGridColumns())).toEqual(
      sorted("grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"),
    );
  });

  it("take a caller's columns and gap in place of their own", () => {
    const classes = sorted(reflowGridColumns("lg:grid-cols-4 gap-6"));
    expect(classes).toContain("lg:grid-cols-4");
    expect(classes).not.toContain("lg:grid-cols-3");
    expect(classes).toContain("gap-6");
    expect(classes).not.toContain("gap-4");
  });

  it("are the grid's own, which keeps the classes it always had", () => {
    expect(classesOf(renderToStaticMarkup(<ReflowGrid />), "grow-content")).toEqual(
      sorted("grid grid-cols-1 gap-4 py-6 sm:grid-cols-2 lg:grid-cols-3"),
    );
  });

  it("are the same on the grid and on its skeleton for the same className", () => {
    const className = "lg:grid-cols-4";
    const grid = classesOf(
      renderToStaticMarkup(<ReflowGrid className={className} />),
      "grow-content",
    );
    const skeleton = classesOf(
      renderToStaticMarkup(
        <ReflowGridSkeleton
          label="Die Kennzahlen werden geladen."
          count={2}
          className={className}
        />,
      ),
      "reflow-grid-skeleton-grid",
    );
    // The grid's own room for the shadows of its tiles is the only difference.
    expect(grid.filter((each) => each !== "py-6")).toEqual(skeleton);
  });
});

describe("a reflow grid's skeleton", () => {
  const html = renderToStaticMarkup(
    <ReflowGridSkeleton label="Die angehefteten Kennzahlen werden geladen." count={3} />,
  );

  it("says once what is on its way, and hides its blocks", () => {
    expect(html).toContain('role="status"');
    expect(html.match(/Die angehefteten Kennzahlen werden geladen\./g)).toHaveLength(1);
    const blocks = html.match(/<span[^>]*data-slot="skeleton"[^>]*>/g) ?? [];
    expect(blocks).toHaveLength(3);
    for (const block of blocks) expect(block).toContain('aria-hidden="true"');
  });

  it("draws a block of a card's height and corners, which the caller may change", () => {
    expect(classesOf(html, "skeleton")).toEqual(expect.arrayContaining(["h-40", "rounded-xl"]));
    const taller = renderToStaticMarkup(
      <ReflowGridSkeleton label="Die Kennzahlen werden geladen." count={1} tileClassName="h-56" />,
    );
    const classes = classesOf(taller, "skeleton");
    expect(classes).toEqual(expect.arrayContaining(["h-56", "rounded-xl"]));
    expect(classes).not.toContain("h-40");
  });

  it("draws no block for no tile", () => {
    const empty = renderToStaticMarkup(
      <ReflowGridSkeleton label="Die Kennzahlen werden geladen." count={0} />,
    );
    expect(empty).not.toContain('data-slot="skeleton"');
  });
});
