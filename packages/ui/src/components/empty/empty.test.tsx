import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Empty, EmptyActions, EmptyCard, EmptyMedia } from "./empty";

/** The classes in the first match of `tag`, as written (the markup escapes `&` and `>`). */
const classesOf = (html: string, tag = /class="([^"]*)"/) =>
  tag.exec(html)?.[1]?.replaceAll("&amp;", "&").replaceAll("&gt;", ">").split(" ") ?? [];

/** The classes of the `Empty` in some markup, wherever it stands in it. */
const emptyClassesOf = (html: string) => classesOf(html, /data-slot="empty"[^>]*class="([^"]*)"/);

/** What sets an empty state's measure, and what widens it while it holds a first step. */
const measure = "max-w-(--empty-measure)";
const narrow = "[--empty-measure:24rem]";
const widened = "has-data-[slot=empty-actions]:[--empty-measure:36rem]";

/** What keeps an inline one clear of the edges of a card it stands straight in. */
const inset = ["px-(--empty-inset)", "[[data-slot=card]>&]:[--empty-inset:1.25rem]"];

describe("an empty state", () => {
  it("stands in the middle of a flex column's free room when it is the size of a page", () => {
    const classes = classesOf(renderToStaticMarkup(<Empty />));
    expect(classes).toContain("m-auto");
    expect(classes).not.toContain("mx-auto");
  });

  it("is only centred across when it is inline", () => {
    const classes = classesOf(renderToStaticMarkup(<Empty size="inline" />));
    expect(classes).toContain("mx-auto");
    expect(classes).not.toContain("m-auto");
  });

  it("keeps its lines to 24rem and widens them to 36rem with a first step, at either size", () => {
    for (const size of ["page", "inline"] as const) {
      const classes = classesOf(renderToStaticMarkup(<Empty size={size} />));
      expect(classes, size).toEqual(expect.arrayContaining([measure, narrow, widened]));
      expect(classes, size).not.toContain("max-w-sm");
    }
  });

  it("takes a measure of the caller's in place of its own, with a step or without", () => {
    const classes = classesOf(
      renderToStaticMarkup(
        <Empty className="max-w-md">
          <EmptyActions />
        </Empty>,
      ),
    );
    expect(classes).toContain("max-w-md");
    expect(classes).not.toContain(measure);
  });

  it("brings a card's inset when it is inline only, and gives way to a caller's", () => {
    const inline = renderToStaticMarkup(<Empty size="inline" />);
    expect(classesOf(inline)).toEqual(expect.arrayContaining(inset));
    expect(classesOf(renderToStaticMarkup(<Empty />))).not.toContain(inset[0]);
    const padded = classesOf(renderToStaticMarkup(<Empty size="inline" className="px-8" />));
    expect(padded).toContain("px-8");
    expect(padded).not.toContain(inset[0]);
  });

  it("keeps a caller's vertical margin beside its own centring", () => {
    const classes = classesOf(renderToStaticMarkup(<Empty className="my-0" />));
    expect(classes).toEqual(expect.arrayContaining(["m-auto", "my-0"]));
  });
});

describe("an empty state's first step", () => {
  it("spans the measure, so a block in it can fill the widened lines, and centres its keys", () => {
    const classes = classesOf(renderToStaticMarkup(<EmptyActions />));
    expect(classes).toEqual(expect.arrayContaining(["self-stretch", "justify-center"]));
  });
});

describe("an empty state on a card", () => {
  it("widens as every empty state does, with no rule of its own, its lines clear of the edges", () => {
    const html = renderToStaticMarkup(
      <EmptyCard>
        <EmptyActions />
      </EmptyCard>,
    );
    const classes = emptyClassesOf(html);
    expect(html).toContain('data-size="inline"');
    expect(classes).toEqual(expect.arrayContaining([...inset, measure, narrow, widened]));
    expect(classes).not.toContain("has-data-[slot=empty-actions]:max-w-xl");
  });
});

describe("an empty state's symbol", () => {
  it("stands on the tile's plate by default", () => {
    const classes = classesOf(renderToStaticMarkup(<EmptyMedia />));
    expect(classes).toEqual(expect.arrayContaining(["bg-surface", "size-10", "mb-2"]));
    expect(classes).not.toContain("opacity-25");
  });

  it("stands faint and alone, with more room to the title, when it is faint", () => {
    const html = renderToStaticMarkup(<EmptyMedia variant="faint" />);
    const classes = classesOf(html);
    expect(html).toContain('data-variant="faint"');
    expect(classes).toEqual(expect.arrayContaining(["text-fg-muted", "opacity-25", "mb-4"]));
    for (const plate of ["bg-surface", "inset-ring-hairline", "size-10", "mb-2"])
      expect(classes).not.toContain(plate);
  });

  it("sets a faint symbol's size and its finer stroke itself, whatever its Icon was given", () => {
    const classes = classesOf(renderToStaticMarkup(<EmptyMedia variant="faint" />));
    expect(classes).toEqual(
      expect.arrayContaining(["[&_svg]:size-16", "[&_svg_*]:[stroke-width:1.32]"]),
    );
  });

  it("keeps the bare symbol at full strength", () => {
    const classes = classesOf(renderToStaticMarkup(<EmptyMedia variant="bare" />));
    expect(classes).toContain("mb-2");
    expect(classes).not.toContain("opacity-25");
    expect(classes).not.toContain("bg-surface");
  });
});
