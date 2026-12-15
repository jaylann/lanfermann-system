import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FileGrid, FileGridSection } from "@/components/file-grid/file-grid";
import { FileGridContext } from "@/components/file-grid/file-grid-context";
import { LocaleProvider } from "@/locale/locale";

import { FileTile } from "./file-tile";
import { pictureFillsWell } from "./file-tile-shape";

const stop = () => {};

/** The cancel key of a rendered tile, or `undefined` where it has none. */
const cancelKeyOf = (html: string) =>
  /<button[^>]*data-slot="file-tile-cancel"[^>]*>.*?<\/button>/.exec(html)?.[0];
/** The key's own tag, without what it holds (the glyph inside is hidden from assistive tech). */
const tagOf = (key: string | undefined) => /<button[^>]*>/.exec(key ?? "")?.[0] ?? "";
/** The classes on the key itself. */
const classesOf = (key: string | undefined) => /class="([^"]*)"/.exec(tagOf(key))?.[1]?.split(" ");
/** The words a key shows: whatever is left without its markup. */
const wordsOf = (key: string | undefined) => key?.replace(/<[^>]*>/g, "");

/** A tile as it stands in a `FileGrid`: one of its rows. */
const inGrid = (tile: ReactNode) =>
  renderToStaticMarkup(
    <FileGridContext value={{ glide: null, inGrid: true }}>{tile}</FileGridContext>,
  );
/** The tile's own tag. */
const tileTagOf = (html: string) => /<div[^>]*data-slot="file-tile"[^>]*>/.exec(html)?.[0] ?? "";

describe("a tile that can be chosen", () => {
  it("carries the mark, and says in a grid whether it is chosen", () => {
    const html = inGrid(<FileTile name="hero.webp" selected />);
    expect(html).toContain('data-slot="file-tile-mark"');
    expect(html).toContain("data-selection-toggle");
    expect(tileTagOf(html)).toContain('aria-selected="true"');
    expect(tileTagOf(html)).toContain('data-selected=""');
  });
});

describe("a tile nothing is chosen from", () => {
  it("has no mark and is never chosen, even when told it is", () => {
    for (const variant of ["file", "folder"] as const) {
      const html = inGrid(
        <FileTile name="hero.webp" variant={variant} selectable={false} selected />,
      );
      expect(html, variant).not.toContain('data-slot="file-tile-mark"');
      expect(html, variant).not.toContain("data-selection-toggle");
      expect(tileTagOf(html), variant).not.toContain("aria-selected");
      expect(tileTagOf(html), variant).not.toContain('data-selected=""');
      // Nothing gives way to a mark under the pointer.
      expect(html, variant).not.toContain("group-hover/tile:opacity-0");
    }
  });

  it("still offers to stop an upload", () => {
    const html = renderToStaticMarkup(
      <FileTile name="hero.webp" status="uploading" onCancel={stop} selectable={false} />,
    );
    expect(cancelKeyOf(html)).toBeDefined();
  });
});

