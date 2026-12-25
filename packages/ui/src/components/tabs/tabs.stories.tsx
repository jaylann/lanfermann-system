import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

import { Badge } from "@/components/badge/badge";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { Text } from "@/components/text/text";

import { Tab, Tabs, TabsList, TabsPanel, TabsPanels } from "./tabs";

const meta = {
  title: "Components/Tabs",
  component: Tabs,
  parameters: { visual: { viewport: { width: 560, height: 200 } } },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * One highlight glides to the current tab and its mark closes from ring to disc. Arrow keys move
 * between tabs.
 */
export const Default: Story = {
  parameters: {
    visual: {
      target: '[data-slot="tab"]:nth-of-type(2)',
      motion: [{ name: "switch", click: '[data-slot="tab"]:nth-of-type(3)', frames: 8 }],
    },
  },
  render: () => (
    <Tabs defaultValue="konto" className="w-[480px]">
      <TabsList>
        <Tab value="konto">Konto</Tab>
        <Tab value="team">Team</Tab>
        <Tab value="abrechnung">Abrechnung</Tab>
        <Tab value="sicherheit" disabled>
          Sicherheit
        </Tab>
      </TabsList>
      <TabsPanel value="konto" className="text-fg-body">
        Name, E-Mail-Adresse und Sprache Ihres Kontos.
      </TabsPanel>
      <TabsPanel value="team" className="text-fg-body">
        Wer in Ihrem Betrieb Angebote sehen und senden darf.
      </TabsPanel>
      <TabsPanel value="abrechnung" className="text-fg-body">
        Tarif, Zahlungsart und Rechnungen.
      </TabsPanel>
    </Tabs>
  ),
};

const clients = ["Claude Desktop", "Claude Code", "Cursor", "VS Code", "claude.ai"] as const;

/**
 * More tabs than a phone is wide: the row stays one row and scrolls inside itself. Its edges fade
 * where more tabs wait, and the current tab is brought into view, here the fourth.
 */
export const Overflowing: Story = {
  parameters: { visual: { viewport: { width: 390, height: 160 } } },
  render: () => (
    <Tabs defaultValue="VS Code" className="w-[350px]">
      <TabsList>
        {clients.map((client) => (
          <Tab key={client} value={client}>
            {client}
          </Tab>
        ))}
      </TabsList>
    </Tabs>
  ),
};

const drawers = [
  ["Eingang", 1284],
  ["Angebote", 96],
  ["Aufträge", 412],
  ["Rechnungen", 2057],
] as const;

/**
 * Each label with its figure, which rolls when it changes, in a place narrower than the row: the
 * row scrolls, and every figure keeps its whole width.
 */
export const OverflowingFigures: Story = {
  name: "Overflowing with figures",
  parameters: { visual: { viewport: { width: 390, height: 160 } } },
  render: () => (
    <Tabs defaultValue="Eingang" className="w-[350px]">
      <TabsList>
        {drawers.map(([name, count]) => (
          <Tab key={name} value={name}>
            {name}
            <RollingNumber value={count} className="font-normal text-fg-muted" />
          </Tab>
        ))}
      </TabsList>
    </Tabs>
  ),
};

/** No figure in such a row gives way: each is as wide as it stands anywhere else. */
export const FiguresKeepTheirWidth: Story = {
  name: "Figures keep their width",
  render: () => (
    <div className="grid gap-4">
      <div className="w-[200px]">
        <Tabs defaultValue="Eingang">
          <TabsList>
            {drawers.map(([name, count]) => (
              <Tab key={name} value={name}>
                {name}
                <RollingNumber value={count} />
              </Tab>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <p className="flex gap-4 text-control font-medium">
        {drawers.map(([name, count]) => (
          <RollingNumber key={name} value={count} />
        ))}
      </p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const widthsIn = (selector: string) =>
      [...canvasElement.querySelectorAll(`${selector} [data-slot="rolling-number"]`)].map(
        (figure) => Math.round(figure.getBoundingClientRect().width),
      );
    // The columns stand in the place of the plain text once the script runs.
    await waitFor(() =>
      expect(
        canvasElement.querySelectorAll('[data-slot="rolling-number"][data-live]'),
      ).toHaveLength(8),
    );
    const row = canvasElement.querySelector<HTMLElement>('[data-slot="tabs-list"]')!;
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
    await expect(widthsIn("p").every((width) => width > 10)).toBe(true);
    await expect(widthsIn('[data-slot="tab"]')).toEqual(widthsIn("p"));
  },
};

/** Whether `element` stands wholly inside the visible part of `list`. */
function inView(list: HTMLElement, element: HTMLElement) {
  const box = list.getBoundingClientRect();
  const own = element.getBoundingClientRect();
  return own.left >= box.left - 1 && own.right <= box.right + 1;
}

/**
 * The keyboard path of a row wider than its place, as a test: the arrow keys reach a tab that
 * is out of view and bring it into view, Enter chooses it and the highlight stands under it, and
 * the arrows wrap around to the first tab, which comes back into view.
 */
export const OverflowingKeyboard: Story = {
  render: () => (
    <Tabs defaultValue="Claude Desktop" className="w-[350px]">
      <TabsList>
        {clients.map((client) => (
          <Tab key={client} value={client}>
            {client}
          </Tab>
        ))}
      </TabsList>
    </Tabs>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const list = canvas.getByRole("tablist");
    const tab = (name: string) => canvas.getByRole("tab", { name });

    await step("the last tab waits out of view", async () => {
      await expect(inView(list, tab("claude.ai"))).toBe(false);
    });

    await step("the arrows walk to it, and it comes into view", async () => {
      await userEvent.tab();
      await expect(tab("Claude Desktop")).toHaveFocus();
      await userEvent.keyboard("{ArrowRight}".repeat(clients.length - 1));
      await expect(tab("claude.ai")).toHaveFocus();
      await waitFor(() => expect(inView(list, tab("claude.ai"))).toBe(true));
    });

    await step("Enter chooses it, and the highlight stands under it", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(tab("claude.ai")).toHaveAttribute("aria-selected", "true");
      const highlight = list.querySelector<HTMLElement>('[data-slot="tabs-indicator"]')!;
      await waitFor(
        () =>
          expect(
            Math.abs(
              highlight.getBoundingClientRect().left -
                tab("claude.ai").getBoundingClientRect().left,
            ),
          ).toBeLessThan(1),
        { timeout: 2000 },
      );
    });

    await step("the arrows wrap around to the first tab, which comes back into view", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await expect(tab("Claude Desktop")).toHaveFocus();
      await waitFor(() => expect(inView(list, tab("Claude Desktop"))).toBe(true));
    });
  },
};

/** The sections of a review's inspector, a column too narrow for all four in one row. */
function Inspector({ overflow }: { overflow: "scroll" | "wrap" }) {
  return (
    <Tabs defaultValue="aenderungen">
      <TabsList aria-label="Abschnitte" overflow={overflow}>
        <Tab value="kommentare">
          Kommentare
          <Badge>3</Badge>
        </Tab>
        <Tab value="pruefungen">
          Prüfungen
          <Badge tone="warning">2</Badge>
        </Tab>
        <Tab value="aenderungen">Änderungen</Tab>
        <Tab value="details">Details</Tab>
      </TabsList>
    </Tabs>
  );
}

/**
 * Two ways for a row wider than its column, side by side at 320px: it scrolls sideways and fades
 * where more tabs wait (the default), or with `overflow="wrap"` it breaks onto a second row, every
 * tab in sight, and the highlight travels down as well as across.
 */
export const Overflow: Story = {
  parameters: {
    visual: {
      viewport: { width: 760, height: 200 },
      target: '[data-choice="wrap"] [data-slot="tab"]:nth-of-type(1)',
      motion: [
        {
          name: "wrap-up",
          click: '[data-choice="wrap"] [data-slot="tab"]:nth-of-type(1)',
          frames: 8,
        },
      ],
    },
  },
  render: () => (
    <div className="grid grid-cols-[320px_320px] gap-12">
      <div data-choice="scroll" className="flex flex-col gap-3">
        <Text size="sm" tone="muted">
          Scrollt seitlich
        </Text>
        <Inspector overflow="scroll" />
      </div>
      <div data-choice="wrap" className="flex flex-col gap-3">
        <Text size="sm" tone="muted">
          Bricht um
        </Text>
        <Inspector overflow="wrap" />
      </div>
    </div>
  ),
};

/**
 * As a test: wrapped, the highlight stands under the current tab on a lower row, and follows it
 * when the column widens and the tabs come back into one row.
 */
export const WrapKeepsHighlight: Story = {
  render: () => (
    <div data-column="" className="w-[320px]">
      <Inspector overflow="wrap" />
    </div>
  ),
  play: async ({ canvas, canvasElement, step }) => {
    const list = canvas.getByRole("tablist");
    const highlight = list.querySelector<HTMLElement>('[data-slot="tabs-indicator"]')!;
    const first = canvas.getByRole("tab", { name: /^Kommentare/ });
    const current = canvas.getByRole("tab", { name: "Änderungen" });
    const under = async (tab: HTMLElement) => {
      const drawn = highlight.getBoundingClientRect();
      const own = tab.getBoundingClientRect();
      await expect(Math.abs(drawn.left - own.left)).toBeLessThan(1);
      await expect(Math.abs(drawn.top - own.top)).toBeLessThan(1);
    };

    await step("the list does not scroll: the current tab stands on a lower row", async () => {
      await expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
      await expect(current.getBoundingClientRect().top).toBeGreaterThan(
        first.getBoundingClientRect().top,
      );
      await waitFor(() => under(current), { timeout: 2000 });
    });

    await step("widened to one row, the highlight follows the tab", async () => {
      canvasElement.querySelector<HTMLElement>("[data-column]")!.style.width = "640px";
      await waitFor(
        () => expect(current.getBoundingClientRect().top).toBe(first.getBoundingClientRect().top),
        { timeout: 2000 },
      );
      await waitFor(() => under(current), { timeout: 2000 });
    });
  },
};

/**
 * Panels of different heights, stacked: each stays rendered, the ones not shown are invisible
 * and inert, and the place is as tall as the tallest, so what stands below never moves.
 */
export const Stacked: Story = {
  parameters: { visual: { viewport: { width: 560, height: 260 } } },
  render: () => (
    <div className="flex w-[480px] flex-col gap-4">
      <Tabs defaultValue="kurz">
        <TabsList>
          <Tab value="kurz">Kurz</Tab>
          <Tab value="lang">Lang</Tab>
        </TabsList>
        <TabsPanels>
          <TabsPanel value="kurz" className="text-fg-body">
            Eine Zeile.
          </TabsPanel>
          <TabsPanel value="lang" className="text-fg-body">
            Drei Zeilen: Name, E-Mail-Adresse und Sprache Ihres Kontos, dazu wer in Ihrem Betrieb
            Angebote sehen und senden darf, und zuletzt Tarif, Zahlungsart und Rechnungen.
          </TabsPanel>
        </TabsPanels>
      </Tabs>
      <p className="border-t border-hairline pt-3 text-sm text-fg-muted">Das steht still.</p>
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const below = canvas.getByText("Das steht still.");
    const top = () => below.getBoundingClientRect().top;
    const before = top();

    await step("Switching to the longer panel moves nothing below", async () => {
      await userEvent.click(canvas.getByRole("tab", { name: "Lang" }));
      await waitFor(() =>
        expect(canvas.getByRole("tab", { name: "Lang" })).toHaveAttribute("aria-selected", "true"),
      );
      await expect(top()).toBe(before);
    });

    await step("The panel not shown stays in place but out of reach", async () => {
      await expect(canvas.getByText("Eine Zeile.")).toHaveAttribute("inert");
    });
  },
};

/**
 * The keyboard path, as a test: the list is one Tab stop, the arrows move between tabs without
 * switching (a disabled tab can be reached, so it can be read), Enter switches, and the next Tab
 * lands in the panel.
 */
export const Keyboard: Story = {
  render: Default.render,
  play: async ({ canvas, userEvent, step }) => {
    const tab = (name: string) => canvas.getByRole("tab", { name });

    await step("Tab enters the list on the current tab", async () => {
      await userEvent.tab();
      await expect(tab("Konto")).toHaveFocus();
    });

    await step("ArrowRight moves the focus and leaves the panel alone", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await expect(tab("Team")).toHaveFocus();
      await expect(tab("Konto")).toHaveAttribute("aria-selected", "true");
      await expect(canvas.getByRole("tabpanel")).toHaveTextContent("Name, E-Mail-Adresse");
    });

    await step("Enter switches to the focused tab", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(tab("Team")).toHaveAttribute("aria-selected", "true");
      // The panels change places a moment after the tab does.
      await waitFor(() =>
        expect(canvas.getByRole("tabpanel")).toHaveTextContent("Wer in Ihrem Betrieb"),
      );
    });

    await step("End reaches the disabled tab, which does not open", async () => {
      await userEvent.keyboard("{End}");
      await expect(tab("Sicherheit")).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await expect(tab("Team")).toHaveAttribute("aria-selected", "true");
    });

    await step("Home goes back to the first tab, the arrows wrap around", async () => {
      await userEvent.keyboard("{Home}");
      await expect(tab("Konto")).toHaveFocus();
      await userEvent.keyboard("{ArrowLeft}");
      await expect(tab("Sicherheit")).toHaveFocus();
    });

    await step("Tab leaves the list for the panel", async () => {
      await userEvent.tab();
      await waitFor(() => expect(canvas.getByRole("tabpanel")).toHaveFocus());
    });
  },
};
