import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { TimeValue } from "./format";
import { useNow } from "./use-now";

/** The time a counter would draw, as an ISO string, or „unbekannt“ while there is none. */
function Now({ every = 1_000, from }: { every?: number; from?: TimeValue }) {
  const now = useNow(every, from);
  return <output>{now === undefined ? "unbekannt" : new Date(now).toISOString()}</output>;
}

describe("useNow on a server", () => {
  beforeEach(() => {
    // The server's own clock is somewhere else entirely: what is drawn must not come from it.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2031-01-01T00:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("draws the server's moment, so the browser's first render says the same", () => {
    expect(renderToString(<Now from="2026-12-03T09:30:15.000Z" />)).toBe(
      "<output>2026-12-03T09:30:15.000Z</output>",
    );
  });

  it("takes the moment as a Date or as milliseconds as well", () => {
    const moment = Date.parse("2026-12-03T09:30:15.000Z");
    expect(renderToString(<Now from={new Date(moment)} />)).toBe(
      "<output>2026-12-03T09:30:15.000Z</output>",
    );
    expect(renderToString(<Now every={60_000} from={moment} />)).toBe(
      "<output>2026-12-03T09:30:15.000Z</output>",
    );
  });

  it("reads a moment that names no zone in Berlin's, wherever the server stands", () => {
    expect(renderToString(<Now from="2026-12-03T09:30" />)).toBe(
      "<output>2026-12-03T08:30:00.000Z</output>",
    );
  });

  it("has no time without the server's moment, rather than one the browser would not share", () => {
    expect(renderToString(<Now />)).toBe("<output>unbekannt</output>");
  });
});