describe("a file tile on its way", () => {
  it("offers to stop with `onCancel`: a small x, named for whose upload it stops", () => {
    const key = cancelKeyOf(
      renderToStaticMarkup(
        <FileTile name="eingang_abends.webp" status="uploading" progress={0.4} onCancel={stop} />,
      ),
    );
    expect(tagOf(key)).toContain('aria-label="Hochladen von eingang_abends.webp abbrechen"');
    // No words on it: the kit's x, and the name for assistive tech alone.
    expect(key).toContain('data-slot="glyph"');
    expect(wordsOf(key)).toBe("");
    expect(tagOf(key)).not.toContain("inert");
    expect(tagOf(key)).not.toContain("aria-hidden");
  });

  it("speaks the provider's language", () => {
    const key = cancelKeyOf(
      renderToStaticMarkup(
        <LocaleProvider locale="en">
          <FileTile name="hero.webp" status="uploading" onCancel={stop} />
        </LocaleProvider>,
      ),
    );
    expect(tagOf(key)).toContain('aria-label="Cancel uploading hero.webp"');
    expect(wordsOf(key)).toBe("");
  });

  it("lets the caller name the key, which still shows no words", () => {
    const key = cancelKeyOf(
      renderToStaticMarkup(
        <FileTile
          name="hero.webp"
          status="uploading"
          onCancel={stop}
          cancelLabel="hero.webp nicht hochladen"
        />,
      ),
    );
    expect(tagOf(key)).toContain('aria-label="hero.webp nicht hochladen"');
    expect(wordsOf(key)).toBe("");
  });

  it("shows the key under the pointer, with the keyboard, and always on a touch screen", () => {
    const classes = classesOf(
      cancelKeyOf(
        renderToStaticMarkup(<FileTile name="hero.webp" status="uploading" onCancel={stop} />),
      ),
    );
    expect(classes).toContain("opacity-0");
    for (const shown of [
      "group-hover/tile:opacity-100",
      "group-focus-visible/tile:opacity-100",
      "focus:opacity-100",
      "pointer-coarse:opacity-100",
    ]) {
      expect(classes).toContain(shown);
    }
    // A finger still finds it, and the keyboard sees where it is.
    expect(classes).toContain("touch-target");
    expect(classes).toContain("focus-visible:outline-accent");
  });

  it("draws the key before the mark", () => {
    const html = renderToStaticMarkup(
      <FileTile name="hero.webp" status="uploading" onCancel={stop} />,
    );
    // So the mark would take a press where their finger targets met.
    expect(html.indexOf('data-slot="file-tile-cancel"')).toBeLessThan(
      html.indexOf('data-slot="file-tile-mark"'),
    );
  });

  it("has no stop without `onCancel`", () => {
    const html = renderToStaticMarkup(<FileTile name="hero.webp" status="uploading" />);
    expect(cancelKeyOf(html)).toBeUndefined();
  });

  it("has no stop once it is there, or where it failed", () => {
    for (const status of ["done", "error"] as const) {
      const html = renderToStaticMarkup(
        <FileTile name="hero.webp" status={status} onCancel={stop} onRetry={stop} />,
      );
      expect(cancelKeyOf(html), status).toBeUndefined();
    }
  });

  it("draws no stop on a folder", () => {
    const html = renderToStaticMarkup(
      <FileTile name="badges" variant="folder" status="uploading" onCancel={stop} />,
    );
    expect(cancelKeyOf(html)).toBeUndefined();
  });
});

/** The tag of a tile's picture well. */
const wellTagOf = (html: string) =>
  /<div[^>]*data-slot="file-tile-preview"[^>]*>/.exec(html)?.[0] ?? "";

describe("the shape of a tile's picture", () => {
  it("is four to three by default, with the markup it always had", () => {
    const well = wellTagOf(renderToStaticMarkup(<FileTile name="hero.webp" />));
    expect(well).toContain("aspect-[4/3]");
    expect(well).not.toContain("style=");
  });

  it("takes the tile's own ratio, width over height", () => {
    const well = wellTagOf(
      renderToStaticMarkup(<FileTile name="cover.png" previewRatio={16 / 9} />),
    );
    expect(well).toContain(`aspect-ratio:${16 / 9}`);
  });

  it("takes its FileGrid's ratio, and the tile's own wins over it", () => {
    const html = renderToStaticMarkup(
      <FileGrid aria-label="Folien" previewRatio={16 / 9}>
        <FileGridSection key="folien" label="Folien">
          <FileTile key="a" name="Angebot.pdf" />
          <FileTile key="b" name="Logo.png" previewRatio={1} />
        </FileGridSection>
      </FileGrid>,
    );
    const wells = Array.from(
      html.matchAll(/<div[^>]*data-slot="file-tile-preview"[^>]*>/g),
      ([tag]) => tag,
    );
    expect(wells).toHaveLength(2);
    expect(wells[0]).toContain(`style="aspect-ratio:${16 / 9}"`);
    expect(wells[1]).toContain('style="aspect-ratio:1"');
  });

  it("keeps its grid's ratio where its own is no shape (a cover not measured yet)", () => {
    const html = renderToStaticMarkup(
      <FileGridContext value={{ glide: null, inGrid: true, previewRatio: 16 / 9 }}>
        <FileTile name="cover.png" previewRatio={Number.NaN} />
      </FileGridContext>,
    );
    expect(wellTagOf(html)).toContain(`style="aspect-ratio:${16 / 9}"`);
  });

  it("ignores a ratio that is no positive finite number", () => {
    for (const ratio of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const well = wellTagOf(
        renderToStaticMarkup(<FileTile name="hero.webp" previewRatio={ratio} />),
      );
      expect(well, String(ratio)).not.toContain("style=");
    }
  });

  it("leaves a folder, which has no picture, as it is", () => {
    const html = renderToStaticMarkup(
      <FileTile name="badges" variant="folder" previewRatio={16 / 9} />,
    );
    expect(html).not.toContain("aspect-ratio");
  });
});

