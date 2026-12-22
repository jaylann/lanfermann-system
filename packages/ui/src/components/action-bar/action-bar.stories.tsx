import { Delete02Icon, Download01Icon, SentIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useState } from "react";
import { expect, fn, waitFor } from "storybook/test";

import { Card } from "@/components/card/card";
import { Checkbox } from "@/components/checkbox/checkbox";
import { Icon } from "@/components/icon/icon";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table/table";
import { toast, Toaster } from "@/components/toast/toast";

import { ActionBar, ActionBarButton, type ActionBarProps } from "./action-bar";

const meta = {
  title: "Components/ActionBar",
  component: ActionBar,
  parameters: {
    layout: "fullscreen",
    visual: {
      viewport: { width: 760, height: 400 },
      clip: "viewport",
      target: '[data-slot="action-bar-button"]',
    },
  },
} satisfies Meta;

export default meta;
// The bar is driven by the selection each story keeps: no shared `args`.
type Story = StoryObj;

const QUOTES = [
  { id: "2026-0421", customer: "Schreinerei Mustermann", amount: 2780 },
  { id: "2026-0418", customer: "Bäckerei Kornprobst", amount: 4280 },
  { id: "2026-0412", customer: "Friseursalon Haarscharf", amount: 1950 },
  { id: "2026-0397", customer: "Elektro Wagner", amount: 3120 },
  { id: "2026-0391", customer: "Gärtnerei Weiß", amount: 860 },
] as const;

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

type SelectionProps = {
  /** The rows that are ticked when the story opens. */
  start?: readonly string[];
  /** A narrow window: the table leaves out a column (the actions turn to symbols by themselves). */
  narrow?: boolean;
  /** What the bar is cut from: the dark sheet (the default) or the light one. */
  ground?: ActionBarProps["ground"];
  /** Handlers of the caller's own on the bar, which listens for the same events itself. */
  listeners?: Pick<ActionBarProps, "onFocus" | "onKeyDown">;
};

/**
 * A list of quotes whose rows can be ticked. The table needs nothing of its own for this: a
 * `Checkbox` per row, one in the head that stands for all of them, and the selection in state.
 */
