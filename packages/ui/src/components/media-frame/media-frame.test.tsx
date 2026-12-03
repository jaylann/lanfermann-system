import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MediaFrame } from "./media-frame";

/** The opening tag of one part, by its slot. */
const tag = (html: string, slot: string) =>
  new RegExp(`<[^>]*data-slot="${slot}"[^>]*>`).exec(html)?.[0] ?? "";
/** The classes of a tag, one by one. */
const classesOf = (opening: string) => (/class="([^"]*)"/.exec(opening)?.[1] ?? "").split(" ");

describe("a media frame rendered on a server", () => {
  it("draws its picture lazily, decoded off the main thread, unseen until it has loaded", () => {
    const html = renderToStaticMarkup(
      <MediaFrame src="/folien/1.png" alt="Titelfolie" fallback="Angebot Website-Relaunch" />,
    );
    const picture = tag(html, "media-frame-picture");
    expect(picture).toContain('src="/folien/1.png"');
    expect(picture).toContain('alt="Titelfolie"');
    expect(picture).toContain('loading="lazy"');
    expect(picture).toContain('decoding="async"');
    expect(picture).not.toContain('data-loaded=""');
    expect(classesOf(picture)).toEqual(
      expect.arrayContaining([
        "object-cover",
        "opacity-0",
        "data-loaded:opacity-100",
        "spring-settle",
        "data-instant:transition-none",
      ]),
    );
    // Under reduced motion `spring-settle` is a short fade, as on a file tile: no cut.
    expect(classesOf(picture)).not.toContain("motion-reduce:transition-none");
    // The fallback waits until the picture has failed.
    expect(html).not.toContain("media-frame-fallback");
    expect(html).not.toContain("Angebot Website-Relaunch");
  });

  it("stands the fallback on the well where there is no address", () => {
    for (const src of [undefined, null, ""]) {
      const html = renderToStaticMarkup(
        <MediaFrame src={src} alt="" fallback="Jahresrückblick 2026" />,
      );
      expect(html).not.toContain("<img");
      expect(tag(html, "media-frame-fallback")).not.toBe("");
      expect(html).toContain("Jahresrückblick 2026");
    }
  });

  it("leaves the well empty with neither an address nor a fallback", () => {
    const html = renderToStaticMarkup(<MediaFrame alt="" />);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("media-frame-fallback");
  });

  it("is 16:9 unless it is given another ratio", () => {
    const wide = tag(renderToStaticMarkup(<MediaFrame alt="" />), "media-frame");
    expect(wide).toContain(`aspect-ratio:${16 / 9}`);
    const square = tag(renderToStaticMarkup(<MediaFrame alt="" ratio={1} />), "media-frame");
    expect(square).toContain("aspect-ratio:1");
  });

  it("takes the caller's corners and style beside its own ratio", () => {
    const frame = tag(
      renderToStaticMarkup(
        <MediaFrame alt="" className="w-28 rounded-sm" style={{ maxWidth: "100%" }} />,
      ),
      "media-frame",
    );
    expect(classesOf(frame)).toContain("rounded-sm");
    expect(classesOf(frame)).not.toContain("rounded-md");
    expect(classesOf(frame)).toContain("bg-well");
    expect(frame).toContain("max-width:100%");
    expect(frame).toContain("aspect-ratio:");
  });
});
