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
import {
  INERTIA_RELEASE_MS,
  type Motion2,
  releaseVelocity,
  restingMotion2,
  tiltFor,
  trackMotion2,
} from "@/motion/inertia";
import { atRest, type Moving, springForce, stepSpring } from "@/motion/spring-step";
import { springs } from "@/motion/springs";

import { edgeBand, edgeMax, edgeSpeed, ramp, scrollParentY, stepScroll } from "./auto-scroll";
import {
  columnAt,
  type ColumnBox,
  floorFor,
  indexAt,
  type PlaceBox,
  roomFor,
  type Slot,
  slotBox,
  slotTops,
} from "./board-geometry";

/** Pixels a mouse has to travel before a press becomes a drag; a pen, a little more. */
const MOUSE_SLOP = 4;
const PEN_SLOP = 6;
/** A finger holds this long, without wandering further than `PRESS_TOLERANCE`, to lift a card. */
const LONG_PRESS_MS = 300;
const PRESS_TOLERANCE = 8;
/** A lifted card a finger moves less than this and lets go of was held, not carried: its menu. */
const HELD_SLOP = 6;
/** Beyond this distance outside the board a card is let go of goes home. */
const OUTSIDE = 64;

/** What a press may not start a drag from: what types, and what opens on a press. */
const NO_DRAG =
  "input, textarea, select, [contenteditable], a[href], [aria-haspopup='menu'], [data-no-drag], [data-selection-toggle], [data-slot='editable-name']";

const REDUCED = "(prefers-reduced-motion: reduce)";

/** The card a press on `target` lifts: none from what types or opens, none on its way out. */
function cardToLift(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element) || target.closest(NO_DRAG)) return null;
  const card = target.closest<HTMLElement>("[data-board-place]");
  return card && !("leaving" in card.dataset) ? card : null;
}

/**
 * The card a new press on `target` lifts: none while the board is off, while a card is pressed,
 * held or carried (a landing gives way to the next press), or outside the board's lane. A
 * pointer's press (`onDown`) and a touch (`takesTouch`) both ask it, so the board and the card's
 * menu agree on whose a touch is.
 */
function liftable(
  target: EventTarget | null,
  board: { enabled: boolean; session: Session | null; lane: HTMLElement | null },
): HTMLElement | null {
  const phase = board.session?.phase;
  if (!board.enabled || (phase !== undefined && phase !== "landing")) return null;
  const card = cardToLift(target);
  return card && board.lane?.contains(card) ? card : null;
}

/** Where carried cards are put down: their places' keys, the column they came from and go to. */
export type BoardDrop = { keys: string[]; from: string; to: string; index: number };

export type UseBoardDragOptions = {
  /** The board's scroller (its sideways scroll), which takes the pointer while a card is carried. */
  scroller: RefObject<HTMLElement | null>;
  /** The lane of columns inside it: `[data-board-column]` > `[data-board-list]` > places. */
  lane: RefObject<HTMLElement | null>;
  enabled: boolean;
  /** The carried card leans with its speed. */
  tilt: boolean;
  /** How it seats into its place when it is let go. */
  landing: "seat" | "settle";
  /** The places a press on one carries (the grabbed first) and the column it stands in. */
  carried: (key: string) => { keys: string[]; section: string };
  /**
   * Puts the carried cards down; returns the keys of the places they now stand in, the grabbed
   * card's first (the copy lands on it). None where the view refuses the drop: they go home.
   */
  onDrop: (drop: BoardDrop) => string[];
  /** A carry that was called off (Escape): the card is back where it was. */
  onCancel: (key: string) => void;
  /** The face of a card, as the hand carries it. */
  renderClone: (key: string) => ReactNode;
  /** The data attributes of the view's looks, for the carried copy outside it. */
  looks: Record<string, string | undefined>;
};

type Carry = {
  keys: string[];
  width: number;
  zoom: number;
  x: number;
  y: number;
  grabX: number;
  grabY: number;
  density: string | undefined;
};

type Session = {
  phase: "pressed" | "held" | "carrying" | "landing";
  pointerId: number;
  type: string;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  key: string;
  card: HTMLElement;
  timer: number;
  // Set when the card is lifted.
  zoom: number;
  grabX: number;
  grabY: number;
  height: number;
  keys: string[];
  carried: Set<string>;
  from: string;
  origin: Slot;
  slot: Slot | null;
  columns: ColumnBox[];
  elements: Map<string, HTMLElement>;
  room: Map<string, number>;
  floorStart: number;
  floor: number;
  motion: Motion2;
  tilt: Moving;
  tiltSide: 1 | -1;
  lastMove: number;
  frame: number;
  lastFrame: number;
  liftX: number;
  liftY: number;
  scrollY: HTMLElement | null;
  axes: { x: Axis; y: Axis };
  focused: boolean;
  /** Where the carried cards stand once they are put down (none when they go home). */
  landed: string[];
  /** Set while the copy lands: finds its place again, and stands the others (see `land`). */
  aim?: () => HTMLElement | null;
};

