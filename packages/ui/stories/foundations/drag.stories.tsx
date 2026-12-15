import { PinIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { expect, waitFor } from "storybook/test";

import { Card } from "@/components/card/card";
import { Chip } from "@/components/chip/chip";
import { ChipGroup } from "@/components/chip/chip-group";
import { chipFace, chipShape } from "@/components/chip/chip-variants";
import { useGround, useGroundMode } from "@/components/ground/ground";
import { Icon } from "@/components/icon/icon";
import { cn } from "@/lib/cn";

const meta = {
  title: "Foundations/Drag",
  parameters: { layout: "padded", visual: { viewport: { width: 860, height: 420 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

type Item = { id: string; title: string; meta: string };

const ITEMS: Item[] = [
  { id: "huber", title: "Angebot Schreinerei Huber", meta: "Fällig am 18.12." },
  { id: "lanz", title: "Website Bäckerei Lanz", meta: "In Arbeit" },
  { id: "r114", title: "Rechnung 2026-114", meta: "Offen, 1.900 €" },
  { id: "brandl", title: "Kick-off Metzgerei Brandl", meta: "Mo., 10:00 Uhr" },
];

/** Pixels a mouse or a pen travels before a press carries the row: below that it is a click. */
const SLOP = 4;
/** A finger holds this long, within `HOLD_TOLERANCE`, to lift a row; before that it scrolls. */
const LONG_PRESS_MS = 300;
const HOLD_TOLERANCE = 8;

type Box = { x: number; y: number; width?: number; height?: number };

/**
 * Writes the place of a `drag-layer` or `drop-layer`: plain numbers of layout pixels, never
 * lengths, and no React render per move.
 */
function place(element: HTMLElement | null, { x, y, width, height }: Box) {
  if (!element) return;
  element.style.setProperty("--drag-x", String(x));
  element.style.setProperty("--drag-y", String(y));
  if (width !== undefined) element.style.setProperty("--drag-w", String(width));
  if (height !== undefined) element.style.setProperty("--drag-h", String(height));
}

const inside = (box: DOMRect, x: number, y: number) =>
  x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;

type Press = {
  id: string;
  pointerId: number;
  touch: boolean;
  /** The long press that lifts the row under a finger. */
  timer: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  /** Where in the row it was taken, so the copy stays under the same point of the hand. */
  grabX: number;
  grabY: number;
  carrying: boolean;
  /**
   * The drop target's box while it takes this row (none for a row pinned already): measured
   * when the row is lifted and again when the page scrolls or resizes, never on a move.
   */
  target: DOMRect | null;
  over: boolean;
};

/**
 * A list whose rows are pinned by dragging them onto „Angeheftet“, or by pressing them (the
 * keyboard's way, since a drag has none). The pattern an app copies: pointer events on the
 * source (a mouse or a pen after a few pixels, a finger after a long press, so the page still
 * scrolls under it), a `drag-layer` with the carried copy and a `drop-layer` round the target,
 * both in a portal on `body`, placed by `place()`.
 */
function PinList({ still }: { still?: string }) {
  const ground = useGround();
  const groundMode = useGroundMode();
  const [pinned, setPinned] = useState<string[]>(["lanz"]);
  const [carried, setCarried] = useState<string | null>(still ?? null);
  const [over, setOver] = useState(still !== undefined);
  const press = useRef<Press | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const outline = useRef<HTMLDivElement>(null);
  const pins = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  /** A press that carried its row (let go, or called off by Escape) does not also click it. */
  const carriedLast = useRef(false);

  const pin = (id: string) => setPinned((ids) => (ids.includes(id) ? ids : [...ids, id]));
  const unpin = (id: string) => setPinned((ids) => ids.filter((other) => other !== id));

  const end = () => {
    if (press.current) window.clearTimeout(press.current.timer);
    press.current = null;
    setCarried(null);
    setOver(false);
  };

  /** Shows or hides the outline when the hand comes onto the target or leaves it. */
  const hover = (current: Press) => {
    const box = current.target;
    const isOver = box !== null && inside(box, current.lastX, current.lastY);
    if (isOver === current.over) return;
    current.over = isOver;
    if (box && isOver) place(outline.current, box);
    setOver(isOver);
  };

  const lift = (current: Press) => {
    current.carrying = true;
    carriedLast.current = true;
    current.target = pinned.includes(current.id)
      ? null
      : (pins.current?.getBoundingClientRect() ?? null);
    // Written before the layer is shown, so its first frame already stands under the hand.
    place(layer.current, { x: current.lastX - current.grabX, y: current.lastY - current.grabY });
    setCarried(current.id);
    hover(current);
  };

  // A finger that holds a row blocks the page's scroll, and only then. Registered on the list's
  // own box before any touch, since a listener added once the finger is down comes too late.
  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const block = (event: TouchEvent) => {
      if (press.current?.carrying) event.preventDefault();
    };
    box.addEventListener("touchmove", block, { passive: false });
    return () => box.removeEventListener("touchmove", block);
  }, []);

  // While a row is carried: Escape lets go of it without pinning it (first, before anything on
  // the page that also listens for it, as a dialog would), so does a window that loses the focus
  // or a page that is hidden, where the release never arrives; and the target is measured again
  // when the page under it scrolls or the window changes.
  useEffect(() => {
    if (carried === null || still) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      end();
    };
    const onHidden = () => {
      if (document.hidden) end();
    };
    const measure = () => {
      const current = press.current;
      if (!current?.target) return;
      current.target = pins.current?.getBoundingClientRect() ?? null;
      if (current.over && current.target) place(outline.current, current.target);
      hover(current);
    };
    window.addEventListener("keydown", onKey, { capture: true });
    window.addEventListener("blur", end);
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("scroll", measure, { capture: true, passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
      window.removeEventListener("blur", end);
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("scroll", measure, { capture: true });
      window.removeEventListener("resize", measure);
    };
  }, [carried, still]);

  // A still picture of a drag: the copy over the middle of „Angeheftet“, which is outlined,
  // measured again whenever the area or the window changes.
  useLayoutEffect(() => {
    const area = pins.current;
    if (!still || !area) return;
    const stand = () => {
      const box = area.getBoundingClientRect();
      place(layer.current, { x: box.left + box.width / 2 - 40, y: box.top + box.height / 2 - 4 });
      place(outline.current, box);
    };
    stand();
    const observer = new ResizeObserver(stand);
    observer.observe(area);
    window.addEventListener("resize", stand);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", stand);
    };
  }, [still]);

  const onPointerDown = (id: string) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    carriedLast.current = false;
    if (event.button !== 0 || !event.isPrimary || still) return;
    const box = event.currentTarget.getBoundingClientRect();
    const touch = event.pointerType === "touch";
    const current: Press = {
      id,
      pointerId: event.pointerId,
      touch,
      timer: 0,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      grabX: event.clientX - box.left,
      grabY: event.clientY - box.top,
      carrying: false,
      target: null,
      over: false,
    };
    if (touch)
      current.timer = window.setTimeout(() => {
        if (press.current === current) lift(current);
      }, LONG_PRESS_MS);
    press.current = current;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = press.current;
    if (!current || current.pointerId !== event.pointerId) return;
    // A mouse or a pen whose release was lost (let go outside the window) moves with no button.
    if (!current.touch && event.buttons === 0) {
      end();
      return;
    }
    current.lastX = event.clientX;
    current.lastY = event.clientY;
    if (!current.carrying) {
      const travel = Math.hypot(current.lastX - current.startX, current.lastY - current.startY);
      // A finger that wanders before its long press scrolls the page instead.
      if (current.touch) {
        if (travel > HOLD_TOLERANCE) end();
      } else if (travel >= SLOP) lift(current);
      return;
    }
    place(layer.current, { x: current.lastX - current.grabX, y: current.lastY - current.grabY });
    hover(current);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = press.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (current.carrying && current.over) pin(current.id);
    end();
  };

  const onClick = (id: string) => (event: { detail: number }) => {
    // A key's click (`detail` 0) always counts; a pointer's only when it did not carry.
    if (event.detail !== 0 && carriedLast.current) return;
    if (pinned.includes(id)) unpin(id);
    else pin(id);
  };

  const carriedItem = ITEMS.find((item) => item.id === carried);

  return (
    <div className="grid w-full max-w-3xl gap-4 sm:grid-cols-[3fr_2fr]">
      <Card className="py-2">
        <h3 className="px-4 pt-2 pb-1 text-sm font-medium text-fg-muted">Offene Vorgänge</h3>
        <ul ref={list} className="flex flex-col">
          {ITEMS.map((item) => {
            const isPinned = pinned.includes(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  aria-pressed={isPinned}
                  onPointerDown={onPointerDown(item.id)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  // A cancelled pointer loses its capture too: one way out for both.
                  onLostPointerCapture={() => {
                    if (press.current) end();
                  }}
                  // A finger's long press lifts the row, not the system's menu.
                  onContextMenu={(event) => {
                    if (press.current?.touch) event.preventDefault();
                  }}
                  onClick={onClick(item.id)}
                  className={cn(
                    "flex min-h-11 w-full cursor-grab items-center gap-3 px-4 text-start text-control select-none [-webkit-touch-callout:none]",
                    "hover:bg-hover",
                    "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                  )}
                >
                  <span
                    className={cn(
                      "min-w-0 flex-1 truncate",
                      carried === item.id ? "text-fg-muted" : "text-fg",
                    )}
                  >
                    {item.title}
                  </span>
                  <span className="shrink-0 text-sm text-fg-muted">{item.meta}</span>
                  <Icon
                    icon={PinIcon}
                    size={16}
                    aria-hidden
                    className={cn("shrink-0", isPinned ? "text-accent" : "invisible")}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card ref={pins} data-testid="pins" className="gap-3 p-4">
        <h3 className="text-sm font-medium text-fg-muted">Angeheftet</h3>
        {pinned.length > 0 ? (
          <ChipGroup aria-label="Angeheftet">
            {ITEMS.filter((item) => pinned.includes(item.id)).map((item) => (
              <Chip key={item.id} icon={PinIcon} onRemove={() => unpin(item.id)}>
                {item.title}
              </Chip>
            ))}
          </ChipGroup>
        ) : null}
        <p className="text-sm text-fg-muted">Vorgänge hierher ziehen, um sie anzuheften.</p>
      </Card>

      {createPortal(
        <>
          <div
            ref={outline}
            aria-hidden
            hidden={!over}
            data-theme={ground}
            data-mode={groundMode}
            data-slot="drag-story-drop"
            className="drop-layer rounded-xl shadow-field-focus"
          />
          <div
            ref={layer}
            aria-hidden
            hidden={carriedItem === undefined}
            data-theme={ground}
            data-mode={groundMode}
            data-slot="drag-story-carry"
            className="drag-layer rounded-sm"
          >
            <span className={cn(chipShape, "flex", chipFace.plug, "shadow-overlay")}>
              {carriedItem?.title}
            </span>
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}

/**
 * A row is carried to „Angeheftet“: the copy follows the pointer in a `drag-layer`, and the
 * area it will land in is outlined by a `drop-layer`. Pressing a row pins it too.
 */
export const Default: Story = {
  render: () => <PinList />,
};

/** The middle of a drag, standing still: the copy over the outlined area. */
export const Dragging: Story = {
  render: () => <PinList still="huber" />,
};

const rect = (element: Element) => element.getBoundingClientRect();

/**
 * Carried with a real pointer (Playwright's mouse): the copy stands where the hand holds it on
 * every move, the outline appears over „Angeheftet“ only, and letting go there pins the row.
 * Escape lets go without pinning, and a row pinned already finds no target.
 */
export const Pointer: Story = {
  play: async ({ canvas, step }) => {
    // Storybook's own `userEvent` sends synthetic events; the pointer of Vitest's browser mode
    // moves Playwright's mouse, which is what pointer capture and `clientX` need. Outside a test
    // run (Storybook's own page) there is no such pointer.
    if (!("__vitest_browser__" in globalThis)) return;
    const { userEvent: mouse } = await import("vitest/browser");
    const row = canvas.getByRole("button", { name: /Angebot Schreinerei Huber/ });
    const pins = canvas.getByTestId("pins");
    const layer = () => document.querySelector<HTMLElement>('[data-slot="drag-story-carry"]');
    const outline = () => document.querySelector<HTMLElement>('[data-slot="drag-story-drop"]');
    const near = (actual: number, expected: number) =>
      expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1);

    await step("a press below the slop carries nothing", async () => {
      await mouse.pointer([
        { target: row, coords: { x: 24, y: 12 }, keys: "[MouseLeft>]" },
        { target: row, coords: { x: 26, y: 13 } },
      ]);
      await expect(layer()).not.toBeVisible();
    });

    await step("carried, the copy keeps the point it was taken at under the pointer", async () => {
      // Playwright moves only to a point the target itself takes: two rows further down.
      const below = canvas.getByRole("button", { name: /Rechnung 2026-114/ });
      await mouse.pointer({ target: below, coords: { x: 64, y: 30 } });
      const copy = layer();
      if (!copy) throw new Error("no drag layer");
      await waitFor(() => expect(copy).toBeVisible());
      const at = rect(below);
      await near(rect(copy).left, at.left + 64 - 24);
      await near(rect(copy).top, at.top + 30 - 12);
      await expect(getComputedStyle(copy).position).toBe("fixed");
      await expect(getComputedStyle(copy).pointerEvents).toBe("none");
      await expect(outline()).not.toBeVisible();
    });

    await step(
      "over „Angeheftet“ the outline stands on the area and the copy follows",
      async () => {
        await mouse.pointer({ target: pins, coords: { x: 40, y: 30 } });
        const box = rect(pins);
        const drop = outline();
        const copy = layer();
        if (!drop || !copy) throw new Error("no drop layer");
        await waitFor(() => expect(drop).toBeVisible());
        await near(rect(drop).left, box.left);
        await near(rect(drop).top, box.top);
        await near(rect(drop).width, box.width);
        await near(rect(drop).height, box.height);
        await near(rect(copy).left, box.left + 40 - 24);
        await near(rect(copy).top, box.top + 30 - 12);
      },
    );

    await step("let go there, the row is pinned and both layers are gone", async () => {
      await mouse.pointer({ keys: "[/MouseLeft]" });
      await waitFor(() => expect(layer()).not.toBeVisible());
      await expect(outline()).not.toBeVisible();
      await expect(row).toHaveAttribute("aria-pressed", "true");
      await expect(canvas.getByRole("list", { name: "Angeheftet" })).toHaveTextContent(
        "Angebot Schreinerei Huber",
      );
    });

    await step("Escape lets go of a carried row without pinning it", async () => {
      const other = canvas.getByRole("button", { name: /Rechnung 2026-114/ });
      await mouse.pointer([
        { target: other, coords: { x: 24, y: 12 }, keys: "[MouseLeft>]" },
        { target: pins, coords: { x: 40, y: 30 } },
      ]);
      await waitFor(() => expect(outline()).toBeVisible());
      await mouse.keyboard("{Escape}");
      await waitFor(() => expect(layer()).not.toBeVisible());
      await mouse.pointer({ keys: "[/MouseLeft]" });
      await expect(other).toHaveAttribute("aria-pressed", "false");
    });

    await step("a row pinned already is carried, but „Angeheftet“ does not light up", async () => {
      const pinnedRow = canvas.getByRole("button", { name: /^Website Bäckerei Lanz In Arbeit/ });
      await mouse.pointer([
        { target: pinnedRow, coords: { x: 24, y: 12 }, keys: "[MouseLeft>]" },
        { target: pins, coords: { x: 40, y: 30 } },
      ]);
      await waitFor(() => expect(layer()).toBeVisible());
      await expect(outline()).not.toBeVisible();
      await mouse.pointer({ keys: "[/MouseLeft]" });
      await expect(pinnedRow).toHaveAttribute("aria-pressed", "true");
    });
  },
  render: () => <PinList />,
};
