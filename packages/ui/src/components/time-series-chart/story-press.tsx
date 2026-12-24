import { type ReactNode, useEffect, useRef, useState } from "react";
import { expect, waitFor } from "storybook/test";

import { shownOf } from "./story-markers";

/** The shown chip of the day in place `day`. */
export const chipOf = (root: ParentNode, day: number) =>
  shownOf(root, "time-series-chart-flag").find(({ dataset }) =>
    dataset.mark!.split(" ").includes(String(day)),
  )!;

/** Its chart with the chip of the day in place `day` pressed, as a mouse does it, for a picture. */
export function Pressed({ day, children }: { day: number; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const mark = chipOf(root.current!, day);
      const { left, top } = mark.getBoundingClientRect();
      const at = { bubbles: true, clientX: left + 8, clientY: top + 8 };
      mark.dispatchEvent(new PointerEvent("pointermove", { ...at, pointerType: "mouse" }));
      mark.click();
      setPending(false);
    }, 100);
    return () => window.clearTimeout(timer);
  }, [day]);
  // The capture waits for the press, or it would picture a chart with nothing open.
  return (
    <div ref={root} data-visual-pending={pending || undefined}>
      {children}
    </div>
  );
}

/** The list of what happened that is open, or null: it stands at the end of the page. */
export const listOf = () =>
  document.querySelector<HTMLElement>('[role="dialog"][aria-label="Ereignisse"]');
export const opened = () =>
  waitFor(() => {
    const list = listOf();
    if (!list) throw new Error("nothing open");
    return list;
  });
export const closed = () => waitFor(() => expect(listOf()).toBeNull());
/** What it lists as having happened, without the day's values before it and the periods after it. */
export const entriesOf = (list: HTMLElement) =>
  [...list.querySelectorAll('[data-slot="chart-list-events"] > li')].map((entry) =>
    entry.textContent.replaceAll("\u00a0", " "),
  );