type Axis = { armed: boolean; since: number | null; carry: number };

const px = (value: string) => Number.parseFloat(value) || 0;

/** The places and columns of the lane, in the lane's own layout pixels. */
function measure(lane: HTMLElement, zoom: number) {
  const origin = lane.getBoundingClientRect();
  const elements = new Map<string, HTMLElement>();
  const far = window.innerHeight;
  const columns: ColumnBox[] = [];
  for (const column of lane.querySelectorAll<HTMLElement>("[data-board-column]")) {
    const list = column.querySelector<HTMLElement>("[data-board-list]");
    if (!list) continue;
    const style = getComputedStyle(list);
    const box = list.getBoundingClientRect();
    const left = (box.left - origin.left) / zoom + px(style.paddingLeft);
    const width = box.width / zoom - px(style.paddingLeft) - px(style.paddingRight);
    const listTop = (box.top - origin.top) / zoom + px(style.paddingTop);
    const read = (element: HTMLElement, key: string): PlaceBox => {
      const rect = element.getBoundingClientRect();
      elements.set(key, element);
      // A card far off the screen moves without a transition: no layer for what is not seen.
      if (rect.bottom < -far || rect.top > far * 2) element.setAttribute("data-far", "");
      return { key, top: (rect.top - origin.top) / zoom, height: rect.height / zoom };
    };
    const places = [...list.querySelectorAll<HTMLElement>(":scope > [data-board-place]")]
      .filter((element) => !("leaving" in element.dataset))
      .map((element) => read(element, element.dataset.boardPlace ?? ""));
    const key = column.dataset.boardColumn ?? "";
    const tails = [...list.querySelectorAll<HTMLElement>(":scope > [data-board-tail]")].map(
      (element, index) => read(element, `tail:${key}:${index}`),
    );
    const last = [...places, ...tails].at(-1);
    columns.push({
      key,
      left,
      width,
      listTop,
      gap: px(style.rowGap),
      places,
      tails,
      bottom: (last ? last.top + last.height : listTop) + px(style.paddingBottom),
    });
  }
  return { columns, elements };
}

/**
 * Carrying the cards of a board, by pointer: a mouse or a pen after a few pixels, a finger after
 * a long press (released without moving, it opens the card's menu instead). The card is lifted
 * into a copy in a layer over the page that the hand writes on every move, with no transition;
 * the cards below make room by a transform, only when the place the card would land in changes;
 * a sunken socket shows that place; the board and the page scroll by themselves near their
 * edges. Let go, the change is written at once and the copy flies into the card's new place with
 * the speed it was let go at. Escape, a lost pointer or a hidden page send it home.
 *
 * Nothing renders per frame: the copy, the room and the socket are custom properties.
 */
