import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect, waitFor } from "storybook/test";

import { BarList } from "@/components/bar-list/bar-list";
import { Card, CardBar, CardContent } from "@/components/card/card";
import { Heading } from "@/components/heading/heading";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { Stat, StatChange, StatGroup, StatLabel, StatValue } from "@/components/stat/stat";
import { Switch } from "@/components/switch/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table/table";
import { revenueDays } from "@/components/time-series-chart/story-data";
import { TimeSeriesChart } from "@/components/time-series-chart/time-series-chart";

import { MaskProvider } from "./mask-context";
import { Masked } from "./masked";

// No doc comment here: Storybook would write it into the meta as a second `parameters`.
const meta = {
  title: "Components/Masked",
  component: Masked,
  parameters: { layout: "padded", visual: { viewport: { width: 860, height: 260 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const euro = { style: "currency", currency: "EUR" } as const;
const change = { style: "percent", maximumFractionDigits: 0, signDisplay: "exceptZero" } as const;

/** The figures of a dashboard: amounts, a count, and a name written as text. */
function Figures() {
  return (
    <StatGroup className="w-full">
      <Stat>
        <StatLabel>Umsatz im November</StatLabel>
        <StatValue>
          <RollingNumber value={12480} format={euro} />
        </StatValue>
        <StatChange trend="up" tone="positive" context="gegenüber dem Vormonat">
          <RollingNumber value={0.12} format={change} maskLength={2} />
        </StatChange>
      </Stat>
      <Stat>
        <StatLabel>Offene Rechnungen</StatLabel>
        <StatValue>
          <RollingNumber value={3120.5} format={euro} />
        </StatValue>
        <StatChange trend="down" tone="positive" context="gegenüber dem Vormonat">
          <RollingNumber value={-0.08} format={change} maskLength={2} />
        </StatChange>
      </Stat>
      <Stat>
        <StatLabel>Angebote</StatLabel>
        <StatValue>
          <RollingNumber value={23} />
        </StatValue>
        <StatChange trend="flat" context="wie in der Vorwoche">
          <RollingNumber value={0} format={{ signDisplay: "always" }} maskLength={2} />
        </StatChange>
      </Stat>
      <Stat>
        <StatLabel>Größter Kunde</StatLabel>
        <StatValue>
          <Masked>Elektro Wagner</Masked>
        </StatValue>
      </Stat>
    </StatGroup>
  );
}

/** A card whose switch masks everything in it, as a product's privacy mode would the page. */
function Private({
  title,
  start,
  className = "max-w-3xl",
  children,
}: {
  title: string;
  start: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [masked, setMasked] = useState(start);
  return (
    <Card className={`w-full ${className}`}>
      <CardBar>
        <Heading level={2} size="label">
          {title}
        </Heading>
        <label className="ms-auto flex items-center gap-2 text-sm text-fg-muted">
          Beträge ausblenden
          <Switch checked={masked} onCheckedChange={setMasked} />
        </label>
      </CardBar>
      <MaskProvider masked={masked}>{children}</MaskProvider>
    </Card>
  );
}

function Dashboard({ start }: { start: boolean }) {
  return (
    <Private title="Diesen Monat" start={start}>
      <Figures />
    </Private>
  );
}

/**
 * A privacy mode: one switch masks every figure below a `MaskProvider`. Each digit's column turns on into
 * made-up letters from the left, always the same number of them, and the currency sign stays; what is no
 * number (`Masked`) gives way to the same glyphs.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "mask", click: '[data-slot="switch"]', frames: 10 },
        {
          name: "turned",
          click: '[data-slot="switch"]',
          then: { click: '[data-slot="switch"]', at: 160 },
        },
      ],
    },
  },
  render: () => <Dashboard start={false} />,
};

/** Masked from the start: the page never held the values, and showing them rolls them in. */
export const Hidden: Story = {
  parameters: {
    visual: { motion: [{ name: "reveal", click: '[data-slot="switch"]', frames: 10 }] },
  },
  render: () => <Dashboard start />,
};

/** At the sizes figures are written in, from a table's cell to a headline figure. */
export const Sizes: Story = {
  parameters: { visual: { viewport: { width: 860, height: 300 } } },
  render: () => (
    <div className="grid grid-cols-[auto_auto] items-baseline gap-x-10 gap-y-3 text-fg tabular-nums">
      {(["text-sm", "text-control", "text-xl", "text-3xl"] as const).map((size) => (
        <div key={size} className={`col-span-2 grid grid-cols-subgrid items-baseline ${size}`}>
          <RollingNumber value={12480} format={euro} />
          <RollingNumber value={12480} format={euro} masked />
        </div>
      ))}
    </div>
  ),
};

const INVOICES = [
  { id: "2026-0421", customer: "Schreinerei Mustermann", amount: 2780 },
  { id: "2026-0418", customer: "Bäckerei Kornprobst", amount: 4280 },
  { id: "2026-0412", customer: "Friseursalon Haarscharf", amount: 1950.5 },
  { id: "2026-0409", customer: "Elektro Wagner", amount: 12120 },
];

function Invoices({ start }: { start: boolean }) {
  return (
    <Private title="Rechnungen" start={start} className="max-w-2xl">
      <Table aria-label="Rechnungen">
        <TableHeader>
          <TableRow>
            <TableHead>Nummer</TableHead>
            <TableHead>Kunde</TableHead>
            <TableHead numeric>Betrag</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {INVOICES.map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell>{invoice.id}</TableCell>
              <TableCell className="font-medium text-fg">
                <Masked>{invoice.customer}</Masked>
              </TableCell>
              <TableCell numeric>
                <RollingNumber value={invoice.amount} format={euro} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Private>
  );
}

/**
 * In a table: every amount is six glyphs at the column's right edge, whatever its
 * size, and the customers' names are masked as text.
 */
export const InATable: Story = {
  name: "In a table",
  parameters: {
    visual: {
      viewport: { width: 760, height: 360 },
      motion: [{ name: "mask", click: '[data-slot="switch"]', frames: 10 }],
    },
  },
  render: () => <Invoices start={false} />,
};

/** The table masked. */
export const InATableHidden: Story = {
  name: "In a table, hidden",
  parameters: { visual: { viewport: { width: 760, height: 360 }, motion: [] } },
  render: () => <Invoices start />,
};

const revenue = revenueDays();
const whole = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
const CUSTOMERS = [
  { name: "Elektro Wagner", value: 12120 },
  { name: "Bäckerei Kornprobst", value: 4280 },
  { name: "Schreinerei Mustermann", value: 2780 },
  { name: "Friseursalon Haarscharf", value: 1950 },
];

function Charts({ start }: { start: boolean }) {
  return (
    <Private title="Umsatz" start={start} className="max-w-4xl">
      <CardContent className="grid gap-8 md:grid-cols-[3fr_2fr]">
        <TimeSeriesChart
          label="Umsatz pro Tag"
          variant="area"
          tone="accent"
          height={200}
          data={revenue}
          x="tag"
          series={[{ key: "umsatz", label: "Umsatz" }]}
          format={whole}
        />
        <BarList aria-label="Umsatz nach Kunde" data={CUSTOMERS} format={whole} />
      </CardContent>
    </Private>
  );
}

/**
 * Charts under the same switch: the numbers of the value axis, the readout and a list's
 * amounts turn into glyphs, and the line and the bars stay. The shape still says how the figure
 * moved; nothing says how large it is.
 */
export const Chart: Story = {
  parameters: {
    visual: {
      viewport: { width: 980, height: 400 },
      motion: [{ name: "mask", click: '[data-slot="switch"]', frames: 10 }],
    },
  },
  render: () => <Charts start={false} />,
};

/** The charts masked, with the readout on a day: its value is glyphs too. */
export const ChartHidden: Story = {
  name: "Chart, hidden",
  parameters: {
    visual: {
      viewport: { width: 980, height: 400 },
      target: '[data-slot="time-series-chart-plot"]',
      motion: [],
    },
  },
  render: () => <Charts start />,
};

/**
 * As a test: masked, the value is nowhere on the page and assistive tech hears that it is
 * hidden; shown again, the figure rolls to the right value, and a figure of another size
 * masks to the same width.
 */
export const Contract: Story = {
  render: () => <Dashboard start />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const figures = () =>
      [...canvasElement.querySelectorAll<HTMLElement>('[data-slot="stat-value"]')].map(
        (value) => value.firstElementChild as HTMLElement,
      );
    const widths = () =>
      figures().map((figure) => Math.round(figure.getBoundingClientRect().width));

    await step("Masked from the start, no figure is on the page", async () => {
      const html = canvasElement.querySelector('[data-slot="stat-group"]')!.innerHTML;
      await expect(html).not.toMatch(/12\.480|3\.120|Wagner|--roll/);
      await expect(figures()[0]!.querySelector(".sr-only")).toHaveTextContent("Ausgeblendet");
      await expect(canvasElement.querySelectorAll("[data-leaving]")).toHaveLength(0);
    });

    await step("An amount of five places and one of four are equally wide", async () => {
      const [revenue, open] = widths();
      await expect(revenue).toBe(open);
    });

    await step("Shown, each figure rolls to its value and is read out", async () => {
      await userEvent.click(canvas.getByRole("switch"));
      await waitFor(() =>
        expect(figures()[0]!.querySelector(".sr-only")).toHaveTextContent(/^12\.480,00\s€$/),
      );
      await waitFor(() =>
        expect(
          [...figures()[0]!.querySelectorAll<HTMLElement>('[data-slot="rolling-number-column"]')]
            .map((column) => Number(column.style.getPropertyValue("--roll")) % 10)
            .join(""),
        ).toBe("1248000"),
      );
      await waitFor(() => expect(canvas.getByText("Elektro Wagner")).toBeVisible());
    });

    await step("Masked again, the value leaves the page once the glyphs stand", async () => {
      await userEvent.click(canvas.getByRole("switch"));
      await expect(figures()[0]!.querySelector(".sr-only")).toHaveTextContent("Ausgeblendet");
      await waitFor(
        () =>
          expect(canvasElement.querySelector('[data-slot="stat-group"]')!.innerHTML).not.toMatch(
            /--roll|Wagner/,
          ),
        { timeout: 3000 },
      );
      const [revenue, open] = widths();
      await expect(revenue).toBe(open);
    });
  },
};
