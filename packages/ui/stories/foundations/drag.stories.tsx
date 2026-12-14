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
import { useGround } from "@/components/ground/ground";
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

/** Pixels a press has to travel before it carries the row: below that it is a click. */
const SLOP = 4;

type Box = { x: number; y: number; width?: number; height?: number };

/**
 * Writes the place of a `drag-layer` or `drop-layer`: plain numbers of layout pixels, never
 * lengths, and no React render per move.
 */
function place(element: HTMLElement | null, { x, y, width, height }: Box) {
  if (!element) return;
  element.style.setProperty("--drag-x", x.toFixed(2));
  element.style.setProperty("--drag-y", y.toFixed(2));
  if (width !== undefined) element.style.setProperty("--drag-w", width.toFixed(2));
  if (height !== undefined) element.style.setProperty("--drag-h", height.toFixed(2));
}

const inside = (box: DOMRect, x: number, y: number) =>
  x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;

type Press = {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  /** Where in the row it was taken, so the copy stays under the same point of the hand. */
  grabX: number;
  grabY: number;
  carrying: boolean;
  over: boolean;
};

type Still = { id: string };

/**
 * A list whose rows are pinned by dragging them onto „Angeheftet“, or by pressing them (the
 * keyboard's way, since a drag has none). The pattern an app copies: pointer events on the
 * source, a `drag-layer` with the carried copy and a `drop-layer` round the target, both in a
 * portal on `body`, placed by `place()` on every move.
 */
function PinList({ still }: { still?: Still }) {
  const ground = useGround();
  const [pinned, setPinned] = useState<string[]>(["lanz"]);
  const [carried, setCarried] = useState<string | null>(still?.id ?? null);
  const [over, setOver] = useState(still !== undefined);
  const press = useRef<Press | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const outline = useRef<HTMLDivElement>(null);
  const pins = useRef<HTMLDivElement>(null);
  /** A press that carried its row (let go, or called off by Escape) does not also click it. */
  const carriedLast = useRef(false);

  const pin = (id: string) => setPinned((ids) => (ids.includes(id) ? ids : [...ids, id]));
  const unpin = (id: string) => setPinned((ids) => ids.filter((other) => other !== id));

  const end = () => {
    press.current = null;
    setCarried(null);
    setOver(false);
  };

  // Escape lets go of a carried row without pinning it.
  useEffect(() => {
    if (carried === null || still) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") end();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [carried, still]);

  // A still picture of a drag: the copy over the middle of „Angeheftet“, which is outlined. A
  // real drag measures on every move; this one again whenever the area or the window changes.
  useLayoutEffect(() => {
    const area = pins.current;
    if (!still || !area) return;
    const stand = () => {
      const box = area.getBoundingClientRect();
      place(layer.current, { x: box.left + box.width / 2 - 40, y: box.top + box.height / 2 - 4 });
      place(outline.current, { x: box.left, y: box.top, width: box.width, height: box.height });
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
    press.current = {
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      grabX: event.clientX - box.left,
      grabY: event.clientY - box.top,
      carrying: false,
      over: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = press.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const { clientX: x, clientY: y } = event;
    if (!current.carrying) {
      if (Math.hypot(x - current.startX, y - current.startY) < SLOP) return;
      current.carrying = true;
      carriedLast.current = true;
      setCarried(current.id);
    }
    // Written before the layer is shown, so its first frame already stands under the hand.
    place(layer.current, { x: x - current.grabX, y: y - current.grabY });
    const box = pins.current?.getBoundingClientRect();
    const isOver = box !== undefined && inside(box, x, y);
    if (box && isOver)
      place(outline.current, { x: box.left, y: box.top, width: box.width, height: box.height });
    if (isOver !== current.over) {
      current.over = isOver;
      setOver(isOver);
    }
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
        <ul className="flex flex-col">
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
                  onPointerCancel={end}
                  onLostPointerCapture={() => {
                    if (press.current) end();
                  }}
                  onClick={onClick(item.id)}
                  className={cn(
                    "flex min-h-11 w-full cursor-grab touch-none items-center gap-3 px-4 text-start text-control select-none",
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
            data-slot="drag-story-drop"
            className="drop-layer rounded-xl shadow-field-focus"
          />
          <div
            ref={layer}
            aria-hidden
            hidden={carriedItem === undefined}
            data-theme={ground}
            data-slot="drag-story-carry"
            className="drag-layer"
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
  render: () => <PinList still={{ id: "huber" }} />,
};

const rect = (element: Element) => element.getBoundingClientRect();

/**
 * Carried with a real pointer (Playwright's mouse): the copy stands where the hand holds it on
 * every move, the outline appears over „Angeheftet“ only, and letting go there pins the row.
 * Escape lets go without pinning.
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
  },
  render: () => <PinList />,
};