export function useBoardDrag({
  scroller,
  lane,
  enabled,
  tilt,
  landing,
  carried,
  onDrop,
  onCancel,
  renderClone,
  looks,
}: UseBoardDragOptions) {
  const ground = useGround();
  const groundMode = useGroundMode();
  const [carry, setCarry] = useState<Carry | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const socket = useRef<HTMLDivElement>(null);
  const session = useRef<Session | null>(null);
  // What the listeners, which outlive a render, read of the latest render.
  const latest = useRef({ enabled, tilt, landing, carried, onDrop, onCancel });
  useEffect(() => {
    latest.current = { enabled, tilt, landing, carried, onDrop, onCancel };
  });
  // A render while a copy lands may draw its places anew (a refused save): they are found and
  // set in the same commit, before a frame can show one fading in or the card standing there.
  useLayoutEffect(() => {
    session.current?.aim?.();
  });

  // Set up again when `enabled` changes: a board that is loading draws its shapes instead of the
  // scroller and the lane, and a ref that is filled later runs no effect.
  useEffect(() => {
    const board = scroller.current;
    const row = lane.current;
    if (!board || !row) return;
    const reduced = () => window.matchMedia(REDUCED).matches;
    const coarse = () => window.matchMedia("(pointer: coarse)").matches;

    const topCopy = () =>
      layer.current?.querySelector<HTMLElement>(
        "[data-slot='database-view-carry-card'][data-depth='0']",
      ) ?? null;

    /** The place a key stands for, not one that is on its way out under the same key. */
    const placeOf = (key: string) =>
      row.querySelector<HTMLElement>(`[data-board-place="${CSS.escape(key)}"]:not([data-leaving])`);

    /**
     * Shows carried places again, at once, and lets them glide again. The copy that stood in for
     * them goes in the same frame: a place that faded in on its own `settle` was see-through for
     * a moment just where the copy had landed, a blink. `data-instant` holds the place's
     * transitions off for this one change. `joined` are new places that stand in for copies too
     * (on a board of values a record holds several of, a card moved to another column is a new
     * place): their fade in from nothing is cut as well.
     */
    const reveal = (elements: Iterable<HTMLElement>, joined: Iterable<HTMLElement> = []) => {
      const hidden = new Set(
        [...elements].filter(
          (element) => element.hasAttribute("data-carried") || element.hasAttribute("data-landing"),
        ),
      );
      for (const element of joined) hidden.add(element);
      if (hidden.size === 0) return;
      for (const element of hidden) {
        element.setAttribute("data-instant", "");
        element.removeAttribute("data-carried");
        element.removeAttribute("data-landing");
        element.setAttribute("data-glide", element.dataset.boardPlace ?? "");
      }
      // The change has to be styled while the transitions are off, or it fades all the same.
      void row.offsetWidth;
      for (const element of hidden) element.removeAttribute("data-instant");
    };

    const writeRoom = (next: Map<string, number>) => {
      const s = session.current;
      if (!s) return;
      for (const [key, value] of next) {
        if ((s.room.get(key) ?? 0) === value) continue;
        const element = s.elements.get(key);
        if (!element) continue;
        if (value === 0) element.style.removeProperty("--room");
        else element.style.setProperty("--room", value.toFixed(2));
      }
      s.room = next;
    };

    const placeSocket = (slot: Slot, instant: boolean) => {
      const s = session.current;
      const mark = socket.current;
      if (!s || !mark) return;
      const column = s.columns.find((entry) => entry.key === slot.column);
      if (!column) return;
      const box = slotBox(column, s.carried, slot.index);
      if (instant) mark.setAttribute("data-instant", "");
      mark.style.setProperty("--slot-x", box.x.toFixed(2));
      mark.style.setProperty("--slot-y", box.y.toFixed(2));
      mark.style.setProperty("--slot-w", box.width.toFixed(2));
      mark.style.setProperty("--slot-h", s.height.toFixed(2));
      mark.style.setProperty("--slot-gap", column.gap.toFixed(2));
      if (instant) {
        void mark.offsetWidth;
        mark.removeAttribute("data-instant");
      }
      mark.setAttribute("data-shown", "");
    };

    /** Opens the room for a slot (or the card's own, `null`: outside the board). */
    const aim = (slot: Slot | null) => {
      const s = session.current;
      if (!s) return;
      const at = slot ?? s.origin;
      writeRoom(roomFor(s.columns, s.carried, at, s.height));
      placeSocket(at, false);
      const need = floorFor(s.columns, s.carried, at, s.height, s.floorStart);
      if (need > s.floor + 0.5) {
        s.floor = need;
        row.setAttribute("data-floor-moving", "");
        row.style.setProperty("--lane-floor", need.toFixed(2));
      }
      for (const column of row.querySelectorAll<HTMLElement>("[data-board-column]")) {
        if (column.dataset.boardColumn === slot?.column) column.setAttribute("data-over", "");
        else column.removeAttribute("data-over");
      }
    };

    /** Where the carried card would land, from where the hand is. */
    const hitTest = () => {
      const s = session.current;
      if (!s || s.phase !== "carrying") return;
      const frame = board.getBoundingClientRect();
      const origin = row.getBoundingClientRect();
      const outside =
        s.lastX < frame.left - OUTSIDE ||
        s.lastX > frame.right + OUTSIDE ||
        s.lastY < frame.top - OUTSIDE ||
        s.lastY > frame.bottom + OUTSIDE;
      let next: Slot | null = null;
      if (!outside) {
        const x = (s.lastX - origin.left) / s.zoom;
        const middle = (s.lastY - origin.top) / s.zoom - s.grabY + s.height / 2;
        const column = columnAt(s.columns, x, s.slot?.column ?? s.origin.column);
        if (column) {
          const { tops } = slotTops(column, s.carried);
          const held = s.slot?.column === column.key ? s.slot.index : null;
          next = { column: column.key, index: indexAt(tops, s.height, middle, held) };
        }
      }
      const same =
        (next === null && s.slot === null) ||
        (next !== null &&
          s.slot !== null &&
          next.column === s.slot.column &&
          next.index === s.slot.index);
      if (same) return;
      s.slot = next;
      aim(next);
    };

    /** Scrolls an axis near its edges; whether it moved. */
    const scrollAxis = (
      axis: Axis,
      element: HTMLElement,
      at: number,
      start: number,
      end: number,
      horizontal: boolean,
      now: number,
      seconds: number,
    ) => {
      const extent = end - start;
      const speed = edgeSpeed(at, start, end, edgeBand(extent, coarse()), edgeMax(extent));
      if (speed === 0) {
        axis.armed = true;
        axis.since = null;
        return false;
      }
      // A card picked up near an edge does not scroll until the hand has been away from it.
      if (!axis.armed) return false;
      axis.since ??= now;
      const position = horizontal ? element.scrollLeft : element.scrollTop;
      const room = horizontal
        ? element.scrollWidth - element.clientWidth - position
        : element.scrollHeight - element.clientHeight - position;
      axis.carry += stepScroll(speed * ramp(now - axis.since), seconds, position, room);
      const whole = Math.trunc(axis.carry);
      if (whole === 0) return false;
      axis.carry -= whole;
      if (horizontal) element.scrollLeft += whole;
      else element.scrollTop += whole;
      return true;
    };

    const tick = (now: number) => {
      const s = session.current;
      if (!s || (s.phase !== "carrying" && s.phase !== "held")) return;
      const seconds = Math.max(0, (now - s.lastFrame) / 1000);
      s.lastFrame = now;
      const copy = topCopy();
      if (copy && latest.current.tilt && !reduced()) {
        const still = performance.now() - s.lastMove > INERTIA_RELEASE_MS;
        const goal = still || s.phase === "held" ? 0 : tiltFor(s.motion.vx) * s.tiltSide;
        s.tilt = stepSpring(s.tilt, goal, springForce(springs.rebound), seconds);
        copy.style.setProperty("--carry-tilt", s.tilt.value.toFixed(3));
      }
      if (s.phase === "carrying") {
        const frame = board.getBoundingClientRect();
        let moved = scrollAxis(
          s.axes.x,
          board,
          s.lastX,
          frame.left,
          frame.right,
          true,
          now,
          seconds,
        );
        const vertical = s.scrollY;
        if (vertical) {
          const page =
            vertical === document.scrollingElement || vertical === document.documentElement;
          const bar = page
            ? (document.querySelector("[data-slot='app-shell-bar']")?.getBoundingClientRect()
                .bottom ?? 0)
            : 0;
          const top = page ? bar : vertical.getBoundingClientRect().top;
          const bottom = page
            ? (window.visualViewport?.height ?? window.innerHeight)
            : vertical.getBoundingClientRect().bottom;
          moved =
            scrollAxis(s.axes.y, vertical, s.lastY, top, bottom, false, now, seconds) || moved;
        }
        if (moved) hitTest();
      }
      s.frame = requestAnimationFrame(tick);
    };

    const setMarks = (on: boolean) => {
      const s = session.current;
      if (!s) return;
      if (on) {
        board.setAttribute("data-dragging", "");
        document.documentElement.setAttribute("data-board-dragging", "");
      } else {
        board.removeAttribute("data-dragging");
        document.documentElement.removeAttribute("data-board-dragging");
      }
    };

    /** Lifts the pressed card (and what it carries) into the layer. */
    const lift = (phase: "held" | "carrying") => {
      const s = session.current;
      if (!s) return;
      window.clearTimeout(s.timer);
      s.card.removeAttribute("data-pressing");
      const { keys, section } = latest.current.carried(s.key);
      const zoom =
        board.offsetWidth > 0 ? board.getBoundingClientRect().width / board.offsetWidth : 1;
      const { columns, elements } = measure(row, zoom);
      const rect = s.card.getBoundingClientRect();
      const carriedSet = new Set(keys);
      const height = keys.reduce((sum, key, index) => {
        const column = columns.find((entry) => entry.places.some((place) => place.key === key));
        const place = column?.places.find((entry) => entry.key === key);
        return sum + (place?.height ?? 0) + (index > 0 ? (column?.gap ?? 0) : 0);
      }, 0);
      // Where the card stood: among the cards of its column that stay, those above it.
      const fromColumn = columns.find((column) => column.key === section);
      const places = fromColumn?.places ?? [];
      const at = places.findIndex((place) => place.key === s.key);
      const origin: Slot = {
        column: section,
        index: places.slice(0, Math.max(0, at)).filter((place) => !carriedSet.has(place.key))
          .length,
      };
      Object.assign(s, {
        phase,
        zoom,
        grabX: (s.lastX - rect.left) / zoom,
        grabY: (s.lastY - rect.top) / zoom,
        height,
        keys,
        carried: carriedSet,
        from: section,
        origin,
        slot: origin,
        columns,
        elements,
        room: new Map<string, number>(),
        floorStart: row.offsetHeight,
        floor: row.offsetHeight,
        motion: restingMotion2(s.lastX, s.lastY, performance.now()),
        tilt: { value: 0, velocity: 0 },
        tiltSide: (s.lastY - rect.top) / rect.height < 0.5 ? 1 : -1,
        lastMove: performance.now(),
        lastFrame: performance.now(),
        liftX: s.lastX,
        liftY: s.lastY,
        scrollY: board.scrollHeight > board.clientHeight + 1 ? board : scrollParentY(board),
        axes: {
          x: { armed: false, since: null, carry: 0 },
          y: { armed: false, since: null, carry: 0 },
        },
        focused: s.card.contains(document.activeElement),
        landed: [],
      } satisfies Partial<Session>);
      try {
        board.setPointerCapture(s.pointerId);
      } catch {
        // A pointer that is gone already cannot be captured.
      }
      const density = board.closest<HTMLElement>("[data-density]")?.dataset.density;
      flushSync(() =>
        setCarry({
          keys,
          width: rect.width / zoom,
          zoom,
          x: rect.left / zoom,
          y: rect.top / zoom,
          grabX: (s.lastX - rect.left) / zoom,
          grabY: (s.lastY - rect.top) / zoom,
          density,
        }),
      );
      for (const key of keys) elements.get(key)?.setAttribute("data-carried", "");
      setMarks(true);
      placeSocket(origin, true);
      // The copy lifts from where the card stood: its scale and shadow come a frame later.
      requestAnimationFrame(() => layer.current?.setAttribute("data-lifted", ""));
      s.frame = requestAnimationFrame(tick);
    };

    const follow = (event: PointerEvent) => {
      const s = session.current;
      const copy = layer.current;
      if (!s || !copy) return;
      s.lastX = event.clientX;
      s.lastY = event.clientY;
      s.lastMove = performance.now();
      s.motion = trackMotion2(s.motion, event.clientX, event.clientY, event.timeStamp);
      // Written on every move with no transition: the hand is the curve.
      copy.style.setProperty("--carry-x", (event.clientX / s.zoom - s.grabX).toFixed(2));
      copy.style.setProperty("--carry-y", (event.clientY / s.zoom - s.grabY).toFixed(2));
      hitTest();
    };

    /** Lets every trace of the carry go: room, socket, marks, the floor, the copy. */
    const finish = (landed: readonly string[]) => {
      const s = session.current;
      if (!s) return;
      cancelAnimationFrame(s.frame);
      for (const element of s.elements.values()) {
        element.style.removeProperty("--room");
        element.removeAttribute("data-far");
      }
      // Every place still unseen, read from the page: a card may have been drawn anew meanwhile.
      reveal(
        row.querySelectorAll<HTMLElement>(
          "[data-board-place][data-carried], [data-board-place][data-landing]",
        ),
      );
      const targets = landed.flatMap((key) => {
        const element = placeOf(key);
        return element ? [{ key, element }] : [];
      });
      for (const column of row.querySelectorAll<HTMLElement>("[data-board-column]")) {
        column.removeAttribute("data-over");
      }
      socket.current?.removeAttribute("data-shown");
      // The floor eases back to what the columns need.
      if (row.style.getPropertyValue("--lane-floor")) {
        row.style.setProperty("--lane-floor", "0");
        window.setTimeout(() => {
          if (session.current) return;
          row.removeAttribute("data-floor-moving");
          row.style.removeProperty("--lane-floor");
        }, 700);
      }
      setMarks(false);
      const refocus = s.focused || document.activeElement === document.body;
      session.current = null;
      setCarry(null);
      if (refocus) targets[0]?.element.focus({ preventScroll: true });
    };

    /** Flies the copy to where the cards now stand, with the speed it was let go at. */
    const land = (landed: readonly string[], home: boolean) => {
      const s = session.current;
      const copy = layer.current;
      if (!s) return;
      s.phase = "landing";
      s.landed = home ? [] : [...landed];
      cancelAnimationFrame(s.frame);
      const first = landed[0];
      if (!copy || first === undefined || !placeOf(first) || reduced()) {
        finish(s.landed);
        return;
      }
      let key = first;
      copy.removeAttribute("data-lifted");
      copy.setAttribute("data-landing", "");
      const now = performance.now();
      const velocity = releaseVelocity(s.motion, now);
      let x: Moving = { value: s.lastX / s.zoom - s.grabX, velocity: velocity.vx / s.zoom };
      let y: Moving = { value: s.lastY / s.zoom - s.grabY, velocity: velocity.vy / s.zoom };
      const force = springForce(springs[latest.current.landing]);
      const rebound = springForce(springs.rebound);
      const started = now;
      let last = now;
      /** Places drawn anew during the landing whose fade in has been cut already. */
      const cut = new WeakSet<HTMLElement>();
      // The card's place is read anew each frame, and after each render: the page may still be
      // scrolling, and a save the page refuses draws the card anew where it stood. Drawn anew,
      // it stays unseen until the copy is there. Where its new place has gone with that (on a
      // board of values a record holds several of, a place's key names its column), the copy
      // flies home, and the card is focused there.
      const aim = () => {
        let target = placeOf(key);
        if (!target && key !== s.key) {
          key = s.key;
          s.landed = [key];
          target = placeOf(key);
        }
        if (!target) return null;
        if (!target.hasAttribute("data-carried") && !target.hasAttribute("data-landing"))
          target.setAttribute("data-landing", "");
        // Every other place of the carry stands at once, its copy having faded: one still unseen,
        // and one a refused save has just drawn anew in the old column (the cards under the
        // grabbed one), whose fade in from nothing is cut once.
        reveal(
          [
            ...row.querySelectorAll<HTMLElement>(
              "[data-board-place]:is([data-carried], [data-landing]):not([data-leaving])",
            ),
          ].filter((element) => element !== target),
          s.keys.flatMap((other) => {
            const back = other === key ? null : placeOf(other);
            if (!back || !back.hasAttribute("data-joining") || cut.has(back)) return [];
            cut.add(back);
            return [back];
          }),
        );
        return target;
      };
      s.aim = aim;
      const step = (time: number) => {
        if (session.current !== s) return;
        const seconds = Math.max(0, (time - last) / 1000);
        last = time;
        const target = aim();
        if (!target) {
          finish(s.landed);
          return;
        }
        const rect = target.getBoundingClientRect();
        const goalX = rect.left / s.zoom;
        const goalY = rect.top / s.zoom;
        x = stepSpring(x, goalX, force, seconds);
        y = stepSpring(y, goalY, force, seconds);
        s.tilt = stepSpring(s.tilt, 0, rebound, seconds);
        copy.style.setProperty("--carry-x", x.value.toFixed(2));
        copy.style.setProperty("--carry-y", y.value.toFixed(2));
        topCopy()?.style.setProperty("--carry-tilt", s.tilt.value.toFixed(3));
        const arrived =
          atRest(x, goalX, 0.5) && atRest(y, goalY, 0.5) && Math.abs(s.tilt.value) < 0.05;
        if (arrived || time - started > 1200) {
          finish(s.landed);
          return;
        }
        s.frame = requestAnimationFrame(step);
      };
      s.frame = requestAnimationFrame(step);
    };

    /** Sends the carried cards back where they were. */
    const goHome = () => {
      const s = session.current;
      if (!s) return;
      writeRoom(new Map([...s.room.keys()].map((key) => [key, 0])));
      // The cards under the grabbed one stand in their places again at once, as their copies
      // fade: unseen until the copy was home, they left a hole.
      reveal(s.keys.slice(1).flatMap((key) => s.elements.get(key) ?? []));
      land([s.key], true);
    };

    const drop = () => {
      const s = session.current;
      if (!s) return;
      try {
        board.releasePointerCapture(s.pointerId);
      } catch {
        // Already released.
      }
      const slot = s.slot;
      const stays =
        slot === null ||
        (slot.column === s.origin.column && slot.index === s.origin.index && s.keys.length === 1);
      // A click follows the release: it is not a click on the card.
      const swallow = (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
      };
      board.addEventListener("click", swallow, { capture: true });
      window.setTimeout(() => board.removeEventListener("click", swallow, { capture: true }), 120);
      if (stays) {
        goHome();
        return;
      }
      // Everything stands where it is seen and glides on from there; the carried cards land by
      // hand, so they leave the glide.
      writeRoom(new Map([...s.room.keys()].map((key) => [key, 0])));
      for (const key of s.keys) s.elements.get(key)?.removeAttribute("data-glide");
      let landed: string[] = [];
      flushSync(() => {
        landed = latest.current.onDrop({
          keys: s.keys,
          from: s.from,
          to: slot.column,
          index: slot.index,
        });
      });
      // A drop the view refuses (an order it keeps by itself) goes home, as Escape does.
      const [grabbed, ...under] = landed;
      if (grabbed === undefined) {
        goHome();
        return;
      }
      // The copy flies into the grabbed card's place, which stays unseen until it lands there.
      // The cards under it in the stack, whose copies fade as it flies, stand in their places at
      // once, new places too, and so does a card that stays; one that leaves (a second person's
      // column) stays unseen.
      const top = placeOf(grabbed);
      top?.setAttribute("data-landing", "");
      top?.removeAttribute("data-glide");
      reveal(
        [...s.elements.values()].filter(
          (element) => element.isConnected && !("leaving" in element.dataset) && element !== top,
        ),
        under.flatMap((key) => placeOf(key) ?? []).filter((element) => element !== top),
      );
      land(landed, false);
    };

    const abortPress = () => {
      const s = session.current;
      if (!s || s.phase !== "pressed") return;
      window.clearTimeout(s.timer);
      s.card.removeAttribute("data-pressing");
      session.current = null;
      detach();
    };

    const cancel = () => {
      const s = session.current;
      if (!s) return;
      if (s.phase === "pressed") {
        abortPress();
        return;
      }
      if (s.phase === "landing") return;
      try {
        board.releasePointerCapture(s.pointerId);
      } catch {
        // Already released.
      }
      latest.current.onCancel(s.key);
      goHome();
      detach();
    };

    const onMove = (event: PointerEvent) => {
      const s = session.current;
      if (!s || event.pointerId !== s.pointerId) return;
      const dx = event.clientX - s.startX;
      const dy = event.clientY - s.startY;
      if (s.phase === "pressed") {
        s.lastX = event.clientX;
        s.lastY = event.clientY;
        if (s.type === "touch") {
          if (Math.hypot(dx, dy) > PRESS_TOLERANCE) abortPress();
          return;
        }
        if (event.buttons === 0) {
          abortPress();
          return;
        }
        if (Math.hypot(dx, dy) > (s.type === "pen" ? PEN_SLOP : MOUSE_SLOP)) lift("carrying");
        if (session.current?.phase === "carrying") follow(event);
        return;
      }
      if (s.phase === "held") {
        if (Math.hypot(event.clientX - s.liftX, event.clientY - s.liftY) > HELD_SLOP)
          s.phase = "carrying";
        else return;
      }
      if (s.phase === "carrying") follow(event);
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
        // Held and let go without moving: the card's menu, where the finger is.
        const card = s.card;
        const { clientX, clientY } = event;
        goHome();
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
      if (s.phase === "carrying") drop();
    };

    const onCancelPointer = (event: PointerEvent) => {
      const s = session.current;
      if (!s || event.pointerId !== s.pointerId) return;
      cancel();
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
      window.addEventListener("pointercancel", onCancelPointer, { capture: true });
      window.addEventListener("keydown", onKey, { capture: true });
      document.addEventListener("visibilitychange", onHidden);
      window.addEventListener("blur", cancel);
    };
    const detach = () => {
      window.removeEventListener("pointermove", onMove, { capture: true });
      window.removeEventListener("pointerup", onUp, { capture: true });
      window.removeEventListener("pointercancel", onCancelPointer, { capture: true });
      window.removeEventListener("keydown", onKey, { capture: true });
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("blur", cancel);
    };

    const onDown = (event: PointerEvent) => {
      if (!event.isPrimary) return;
      const current = session.current;
      if (current?.phase === "landing") {
        // A new press finishes a landing at once.
        cancelAnimationFrame(current.frame);
        finish(current.landed);
      }
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const card = liftable(event.target, {
        enabled: latest.current.enabled,
        session: session.current,
        lane: row,
      });
      if (!card) return;
      const key = card.dataset.boardPlace ?? "";
      session.current = {
        phase: "pressed",
        pointerId: event.pointerId,
        type: event.pointerType,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        key,
        card,
        timer: 0,
      } as Session;
      attach();
      if (event.pointerType === "touch") {
        card.setAttribute("data-pressing", "");
        session.current.timer = window.setTimeout(() => {
          if (session.current?.phase === "pressed" && session.current.key === key) lift("held");
        }, LONG_PRESS_MS);
      }
    };

    // Registered before any touch begins, as WebKit decides then whether a touch may scroll:
    // while a card is held or carried, the finger moves the card and not the page.
    const onTouchMove = (event: TouchEvent) => {
      const phase = session.current?.phase;
      if ((phase === "held" || phase === "carrying") && event.cancelable) event.preventDefault();
    };
    // A long press's own menu (Android's) does not open over a carried card.
    const onContextMenu = (event: MouseEvent) => {
      const phase = session.current?.phase;
      if (phase === "held" || phase === "carrying") {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    // A card is never dragged as a picture or a link by the browser.
    const onDragStart = (event: DragEvent) => {
      if (event.target instanceof Element && event.target.closest("[data-board-place]"))
        event.preventDefault();
    };

    board.addEventListener("pointerdown", onDown);
    board.addEventListener("touchmove", onTouchMove, { passive: false });
    board.addEventListener("contextmenu", onContextMenu, { capture: true });
    board.addEventListener("dragstart", onDragStart);
    return () => {
      board.removeEventListener("pointerdown", onDown);
      board.removeEventListener("touchmove", onTouchMove);
      board.removeEventListener("contextmenu", onContextMenu, { capture: true });
      board.removeEventListener("dragstart", onDragStart);
      detach();
      // The board goes (back to its loading shapes, or for good) while a card is pressed or
      // carried: the press ends with it, and so do the copy and the marks. Nothing is announced.
      const s = session.current;
      if (s?.phase === "pressed") abortPress();
      else if (s) finish(s.landed);
    };
  }, [scroller, lane, enabled]);

  const layerNode =
    carry && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={layer}
            aria-hidden
            data-slot="database-view-carry"
            data-theme={ground}
            data-mode={groundMode}
            data-density={carry.density}
            {...looks}
            className="group/database pointer-events-none fixed top-0 left-0 z-60 text-fg"
            style={
              {
                zoom: carry.zoom === 1 ? undefined : carry.zoom,
                width: carry.width,
                "--carry-x": carry.x.toFixed(2),
                "--carry-y": carry.y.toFixed(2),
                "--grab-x": carry.grabX.toFixed(2),
                "--grab-y": carry.grabY.toFixed(2),
              } as CSSProperties
            }
          >
            {carry.keys.slice(0, 3).map((key, depth) => (
              <div
                key={key}
                data-slot="database-view-carry-card"
                data-depth={depth}
                style={{ zIndex: 3 - depth }}
              >
                {renderClone(key)}
              </div>
            ))}
            {carry.keys.length > 1 && (
              <span
                data-slot="database-view-carry-count"
                className="absolute -end-2 -top-2 z-4 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent depth-plug px-1.5 text-xs font-semibold text-on-accent tabular-nums depth-tone-accent"
              >
                {carry.keys.length}
              </span>
            )}
          </div>,
          document.body,
        )
      : null;

  const socketNode = (
    <div
      ref={socket}
      aria-hidden
      data-slot="database-view-socket"
      className={[
        "group-data-[slot-look=socket]/database:rounded-xl group-data-[slot-look=socket]/database:bg-trough group-data-[slot-look=socket]/database:depth-socket",
        "group-data-[slot-look=gap]/database:invisible",
        "group-data-[slot-look=line]/database:before:absolute group-data-[slot-look=line]/database:before:inset-x-1 group-data-[slot-look=line]/database:before:-top-[calc(var(--slot-gap,8)*0.5px+1px)] group-data-[slot-look=line]/database:before:h-0.5 group-data-[slot-look=line]/database:before:rounded-full group-data-[slot-look=line]/database:before:bg-accent",
      ].join(" ")}
    />
  );

  return {
    /** The copy the hand carries, in a layer over the page. */
    layer: layerNode,
    /** Put inside the lane, which must be `relative`: the socket that shows where a card will land. */
    socket: socketNode,
    dragging: carry !== null,
    /**
     * Whether a touch that begins here is the board's: one finger on the card a press would lift
     * (`liftable`, as the board's own pointerdown asks). Its long press lifts the card, and let go
     * without moving opens the card's menu, so the card's `ContextMenuTrigger` must not run a long
     * press of its own for it. A touch's pointerdown comes before its touchstart in some engines
     * and after it in others: when it came first, the card it pressed is the answer.
     */
    takesTouch: (event: ReactTouchEvent): boolean => {
      if (event.touches.length !== 1) return false;
      const s = session.current;
      const card =
        s?.phase === "pressed" && s.type === "touch"
          ? s.card
          : liftable(event.target, {
              enabled: latest.current.enabled,
              session: s,
              lane: lane.current,
            });
      return card === event.currentTarget;
    },
  };
}