describe("a file's picture in a tile", () => {
  const imgTagOf = (html: string) =>
    /<img[^>]*data-slot="file-tile-picture"[^>]*>/.exec(html)?.[0] ?? "";

  it("is its own frame, and the well gives way to it once it has loaded", () => {
    const html = renderToStaticMarkup(<FileTile name="hero.webp" src="/hero.webp" />);
    expect(imgTagOf(html)).toContain("not-data-small:rounded-md");
    expect(imgTagOf(html)).toContain("not-data-small:bg-well");
    expect(imgTagOf(html)).toContain("not-data-small:outline-hairline");
    // Before it loads the well stands as its place: the frame waits for `data-loaded`, and
    // whether it is smaller than the well is measured only then.
    expect(imgTagOf(html)).not.toContain("data-loaded=");
    expect(imgTagOf(html)).not.toContain("data-small=");
    const loaded = "has-[[data-slot=file-tile-picture][data-loaded]:not([data-small])]";
    expect(wellTagOf(html)).toContain(`${loaded}:bg-transparent`);
    // In the middle both ways, loaded or not: a favicon does not stick to the top.
    expect(wellTagOf(html)).toContain("items-center");
    expect(wellTagOf(html)).not.toContain(`${loaded}:items-start`);
    expect(wellTagOf(html)).not.toContain("has-data-[slot=file-tile-picture]:");
  });

  it("leaves the full well, with its colour, corners and edge, to one smaller than it", () => {
    const html = renderToStaticMarkup(<FileTile name="favicon-32.png" src="/favicon-32.png" />);
    // The well gives way only to a loaded picture that is not `data-small`; it keeps its edge.
    expect(wellTagOf(html)).toContain(":not([data-small])]:bg-transparent");
    expect(wellTagOf(html)).toContain(":not([data-small])]:after:hidden");
    expect(wellTagOf(html)).not.toMatch(/\[data-small\]\]:/);
  });

  it("keeps the picture's frame under a failure, which wears the well's edge itself", () => {
    const failed = renderToStaticMarkup(
      <FileTile name="hero.webp" src="/hero.webp" status="error" error="Abgebrochen." />,
    );
    const done = renderToStaticMarkup(<FileTile name="hero.webp" src="/hero.webp" />);
    // The well is the same failed or not, so nothing snaps back under a failure that fades
    // (#290).
    expect(wellTagOf(failed)).toBe(wellTagOf(done));
    const framed = "[[data-slot=file-tile-picture][data-loaded]:not([data-small])]";
    expect(wellTagOf(failed)).toContain(`has-${framed}:after:hidden`);
    // The failure covers the well and draws the hairline the well gave up, with its corners,
    // and only then: a well that kept its edge would get a second one.
    const overlay = /<div[^>]*data-slot="file-tile-error"[^>]*>/.exec(failed)?.[0] ?? "";
    expect(overlay).toContain("inset-0");
    expect(overlay).toContain("rounded-[inherit]");
    expect(overlay).toContain(`group-has-${framed}/well:inset-ring `);
    expect(overlay).toContain(`group-has-${framed}/well:inset-ring-hairline`);
    expect(overlay).not.toMatch(/(?:^|\s|")inset-ring(?:\s|")/);
    expect(wellTagOf(failed)).toContain("group/well");
  });

  it("places the marks by the picture's frame, and by the well until one is measured", () => {
    const html = renderToStaticMarkup(
      <FileTile
        name="hero.webp"
        src="/hero.webp"
        status="uploading"
        progress={0.4}
        onCancel={stop}
      />,
    );
    // Nothing is measured on the server: the picture writes the two properties itself once it
    // has loaded, and until then every place falls back to the well's corners (`0px`).
    expect(wellTagOf(html)).not.toContain("style=");
    expect(html).toContain("top-[calc(var(--frame-y,0px)+0.5rem)]");
    expect(html).toContain("left-[calc(var(--mark-x)+0.5rem)]");
    expect(html).toContain("inset-x-[calc(var(--frame-x,0px)+0.5rem)]");
    expect(html).toContain("bottom-[calc(var(--frame-y,0px)+0.5rem)]");
  });

  it("keeps the mark and the cancel key a finger's target apart on a narrow frame", () => {
    const html = renderToStaticMarkup(
      <FileTile name="ofen.jpg" src="/ofen.jpg" status="uploading" onCancel={stop} />,
    );
    // Both stand `--mark-x` in, which is the frame's inset but never more than leaves their
    // middles 2.75rem apart: the well's width less 2.75rem, less twice the 0.5rem and the half
    // mark from an edge to a middle, halved. Never less than nothing, on a well narrower still.
    expect(wellTagOf(html)).toContain(
      "[--mark-x:max(0px,min(var(--frame-x,0px),calc((100%_-_3.75rem_-_var(--check-size))_/_2)))]",
    );
    const cancel = /<span[^>]*class="([^"]*)"[^>]*><button[^>]*data-slot="file-tile-cancel"/.exec(
      html,
    )?.[1];
    expect(cancel).toContain("right-[calc(var(--mark-x)+0.5rem+var(--check-size)/2-0.75rem)]");
    // The bar has no target and spans the frame itself.
    expect(html).not.toContain("inset-x-[calc(var(--mark-x)");
  });

  it("shows a reason that does not fit in its tooltip, never in a `title`", () => {
    const html = renderToStaticMarkup(
      <FileTile name="hero.webp" status="error" error="Die Verbindung wurde unterbrochen." />,
    );
    // The tile keeps its own slot and gets no stop of its own for Tab, and no browser hint is
    // left anywhere; when the tooltip opens is the stories' to test, in a browser.
    expect(tileTagOf(html)).toContain('data-slot="file-tile"');
    expect(tileTagOf(html)).not.toContain("tabindex");
    expect(html).not.toContain("title=");
  });

  it("never cuts a failure's reason", () => {
    const html = renderToStaticMarkup(
      <FileTile name="hero.webp" status="error" error="Die Verbindung wurde unterbrochen." />,
    );
    expect(html).toContain("Die Verbindung wurde unterbrochen.");
    expect(html).not.toMatch(/line-clamp-\d/);
  });
});

describe("whether a picture fills its well", () => {
  const well = { width: 168, height: 126 };

  it("does where it reaches the well's width or height", () => {
    expect(pictureFillsWell({ width: 1600, height: 900 }, well)).toBe(true);
    expect(pictureFillsWell({ width: 168, height: 20 }, well)).toBe(true);
    expect(pictureFillsWell({ width: 20, height: 126 }, well)).toBe(true);
  });

  it("does not where it is smaller both ways (a favicon at its own size)", () => {
    expect(pictureFillsWell({ width: 32, height: 32 }, well)).toBe(false);
    expect(pictureFillsWell({ width: 167, height: 125 }, well)).toBe(false);
  });

  it("counts a picture or a well with no size yet as filling", () => {
    expect(pictureFillsWell({ width: 0, height: 0 }, well)).toBe(true);
    expect(pictureFillsWell({ width: 32, height: 32 }, { width: 0, height: 0 })).toBe(true);
  });
});
