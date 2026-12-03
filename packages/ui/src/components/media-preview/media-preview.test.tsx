import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MediaPreview } from "./media-preview";

const preview = "https://cdn.example.com/angebote/Angebot.pdf?v=3f9a";
const plain = "https://cdn.example.com/angebote/Angebot.pdf";

/** The address the PDF's link opens, or `undefined` where it has none. */
const linkOf = (html: string) => /<a [^>]*href="([^"]*)"/.exec(html)?.[1];

/** The class of the PDF's frame, or `undefined` where it has none. */
const frameClassOf = (html: string) => /<iframe [^>]*class="([^"]*)"/.exec(html)?.[1];

describe("MediaPreview of a PDF", () => {
  it("opens `src` from its link where no `href` is given", () => {
    const html = renderToStaticMarkup(
      <MediaPreview src={plain} name="Angebot.pdf" type="application/pdf" pdf="link" />,
    );
    expect(linkOf(html)).toBe(plain);
  });

  it("opens `href` from its link, not the address it previews", () => {
    const html = renderToStaticMarkup(
      <MediaPreview
        src={preview}
        href={plain}
        name="Angebot.pdf"
        type="application/pdf"
        pdf="link"
      />,
    );
    expect(linkOf(html)).toBe(plain);
    expect(html).not.toContain(preview);
  });

  it("loads `src` in its frame", () => {
    const html = renderToStaticMarkup(
      <MediaPreview
        src={preview}
        href={plain}
        name="Angebot.pdf"
        type="application/pdf"
        pdf="frame"
      />,
    );
    expect(html).toContain(`<iframe src="${preview}"`);
  });

  it("fills the box with its frame by default", () => {
    const html = renderToStaticMarkup(
      <MediaPreview src={plain} name="Angebot.pdf" type="application/pdf" pdf="frame" />,
    );
    expect(frameClassOf(html)).toContain("size-full");
  });

  it('leaves a row of small keys free above its frame with `frameInset="keys"`', () => {
    const html = renderToStaticMarkup(
      <MediaPreview
        src={plain}
        name="Angebot.pdf"
        type="application/pdf"
        pdf="frame"
        frameInset="keys"
      />,
    );
    const frame = frameClassOf(html);
    expect(frame).toContain("bottom-0");
    expect(frame).toContain("h-[calc(100%-var(--control-sm)-1.5rem)]");
    expect(frame).not.toContain("size-full");
    // The symbol behind it stands in the frame's middle, not the box's.
    expect(html).toContain("top-[calc(var(--control-sm)+1.5rem)]");
  });
});
