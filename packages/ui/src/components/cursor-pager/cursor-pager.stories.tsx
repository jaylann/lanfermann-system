import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import { Link } from "@/components/link/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table/table";

import { CursorPager } from "./cursor-pager";

const meta = {
  title: "Components/CursorPager",
  component: CursorPager,
  args: { firstHref: "#berichte", nextHref: "#berichte-ab-c2f9" },
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 640, height: 100 },
      target: '[data-slot="cursor-pager-link"]',
    },
  },
} satisfies Meta<typeof CursorPager>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A later page of the list: back to the first and on to the next, two small keys with arrows. */
export const Default: Story = {};

/** The first page: only the way on. */
export const NextOnly: Story = {
  render: (args) => <CursorPager nextHref={args.nextHref} />,
};

/** The last page, where the provider gives no token for a next one: only the way back. */
export const FirstOnly: Story = {
  render: (args) => <CursorPager firstHref={args.firstHref} />,
};

/** Worded for what the list holds, where „Nächste Seite“ says too little. */
export const Worded: Story = {
  args: { firstLabel: "Zu den neuesten", nextLabel: "Ältere Berichte" },
};

const REPORTS = [
  { id: "c2f9", title: "Scanner liest den QR-Code am Einlass nicht", received: "3. Dezember" },
  { id: "c2f4", title: "Tickets erscheinen doppelt in der Wallet", received: "2. Dezember" },
  { id: "c2e8", title: "Absturz beim Öffnen der Gästeliste", received: "2. Dezember" },
] as const;

/** Under the list it pages, at the list's end. */
export const UnderList: Story = {
  args: { firstLabel: "Zu den neuesten", nextLabel: "Ältere Berichte" },
  parameters: { visual: { viewport: { width: 640, height: 280 } } },
  render: (args) => (
    <div className="flex flex-col gap-4">
      <Table aria-label="Berichte">
        <TableHeader>
          <TableRow>
            <TableHead className="w-full">Bericht</TableHead>
            <TableHead>Eingang</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {REPORTS.map((report) => (
            <TableRow key={report.id} interactive>
              <TableCell className="w-full max-w-0">
                <Link variant="row" href={`#bericht-${report.id}`} className="font-medium">
                  {report.title}
                </Link>
              </TableCell>
              <TableCell nowrap>{report.received}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <CursorPager {...args} />
    </div>
  ),
};

/**
 * As a test: one navigation, named by the table's word; Tab reaches the way back first, then
 * the way on, which is the list's next page to assistive tech too.
 */
export const Keyboard: Story = {
  play: async ({ canvas, userEvent }) => {
    const nav = canvas.getByRole("navigation", { name: "Seiten" });
    const [first, next] = within(nav).getAllByRole("link");
    await expect(first).toHaveAccessibleName("Erste Seite");
    await expect(first).toHaveAttribute("href", "#berichte");
    await expect(next).toHaveAccessibleName("Nächste Seite");
    await expect(next).toHaveAttribute("href", "#berichte-ab-c2f9");
    await expect(next).toHaveAttribute("rel", "next");

    await userEvent.tab();
    await expect(first).toHaveFocus();
    await userEvent.tab();
    await expect(next).toHaveFocus();
  },
};
