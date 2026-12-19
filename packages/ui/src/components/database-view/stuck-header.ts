"use client";

import { type RefObject, useEffect } from "react";

import { scrollParentY } from "./board/auto-scroll";

const OFFSET = "--database-view-head-y";
const FROM = "--database-view-head-from";
const MOST = "--database-view-head-most";

const timelines = () => typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll()");

/** Takes everything this hook wrote off a header. */
function clear(header: HTMLElement) {
  header.removeAttribute("data-head");
  header.style.removeProperty(OFFSET);
  header.style.removeProperty(FROM);
  header.style.removeProperty(MOST);
}

/**
 * Keeps a table's headers under the page's bar while the table scrolls sideways inside its own
 * box. Such a box takes `position: sticky` from the page: its headers stick to the box, which
 * does not scroll up or down, and so leave with the page. Here each header is moved down by as
 * far as the page has scrolled past it, never out of its own group, as a sticky one would stand.
 *
 * Where the page itself scrolls and the browser has scroll timelines, the move is an animation
 * the scroll drives (table-head.css): this only measures where each header's travel begins and
 * how far it goes, when the layout changes, and the browser moves the header with the scroll.
 * Otherwise (a box of the app's scrolls, or no scroll timelines) `--database-view-head-y` is
 * written on every scroll, once per frame, a frame behind the page.
 *
 * Only custom properties are written and nothing renders. A table that fits its box (no
 * `data-overflow`) keeps the stylesheet's sticky header and this writes nothing.
 */
export function useStuckHeaders(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  mounted?: unknown,
) {
  useEffect(() => {
    const box = ref.current;
    if (!enabled || !box) return;
    let frame = 0;
    const headers = () => box.querySelectorAll<HTMLElement>('[data-slot="database-view-header"]');
    const update = () => {
      frame = 0;
      if (!box.hasAttribute("data-overflow")) {
        for (const header of headers()) clear(header);
        return;
      }
      const scroller = scrollParentY(box);
      const page = scroller === document.scrollingElement || scroller === document.documentElement;
      const driven = page && timelines();
      // Where what scrolls begins in the window: the line the headers stick under.
      const top = page ? 0 : scroller.getBoundingClientRect().top;
      for (const header of headers()) {
        const group = header.parentElement;
        if (!group) continue;
        const stuck = Number.parseFloat(getComputedStyle(header).top) || 0;
        const height = header.offsetHeight;
        // The header is the first of its group: without the move it stands at the group's top.
        const bounds = group.getBoundingClientRect();
        const most = Math.max(0, Math.round(bounds.height - height));
        if (driven) {
          // On the page, the scroll at which the header reaches the line it sticks under.
          const from = Math.max(0, Math.round(bounds.top + scroller.scrollTop - stuck));
          header.style.removeProperty(OFFSET);
          header.style.setProperty(FROM, `${from}px`);
          header.style.setProperty(MOST, `${most}px`);
          header.setAttribute("data-head", "timeline");
          continue;
        }
        header.removeAttribute("data-head");
        const next = Math.round(Math.max(0, Math.min(top + stuck - bounds.top, most)));
        if (next === 0) header.style.removeProperty(OFFSET);
        else header.style.setProperty(OFFSET, `${next}px`);
      }
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    // Whatever scrolls: the page, or a box of the app's the view stands in. A scroll does not
    // bubble, so it is caught on its way down. Driven by the scroll's own timeline, a scroll
    // changes nothing here: the measures are of the layout.
    const scrolled = (event: Event) => {
      if (event.target === box) return;
      const first = headers()[0];
      if (first?.getAttribute("data-head") !== "timeline") schedule();
    };
    window.addEventListener("scroll", scrolled, { passive: true, capture: true });
    window.addEventListener("resize", schedule, { passive: true });
    // The layout: the table's own size (rows that join, a group that folds), and the page's,
    // which moves the table when something above it changes.
    const sized = new ResizeObserver(schedule);
    sized.observe(box);
    sized.observe(document.body);
    // The table starts or stops scrolling sideways (`useScrollEdges` says so on the box).
    const told = new MutationObserver(schedule);
    told.observe(box, { attributes: true, attributeFilter: ["data-overflow"] });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scrolled, { capture: true });
      window.removeEventListener("resize", schedule);
      sized.disconnect();
      told.disconnect();
      for (const header of headers()) clear(header);
    };
  }, [ref, enabled, mounted]);
}
