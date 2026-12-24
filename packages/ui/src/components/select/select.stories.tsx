import {
  AudioWave01Icon,
  Bread01Icon,
  Coins01Icon,
  DollarCircleIcon,
  EuroIcon,
  FlashIcon,
  Hammer01Icon,
  Image01Icon,
  SausageIcon,
  ScissorIcon,
  WorkflowSquare03Icon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, waitFor, within } from "storybook/test";

import { Field, FieldDescription, FieldLabel } from "@/components/field/field";
import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { IconTile, IconTileImage } from "@/components/icon-tile/icon-tile";
import { STORY_PROVIDERS, StoryLogo, type StoryProvider } from "@/components/icon-tile/story-marks";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/tooltip/tooltip";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  type SelectOption,
  type SelectOptionGroup,
  SelectSeparator,
  SelectTrigger,
} from "./select";

const meta = {
  title: "Components/Select",
  component: Select,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 380, height: 360 }, clip: "viewport" },
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

const TRADES = [
  { value: "schreinerei", label: "Schreinerei" },
  { value: "baeckerei", label: "Bäckerei" },
  { value: "metzgerei", label: "Metzgerei" },
  { value: "friseur", label: "Friseursalon" },
  { value: "elektro", label: "Elektrobetrieb" },
];

function TradeSelect(props: { defaultOpen?: boolean; defaultValue?: string | null }) {
  return (
    <Field className="w-64">
      <FieldLabel nativeLabel={false} render={<div />}>
        Gewerk
      </FieldLabel>
      <Select items={TRADES} modal={false} {...props}>
        <SelectTrigger placeholder="Bitte wählen" className="w-full" />
        <SelectContent>
          {TRADES.map((trade) => (
            <SelectItem key={trade.value} value={trade.value}>
              {trade.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription>Danach richten sich die Vorlagen.</FieldDescription>
    </Field>
  );
}

/** Nothing chosen yet: the placeholder stands in italics, like in an input. */
export const Default: Story = {
  parameters: {
    visual: {
      viewport: { width: 380, height: 150 },
      motion: [{ name: "open", click: '[data-slot="select-trigger"]', frames: 8 }],
    },
  },
  render: () => <TradeSelect />,
};

/**
 * Open: the labels start where the row starts, and the chosen option carries the disc at the
 * right end. Where options have a detail at the right, the chosen one stands on the tint instead
 * (`Groups`, `WithDetails`).
 */
export const Open: Story = { render: () => <TradeSelect defaultOpen defaultValue="baeckerei" /> };

const TRADES_WITH_ICONS = [
  { value: "schreinerei", label: "Schreinerei", icon: Hammer01Icon },
  { value: "baeckerei", label: "Bäckerei", icon: Bread01Icon },
  { value: "metzgerei", label: "Metzgerei", icon: SausageIcon },
  { value: "friseur", label: "Friseursalon", icon: ScissorIcon },
  { value: "elektro", label: "Elektrobetrieb", icon: FlashIcon },
];

/**
 * Options may carry an icon: put it into `items` and it shows in the list and, for the chosen
 * option, in the trigger. Every option has one, or none does.
 */
export const WithIcons: Story = {
  render: () => (
    <Select items={TRADES_WITH_ICONS} defaultValue="baeckerei" defaultOpen modal={false}>
      <SelectTrigger aria-label="Gewerk" className="w-64" />
      <SelectContent>
        {TRADES_WITH_ICONS.map((trade) => (
          <SelectItem key={trade.value} value={trade.value}>
            {trade.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
};

/** The same closed: empty with its placeholder, and in each size. */
export const WithIconsClosed: Story = {
  parameters: { visual: { viewport: { width: 380, height: 260 }, clip: undefined } },
  render: () => (
    <div className="flex flex-col items-start gap-4">
      <Select items={TRADES_WITH_ICONS}>
        <SelectTrigger aria-label="Gewerk" placeholder="Bitte wählen" className="w-64" />
        <SelectContent>
          {TRADES_WITH_ICONS.map((trade) => (
            <SelectItem key={trade.value} value={trade.value}>
              {trade.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {(["sm", "md", "lg"] as const).map((size) => (
        <Select key={size} items={TRADES_WITH_ICONS} defaultValue="schreinerei">
          <SelectTrigger size={size} aria-label="Gewerk" />
          <SelectContent>
            {TRADES_WITH_ICONS.map((trade) => (
              <SelectItem key={trade.value} value={trade.value}>
                {trade.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
    </div>
  ),
};

/** A search engine's logo, in its own colours (drawn here as a stand-in), at 14px. */
function EngineLogo({ engine }: { engine: "google" | "bing" }) {
  return engine === "google" ? (
    <svg viewBox="0 0 14 14" width={14} height={14} data-engine="google">
      <path d="M7 0a7 7 0 0 1 6.06 3.5L7 7z" fill="#ea4335" />
      <path d="M13.06 3.5A7 7 0 0 1 7 14V7z" fill="#4285f4" />
      <path d="M7 14A7 7 0 0 1 .94 10.5L7 7z" fill="#34a853" />
      <path d="M.94 10.5A7 7 0 0 1 7 0v7z" fill="#fbbc05" />
      <circle cx="7" cy="7" r="3" fill="#fff" />
    </svg>
  ) : (
    <svg viewBox="0 0 14 14" width={14} height={14} data-engine="bing">
      <path d="M2 0l3.5 1.2v9l4.6-2.6-2.2-1L6.6 3.4 12 5.3v3.1L5.5 14 2 12z" fill="#0c8484" />
    </svg>
  );
}

/** „Alle“ carries both engines' logos, each engine its own: one more picture than the rest. */
const ENGINES: ReadonlyArray<SelectOption> = [
  {
    value: "alle",
    label: "Alle Suchmaschinen",
    mark: [<EngineLogo key="google" engine="google" />, <EngineLogo key="bing" engine="bing" />],
  },
  { value: "google", label: "Google", mark: <EngineLogo engine="google" /> },
  { value: "bing", label: "Bing", mark: <EngineLogo engine="bing" /> },
];

/**
 * Where a symbol of the kit will not do, an option carries a `mark` of its own: a company's logo
 * in its own colours. Several stand side by side as an array. The pictures keep a column as wide
 * as the most any option carries, so every label starts in one line, in the trigger as well.
 */
export const WithMarks: Story = {
  render: () => (
    <Select items={ENGINES} defaultValue="google" defaultOpen modal={false}>
      <SelectTrigger aria-label="Suchmaschine" className="w-60" />
      <SelectContent />
    </Select>
  ),
};

/** The same closed, in each size: the label stands in the same place for one logo and for two. */
export const WithMarksClosed: Story = {
  parameters: { visual: { viewport: { width: 380, height: 260 }, clip: undefined } },
  render: () => (
    <div className="flex flex-col items-start gap-4">
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size} className="flex flex-col items-start gap-2">
          {["alle", "bing"].map((value) => (
            <Select key={value} items={ENGINES} defaultValue={value}>
              <SelectTrigger size={size} aria-label="Suchmaschine" className="w-60" />
              <SelectContent />
            </Select>
          ))}
        </div>
      ))}
    </div>
  ),
};

/**
 * As a test: the labels of the list start in one line, whether an option carries one logo or
 * two; the logos are left to assistive tech, so an option is named by its label alone; and in
 * the trigger the label keeps its place from one choice to the next.
 */
export const MarksAligned: Story = {
  render: () => (
    <Select items={ENGINES} defaultValue="alle" modal={false}>
      <SelectTrigger aria-label="Suchmaschine" className="w-60" />
      <SelectContent />
    </Select>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("combobox", { name: "Suchmaschine" });
    const list = () => screen.getByRole("listbox");
    const labelStart = (element: Element, slot: string) => {
      const label = element.querySelector(`[data-slot="${slot}"]`)?.nextElementSibling;
      if (!label) throw new Error(`no label after ${slot}`);
      return Math.round(label.getBoundingClientRect().left);
    };
    const triggerStart = labelStart(trigger, "select-value-pictures");

    await step("The labels in the list start in one line", async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(list()).toBeVisible());
      const rows = within(list()).getAllByRole("option");
      await expect(rows.map((row) => row.textContent)).toEqual([
        "Alle Suchmaschinen",
        "Google",
        "Bing",
      ]);
      await expect(rows[0]?.querySelectorAll("[data-engine]")).toHaveLength(2);
      const starts = rows.map((row) => labelStart(row, "select-item-pictures"));
      await expect(new Set(starts).size).toBe(1);
    });

    await step("In the trigger the label keeps its place for one logo", async () => {
      await userEvent.click(within(list()).getByRole("option", { name: "Bing" }));
      await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
      await expect(trigger).toHaveTextContent("Bing");
      await expect(labelStart(trigger, "select-value-pictures")).toBe(triggerStart);
    });
  },
};

/** One of the product's own parts on the small raised tile, in the accent tone. */
function OwnTile({ icon }: { icon: IconSvgElement }) {
  return (
    <IconTile size="xs" variant="raised" tone="accent">
      <Icon icon={icon} size={12} />
    </IconTile>
  );
}

/** Another company's logo on the same tile, in the room of the tile's symbol. */
function LogoTile({ provider }: { provider: StoryProvider }) {
  return (
    <IconTile size="xs" variant="raised">
      <IconTileImage>
        <StoryLogo provider={provider} />
      </IconTileImage>
    </IconTile>
  );
}

/** What a cost can come from: the product's own parts, then the providers it pays. */
const SERVICES: ReadonlyArray<SelectOptionGroup> = [
  {
    value: "Eigene Dienste",
    items: [
      { value: "bilder", label: "Bilder", mark: <OwnTile icon={Image01Icon} /> },
      { value: "ablaeufe", label: "Abläufe", mark: <OwnTile icon={WorkflowSquare03Icon} /> },
      { value: "audio", label: "Audio", mark: <OwnTile icon={AudioWave01Icon} /> },
    ],
  },
  {
    value: "Anbieter",
    items: STORY_PROVIDERS.map((provider) => ({
      value: provider.id,
      label: provider.name,
      mark: <LogoTile provider={provider.id} />,
    })),
  },
];

/**
 * Logos and symbols on one plate: every option's `mark` is an `IconTile size="xs"`, and the
 * `Select` is told so (`marks="tile"`), which gives each a 22px square and leaves the rows their
 * height. The product's own parts wear the accent tone, another company's logo its own colours.
 */
export const WithTiles: Story = {
  parameters: { visual: { viewport: { width: 380, height: 380 }, clip: "viewport" } },
  render: () => (
    <Select items={SERVICES} defaultValue="audio" defaultOpen modal={false} marks="tile">
      <SelectTrigger aria-label="Dienst" className="w-60" />
      <SelectContent />
    </Select>
  ),
};

/** The same closed, in every size, with a symbol and with a logo: no edge or shadow is cut. */
export const WithTilesClosed: Story = {
  parameters: { visual: { viewport: { width: 380, height: 320 }, clip: undefined } },
  render: () => (
    <div className="flex flex-col items-start gap-4">
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size} className="flex flex-col items-start gap-2">
          {["bilder", "stimmwerk"].map((value) => (
            <Select key={value} items={SERVICES} defaultValue={value} marks="tile">
              <SelectTrigger size={size} aria-label="Dienst" className="w-60" />
              <SelectContent />
            </Select>
          ))}
        </div>
      ))}
    </div>
  ),
};

/**
 * As a test: a row with a 22px tile is no taller than its words alone make it, the tiles stand
 * in one column, and each is a tile of 22px whichever kind of mark it holds.
 */
export const TilesKeepRowHeight: Story = {
  render: () => (
    <Select items={SERVICES} defaultValue="bilder" modal={false} marks="tile">
      <SelectTrigger aria-label="Dienst" className="w-60" />
      <SelectContent />
    </Select>
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "Dienst" }));
    await waitFor(() => expect(screen.getByRole("listbox")).toBeVisible());
    const rows = within(screen.getByRole("listbox")).getAllByRole("option");
    await expect(rows).toHaveLength(7);
    // The sheet scales in: measure once it stands at its full size.
    await waitFor(() =>
      expect(rows[0]?.querySelector('[data-slot="icon-tile"]')?.getBoundingClientRect().width).toBe(
        22,
      ),
    );
    for (const row of rows) {
      const tile = row.querySelector('[data-slot="icon-tile"]');
      if (!tile) throw new Error(`no tile in ${row.textContent}`);
      const box = tile.getBoundingClientRect();
      await expect([box.width, box.height]).toEqual([22, 22]);
      // As tall as its words alone make it: their line and the row's padding, or its least
      // height (`--control-item`) where that is more.
      const style = getComputedStyle(row);
      const px = (value: string) => Number.parseFloat(value);
      const plain = Math.max(
        px(style.minHeight),
        px(style.lineHeight) + px(style.paddingTop) + px(style.paddingBottom),
      );
      await expect(row.getBoundingClientRect().height).toBeCloseTo(plain, 1);
      await expect(box.top).toBeGreaterThanOrEqual(row.getBoundingClientRect().top);
      await expect(box.bottom).toBeLessThanOrEqual(row.getBoundingClientRect().bottom);
    }
    const lefts = rows.map((row) =>
      Math.round(row.querySelector('[data-slot="icon-tile"]')?.getBoundingClientRect().left ?? -1),
    );
    await expect(new Set(lefts).size).toBe(1);
    // A logo fills the room of the tile's symbol, 12px, as an `Icon` does.
    const logo = rows[3]?.querySelector("[data-logo]")?.getBoundingClientRect();
    await expect([logo?.width, logo?.height]).toEqual([12, 12]);
    await userEvent.keyboard("{Escape}");
    // Gone before the accessibility check looks: a list that is closing has lost its name.
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
  },
};

/** „Alle“ with a tile for each kind, then one each, with how many costs they had. */
const TILED: readonly SelectOption[] = [
  {
    value: "alle",
    label: "Alle Dienste",
    mark: [
      <OwnTile key="bilder" icon={Image01Icon} />,
      <LogoTile key="stimmwerk" provider="stimmwerk" />,
    ],
    detail: "14",
  },
  { value: "bilder", label: "Bilder", mark: <OwnTile icon={Image01Icon} />, detail: "12" },
  {
    value: "stimmwerk",
    label: "Stimmwerk",
    mark: <LogoTile provider="stimmwerk" />,
    detail: "2",
  },
];

/**
 * `details="list"`: the counts help to choose and stay in the list. The trigger shows the
 * chosen option's own tile and starts its label right after it, though „Alle Dienste“ has two.
 */
export const DetailInList: Story = {
  parameters: { visual: { viewport: { width: 380, height: 220 }, clip: "viewport" } },
  render: () => (
    <Select
      items={TILED}
      defaultValue="bilder"
      defaultOpen
      modal={false}
      marks="tile"
      details="list"
    >
      <SelectTrigger aria-label="Dienst" className="w-60" />
      <SelectContent />
    </Select>
  ),
};

/**
 * As a test, in every size: the box that cuts a long value leaves a tile its edge and shadow,
 * the label starts 8px after the chosen option's own tiles, the trigger is no taller for them,
 * and a detail meant for the list shows there and not in the trigger.
 */
export const TilesInTrigger: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-3">
      {(["sm", "md", "lg"] as const).map((size) => (
        <Select key={size} items={TILED} defaultValue="alle" marks="tile" details="list">
          <SelectTrigger size={size} aria-label={`Dienst ${size}`} className="w-60" />
          <SelectContent />
        </Select>
      ))}
    </div>
  ),
  play: async ({ canvas, userEvent }) => {
    const heights = { sm: "--control-sm", md: "--control-md", lg: "--control-lg" };
    for (const [size, height] of Object.entries(heights)) {
      const trigger = canvas.getByRole("combobox", { name: `Dienst ${size}` });
      for (const [name, wide] of [
        ["Bilder", 22],
        ["Alle Dienste", 48],
      ] as const) {
        await userEvent.click(trigger);
        const row = await screen.findByRole("option", { name: new RegExp(name) });
        await expect(row.querySelector('[data-slot="select-item-detail"]')).not.toBeNull();
        await userEvent.click(row);
        await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
        await expect(trigger).toHaveTextContent(name);
        await expect(trigger.querySelector('[data-slot="select-value-detail"]')).toBeNull();

        const value = trigger.querySelector('[data-slot="select-value"]')?.getBoundingClientRect();
        const pictures = trigger.querySelector<HTMLElement>('[data-slot="select-value-pictures"]');
        const label = pictures?.nextElementSibling?.getBoundingClientRect();
        if (!value || !pictures || !label) throw new Error("the trigger shows no tile");
        const box = pictures.getBoundingClientRect();
        await expect(label.left - box.left).toBeCloseTo(wide + 8, 0);
        for (const tile of pictures.querySelectorAll('[data-slot="icon-tile"]')) {
          const face = tile.getBoundingClientRect();
          // The edge is 1px outside the face, the shadow 2px below it.
          await expect(face.left - value.left).toBeGreaterThanOrEqual(3);
          await expect(face.top - value.top).toBeGreaterThanOrEqual(3);
          await expect(value.bottom - face.bottom).toBeGreaterThanOrEqual(3);
        }
        const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
        const least = Number.parseFloat(getComputedStyle(trigger).getPropertyValue(height)) * rem;
        await expect(trigger.offsetHeight).toBeCloseTo(least, 0);
      }
    }
  },
};

const PLANS = [
  { value: "start", label: "Start", detail: "49 € / Monat" },
  { value: "werkstatt", label: "Werkstatt", detail: "89 € / Monat" },
  { value: "betrieb", label: "Betrieb", detail: "149 € / Monat" },
  { value: "einmalig", label: "Einmalig", detail: "ab 2.400 €" },
];

/**
 * Groups with a label, and a line before what stands apart. Each option carries a `detail`: a
 * quieter second piece of information at the right edge, here the price. It shows in the trigger
 * too.
 */
export const Groups: Story = {
  render: () => (
    <Select items={PLANS} defaultValue="werkstatt" defaultOpen modal={false}>
      <SelectTrigger aria-label="Tarif" className="w-72" />
      <SelectContent>
        <SelectGroup>
          <SelectGroupLabel>Mit monatlicher Pflege</SelectGroupLabel>
          {PLANS.slice(0, 3).map((plan) => (
            <SelectItem key={plan.value} value={plan.value}>
              {plan.label}
            </SelectItem>
          ))}
        </SelectGroup>
        <SelectSeparator />
        <SelectItem value="einmalig">Einmalig</SelectItem>
      </SelectContent>
    </Select>
  ),
};

const CURRENCIES = [
  { value: "eur", label: "Euro", icon: EuroIcon, detail: "EUR" },
  { value: "chf", label: "Schweizer Franken", icon: Coins01Icon, detail: "CHF" },
  { value: "usd", label: "US-Dollar", icon: DollarCircleIcon, detail: "USD" },
];

/** Icon, label and detail together. In a narrow trigger the label gives way, never the detail. */
export const WithDetails: Story = {
  render: () => (
    <Select items={CURRENCIES} defaultValue="chf" defaultOpen modal={false}>
      <SelectTrigger aria-label="Währung" className="w-52" />
      <SelectContent>
        {CURRENCIES.map((currency) => (
          <SelectItem key={currency.value} value={currency.value}>
            {currency.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
};

export const Sizes: Story = {
  parameters: { visual: { viewport: { width: 380, height: 220 }, clip: undefined } },
  render: () => (
    <div className="flex flex-col items-start gap-4">
      {(["sm", "md", "lg"] as const).map((size) => (
        <Select key={size} items={TRADES} defaultValue="schreinerei">
          <SelectTrigger size={size} aria-label="Gewerk" />
          <SelectContent>
            {TRADES.map((trade) => (
              <SelectItem key={trade.value} value={trade.value}>
                {trade.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
      <Select items={TRADES} defaultValue="schreinerei" disabled>
        <SelectTrigger aria-label="Gewerk" />
        <SelectContent>
          <SelectItem value="schreinerei">Schreinerei</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
};

/**
 * The keyboard path, as a test: the arrow keys open the list and move through it, Enter chooses,
 * Escape leaves without choosing, and the focus is back on the trigger either way.
 */
export const Keyboard: Story = {
  render: () => <TradeSelect />,
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("combobox", { name: "Gewerk" });
    const option = (name: string) =>
      within(screen.getByRole("listbox")).getByRole("option", { name });
    // The highlight is set first and the focus follows it into the list a moment later. A key
    // pressed in between still goes to the trigger, so the next step waits for both.
    const highlighted = (name: string) =>
      waitFor(async () => {
        await expect(option(name)).toHaveAttribute("data-highlighted");
        await expect(option(name)).toHaveFocus();
      });

    await step(
      "Tab reaches the trigger, ArrowDown opens the list on its first option",
      async () => {
        await userEvent.tab();
        await expect(trigger).toHaveFocus();
        await userEvent.keyboard("{ArrowDown}");
        // The list fades in: wait until it has arrived.
        await waitFor(() => expect(screen.getByRole("listbox")).toBeVisible());
        await highlighted("Schreinerei");
      },
    );

    await step("ArrowDown moves the highlight, Enter chooses", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await highlighted("Bäckerei");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
      await expect(trigger).toHaveTextContent("Bäckerei");
      await expect(trigger).toHaveFocus();
    });

    await step("Reopened, the list starts on the chosen option", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await highlighted("Bäckerei");
      await expect(option("Bäckerei")).toHaveAttribute("aria-selected", "true");
    });

    await step("Escape closes without choosing and returns the focus", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await highlighted("Metzgerei");
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
      await expect(trigger).toHaveTextContent("Bäckerei");
      await expect(trigger).toHaveFocus();
    });
  },
};

/** As a test: a tooltip at the trigger leaves it raised, and only its open list presses it. */
export const TooltipLeavesItRaised: Story = {
  render: () => (
    <Select items={TRADES} modal={false}>
      <Tooltip>
        <TooltipTrigger render={<SelectTrigger aria-label="Gewerk" placeholder="Bitte wählen" />} />
        <TooltipContent>Danach richten sich die Vorlagen</TooltipContent>
      </Tooltip>
      <SelectContent>
        {TRADES.map((trade) => (
          <SelectItem key={trade.value} value={trade.value}>
            {trade.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("combobox", { name: "Gewerk" });
    const ground = () => getComputedStyle(trigger).backgroundColor;
    const raised = ground();

    await userEvent.tab();
    await waitFor(() => expect(screen.getByText("Danach richten sich die Vorlagen")).toBeVisible());
    await Promise.all(trigger.getAnimations().map((running) => running.finished));
    await expect(ground()).toBe(raised);

    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(screen.getByRole("listbox")).toBeVisible());
    await waitFor(() => expect(ground()).not.toBe(raised));
  },
};

/**
 * As a test, with several to choose: nothing chosen shows the placeholder, also where the options
 * carry icons; the list stays open after a choice; and a chosen row carries the tick of what is
 * on or off, not the disc of one choice.
 */
export const KeyboardMultiple: Story = {
  render: () => (
    <Field className="w-64">
      <FieldLabel nativeLabel={false} render={<div />}>
        Gewerke
      </FieldLabel>
      <Select multiple items={TRADES_WITH_ICONS} modal={false}>
        <SelectTrigger placeholder="Bitte wählen" className="w-full" />
        <SelectContent>
          {TRADES_WITH_ICONS.map((trade) => (
            <SelectItem key={trade.value} value={trade.value}>
              {trade.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("combobox", { name: "Gewerke" });

    await step("Nothing chosen: the placeholder stands in the trigger", async () => {
      await expect(trigger).toHaveTextContent("Bitte wählen");
    });

    await step("Two are taken in a row, and each carries the tick", async () => {
      await userEvent.click(trigger);
      const list = await screen.findByRole("listbox");
      await waitFor(() => expect(list).toBeVisible());
      await userEvent.click(within(list).getByRole("option", { name: "Bäckerei" }));
      await userEvent.click(within(list).getByRole("option", { name: "Metzgerei" }));
      await expect(list).toBeVisible();
      const chosen = within(list).getByRole("option", { name: "Bäckerei" });
      await expect(chosen).toHaveAttribute("aria-selected", "true");
      const mark = chosen.querySelector('[data-slot="list-mark"]');
      await expect(mark?.querySelector("svg")).not.toBeNull();
      await expect(mark?.querySelector(".mark")).toBeNull();
    });

    await step("Closed, the trigger names both", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
      await expect(trigger).toHaveTextContent("Bäckerei, Metzgerei");
    });
  },
};

/** The windows a page shows its figures for, kept as its own type. */
type Range = "7t" | "30t" | "90t" | "jahr";

const RANGES: ReadonlyArray<SelectOption<Range>> = [
  { value: "7t", label: "Letzte 7 Tage" },
  { value: "30t", label: "Letzte 30 Tage" },
  { value: "90t", label: "Letzte 90 Tage" },
  { value: "jahr", label: "Dieses Jahr" },
];

function RangeSelect() {
  const [range, setRange] = useState<Range>("30t");
  return (
    <Select
      items={RANGES}
      value={range}
      onValueChange={(next) => {
        if (next !== null) setRange(next);
      }}
      defaultOpen
      modal={false}
    >
      <SelectTrigger aria-label="Zeitraum" className="w-56" />
      <SelectContent />
    </Select>
  );
}

/**
 * A list that is not written out: `SelectContent` without children lists the root's `items`,
 * and `value` and `onValueChange` take the page's own type (`Range`).
 */
export const FromItems: Story = { render: () => <RangeSelect /> };

/**
 * What a list of events shows, by where they come from. The first group has no label: „Alle
 * Ereignisse“ stands on its own above the kinds it chooses among.
 */
const EVENTS: ReadonlyArray<SelectOptionGroup> = [
  { value: "", items: [{ value: "alle", label: "Alle Ereignisse" }] },
  {
    value: "Website",
    items: [
      { value: "besuche", label: "Besuche" },
      { value: "absprung", label: "Absprünge" },
      // Measured only once the page carries the script.
      { value: "ladezeit", label: "Langsame Seiten", disabled: true },
    ],
  },
  {
    value: "Shop",
    items: [
      { value: "bestellungen", label: "Bestellungen" },
      { value: "erstattungen", label: "Erstattungen" },
    ],
  },
];

/**
 * Groups listed the same way, each under its label; a group whose label is left empty lists its
 * options on their own, above the others. An option marked `disabled` shows, but cannot be
 * chosen.
 */
export const FromItemsGrouped: Story = {
  render: () => (
    <Select items={EVENTS} defaultValue="bestellungen" defaultOpen modal={false}>
      <SelectTrigger aria-label="Ereignisse" className="w-56" />
      <SelectContent />
    </Select>
  ),
};

/**
 * As a test: an empty `SelectContent` lists the root's `items` in order, under their groups'
 * labels and without one where it is left empty; an option marked `disabled` cannot be chosen;
 * and a choice stands in the trigger.
 */
export const FromItemsListed: Story = {
  render: () => (
    <Select items={EVENTS} defaultValue="alle" modal={false}>
      <SelectTrigger aria-label="Ereignisse" className="w-56" />
      <SelectContent />
    </Select>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("combobox", { name: "Ereignisse" });
    const list = () => screen.getByRole("listbox");
    const option = (name: string) => within(list()).getByRole("option", { name });

    await step("The list holds the items in order, under their groups' labels", async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(list()).toBeVisible());
      const names = within(list())
        .getAllByRole("option")
        .map((row) => row.textContent);
      await expect(names).toEqual([
        "Alle Ereignisse",
        "Besuche",
        "Absprünge",
        "Langsame Seiten",
        "Bestellungen",
        "Erstattungen",
      ]);
      const groups = within(list()).getAllByRole("group");
      await expect(groups).toHaveLength(2);
      await expect(groups[0]).toHaveAccessibleName("Website");
      await expect(groups[1]).toHaveAccessibleName("Shop");
      await expect(option("Alle Ereignisse")).toHaveAttribute("aria-selected", "true");
    });

    await step("The group left without a label has no label line and no group", async () => {
      await expect(list().querySelectorAll('[data-slot="select-group-label"]')).toHaveLength(2);
      await expect(option("Alle Ereignisse").closest('[role="group"]')).toBeNull();
    });

    await step("An option marked disabled cannot be chosen", async () => {
      await expect(option("Langsame Seiten")).toHaveAttribute("aria-disabled", "true");
      await userEvent.click(option("Langsame Seiten"));
      await expect(list()).toBeVisible();
      await expect(trigger).toHaveTextContent("Alle Ereignisse");
    });

    await step("A choice closes the list and stands in the trigger", async () => {
      await userEvent.click(option("Bestellungen"));
      await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
      await expect(trigger).toHaveTextContent("Bestellungen");
    });
  },
};
