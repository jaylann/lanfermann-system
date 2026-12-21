import { describe, expect, it } from "vitest";

import { dockPlaces } from "./dock";
import { columnInsets, type FrameStyle, holdsFixed } from "./dock-column";

/** A box's computed style as a browser gives it for a plain block. */
const plain: FrameStyle = {
  transform: "none",
  translate: "none",
  scale: "none",
  rotate: "none",
  perspective: "none",
  filter: "none",
  backdropFilter: "none",
  contain: "none",
  containerType: "normal",
  willChange: "auto",
};

describe("holdsFixed", () => {
  it("is false for a plain box", () => {
    expect(holdsFixed(plain)).toBe(false);
  });

  it("is true for a dialog's sheet placed by translate or scale, even at nothing", () => {
    expect(holdsFixed({ ...plain, translate: "0px" })).toBe(true);
    expect(holdsFixed({ ...plain, scale: "1" })).toBe(true);
    expect(holdsFixed({ ...plain, transform: "matrix(1, 0, 0, 1, 0, 0)" })).toBe(true);
  });

  it("is true for a filter, containment, a query container or a promise to change", () => {
    expect(holdsFixed({ ...plain, filter: "blur(2px)" })).toBe(true);
    expect(holdsFixed({ ...plain, backdropFilter: "blur(8px)" })).toBe(true);
    expect(holdsFixed({ ...plain, contain: "layout" })).toBe(true);
    expect(holdsFixed({ ...plain, contain: "content" })).toBe(true);
    expect(holdsFixed({ ...plain, containerType: "inline-size" })).toBe(true);
    expect(holdsFixed({ ...plain, willChange: "transform" })).toBe(true);
  });

  it("is false for what does not hold them", () => {
    expect(holdsFixed({ ...plain, contain: "style" })).toBe(false);
    expect(holdsFixed({ ...plain, willChange: "opacity" })).toBe(false);
  });
});

describe("columnInsets", () => {
  it("spans the room, ends where a pane begins, and stands at the window's foot", () => {
    expect(columnInsets({ room: "--r", pane: "--p", foot: null })).toEqual({
      left: "anchor(--r left)",
      right: "max(anchor(--r right), anchor(--p left, 0px))",
    });
  });

  it("stands at the foot of the box that scrolls in a dialog's sheet", () => {
    expect(columnInsets({ room: "--r", pane: "--p", foot: "--f" })).toMatchObject({
      bottom: "anchor(--f bottom)",
    });
  });
});

describe("the column place", () => {
  it("stands across the window's foot until its insets are set", () => {
    expect(dockPlaces.column).toBe("fixed inset-x-0 bottom-0");
  });
});
