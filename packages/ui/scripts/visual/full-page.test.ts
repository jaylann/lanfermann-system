import { describe, expect, it } from "vitest";

import { fullPageMethod, windowForPage } from "./full-page.ts";

describe("fullPageMethod", () => {
  it("keeps to the window when no full page is asked for", () => {
    expect(fullPageMethod({ fullPage: false, forcedColors: false })).toBe("none");
    expect(fullPageMethod({ fullPage: false, forcedColors: true })).toBe("none");
  });

  it("takes Playwright's full-page shot in the normal palette", () => {
    expect(fullPageMethod({ fullPage: true, forcedColors: false })).toBe("shot");
  });

  it("grows the window under forced colours, which Chromium drops from a full-page shot", () => {
    expect(fullPageMethod({ fullPage: true, forcedColors: true })).toBe("window");
  });
});

describe("windowForPage", () => {
  const phone = { width: 390, height: 844 };

  it("leaves the window alone when the page fits in it", () => {
    expect(windowForPage(phone, { width: 390, height: 600 })).toBeUndefined();
    expect(windowForPage(phone, phone)).toBeUndefined();
  });

  it("grows the window to a taller page and keeps its width", () => {
    expect(windowForPage(phone, { width: 390, height: 2400 })).toEqual({
      width: 390,
      height: 2400,
    });
  });

  it("grows the window to a wider page and keeps its height", () => {
    expect(windowForPage(phone, { width: 520, height: 300 })).toEqual({ width: 520, height: 844 });
  });

  it("grows both sides of a page larger than the window either way", () => {
    expect(windowForPage(phone, { width: 600, height: 1200 })).toEqual({
      width: 600,
      height: 1200,
    });
  });
});
