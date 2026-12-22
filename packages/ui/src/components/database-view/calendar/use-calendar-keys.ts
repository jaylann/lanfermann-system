"use client";

import { type RefObject, useEffect, useEffectEvent } from "react";

import { isOverlayTarget, isTypingTarget } from "@/lib/shortcut";

import type { DatabaseCalendarSpan } from "../types";

/**
 * Where a calendar's letters (M, W, D and T) answer: anywhere on the `page`, or only while the
 * `focus` is in the calendar. `false` turns them off.
 */
export type DatabaseCalendarShortcuts = "page" | "focus" | false;

const SPANS: Readonly<Record<string, DatabaseCalendarSpan>> = { m: "month", w: "week", d: "day" };

/** Parts of a page that take letters of their own, to find an entry by, and stand in no overlay. */
const TAKES_LETTERS = '[role="menubar"],[role="tree"],[role="combobox"]';

/** The calendars whose letters answer from anywhere on the page. */
const pageWide = new Set<RefObject<HTMLElement | null>>();

/** Whether a calendar is there for the reader: drawn, and not behind a dialog. */
const inUse = (node: HTMLElement) =>
  node.closest('[inert],[aria-hidden="true"]') === null && node.getClientRects().length > 0;

/**
 * Whether a letter pressed at `target` is `root`'s. It rests in a field, in whatever holds the
 * focus over the page (`isOverlayTarget`) and in a part with letters of its own. Outside the
 * calendar it is the calendar's only where there is no doubt whose it is: never while the focus
 * is in another view, and with two calendars on the page only in the one whose view has it.
 */
function isAnswered(
  target: EventTarget | null,
  root: HTMLElement,
  shortcuts: DatabaseCalendarShortcuts,
): boolean {
  if (isTypingTarget(target) || isOverlayTarget(target, { owner: root })) return false;
  if (!(target instanceof Element)) return false;
  if (root.contains(target)) return true;
  if (shortcuts !== "page" || target.closest(TAKES_LETTERS) || !inUse(root)) return false;
  const view = target.closest('[data-slot="database-view"]');
  if (view) return view.contains(root);
  return [...pageWide].every(({ current }) => !current || current === root || !inUse(current));
}

/**
 * Listens for a calendar's letters on the window, as the search dock does for its own: M, W and
 * D show the month, the week and the day, T today. A press another part has taken (the letter of
 * a record's action, the page's own `useShortcut`) is left to it, and so is one with Shift, Cmd,
 * Ctrl or Alt.
 */
export function useCalendarKeys({
  root,
  shortcuts,
  onSpan,
  onToday,
}: {
  root: RefObject<HTMLElement | null>;
  shortcuts: DatabaseCalendarShortcuts;
  onSpan: (span: DatabaseCalendarSpan) => void;
  onToday: () => void;
}): void {
  useEffect(() => {
    if (shortcuts !== "page") return;
    pageWide.add(root);
    return () => {
      pageWide.delete(root);
    };
  }, [root, shortcuts]);

  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const key = event.key.toLowerCase();
    const span = SPANS[key];
    if (span === undefined && key !== "t") return;
    if (!root.current || !isAnswered(event.target, root.current, shortcuts)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (span) onSpan(span);
    else onToday();
  });
  useEffect(() => {
    if (shortcuts === false) return;
    const onKeyDown = (event: KeyboardEvent) => press(event);
    // The window calls its listeners in the order they were added, and a calendar's effects run
    // before its page's or, after a change of view, long after them. So it takes its place anew
    // at each press, behind all others: the page's own letter comes first.
    const goLast = () => {
      window.removeEventListener("keydown", onKeyDown);
      window.addEventListener("keydown", onKeyDown);
    };
    window.addEventListener("keydown", goLast, true);
    return () => {
      window.removeEventListener("keydown", goLast, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [shortcuts]);
}
