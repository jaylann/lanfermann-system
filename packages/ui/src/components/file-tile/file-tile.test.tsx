import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { LocaleProvider } from "@/locale/locale";

import { FileTile } from "./file-tile";

const stop = () => {};

/** The cancel key of a rendered tile, or `undefined` where it has none. */
const cancelKeyOf = (html: string) =>
  /<button[^>]*data-slot="file-tile-cancel"[^>]*>.*?<\/button>/.exec(html)?.[0];

describe("a file tile on its way", () => {
  it("offers to stop with `onCancel`, and names whose upload the key stops", () => {
    const key = cancelKeyOf(
      renderToStaticMarkup(
        <FileTile name="eingang_abends.webp" status="uploading" progress={0.4} onCancel={stop} />,
      ),
    );
    expect(key).toContain('aria-label="Hochladen von eingang_abends.webp abbrechen"');
    expect(key).toContain(">Abbrechen</span></button>");
    expect(key).not.toContain("inert");
    expect(key).not.toContain("aria-hidden");
  });

  it("speaks the provider's language", () => {
    const key = cancelKeyOf(
      renderToStaticMarkup(
        <LocaleProvider locale="en">
          <FileTile name="hero.webp" status="uploading" onCancel={stop} />
        </LocaleProvider>,
      ),
    );
    expect(key).toContain('aria-label="Cancel uploading hero.webp"');
    expect(key).toContain(">Cancel</span></button>");
  });

  it("lets the caller's words name the key", () => {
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
    expect(key).toContain(">hero.webp nicht hochladen</span></button>");
    expect(key).not.toContain("aria-label");
  });

  it("keeps long words right of the mark, cut inside the key", () => {
    const html = renderToStaticMarkup(
      <FileTile
        name="hero.webp"
        status="uploading"
        onCancel={stop}
        cancelLabel="hero.webp nicht hochladen"
      />,
    );
    const key = cancelKeyOf(html);
    expect(key).toContain("max-w-[calc(100%-2.375rem-var(--check-size)/2)]");
    expect(key).toMatch(/<span class="block truncate">hero\.webp nicht hochladen<\/span>/);
    // Not cut on the key itself: its overflow would clip the finger target around it.
    expect(/<button[^>]*class="([^"]*)"/.exec(key ?? "")?.[1]).not.toContain("truncate");
    // Drawn before the mark, so the mark would take a press where their finger targets met.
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
