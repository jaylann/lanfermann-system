import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useRef } from "react";
import { expect } from "storybook/test";

import { Card, CardBar, CardFooter } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { Loaded } from "@/components/skeleton/loaded";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  type TableProps,
  TableRow,
} from "./table";

const meta = {
  title: "Components/TableRing",
  component: Table,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 520, height: 300 } },
  },
} satisfies Meta;

export default meta;
// The table requires a name, which each story gives in its own markup: no shared `args`.
type Story = StoryObj;

const ORDERS = [
  { kunde: "Schreinerei Mustermann", stand: "in Arbeit", betrag: "2.780 €" },
  { kunde: "Bäckerei Kornprobst", stand: "geliefert", betrag: "4.280 €" },
  { kunde: "Elektro Wagner", stand: "offen", betrag: "3.120 €" },
];

type OrdersProps = Omit<TableProps, "aria-label" | "aria-labelledby" | "children"> & {
  name: string;
  /** Wider than its box, so it scrolls. */
  wide?: boolean;
};

function Orders({ name, wide = false, ...props }: OrdersProps) {
  return (
    <Table aria-label={name} className={wide ? "min-w-[40rem]" : undefined} {...props}>
      <TableHeader>
        <TableRow>
          <TableHead className="w-full">Kunde</TableHead>
          <TableHead>Stand</TableHead>
          <TableHead numeric>Betrag</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ORDERS.map((order, index) => (
          <TableRow key={order.kunde} selected={index === ORDERS.length - 1}>
            <TableCell className="font-medium text-fg">{order.kunde}</TableCell>
            <TableCell label="Stand">{order.stand}</TableCell>
            <TableCell label="Betrag" numeric>
              {order.betrag}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Bar({ children }: { children: ReactNode }) {
  return (
    <CardBar>
      <Heading level={2} size="label">
        {children}
      </Heading>
    </CardBar>
  );
}

/** The table's box focused as the keyboard focuses it, for the still. */
function Focused({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current
      ?.querySelector<HTMLElement>('[data-slot="table-scroll"]')
      ?.focus({ focusVisible: true, preventScroll: true });
  }, []);
  return <div ref={ref}>{children}</div>;
}

/**
 * The keyboard's focus on a table under a `CardBar`: one whole ring inside the card's edge, over
 * the band of the column names and the wash of a chosen row, round where the card is.
 */
export const UnderABar: Story = {
  render: () => (
    <Focused>
      <Card>
        <Bar>Aufträge</Bar>
        <Orders name="Aufträge" density="pane" />
      </Card>
    </Focused>
  ),
};

/** Alone in its card the ring is round at all four corners, and stands whole over the fade. */
export const AloneInTheCard: Story = {
  parameters: { visual: { viewport: { width: 390, height: 230 } } },
  render: () => (
    <Focused>
      <Card>
        <Orders name="Aufträge" wide />
      </Card>
    </Focused>
  ),
};

/**
 * Stacked on a phone, in a card: every line of a row stands on the card's 20px, clear of the ring.
 */
export const Stacked: Story = {
  parameters: { visual: { viewport: { width: 390, height: 540 } } },
  render: () => (
    <Focused>
      <Card>
        <Orders name="Aufträge" content="text" stack />
      </Card>
    </Focused>
  ),
};

const CASES: Record<string, ReactNode> = {
  "bar-regular": (
    <Card>
      <Bar>Aufträge, normal</Bar>
      <Orders name="Aufträge, normal" />
    </Card>
  ),
  "bar-pane": (
    <Card>
      <Bar>Aufträge, eng</Bar>
      <Orders name="Aufträge, eng" density="pane" />
    </Card>
  ),
  "alone-text": (
    <Card>
      <Orders name="Aufträge als Text" content="text" />
    </Card>
  ),
  "alone-wide": (
    <Card>
      <Orders name="Aufträge, breit" wide />
    </Card>
  ),
  "alone-stack": (
    <Card>
      <Orders name="Aufträge, gestapelt" content="text" stack />
    </Card>
  ),
  "before-a-foot": (
    <Card>
      <Orders name="Aufträge mit Fuß" wide />
      <CardFooter>Stand heute</CardFooter>
    </Card>
  ),
  "in-loaded": (
    <Card>
      <Bar>Aufträge, geladen</Bar>
      <Loaded ready skeleton={null}>
        <Orders name="Aufträge, geladen" density="pane" />
      </Loaded>
    </Card>
  ),
  "no-card": <Orders name="Aufträge ohne Karte" />,
};

/**
 * As a test: in a card the ring is drawn over all the table holds, on the whole of its box and
 * inside its edge; outside a card, where nothing covers it, around the box.
 */
export const Keyboard: Story = {
  parameters: { visual: { viewport: { width: 520, height: 1800 } } },
  render: () => (
    <div className="flex max-w-lg flex-col gap-8">
      {Object.entries(CASES).map(([name, shown]) => (
        <div key={name} data-case={name}>
          {shown}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    for (const name of Object.keys(CASES)) {
      const at = `[data-case="${name}"]`;
      const box = canvasElement.querySelector<HTMLElement>(`${at} [data-slot="table-container"]`)!;
      const scroll = box.querySelector<HTMLElement>('[data-slot="table-scroll"]')!;
      await step(name, async () => {
        await expect(getComputedStyle(box, "::after").outlineStyle).toBe("none");
        await userEvent.tab();
        await expect(scroll).toHaveFocus();
        const own = getComputedStyle(box);
        if (name === "no-card") {
          await expect(own.outlineStyle).toBe("solid");
          await expect(own.outlineOffset).toBe("2px");
          await expect(getComputedStyle(box, "::after").outlineStyle).toBe("none");
          return;
        }
        const ring = getComputedStyle(box, "::after");
        await expect(own.outlineStyle).toBe("none");
        await expect(ring.outlineStyle).toBe("solid");
        await expect(ring.outlineWidth).toBe("2px");
        await expect(ring.outlineOffset).toBe("-2px");
        await expect(ring.pointerEvents).toBe("none");
        // A caller's cell with a z-index of its own cannot come to lie over the ring.
        await expect(getComputedStyle(scroll).isolation).toBe("isolate");
        await expect(ring.borderRadius).toBe(own.borderRadius);
        await expect(parseFloat(ring.width)).toBeCloseTo(box.getBoundingClientRect().width, 0);
        await expect(parseFloat(ring.height)).toBeCloseTo(box.getBoundingClientRect().height, 0);
      });
    }
  },
};
