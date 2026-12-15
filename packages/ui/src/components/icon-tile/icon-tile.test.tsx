import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { IconTile, IconTileImage } from "./icon-tile";

/** The classes of the tile's element. */
const classesOf = (html: string) => /class="([^"]*)"/.exec(html)?.[1]?.split(" ") ?? [];

describe("an icon tile", () => {
  it("keeps an edge in forced colours, which drop its ring", () => {
    const classes = classesOf(renderToStaticMarkup(<IconTile className="text-sm font-semibold" />));
    expect(classes).toContain("inset-ring-hairline");
    expect(classes).toContain("forced-colors:border");
    expect(classes).toContain("forced-colors:border-[CanvasText]");
  });

  it("is flat unless asked to be raised", () => {
    const classes = classesOf(renderToStaticMarkup(<IconTile />));
    expect(classes).toContain("bg-surface");
    expect(classes).not.toContain("depth-raised");
  });

  it("wears a fitting's face when raised, at every size, with no ring or border of its own", () => {
    for (const size of ["md", "sm", "xs"] as const) {
      const html = renderToStaticMarkup(<IconTile variant="raised" size={size} />);
      const classes = classesOf(html);
      expect(html).toContain('data-variant="raised"');
      expect(classes).toEqual(expect.arrayContaining(["bg-raised", "depth-raised"]));
      // `depth-raised` draws the forced-colours outline itself.
      for (const flat of [
        "bg-surface",
        "inset-ring",
        "inset-ring-hairline",
        "forced-colors:border",
      ])
        expect(classes).not.toContain(flat);
    }
  });

  it("is 22px at its smallest, and tells a logo the side of each size's symbol", () => {
    const sides = { md: "1.25rem", sm: "1.125rem", xs: "0.75rem" } as const;
    for (const size of ["md", "sm", "xs"] as const) {
      const classes = classesOf(renderToStaticMarkup(<IconTile size={size} />));
      expect(classes).toContain(`[--icon-tile-symbol:${sides[size]}]`);
    }
    const xs = classesOf(renderToStaticMarkup(<IconTile size="xs" />));
    expect(xs).toEqual(expect.arrayContaining(["size-5.5", "rounded-sm"]));
    expect(xs).not.toContain("size-10");
  });

  it("wears the tile's clearer cut where a button's reads flat: smallest, or on the wash", () => {
    const tone = (props: Parameters<typeof IconTile>[0]) =>
      classesOf(renderToStaticMarkup(<IconTile {...props} />)).filter((name) =>
        name.startsWith("depth-tone-"),
      );
    expect(tone({ variant: "raised", size: "xs" })).toEqual(["depth-tone-tile"]);
    for (const size of ["md", "sm", "xs"] as const)
      expect(tone({ variant: "raised", tone: "accent", size })).toEqual(["depth-tone-tile"]);
    // A grey plate of 36 or 40px keeps the cut of the buttons beside it, and a flat one has none.
    expect(tone({ variant: "raised" })).toEqual([]);
    expect(tone({ variant: "raised", size: "sm" })).toEqual([]);
    expect(tone({ size: "xs" })).toEqual([]);
    expect(tone({ tone: "accent" })).toEqual([]);
    // A caller's tone replaces it.
    expect(tone({ variant: "raised", size: "xs", className: "depth-tone-tile-deep" })).toEqual([
      "depth-tone-tile-deep",
    ]);
  });

  it("is muted unless asked for the accent tone", () => {
    const html = renderToStaticMarkup(<IconTile />);
    expect(html).toContain('data-tone="muted"');
    expect(classesOf(html)).toContain("text-fg-muted");
    expect(classesOf(html)).not.toContain("bg-tint");
  });

  it("lays the accent wash over either face and keeps that face's edge", () => {
    const flat = classesOf(renderToStaticMarkup(<IconTile tone="accent" />));
    expect(flat).toEqual(
      expect.arrayContaining(["bg-tint", "text-accent", "inset-ring", "inset-ring-hairline"]),
    );
    const raised = classesOf(renderToStaticMarkup(<IconTile tone="accent" variant="raised" />));
    expect(raised).toEqual(expect.arrayContaining(["bg-tint", "text-accent", "depth-raised"]));
    // One ground and one text colour: the wash replaces the face's, it does not lie beside it.
    for (const classes of [flat, raised])
      for (const replaced of ["bg-surface", "bg-raised", "text-fg-muted"])
        expect(classes).not.toContain(replaced);
  });

  it("has no ground of its own in forced colours, in either variant and tone", () => {
    for (const variant of ["flat", "raised"] as const)
      for (const tone of ["muted", "accent"] as const) {
        const html = renderToStaticMarkup(<IconTile variant={variant} tone={tone} />);
        expect(classesOf(html)).toContain("forced-colors:bg-transparent");
      }
  });
});

describe("a logo in an icon tile", () => {
  it("takes the side of the tile's symbol, and 16px outside a tile", () => {
    const classes = classesOf(renderToStaticMarkup(<IconTileImage src="/logo.svg" />));
    expect(classes).toContain("size-(--icon-tile-symbol,1rem)");
    expect(classes).toEqual(expect.arrayContaining(["*:size-full", "*:object-contain"]));
  });

  it("draws a file as a picture without a name: the tile is decoration", () => {
    const html = renderToStaticMarkup(
      <IconTile size="xs">
        <IconTileImage src="/logo.svg" />
      </IconTile>,
    );
    expect(html).toContain('aria-hidden="true"');
    expect(html).toMatch(/<img src="\/logo\.svg" alt=""\/>/);
  });

  it("holds a logo drawn inline, and the caller's classes", () => {
    const html = renderToStaticMarkup(
      <IconTileImage className="size-3">
        <svg data-logo="werkbank" />
      </IconTileImage>,
    );
    expect(html).toContain('data-logo="werkbank"');
    expect(html).not.toContain("<img");
    expect(classesOf(html)).toContain("size-3");
    expect(classesOf(html)).not.toContain("size-(--icon-tile-symbol,1rem)");
  });
});
