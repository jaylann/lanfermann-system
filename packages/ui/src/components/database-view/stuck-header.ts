"use client";

import { type RefObject, useEffect, useLayoutEffect } from "react";

import { scrollParentY } from "./board/auto-scroll";

const OFFSET = "--database-view-head-y";
const FROM = "--database-view-head-from";
const MOST = "--database-view-head-most";
/** Where headers stick: a registered length (table-head.css), so it reads in px, or `auto`. */
const TOP = "--database-view-top";

const timelines = () => typeof CSS !== "undefined" && CSS.supports("animation-timeline: scroll()");

/** Whether a table's own box scrolls up and down, sideways or not. */
const scrollsItself = (table: HTMLElement) => table.scrollHeight > table.clientHeight + 1;

/**
 * Whether a script keeps this table's headers in sight: one that scrolls sideways and was asked to
 * (`scroll-stuck`). One that also scrolls up and down is what its headers stick to.
 */
const movedByScript = (table: HTMLElement) =>
  table.dataset.narrow === "scroll-stuck" &&
  table.hasAttribute("data-overflow") &&
  !scrollsItself(table);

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
 * `data-overflow`), or that scrolls up and down itself, keeps the stylesheet's sticky header and
 * this writes nothing.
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
      const place = getComputedStyle(box).getPropertyValue(TOP).trim();
      if (!movedByScript(box) || place === "auto") {
        for (const header of headers()) clear(header);
        return;
      }
      const scroller = scrollParentY(box);
      const page = scroller === document.scrollingElement || scroller === document.documentElement;
      const driven = page && timelines();
      // Where what scrolls begins in the window: the line the headers stick under.
      const top = page ? 0 : scroller.getBoundingClientRect().top;
      const stuck = Number.parseFloat(place) || 0;
      for (const header of headers()) {
        const group = header.parentElement;
        if (!group) continue;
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
    // The table starts or stops scrolling sideways (`useScrollEdges` says so on the box), or
    // stands in a box of its own (`useOwnScroller`), which changes where its headers stick.
    const told = new MutationObserver(schedule);
    told.observe(box, {
      attributes: true,
      attributeFilter: ["data-overflow", "data-own-scroller"],
    });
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

/**
 * Whether a table's headers keep to a box inside its app shell's page, the table's own included.
 * Those a script moves (`useStuckHeaders`) go with whatever scrolls up and down; all others stick
 * to the nearest box that clips, also one that only hides what leaves it.
 */
function inOwnScroller(table: HTMLElement): boolean {
  const page = table.closest('[data-slot="app-shell-page"]');
  if (!page) return false;
  if (movedByScript(table)) {
    const scroller = scrollParentY(table);
    return scroller !== page && page.contains(scroller);
  }
  for (let box: HTMLElement | null = table; box && box !== page; box = box.parentElement) {
    const { overflowY } = getComputedStyle(box);
    if (overflowY !== "visible" && overflowY !== "clip") return true;
  }
  return false;
}

/**
 * Marks a table whose headers stick inside a box of the page's own (`data-own-scroller`): a pane,
 * a panel of a fixed height, a box that scrolls sideways, the table itself. The app shell's bar is
 * not over that box, so the bar's height does not count there.
 *
 * Asked when the table is mounted (`mounted` changes with it), when it or a box around it changes
 * its size, and when the table starts or stops scrolling sideways; never on a scroll.
 */
export function useOwnScroller(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  mounted?: unknown,
) {
  useLayoutEffect(() => {
    const table = ref.current;
    if (!enabled || !table) return;
    const update = () => table.toggleAttribute("data-own-scroller", inOwnScroller(table));
    update();
    const page = table.closest('[data-slot="app-shell-page"]');
    if (!page) return;
    const sized = new ResizeObserver(update);
    for (let box: HTMLElement | null = table; box && box !== page; box = box.parentElement) {
      sized.observe(box);
    }
    const told = new MutationObserver(update);
    told.observe(table, { attributes: true, attributeFilter: ["data-overflow"] });
    return () => {
      sized.disconnect();
      told.disconnect();
      table.removeAttribute("data-own-scroller");
    };
  }, [ref, enabled, mounted]);
}
