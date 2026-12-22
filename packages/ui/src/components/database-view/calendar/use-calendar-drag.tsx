"use client";

import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  type TouchEvent as ReactTouchEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal, flushSync } from "react-dom";

import { useGround, useGroundMode } from "@/components/ground/ground";
import { type Motion2, restingMotion2, tiltFor, trackMotion2 } from "@/motion/inertia";
import { atRest, type Moving, springForce, stepSpring } from "@/motion/spring-step";
import { springs } from "@/motion/springs";

import type { CalendarLanding } from "./calendar-scope";
import { rowAtOffset } from "./calendar-slots";

/** Pixels a mouse has to travel before a press becomes a carry; a pen, a little more. */
const MOUSE_SLOP = 4;
const PEN_SLOP = 6;
/** A finger holds this long, without wandering further than `PRESS_TOLERANCE`, to lift an entry. */
const LONG_PRESS_MS = 300;
const PRESS_TOLERANCE = 8;
/** A lifted entry a finger moves less than this and lets go of was held, not carried: its menu. */
const HELD_SLOP = 6;
/** How near an edge of the hours' box, in px, a carried entry scrolls it, and how fast at most. */
const EDGE = 56;
const EDGE_SPEED = 900;

/** What a press may not start a carry from: what types, and what opens on a press. */
const NO_DRAG =
  "input, textarea, select, button, [contenteditable], a[href], [data-no-drag], [data-selection-toggle], [data-slot='editable-name']";

const REDUCED = "(prefers-reduced-motion: reduce)";
const ENTRY = "[data-calendar-entry]";

type Phase = "pressed" | "held" | "carrying" | "landing";

type Session = {
  phase: Phase;
  pointerId: number;
  type: string;
  id: string;
  card: HTMLElement;
  startX: number;
  startY: number;
  /** Where the pointer is, for the frames between its moves. */
  x: number;
  y: number;
  /** Where the pointer took hold inside the entry. */
  grabX: number;
  grabY: number;
  /** Where the entry stood when it was lifted: where it goes back to. */
  homeX: number;
  homeY: number;
  liftX: number;
  liftY: number;
  motion: Motion2;
  tilt: Moving;
  timer: number;
  frame: number;
  target: CalendarLanding | null;
};

type Carry = { id: string; width: number; height: number; x: number; y: number; room: string };

export type UseCalendarDragOptions = {
  /** The calendar's box: presses on its entries lift them. */
  root: RefObject<HTMLElement | null>;
  /** Whether an entry may be carried at all. */
  lifts: (id: string) => boolean;
  /** A carried entry leans with its speed. */
  tilt: boolean;
  /** How it seats into its place: with a little bounce, or without. */
  landing: "seat" | "settle";
  /** The looks the copy needs to be drawn as its entry is (the view's `data-*`). */
  looks: Record<string, string | undefined>;
  /** Whether an entry may land there. */
  takes: (id: string, target: CalendarLanding) => boolean;
  /** Writes the move. `false` where nothing changed: the copy goes home. */
  onDrop: (id: string, target: CalendarLanding) => boolean;
  onCancel: (id: string) => void;
  /** The face of the copy a hand carries. */
  renderClone: (id: string, room: string) => ReactNode;
};

const sameTarget = (a: CalendarLanding | null, b: CalendarLanding | null) =>
  a === b ||
  (a !== null && b !== null && a.day === b.day && a.row === b.row && a.strip === b.strip);

/**
 * Carries an entry of a calendar to another day or time, as a board's card is carried
 * (`board/use-board-drag.tsx`, whose layer and styles it shares): a press and a move lift it, a
 * finger after a long press (let go without moving, it opens the entry's menu). The copy in a
 * layer on `body` follows the pointer, written on every move with no transition, and leans with
 * its speed; the entry keeps its place, unseen. What it would land on is found under the
 * pointer: a day of a month, a day's strip, or a quarter hour of a day's column, by the copy's
 * top edge. Near the top or the foot of the hours the box scrolls. Let go, the copy seats into
 * the entry's new place on a spring stepped by hand; Escape, or letting go where nothing takes
 * it, brings it home.
 */
