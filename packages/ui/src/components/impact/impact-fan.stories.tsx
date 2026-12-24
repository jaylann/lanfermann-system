import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/card/card";

import { ImpactFan } from "./impact-fan";
import { years } from "./story-data";
import { Reached } from "./story-reached";

const meta = {
  title: "Components/ImpactFan",
  component: ImpactFan,
  args: {
    ...years.year,
    label: "Einnahmen pro Tag",
    format: { style: "currency", currency: "EUR", maximumFractionDigits: 0 },
    timeZone: "UTC",
  },
  decorators: [
    (Story) => (
      <Card>
        <CardHeader>
          <CardTitle>Was die Einnahmen 2026 bewegt hat</CardTitle>
        </CardHeader>
        <CardContent>
          <Story />
        </CardContent>
      </Card>
    ),
  ],
  parameters: { layout: "padded", visual: { viewport: { width: 1240, height: 660 } } },
} satisfies Meta<typeof ImpactFan>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The place of an event in the list of its year, by its short name. */
const placeOf = (short: string) => years.year.events.findIndex((event) => event.short === short);
/** The end of its line. */
const rowOf = (short: string) => `[data-slot="impact-row"][data-event="${placeOf(short)}"]`;

/** Everything of a year from the same start: seven left the ground of chance. */
export const Default: Story = {
  parameters: {
    visual: {
      viewport: { width: 1240, height: 640 },
      target: `${rowOf("Regionalfernsehen")} [data-mark]`,
      motion: [
        { name: "read", hover: rowOf("Regionalfernsehen") },
        { name: "chance", click: '[data-slot="impact-count"]' },
      ],
    },
  },
};

/** Nine lines carry a name; the others that moved it share a place, and open there. */
export const Many: Story = { args: years.many };

/** What cost something falls out of the ground. */
export const Falls: Story = { args: years.falls };

/** Nothing left the ground of chance. */
export const Still: Story = {
  args: years.still,
  parameters: { visual: { viewport: { width: 1240, height: 420 } } },
};

/** One thing was done. */
export const One: Story = {
  args: years.one,
  parameters: { visual: { viewport: { width: 1240, height: 460 } } },
};

/** Nothing was done at all: there is no first day to count from. */
export const None: Story = {
  args: years.none,
  parameters: { visual: { viewport: { width: 1240, height: 200 } } },
};

/** What the last one brings is still growing. */
export const Incomplete: Story = { args: years.growing };

/** Figures hidden: what was more than what stays, and nothing of how much. */
export const Masked: Story = { args: { masked: true } };

/** For a page that keeps to one hue. */
export const Accent: Story = { args: { colors: "accent" } };

/** In a column beside another: the words are a list there. */
export const Column: Story = { parameters: { visual: { viewport: { width: 700, height: 1060 } } } };

export const Phone: Story = { parameters: { visual: { viewport: { width: 390, height: 1240 } } } };

export const PhoneMany: Story = {
  name: "Phone, many",
  args: years.many,
  parameters: { visual: { viewport: { width: 390, height: 2300 } } },
};

/** One pointed at: its line stands out, and its whole name is said where a short one stands. */
export const Read: Story = {
  decorators: [
    (Story) => (
      <Reached mark={`${rowOf("Drei neue Röstungen")} [data-mark]`}>
        <Story />
      </Reached>
    ),
  ],
};

/** One is open beside the figure: its mark is lit, and the others stay as they are. */
export const Active: Story = {
  args: { active: String(placeOf("Regionalfernsehen")) },
};

/** Presses the first count, as a reader does. */
const pressFirst = (box: HTMLDivElement | null) =>
  box?.querySelector<HTMLElement>('[data-slot="impact-count"]')?.click();

/** The others that moved it, open: each with its amount. */
export const Open: Story = {
  args: years.many,
  parameters: { visual: { viewport: { width: 1240, height: 900 } } },
  render: (args) => (
    <div ref={pressFirst}>
      <ImpactFan {...args} />
    </div>
  ),
};

// --- how it is read, as tests -------------------------------------------------------------------

const told = (element: Element | null) =>
  element?.textContent.replace(/[\u00a0\u202f]/g, " ") ?? "";
const opened = () =>
  waitFor(() => {
    const sheet = document.querySelector<HTMLElement>('[data-slot="popover-content"]');
    if (!sheet) throw new Error("nothing open");
    return sheet;
  });

/** Every name is a link of its own, and every count opens what it counts. */
export const Keyboard: Story = {
  args: { onEventClick: fn((_, click: { preventDefault: () => void }) => click.preventDefault()) },
  play: async ({ args, canvas, canvasElement, step }) => {
    const user = userEvent.setup();
    const shop = canvas.getByRole("link", { name: "Online-Shop eröffnet" });

    await step("The largest comes first, and is read with the focus", async () => {
      await user.tab();
      await expect(shop).toHaveFocus();
      const sheet = () => told(canvasElement.querySelector('[data-slot="chart-readout"]'));
      await waitFor(() => expect(sheet()).toBe("Online-Shop mit Versand am selben Tag eröffnet"));
      await user.keyboard("{Enter}");
      await expect(args.onEventClick).toHaveBeenCalledWith(
        expect.objectContaining({ href: "#shop" }),
        expect.anything(),
      );
    });

    await step("The count opens all of them, and gives the focus back", async () => {
      const count = canvas.getByRole("button", { name: "24 im Rahmen des Zufalls" });
      count.focus();
      await user.keyboard("{Enter}");
      const sheet = await opened();
      await expect(sheet.querySelectorAll("li")).toHaveLength(24);
      await expect(told(sheet)).toContain("Eiskaffee ohne Zucker: drei Rezepte");
      await user.keyboard("{Escape}");
      await waitFor(() => expect(count).toHaveFocus());
    });
  },
};

/** Those that share a line add up to it, and none of them is missing. */
export const Rest: Story = {
  args: years.many,
  play: async ({ canvas, step }) => {
    await step("The count of the others opens each of them with its amount", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /^\d+ weitere, bis/ }));
      const sheet = await opened();
      const amounts = [...sheet.querySelectorAll('[data-slot="impact-amount"]')];
      const count = Number(/^\d+/.exec(told(sheet))![0]);
      await expect(amounts).toHaveLength(count);
      await expect(told(sheet)).toContain("Rechnungen kommen jetzt als PDF mit der Bestätigung");
    });
  },
};
