import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ScrollFade, type ScrollFadeProps } from "./scroll-fade";

/** The box's own tag, and its classes. */
function boxOf(props: ScrollFadeProps = {}) {
  const tag = /^<div[^>]*>/.exec(renderToStaticMarkup(<ScrollFade {...props} />))?.[0] ?? "";
  return { tag, classes: /class="([^"]*)"/.exec(tag)?.[1]?.split(" ") ?? [] };
}

describe("a scroll fade", () => {
  it("scrolls down and clips sideways by default", () => {
    const { tag, classes } = boxOf();
    expect(tag).toContain('data-scroll-fade="y"');
    expect(classes).toEqual(expect.arrayContaining(["overflow-y-auto", "overflow-x-clip"]));
    expect(classes).not.toContain("overflow-x-auto");
  });

  it("scrolls sideways and clips the other way along `x`", () => {
    const { tag, classes } = boxOf({ axis: "x" });
    expect(tag).toContain('data-scroll-fade="x"');
    expect(classes).toEqual(expect.arrayContaining(["overflow-x-auto", "overflow-y-clip"]));
    expect(classes).not.toContain("overflow-y-auto");
  });

  it("draws its ring itself where it is `focusable`, and only there", () => {
    expect(boxOf().tag).not.toContain("data-scroll-ring");
    expect(boxOf().classes).not.toContain("focus-visible:outline-2");
    const { tag, classes } = boxOf({ focusable: true });
    expect(tag).toContain('data-scroll-ring=""');
    expect(classes).toContain("focus-visible:outline-2");
  });

  it("keeps its scroll bar quiet", () => {
    expect(boxOf().tag).toContain('data-scroll-bar="quiet"');
    expect(boxOf({ axis: "x" }).tag).toContain('data-scroll-bar="quiet"');
  });

  it("scrolls both ways where the caller opens the other axis", () => {
    const { classes } = boxOf({ className: "overflow-x-auto" });
    expect(classes).toEqual(expect.arrayContaining(["overflow-y-auto", "overflow-x-auto"]));
    expect(classes).not.toContain("overflow-x-clip");
  });
});
