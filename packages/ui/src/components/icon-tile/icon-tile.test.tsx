import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { IconTile, IconTileImage } from "./icon-tile";

/** The classes of the tile's element, as written (the markup escapes `>`). */
const classesOf = (html: string) =>
  /class="([^"]*)"/.exec(html)?.[1]?.replaceAll("&gt;", ">").split(" ") ?? [];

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

  it("wears the tile's clear cut whenever it is raised, in either tone and at every size", () => {
    const tone = (props: Parameters<typeof IconTile>[0]) =>
      classesOf(renderToStaticMarkup(<IconTile {...props} />)).filter((name) =>
        name.startsWith("depth-tone-"),
      );
    for (const size of ["md", "sm", "xs"] as const)
      for (const shade of ["muted", "accent"] as const)
        expect(tone({ variant: "raised", tone: shade, size })).toEqual(["depth-tone-tile"]);
    // A flat plate has no cut to tone.
    expect(tone({ size: "xs" })).toEqual([]);
    expect(tone({ tone: "accent" })).toEqual([]);
    // A caller's tone replaces it.
    expect(tone({ variant: "raised", className: "depth-tone-thumb" })).toEqual([
      "depth-tone-thumb",
    ]);
  });

  it("draws its raised cut over a picture that fills it, at every size and in either tone", () => {
    const over = "has-[>[data-slot=icon-tile-image][data-fill]]:depth-raised-over";
    for (const size of ["md", "sm", "xs"] as const)
      for (const tone of ["muted", "accent"] as const) {
        const classes = classesOf(
          renderToStaticMarkup(
            <IconTile variant="raised" size={size} tone={tone}>
              <IconTileImage fill src="/cloudfront.svg" />
            </IconTile>,
          ),
        );
        // Positioned for its `::after`; the cut under the picture stays for any other content.
        expect(classes).toEqual(
          expect.arrayContaining(["relative", "depth-raised", over, "depth-tone-tile"]),
        );
      }
    // A flat tile has no cut to draw over anything.
    const flat = classesOf(renderToStaticMarkup(<IconTile />));
    expect(flat).not.toContain(over);
    expect(flat).not.toContain("relative");
    // The hub's tone for the cut over a picture: on the tile, it replaces the tile's own.
    const keyed = classesOf(
      renderToStaticMarkup(
        <IconTile variant="raised" className="depth-tone-key">
          <IconTileImage fill src="/s3.svg" />
        </IconTile>,
      ),
    );
    expect(keyed).toEqual(expect.arrayContaining([over, "depth-tone-key"]));
    expect(keyed).not.toContain("depth-tone-tile");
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

describe("the raised cut over a picture", () => {
  const depth = readFileSync(new URL("../../styles/depth.css", import.meta.url), "utf8");
  const rule = /@utility depth-raised-over \{([\s\S]*?)\n\}/.exec(depth)?.[1] ?? "";

  it("keeps the edge and the shadows on the tile and draws light, shade and gloss over it", () => {
    expect(rule).toContain("@apply shadow-raised inset-shadow-flat;");
    expect(rule).toContain("background-image: none;");
    const after = /&::after \{([\s\S]*?)\n {2}\}/.exec(rule)?.[1] ?? "";
    for (const line of [
      'content: "";',
      "position: absolute;",
      "inset: 0;",
      "border-radius: inherit;",
      "pointer-events: none;",
      "background-image: var(--over-face);",
      "inset 0 1px 0 0 var(--over-hi)",
      "inset 0 -1px 0 0 var(--over-lo)",
    ])
      expect(after).toContain(line);
  });

  it("takes the tile's tone, which does not inherit, through properties that do", () => {
    expect(rule).toContain("--over-hi: var(--d-hi, var(--depth-surface-hi));");
    expect(rule).toContain("--over-lo: var(--d-lo, var(--depth-surface-lo));");
    expect(rule).toContain("--over-face: var(--d-face, var(--depth-surface-face));");
    expect(depth).not.toMatch(/@property --over-/);
  });

  it("keeps an outline in forced colours, as every raised cut does", () => {
    expect(rule).toMatch(/forced-colors: active\) \{\s*outline: 1px solid ButtonBorder;/);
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

  it("fills the whole face with `fill`, cut to the tile's corners", () => {
    const html = renderToStaticMarkup(<IconTileImage fill src="/cloudfront.svg" />);
    const classes = classesOf(html);
    expect(html).toContain('data-fill=""');
    expect(classes).toEqual(
      expect.arrayContaining([
        "size-full",
        "overflow-hidden",
        "rounded-[inherit]",
        "*:size-full",
        "*:object-cover",
      ]),
    );
    expect(classes).not.toContain("size-(--icon-tile-symbol,1rem)");
    expect(classes).not.toContain("*:object-contain");
    expect(renderToStaticMarkup(<IconTileImage src="/logo.svg" />)).not.toContain("data-fill");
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
