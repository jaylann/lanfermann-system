import { expect, waitFor } from "storybook/test";

/**
 * Turns the wheel over `box` as a hand does and says how far the page has moved. Playwright's
 * mouse, since no event a script sends scrolls anything.
 */
async function wheelOver(box: Element, by: number): Promise<number> {
  const { userEvent: mouse } = await import("vitest/browser");
  // The browser keeps one run of the wheel on the box it began on: let the last one end.
  await new Promise((ended) => setTimeout(ended, 700));
  // The pointer goes there first: Playwright scrolls the page for it where it has to.
  await mouse.hover(box);
  const before = window.scrollY;
  await mouse.wheel(box, { delta: { y: by } });
  // It scrolls smoothly: read once nothing moves any more.
  let last = Number.NaN;
  await waitFor(
    async () => {
      const now = window.scrollY;
      const rests = now === last;
      last = now;
      await expect(rests).toBe(true);
    },
    { interval: 150 },
  );
  return window.scrollY - before;
}

/**
 * As a test step: over a side column beside the page's content the wheel moves the page, unless
 * the column has more of its own to show; then the column goes first, and the page from its end
 * on. Outside a test run (Storybook's own page) there is no such mouse, and nothing to measure.
 */
export async function passesTheWheelOn(column: Element, scroller: Element): Promise<void> {
  if (!("__vitest_browser__" in globalThis)) return;
  const more = scroller.scrollHeight - scroller.clientHeight;
  window.scrollTo({ top: 0, behavior: "instant" });
  if (more > 0) {
    scroller.scrollTop = 0;
    await expect(await wheelOver(column, Math.min(60, more))).toBe(0);
    await expect(scroller.scrollTop).toBeGreaterThan(0);
    scroller.scrollTop = more;
  }
  await expect(await wheelOver(column, 120)).toBeGreaterThan(60);
  window.scrollTo({ top: 0, behavior: "instant" });
}
