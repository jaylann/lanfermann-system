import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { FileTile } from "./file-tile";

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