export function useCalendarDrag({
  root,
  lifts,
  tilt,
  landing,
  looks,
  takes,
  onDrop,
  onCancel,
  renderClone,
}: UseCalendarDragOptions) {
  const ground = useGround();
  const groundMode = useGroundMode();
  const [carry, setCarry] = useState<Carry | null>(null);
  const [target, setTarget] = useState<CalendarLanding | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const session = useRef<Session | null>(null);
  const latest = useRef({ lifts, tilt, landing, takes, onDrop, onCancel });
  useLayoutEffect(() => {
    latest.current = { lifts, tilt, landing, takes, onDrop, onCancel };
  });

  useEffect(() => {
    const box = root.current;
    if (!box) return;

    const reduced = () => window.matchMedia(REDUCED).matches;
    const copy = () => layer.current;

    /** What lies under the copy: a quarter hour by its top edge, else a day by the pointer. */
    const targetAt = (s: Session): CalendarLanding | null => {
      const under = document.elementFromPoint(s.x, s.y);
      if (!under || !box.contains(under)) return null;
      const column = under.closest<HTMLElement>("[data-calendar-column]");
      if (column) {
        const rect = column.getBoundingClientRect();
        const row = rowAtOffset(s.y - s.grabY - rect.top + 1, rect.height);
        return { day: column.dataset.calendarColumn ?? "", row, strip: false };
      }
      const day = under.closest<HTMLElement>("[data-calendar-day]");
      if (!day) return null;
      return {
        day: day.dataset.calendarDay ?? "",
        row: null,
        strip: day.dataset.calendarStrip !== undefined,
      };
    };

    const retarget = (s: Session) => {
      const found = targetAt(s);
      const next = found && latest.current.takes(s.id, found) ? found : null;
      if (sameTarget(next, s.target)) return;
      s.target = next;
      setTarget(next);
    };

    const place = (x: number, y: number) => {
      const node = copy();
      if (!node) return;
      node.style.setProperty("--carry-x", x.toFixed(2));
      node.style.setProperty("--carry-y", y.toFixed(2));
    };

    /** Every frame while it is held: its lean, and the hours scrolling near their edges. */
    const tick = (s: Session, last: number) => (now: number) => {
      if (session.current !== s || (s.phase !== "held" && s.phase !== "carrying")) return;
      const seconds = Math.min(0.05, (now - last) / 1000);
      const still = now - s.motion.time > 90;
      const goal =
        latest.current.tilt && !still && s.phase === "carrying" && !reduced()
          ? tiltFor(s.motion.vx)
          : 0;
      s.tilt = stepSpring(s.tilt, goal, springForce(springs.rebound), seconds);
      copy()?.style.setProperty("--carry-tilt", s.tilt.value.toFixed(3));
      const hours = box.querySelector<HTMLElement>('[data-slot="database-view-calendar-hours"]');
      if (hours && s.phase === "carrying") {
        const rect = hours.getBoundingClientRect();
        const within = s.x >= rect.left && s.x <= rect.right;
        const up = Math.max(0, rect.top + EDGE - s.y);
        const down = Math.max(0, s.y - (rect.bottom - EDGE));
        const pull = within ? Math.min(1, down / EDGE) - Math.min(1, up / EDGE) : 0;
        if (pull !== 0) {
          const before = hours.scrollTop;
          hours.scrollTop = before + pull * EDGE_SPEED * seconds;
          if (hours.scrollTop !== before) retarget(s);
        }
      }
      s.frame = requestAnimationFrame(tick(s, now));
    };

    const finish = () => {
      const s = session.current;
      if (s) {
        cancelAnimationFrame(s.frame);
        window.clearTimeout(s.timer);
        s.card.removeAttribute("data-pressing");
      }
      session.current = null;
      document.documentElement.removeAttribute("data-board-dragging");
      setCarry(null);
      setTarget(null);
    };

    /** Flies the copy to a point on a spring stepped by hand, then hands over to the entry. */
    const flyTo = (s: Session, goalX: number, goalY: number, spring: "seat" | "settle") => {
      s.phase = "landing";
      const node = copy();
      node?.removeAttribute("data-lifted");
      node?.setAttribute("data-landing", "");
      if (reduced() || !node) {
        finish();
        return;
      }
      let x: Moving = { value: s.x - s.grabX, velocity: s.motion.vx };
      let y: Moving = { value: s.y - s.grabY, velocity: s.motion.vy };
      const force = springForce(springs[spring]);
      const rebound = springForce(springs.rebound);
      let last = performance.now();
      const step = (now: number) => {
        if (session.current !== s) return;
        const seconds = Math.min(0.05, (now - last) / 1000);
        last = now;
        x = stepSpring(x, goalX, force, seconds);
        y = stepSpring(y, goalY, force, seconds);
        s.tilt = stepSpring(s.tilt, 0, rebound, seconds);
        place(x.value, y.value);
        node.style.setProperty("--carry-tilt", s.tilt.value.toFixed(3));
        if (atRest(x, goalX, 0.5) && atRest(y, goalY, 0.5)) {
          finish();
          return;
        }
        s.frame = requestAnimationFrame(step);
      };
      s.frame = requestAnimationFrame(step);
    };

    const goHome = (s: Session) => flyTo(s, s.homeX, s.homeY, "settle");

    const lift = (phase: "held" | "carrying") => {
      const s = session.current;
      if (!s) return;
      window.clearTimeout(s.timer);
      s.card.removeAttribute("data-pressing");
      const rect = s.card.getBoundingClientRect();
      s.phase = phase;
      s.grabX = s.startX - rect.left;
      s.grabY = s.startY - rect.top;
      s.homeX = rect.left;
      s.homeY = rect.top;
      s.liftX = s.x;
      s.liftY = s.y;
      s.motion = restingMotion2(s.x, s.y, performance.now());
      document.documentElement.setAttribute("data-board-dragging", "");
      // The copy stands exactly on the entry in the frame the entry goes unseen.
      flushSync(() =>
        setCarry({
          id: s.id,
          width: rect.width,
          height: rect.height,
          x: s.x - s.grabX,
          y: s.y - s.grabY,
          room: s.card.dataset.room ?? "month",
        }),
      );
      copy()?.style.setProperty("--grab-x", s.grabX.toFixed(2));
      copy()?.style.setProperty("--grab-y", s.grabY.toFixed(2));
      requestAnimationFrame(() => {
        if (session.current === s) copy()?.setAttribute("data-lifted", "");
      });
      s.frame = requestAnimationFrame(tick(s, performance.now()));
    };

    const follow = (s: Session, event: PointerEvent) => {
      s.x = event.clientX;
      s.y = event.clientY;
      s.motion = trackMotion2(s.motion, s.x, s.y, performance.now());
      place(s.x - s.grabX, s.y - s.grabY);
      retarget(s);
    };

    const abortPress = () => {
      const s = session.current;
      if (!s) return;
      detach();
      window.clearTimeout(s.timer);
      s.card.removeAttribute("data-pressing");
      session.current = null;
    };

    const cancel = () => {
      const s = session.current;
      if (!s) return;
      detach();
      if (s.phase === "pressed") {
        abortPress();
        return;
      }
      if (s.phase === "landing") return;
      cancelAnimationFrame(s.frame);
      setTarget(null);
      latest.current.onCancel(s.id);
      goHome(s);
    };

    const drop = (s: Session) => {
      cancelAnimationFrame(s.frame);
      const landed = s.target;
      setTarget(null);
      let moved = false;
      if (landed) flushSync(() => (moved = latest.current.onDrop(s.id, landed)));
      if (!moved) {
        if (!landed) latest.current.onCancel(s.id);
        goHome(s);
        return;
      }
      // The entry stands in its new place already, unseen under the copy: that is where it lands.
      const place = box.querySelector<HTMLElement>(`[data-calendar-entry="${CSS.escape(s.id)}"]`);
      if (!place) {
        finish();
        return;
      }
      const rect = place.getBoundingClientRect();
      flyTo(s, rect.left, rect.top, latest.current.landing);
    };

    const onMove = (event: PointerEvent) => {
      const s = session.current;
      if (!s || event.pointerId !== s.pointerId) return;
      if (s.phase === "pressed") {
        const distance = Math.hypot(event.clientX - s.startX, event.clientY - s.startY);
        if (s.type === "touch") {
          // A finger that wanders before the long press is scrolling the page.
          if (distance > PRESS_TOLERANCE) abortPress();
          return;
        }
        if (event.buttons === 0) {
          abortPress();
          return;
        }
        s.x = event.clientX;
        s.y = event.clientY;
        if (distance > (s.type === "pen" ? PEN_SLOP : MOUSE_SLOP)) lift("carrying");
        if (session.current?.phase === "carrying") follow(s, event);
        return;
      }
      if (s.phase === "held") {
        if (Math.hypot(event.clientX - s.liftX, event.clientY - s.liftY) > HELD_SLOP) {
          s.phase = "carrying";
        } else return;
      }
      if (s.phase === "carrying") follow(s, event);
    };

    const onUp = (event: PointerEvent) => {
      const s = session.current;
      if (!s || event.pointerId !== s.pointerId) return;
      if (s.phase === "pressed") {
        abortPress();
        return;
      }
      detach();
      if (s.phase === "held") {
        // Held and let go without moving: the entry's menu, where the finger is.
        const { card } = s;
        const { clientX, clientY } = event;
        cancelAnimationFrame(s.frame);
        goHome(s);
        window.setTimeout(() => {
          card.dispatchEvent(
            new MouseEvent("contextmenu", {
              bubbles: true,
              cancelable: true,
              clientX,
              clientY,
              button: 2,
            }),
          );
        }, 0);
        return;
      }
      if (s.phase === "carrying") {
        // The click that follows the release is the carry's end, not a press on what lies
        // under it: it neither chooses nor opens anything.
        const swallow = (click: MouseEvent) => {
          click.preventDefault();
          click.stopPropagation();
        };
        window.addEventListener("click", swallow, { capture: true, once: true });
        window.setTimeout(
          () => window.removeEventListener("click", swallow, { capture: true }),
          120,
        );
        drop(s);
      }
    };

    const onKey = (event: KeyboardEvent) => {
      const s = session.current;
      if (!s || event.key !== "Escape" || (s.phase !== "carrying" && s.phase !== "held")) return;
      event.preventDefault();
      event.stopPropagation();
      cancel();
    };
    const onHidden = () => {
      if (document.hidden) cancel();
    };

    const attach = () => {
      window.addEventListener("pointermove", onMove, { capture: true });
      window.addEventListener("pointerup", onUp, { capture: true });
      window.addEventListener("pointercancel", cancel, { capture: true });
      window.addEventListener("keydown", onKey, { capture: true });
      document.addEventListener("visibilitychange", onHidden);
      window.addEventListener("blur", cancel);
    };
    function detach() {
      window.removeEventListener("pointermove", onMove, { capture: true });
      window.removeEventListener("pointerup", onUp, { capture: true });
      window.removeEventListener("pointercancel", cancel, { capture: true });
      window.removeEventListener("keydown", onKey, { capture: true });
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("blur", cancel);
    }

    const onDown = (event: PointerEvent) => {
      if (!event.isPrimary) return;
      // A new press finishes a landing at once.
      if (session.current?.phase === "landing") finish();
      if (session.current) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const from = event.target;
      if (!(from instanceof Element) || from.closest(NO_DRAG)) return;
      const card = from.closest<HTMLElement>(ENTRY);
      if (!card || !box.contains(card)) return;
      const id = card.dataset.calendarEntry ?? "";
      if (!latest.current.lifts(id)) return;
      const now = performance.now();
      const s: Session = {
        phase: "pressed",
        pointerId: event.pointerId,
        type: event.pointerType,
        id,
        card,
        startX: event.clientX,
        startY: event.clientY,
        x: event.clientX,
        y: event.clientY,
        grabX: 0,
        grabY: 0,
        homeX: 0,
        homeY: 0,
        liftX: 0,
        liftY: 0,
        motion: restingMotion2(event.clientX, event.clientY, now),
        tilt: { value: 0, velocity: 0 },
        timer: 0,
        frame: 0,
        target: null,
      };
      session.current = s;
      attach();
      if (event.pointerType === "touch") {
        card.setAttribute("data-pressing", "");
        s.timer = window.setTimeout(() => {
          if (session.current === s && s.phase === "pressed") lift("held");
        }, LONG_PRESS_MS);
      }
    };

    // Registered before any touch begins, as WebKit decides then whether a touch may scroll:
    // while an entry is held or carried, the finger moves the entry and not the page.
    const onTouchMove = (event: TouchEvent) => {
      const phase = session.current?.phase;
      if ((phase === "held" || phase === "carrying") && event.cancelable) event.preventDefault();
    };
    // A long press's own menu (Android's) does not open over a carried entry.
    const onContextMenu = (event: MouseEvent) => {
      const phase = session.current?.phase;
      if (phase === "held" || phase === "carrying") {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    // An entry is never dragged as a picture by the browser.
    const onDragStart = (event: DragEvent) => {
      if (event.target instanceof Element && event.target.closest(ENTRY)) event.preventDefault();
    };

    box.addEventListener("pointerdown", onDown);
    box.addEventListener("touchmove", onTouchMove, { passive: false });
    box.addEventListener("contextmenu", onContextMenu, { capture: true });
    box.addEventListener("dragstart", onDragStart);
    return () => {
      box.removeEventListener("pointerdown", onDown);
      box.removeEventListener("touchmove", onTouchMove);
      box.removeEventListener("contextmenu", onContextMenu, { capture: true });
      box.removeEventListener("dragstart", onDragStart);
      detach();
      if (session.current?.phase === "pressed") abortPress();
      else if (session.current) finish();
    };
  }, [root]);

  const layerNode =
    carry && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={layer}
            aria-hidden
            data-slot="database-view-carry"
            data-calendar=""
            data-theme={ground}
            data-mode={groundMode}
            {...looks}
            className="group/database pointer-events-none fixed top-0 left-0 z-60 text-fg"
            style={
              {
                width: carry.width,
                "--carry-x": carry.x.toFixed(2),
                "--carry-y": carry.y.toFixed(2),
              } as CSSProperties
            }
          >
            <div
              data-slot="database-view-carry-card"
              data-depth={0}
              style={{ height: carry.height }}
            >
              {renderClone(carry.id, carry.room)}
            </div>
          </div>,
          document.body,
        )
      : null;

  return {
    /** The copy the hand carries, in a layer over the page. */
    layer: layerNode,
    /** The record carried, and what it would land on. */
    carried: carry?.id ?? null,
    target,
    /**
     * Whether a touch that begins on an entry is the carry's: its long press lifts the entry,
     * and let go without moving opens the entry's menu, so the entry's `ContextMenuTrigger` must
     * not run a long press of its own.
     */
    takesTouch: (event: ReactTouchEvent): boolean => {
      if (event.touches.length !== 1) return false;
      const from = event.target;
      if (!(from instanceof Element) || from.closest(NO_DRAG)) return false;
      const card = from.closest<HTMLElement>(ENTRY);
      return (
        card !== null &&
        card === event.currentTarget &&
        latest.current.lifts(card.dataset.calendarEntry ?? "")
      );
    },
  };
}