function Selection({ start = [], narrow = false, ground, listeners }: SelectionProps) {
  const [selected, setSelected] = useState<readonly string[]>(start);
  const all = selected.length === QUOTES.length;
  const toggle = (id: string) =>
    setSelected((now) => (now.includes(id) ? now.filter((each) => each !== id) : [...now, id]));

  return (
    // The bar stands at the foot of this box, as it stands at the foot of the window in an app.
    <div className="relative h-dvh overflow-hidden p-6">
      <Card>
        <Table aria-label="Angebote">
          <TableHeader>
            <TableRow>
              <TableHead className="w-0">
                <Checkbox
                  aria-label="Alle Angebote auswählen"
                  checked={all}
                  indeterminate={selected.length > 0 && !all}
                  onCheckedChange={(checked) => setSelected(checked ? QUOTES.map((q) => q.id) : [])}
                />
              </TableHead>
              <TableHead>Kunde</TableHead>
              {!narrow && <TableHead>Nummer</TableHead>}
              <TableHead numeric>Betrag</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {QUOTES.map((quote) => (
              <TableRow key={quote.id} selected={selected.includes(quote.id)}>
                <TableCell className="w-0">
                  <Checkbox
                    aria-label={`Angebot für ${quote.customer} auswählen`}
                    checked={selected.includes(quote.id)}
                    onCheckedChange={() => toggle(quote.id)}
                  />
                </TableCell>
                <TableCell className="font-medium text-fg">{quote.customer}</TableCell>
                {!narrow && <TableCell className="font-mono text-sm">{quote.id}</TableCell>}
                <TableCell numeric>{euro.format(quote.amount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <ActionBar
        position="absolute"
        ground={ground}
        open={selected.length > 0}
        count={selected.length}
        onClear={() => setSelected([])}
        {...listeners}
      >
        <ActionBarButton icon={SentIcon} label="Senden" />
        <ActionBarButton icon={Download01Icon} label="Als PDF herunterladen" />
        <ActionBarButton icon={Delete02Icon} label="Löschen" />
      </ActionBar>
    </div>
  );
}

const third = 'tbody tr:nth-child(3) [data-slot="checkbox"]';

/**
 * Two rows are ticked: the bar stands at the foot and counts them. Tick a third and the count
 * rolls to it; the cross takes the selection back, and the bar leaves.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "count", click: third, frames: 6 },
        { name: "leave", click: '[data-slot="action-bar-clear"]', frames: 6 },
      ],
    },
  },
  render: () => <Selection start={["2026-0421", "2026-0418"]} />,
};

/**
 * `ground="paper"`: the bar as a light sheet. It is the one to take over a dark section of a
 * light page, where the dark sheet would be dark on dark; look at it on the Ink ground. In dark
 * mode it is the same as the default: both grounds are a sheet of the page there.
 */
export const Light: Story = {
  render: () => <Selection start={["2026-0421", "2026-0418"]} ground="paper" />,
};

/** Nothing is ticked yet: the bar is not there. It rises with the first row that is ticked. */
export const Rising: Story = {
  parameters: {
    visual: {
      target: third,
      motion: [{ name: "rise", click: third, frames: 8 }],
    },
  },
  render: () => <Selection />,
};

/** Ten and more: the count gains a place, and the words beside it keep still. */
export const Many: Story = {
  render: () => (
    <div className="relative h-dvh overflow-hidden p-6">
      <ActionBar position="absolute" open count={128} onClear={() => {}}>
        <ActionBarButton>
          <Icon icon={Download01Icon} size={14} />
          Als PDF herunterladen
        </ActionBarButton>
        <ActionBarButton disabled>
          <Icon icon={Delete02Icon} size={14} />
          Löschen
        </ActionBarButton>
      </ActionBar>
    </div>
  ),
  parameters: { visual: { viewport: { width: 760, height: 140 } } },
};

/**
 * On a phone: 8px off the edges, above the home indicator, and the actions as symbols alone,
 * each named by its words and showing them in a tooltip.
 */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 520 } } },
  render: () => <Selection start={["2026-0421", "2026-0418", "2026-0412"]} narrow />,
};

/**
 * The keys on a phone, as a test (it runs at a phone's width): each shows its symbol alone, is
 * named by its words, and shows them in a tooltip when pointed at.
 */
export const PhoneKeys: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  render: () => <Selection start={["2026-0421"]} narrow />,
  play: async ({ canvas, userEvent, step }) => {
    const send = canvas.getByRole("button", { name: "Senden" });

    await step("a key shows its symbol alone and is named by its words", async () => {
      await expect(send).toHaveTextContent(/^$/);
      await expect(send).toHaveAttribute("aria-label", "Senden");
    });

    await step("pointed at, it shows its words in a tooltip", async () => {
      await userEvent.hover(send);
      await waitFor(() =>
        expect(document.querySelector('[data-slot="tooltip-content"]')).toHaveTextContent("Senden"),
      );
      await userEvent.unhover(send);
    });

    await step("the arrows still move between the keys", async () => {
      send.focus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(canvas.getByRole("button", { name: "Als PDF herunterladen" })).toHaveFocus();
    });
  },
};

/** The key a press at a point lands on, or `null`. */
const keyAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest("button") ?? null;

/**
 * On a touch screen (forced here with `data-pointer="coarse"`) the keys, 26px and 2px apart,
 * take a finger's 44px. A press anywhere on a key's face is that key's, up to its right edge:
 * the targets lie under the faces, so the key after it, „Löschen“ after the PDF, never takes
 * it. Between the keys and around the bar the targets still answer.
 */
