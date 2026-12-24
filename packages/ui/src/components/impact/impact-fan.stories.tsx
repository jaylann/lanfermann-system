import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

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
        { name: "chance", click: '[data-slot="impact-row"] [data-slot="impact-count"]' },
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

/** The signs hidden as well: no amount says which way it went, and the sum only that it is one. */
export const MaskedWhole: Story = {
  name: "Masked, signs too",
  args: { masked: true, maskSign: true },
};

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

/** Presses the first count beside the drawing, as a reader does. */
const pressFirst = (box: HTMLDivElement | null) =>
  box?.querySelector<HTMLElement>('[data-slot="impact-row"] [data-slot="impact-count"]')?.click();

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

const plotOf = (root: HTMLElement) => root.querySelector<HTMLElement>('[data-slot="impact-plot"]')!;
const sheetOf = (root: HTMLElement) =>
  told(
    [...root.querySelectorAll('[data-shown] [data-slot="chart-readout"]')].find((own) =>
      own.checkVisibility(),
    ) ?? null,
  );
const noted = () =>
  fn((_: unknown, click: { preventDefault: () => void }) => click.preventDefault());

/** The arrows go from row to row, Enter follows the link, and every count opens what it counts. */
export const Keyboard: Story = {
  args: { onEventClick: noted() },
  play: async ({ args, canvas, canvasElement, step }) => {
    const user = userEvent.setup();
    const said = () => told(canvasElement.querySelector('[aria-live="polite"]'));

    await step("The drawing is one stop, and its counts are the next", async () => {
      await user.tab();
      await expect(plotOf(canvasElement)).toHaveFocus();
      await user.tab();
      await expect(canvas.getByRole("button", { name: "24 im Rahmen des Zufalls" })).toHaveFocus();
      await user.tab({ shift: true });
    });

    await step("The arrows read one after the other, from the top", async () => {
      await user.keyboard("{ArrowDown}");
      await expect(said()).toBe(
        "Online-Shop mit Versand am selben Tag eröffnet, 3. bis 16. Feb.: +2.016 €",
      );
      await user.keyboard("{ArrowDown}");
      await expect(said()).toMatch(/^Regionalfernsehen.+ €$/);
      await user.keyboard("{ArrowUp}");
      await waitFor(() =>
        expect(sheetOf(canvasElement)).toBe("Online-Shop mit Versand am selben Tag eröffnet"),
      );
      await user.keyboard("{End}");
      await expect(said()).toMatch(/^Versand erst ab 45 € .+: −381 €$/);
      await user.keyboard("{Home}{ArrowUp}");
      await expect(said()).toContain("Online-Shop");
    });

    await step("Enter opens what it leads to, once", async () => {
      await user.keyboard("{Enter}");
      await expect(args.onEventClick).toHaveBeenCalledTimes(1);
      await expect(args.onEventClick).toHaveBeenLastCalledWith(
        expect.objectContaining({ href: "#shop" }),
        expect.anything(),
      );
    });

    await step("The pointer comes first, and gives back what the keys had led to", async () => {
      const other = canvasElement.querySelector(rowOf("Regionalfernsehen"))!;
      await user.hover(other);
      await waitFor(() => expect(sheetOf(canvasElement)).toContain("Regionalfernsehen"));
      await user.unhover(other);
      await user.hover(document.body);
      await waitFor(() => expect(sheetOf(canvasElement)).toContain("Online-Shop"));
      await user.keyboard("{Escape}");
      await waitFor(() => expect(sheetOf(canvasElement)).toBe(""));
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

/** On a phone a finger reads a chip with its first press, and follows its link with the second. */
export const Touch: Story = {
  args: { onEventClick: noted() },
  parameters: { visual: { viewport: { width: 390, height: 1240 } } },
  render: (args) => (
    // A page of a phone: a finger's targets are larger than the chips.
    <div data-pointer="coarse" style={{ width: 358 }}>
      <ImpactFan {...args} />
    </div>
  ),
  play: async ({ args, canvasElement, step }) => {
    const plot = plotOf(canvasElement);
    const targets = [...plot.querySelectorAll<HTMLElement>("[data-mark]")].filter((own) =>
      own.checkVisibility(),
    );
    const send = (target: Element, type: string, how: PointerEventInit) =>
      target.dispatchEvent(
        new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: "touch", ...how }),
      );
    /** What a finger on this spot meets, as the browser finds it. */
    const press = async (chip: Element, down = 0.5) => {
      chip.scrollIntoView({ block: "center" });
      const { left, top, width, height } = chip.getBoundingClientRect();
      const how = { clientX: left + width / 2, clientY: top + height * down };
      const target = document.elementFromPoint(how.clientX, how.clientY)!;
      send(target, "pointerdown", how);
      await new Promise(requestAnimationFrame);
      send(target, "pointerup", how);
      send(target, "pointerout", { ...how, relatedTarget: document.body });
      (target as HTMLElement).click();
      await new Promise(requestAnimationFrame);
    };
    const [first, second] = targets as [HTMLElement, HTMLElement];

    await step("Every spot of a chip is its own, however near the next one stands", async () => {
      for (const target of targets) {
        target.scrollIntoView({ block: "center" });
        const { left, top, width, height } = target.getBoundingClientRect();
        for (const down of [0.1, 0.5, 0.9])
          await expect(
            target.contains(document.elementFromPoint(left + width / 2, top + height * down)),
          ).toBe(true);
      }
    });

    await step("The first press says what it was, and it stays", async () => {
      await press(first, 0.9);
      await waitFor(() => expect(sheetOf(canvasElement)).toMatch(/Online-Shop mit Versand.+€$/));
      await expect(args.onEventClick).not.toHaveBeenCalled();
      await press(second);
      await waitFor(() => expect(sheetOf(canvasElement)).toMatch(/Regionalfernsehen.+€$/));
      await expect(args.onEventClick).not.toHaveBeenCalled();
    });

    await step("The second one follows it", async () => {
      await press(second);
      await expect(args.onEventClick).toHaveBeenCalledTimes(1);
      await expect(args.onEventClick).toHaveBeenLastCalledWith(
        expect.objectContaining({ href: "#fernsehen" }),
        expect.anything(),
      );
    });

    await step("A press beside the drawing lets go", async () => {
      send(document.body, "pointerdown", {});
      await waitFor(() => expect(sheetOf(canvasElement)).toBe(""));
    });

    await step(
      "What a count opened gives the focus to the drawing, not to a mark in it",
      async () => {
        await press(plot.querySelector('[data-slot="impact-count"]')!);
        await opened();
        await userEvent.keyboard("{Escape}");
        await waitFor(() => expect(plot).toHaveFocus());
      },
    );
  },
};

/** Its list grows at the front: the focus stays where it was, in the drawing and in the list. */
export const Changing: Story = {
  render: function Changing(args) {
    const [events, setEvents] = useState(args.events);
    const more = () => {
      setEvents([{ at: "2026-01-05", result: "unknown", label: "Neues Schild" }, ...events]);
    };
    return (
      <>
        <button type="button" onClick={more}>
          Neues Schild eintragen
        </button>
        <ImpactFan {...args} events={events} />
        <div style={{ width: 358 }}>
          <ImpactFan {...args} events={events} label="Einnahmen pro Tag, schmal" />
        </div>
      </>
    );
  },
  play: async ({ canvas }) => {
    for (const name of ["Einnahmen pro Tag", "Einnahmen pro Tag, schmal"]) {
      const link = within(canvas.getByRole("figure", { name })).getByRole("link", {
        name: /Online-Shop/,
      });
      link.focus();
      canvas.getByRole("button", { name: "Neues Schild eintragen" }).click();
      await new Promise(requestAnimationFrame);
      await expect(link).toBeInTheDocument();
      await expect(link).toHaveFocus();
    }
  },
};

/** Names no page has room for: two lines in the drawing, and all of them where they are read. */
export const LongNames: Story = {
  name: "Long names",
  args: {
    events: years.year.events.map((event) => ({
      ...event,
      short: undefined,
      label:
        event.short === "Regionalfernsehen"
          ? "Kaffeeröstereibesichtigungsterminvereinbarung".repeat(2)
          : event.label &&
            `${event.label}, und was die Kundinnen und Kunden im Laden und im Netz danach davon erzählt haben`,
    })),
  },
  render: (args) => (
    // As narrow as a figure with words is.
    <div style={{ width: 800 }}>
      <ImpactFan {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const rows = [...canvasElement.querySelectorAll<HTMLElement>('[data-slot="impact-row"]')].map(
      (row) => row.getBoundingClientRect(),
    );
    const { right } = canvasElement
      .querySelector('[data-slot="impact-fan"]')!
      .getBoundingClientRect();
    for (const [at, row] of rows.entries()) {
      if (at > 0) await expect(row.top).toBeGreaterThanOrEqual(rows[at - 1]!.bottom + 3);
      await expect(row.right).toBeLessThanOrEqual(right + 0.5);
    }
    for (const name of canvasElement.querySelectorAll('[data-slot="impact-row"] .line-clamp-2')) {
      // Nothing of it is clipped: it is as long as its two lines, with its day.
      await expect(name.scrollHeight).toBeLessThanOrEqual(name.clientHeight + 1);
      await expect(name.clientHeight).toBeLessThanOrEqual(37);
      await expect(name.lastElementChild).toHaveTextContent(/^\d+\. \p{L}+\.?$/u);
    }
    // Pointed at, the whole name is said beside the rows and within the figure.
    const { left } = canvasElement
      .querySelector('[data-slot="impact-fan"]')!
      .getBoundingClientRect();
    for (const row of canvasElement.querySelectorAll('[data-slot="impact-row"][data-event]')) {
      await userEvent.hover(row);
      const sheet = [...row.querySelectorAll('[data-slot="chart-readout"]')][0];
      if (!sheet) continue;
      await expect(sheet.getBoundingClientRect().left).toBeGreaterThanOrEqual(left - 0.5);
      await expect(sheet.scrollWidth).toBeLessThanOrEqual(sheet.clientWidth);
    }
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
