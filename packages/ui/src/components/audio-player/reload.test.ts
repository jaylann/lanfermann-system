import { describe, expect, it } from "vitest";

import { RELOAD_SPACING_MS, type ReloadableMedia, reloadMedia, reloads } from "./reload";

const MINUTE = 60_000;
const now = 1_000 * MINUTE;
const FILE = "http://localhost:3000/audio/0b0c/file";

describe("reloads", () => {
  it("loads a source that never reloaded", () => {
    expect(reloads(undefined, now)).toBe(true);
  });

  it("lets a second error soon after a reload fail, so it never loops", () => {
    expect(reloads(now - 1_000, now)).toBe(false);
    expect(reloads(now - RELOAD_SPACING_MS + 1, now)).toBe(false);
  });

  it("loads again once the reloaded address may have expired too", () => {
    expect(reloads(now - RELOAD_SPACING_MS, now)).toBe(true);
    expect(reloads(now - 20 * MINUTE, now)).toBe(true);
  });

  it("loads again when the clock went back past the last reload", () => {
    expect(reloads(now + MINUTE, now)).toBe(true);
  });

  it("never loads again once an error went through to the player", () => {
    expect(reloads("failed", now)).toBe(false);
  });
});

/**
 * An element as a load leaves it: at 0 and paused, without a `pause` event, until the metadata
 * come (`loaded`).
 */
function fakeMedia(at: number, paused: boolean) {
  const calls: string[] = [];
  const metadata: { listener: () => void; signal?: AbortSignal }[] = [];
  let src = FILE;
  const media = {
    get src() {
      return src;
    },
    set src(value: string) {
      calls.push(`src ${value}`);
      src = value;
      media.currentTime = 0;
      media.paused = true;
    },
    currentTime: at,
    paused,
    load() {
      calls.push("load");
      media.currentTime = 0;
      media.paused = true;
    },
    pause() {
      calls.push("pause");
      media.paused = true;
    },
    play() {
      calls.push(`play@${media.currentTime}`);
      media.paused = false;
      return Promise.resolve();
    },
    addEventListener(type: string, listener: () => void, options?: { signal?: AbortSignal }) {
      if (type === "loadedmetadata") metadata.push({ listener, signal: options?.signal });
    },
  };
  /** The metadata arrive with the element at `time`: the start position kept, or 0 if dropped. */
  const loaded = (time: number) => {
    media.currentTime = time;
    for (const { listener, signal } of metadata.splice(0)) if (signal?.aborted !== true) listener();
  };
  return { media: media as unknown as ReloadableMedia, calls, loaded };
}

describe("reloadMedia", () => {
  it("goes on playing where it stood, from the address it had", () => {
    const { media, calls, loaded } = fakeMedia(1234.5, false);
    reloadMedia(media, undefined, true);
    expect(calls).toEqual(["pause", "load", "play@1234.5"]);
    loaded(1234.5);
    expect(media.currentTime).toBe(1234.5);
  });

  it("loads the address it is given in place of its own", () => {
    const { media, calls } = fakeMedia(30, false);
    reloadMedia(media, `${FILE}?r=7`, true);
    expect(calls).toEqual(["pause", `src ${FILE}?r=7`, "play@30"]);
  });

  it("plays again when the player played, though the element already says paused", () => {
    // Chromium reports a playing clip as paused by the time the element's error listener runs.
    const { media, calls } = fakeMedia(42, true);
    reloadMedia(media, `${FILE}?r=8`, true);
    expect(calls).toEqual([`src ${FILE}?r=8`, "play@42"]);
  });

  it("stays paused where it stood when it was paused", () => {
    const { media, calls, loaded } = fakeMedia(60, true);
    reloadMedia(media, undefined, false);
    expect(calls).toEqual(["load"]);
    loaded(60);
    expect(media.currentTime).toBe(60);
    expect(media.paused).toBe(true);
  });

  it("seeks once the metadata are there when the browser dropped the start position", () => {
    const { media, loaded } = fakeMedia(90, true);
    reloadMedia(media, undefined, false);
    loaded(0);
    expect(media.currentTime).toBe(90);
  });

  it("leaves a reload from the start at the start", () => {
    const { media, calls, loaded } = fakeMedia(0, true);
    reloadMedia(media, undefined, false);
    loaded(0);
    expect(calls).toEqual(["load"]);
    expect(media.currentTime).toBe(0);
  });

  it("drops an earlier reload's seek whose load never came", () => {
    const { media, loaded } = fakeMedia(100, true);
    const first = reloadMedia(media, undefined, false);
    media.currentTime = 300;
    reloadMedia(media, undefined, false, first);
    loaded(0);
    expect(media.currentTime).toBe(300);
  });
});