export const TouchKeys: Story = {
  render: () => (
    <div data-pointer="coarse" className="relative h-dvh overflow-hidden p-6">
      <ActionBar position="absolute" open count={2} onClear={() => {}}>
        <ActionBarButton iconOnly aria-label="Senden">
          <Icon icon={SentIcon} size={16} />
        </ActionBarButton>
        <ActionBarButton iconOnly aria-label="Als PDF herunterladen">
          <Icon icon={Download01Icon} size={16} />
        </ActionBarButton>
        <ActionBarButton iconOnly aria-label="Löschen">
          <Icon icon={Delete02Icon} size={16} />
        </ActionBarButton>
      </ActionBar>
    </div>
  ),
  play: async ({ canvas, step }) => {
    const names = ["Senden", "Als PDF herunterladen", "Löschen", "Auswahl aufheben"];
    const keys = names.map((name) => canvas.getByRole("button", { name }));
    const [send, pdf, remove, clear] = keys;
    if (!send || !pdf || !remove || !clear) throw new Error("The bar shows no keys.");
    // Seen once it stands: the middle of a key is its own.
    await waitFor(() => {
      const box = send.getBoundingClientRect();
      return expect(keyAt(box.left + box.width / 2, box.top + box.height / 2)).toBe(send);
    });

    await step(
      "The last key's target reaches past the row, which fits and fades nothing",
      async () => {
        const row = remove.closest<HTMLElement>('[data-slot="action-bar-actions"]')!;
        await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth + 1);
        await waitFor(() => expect(row).not.toHaveAttribute("data-overflow"));
      },
    );

    await step("A press anywhere on a key's face is that key's", async () => {
      const misses: string[] = [];
      for (const key of keys) {
        const face = key.getBoundingClientRect();
        const middle = face.top + face.height / 2;
        // Inside the rounded corners, from edge to edge; and half a pixel inside the right
        // edge, where the cross's target, 8px off, reaches 1px into „Löschen“.
        const points: [number, number][] = [[face.right - 0.5, middle]];
        for (const x of [face.left + 3, face.left + face.width / 2, face.right - 3]) {
          for (const y of [face.top + 3, middle, face.bottom - 3]) points.push([x, y]);
        }
        for (const [x, y] of points) {
          const hit = keyAt(x, y);
          if (hit !== key) {
            const name = key.getAttribute("aria-label");
            const took = hit?.getAttribute("aria-label");
            misses.push(`${name} at ${x - face.left}, ${y - face.top}: ${took}`);
          }
        }
      }
      await expect(misses).toEqual([]);
    });

    await step("Between the keys and beside them, the targets still answer", async () => {
      const first = send.getBoundingClientRect();
      const last = remove.getBoundingClientRect();
      const y = first.top + first.height / 2;
      // In the 2px gap: the key after it.
      await expect(keyAt(first.right + 1, y)).toBe(pdf);
      // 3px before the first key, inside the 4px the actions' box keeps around them.
      await expect(keyAt(first.left - 3, y)).toBe(send);
      // Between „Löschen“ and the cross, beyond the actions' box: the cross.
      await expect(keyAt(last.right + 6, y)).toBe(clear);
    });

    await step("The targets reach above the bar's keys", async () => {
      // The actions' box clips 4px around its keys (their focus outline is whole), so the
      // middle key's target reaches 3px up and no further; the cross stands outside that box
      // and its target reaches its full 9px, 2px past the bar's edge.
      const middle = pdf.getBoundingClientRect();
      await expect(keyAt(middle.left + middle.width / 2, middle.top - 3)).toBe(pdf);
      const cross = clear.getBoundingClientRect();
      // The bar stands at the window's foot: the point is inside the window.
      await expect(cross.top - 8).toBeGreaterThan(0);
      await expect(keyAt(cross.left + cross.width / 2, cross.top - 8)).toBe(clear);
    });
  },
};

/** A toast that tells of the last thing done, there from the start and until it is dismissed. */
function Told({ children }: { children: ReactNode }) {
  useEffect(() => {
    toast({
      id: "told",
      title: "Angebot gelöscht.",
      description: "Elektro Wagner, 2026-0397",
      timeout: 0,
      action: { label: "Rückgängig", onClick: () => undefined },
    });
    return () => toast.dismiss();
  }, []);
  return (
    <>
      {children}
      <Toaster />
    </>
  );
}

/**
 * A toast shows while rows are ticked: it stands above the bar, 12px clear of it, and never on
 * the bar's last action. Tick the first row and both rise together.
 */
export const WithToast: Story = {
  parameters: {
    visual: {
      target: third,
      motion: [{ name: "lift", click: third, frames: 8 }],
    },
  },
  render: () => (
    <Told>
      <Selection />
    </Told>
  ),
};

/** The same with rows already ticked: the toast above the bar. */
export const ToastAbove: Story = {
  render: () => (
    <Told>
      <Selection start={["2026-0421", "2026-0418"]} />
    </Told>
  ),
};

/**
 * In a wide window the bar ends before the toasts' column: the toast stays in its corner, beside
 * the bar, since nothing is in its way.
 */
export const ToastBeside: Story = {
  parameters: { visual: { viewport: { width: 1440, height: 400 } } },
  render: () => (
    <Told>
      <Selection start={["2026-0421", "2026-0418"]} />
    </Told>
  ),
};

/**
 * As a test: the toasts' stack rises when the bar comes under it and comes back down when the
 * bar leaves; the bar says how much room it takes on the page's root, and takes that back.
 */
export const LiftsToasts: Story = {
  render: () => (
    <Told>
      <Selection />
    </Told>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const root = document.documentElement;
    const stack = () => document.querySelector<HTMLElement>('[data-slot="toast-viewport"]')!;
    const lifted = () => new DOMMatrixReadOnly(getComputedStyle(stack()).transform).m42;
    const translate = () => getComputedStyle(stack()).translate;
    const box = canvas.getByRole("checkbox", { name: "Angebot für Elektro Wagner auswählen" });

    await step("without a bar the stack stands in its corner", async () => {
      await waitFor(() => expect(stack()).toBeInTheDocument());
      await expect(root.style.getPropertyValue("--toaster-lift")).toBe("");
      await expect(lifted()).toBe(0);
    });

    await step("the bar comes: the stack stands 12px above it", async () => {
      await userEvent.click(box);
      const bar = await canvas.findByRole("toolbar", { name: "Auswahl" });
      await waitFor(() => expect(root.style.getPropertyValue("--toaster-lift")).not.toBe(""));
      await waitFor(
        async () => {
          const gap = bar.getBoundingClientRect().top - stack().getBoundingClientRect().bottom;
          await expect(Math.round(gap)).toBe(12);
        },
        { timeout: 2000 },
      );
      await expect(translate()).not.toBe("none");
    });

    await step("the bar leaves: the stack comes back down", async () => {
      await userEvent.click(box);
      await waitFor(() => expect(root.style.getPropertyValue("--toaster-lift")).toBe(""));
    });
  },
};

/** What the page of the test below hears from the bar: it listens for its keys and its focus too. */
const heard = { onFocus: fn(), onKeyDown: fn() };

/**
 * The keyboard path, as a test: ticking a row brings the bar without taking the focus, Tab
 * reaches it as one stop, the arrow keys move between its actions, and Escape takes the
 * selection back and returns the focus to where it came from. The page listens for the bar's
 * keys and focus itself, and the bar still does all of this.
 */
export const Keyboard: Story = {
  render: () => <Selection listeners={heard} />,
  play: async ({ canvas, userEvent, step }) => {
    heard.onFocus.mockClear();
    heard.onKeyDown.mockClear();
    const row = (customer: string) =>
      canvas.getByRole("checkbox", { name: `Angebot für ${customer} auswählen` });
    const last = row("Gärtnerei Weiß");

    await step("without a selection there is no bar to reach", async () => {
      await expect(canvas.queryByRole("toolbar")).not.toBeInTheDocument();
    });

    await step("ticking a row brings the bar, and the focus stays on the row", async () => {
      last.focus();
      await userEvent.keyboard(" ");
      await expect(last).toBeChecked();
      const bar = await canvas.findByRole("toolbar", { name: "Auswahl" });
      await expect(bar).toHaveTextContent("ausgewählt");
      await expect(last).toHaveFocus();
    });

    await step("the head's box says that only some are ticked, and ticks them all", async () => {
      const head = canvas.getByRole("checkbox", { name: "Alle Angebote auswählen" });
      await expect(head).toHaveAttribute("aria-checked", "mixed");
      await userEvent.click(head);
      await expect(row("Elektro Wagner")).toBeChecked();
      await expect(canvas.getByRole("toolbar")).toHaveTextContent("5");
    });

    await step("Tab reaches the bar as one stop, and the arrows move inside it", async () => {
      last.focus();
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Senden" })).toHaveFocus();
      await expect(heard.onFocus).toHaveBeenCalled();
      await userEvent.keyboard("{ArrowRight}");
      await expect(canvas.getByRole("button", { name: "Als PDF herunterladen" })).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(canvas.getByRole("button", { name: "Löschen" })).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(canvas.getByRole("button", { name: "Auswahl aufheben" })).toHaveFocus();
    });

    await step("Escape takes the selection back, and the focus returns to the row", async () => {
      await userEvent.keyboard("{Escape}");
      await expect(heard.onKeyDown).toHaveBeenCalledWith(
        expect.objectContaining({ key: "Escape" }),
      );
      await expect(last).not.toBeChecked();
      await expect(row("Schreinerei Mustermann")).not.toBeChecked();
      await expect(last).toHaveFocus();
      await waitFor(() => expect(canvas.queryByRole("toolbar")).not.toBeInTheDocument());
    });
  },
};
