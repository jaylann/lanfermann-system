import { ChatGptIcon, Folder01Icon, PaintBoardIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect, fn, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { ButtonGroup } from "@/components/button-group/button-group";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { Select, SelectContent, SelectTrigger } from "@/components/select/select";

import type { PromptInputOption } from "./prompt-context";
import {
  PromptInput,
  PromptInputActions,
  PromptInputSubmit,
  PromptInputTextarea,
} from "./prompt-input";
import { PromptInputChosen, PromptInputMenu } from "./prompt-input-options";
import { PromptInputNote, PromptInputSettings, PromptInputTiles } from "./prompt-input-settings";

// The row of a prompt that has more to set than files: a composer for images, as the hub's.
const meta = {
  title: "Components/PromptInputRow",
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 832, height: 180 },
      target: '[data-slot="prompt-input-menu"]',
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

// Two rows of five: ever taller, then ever wider.
const SHAPES = ["1:1", "4:5", "3:4", "2:3", "9:16", "5:4", "4:3", "3:2", "16:9", "21:9"] as const;
const SIZES = ["1K", "2K", "4K"] as const;
const QUALITIES = ["Niedrig", "Mittel", "Hoch"] as const;
type Shape = (typeof SHAPES)[number];
type Size = (typeof SIZES)[number];
type Quality = (typeof QUALITIES)[number];

const PRICE: Record<Size, number> = { "1K": 0.05, "2K": 0.08, "4K": 0.19 };
const FACTOR: Record<Quality, number> = { Niedrig: 0.4, Mittel: 1, Hoch: 2.6 };
const dollars = { style: "currency", currency: "USD" } as const;
const money = (value: number) => new Intl.NumberFormat("de", dollars).format(value);

const MODELS = [
  { value: "bild", label: "Nano Banana 3", icon: PaintBoardIcon },
  { value: "gpt", label: "GPT Image 2.6", icon: ChatGptIcon },
];

/** A shape drawn small, each with about the same area, so none looks larger than the others. */
function Outline({ shape, side }: { shape: Shape; side: number }) {
  const [width = 1, height = 1] = shape.split(":").map(Number);
  const root = Math.sqrt(width / height);
  return (
    <span
      className="block shrink-0 rounded-[1.5px] border border-current opacity-80"
      style={{ width: Math.round(side * root), height: Math.round(side / root) }}
    />
  );
}

const sent = fn();

type ImagePromptProps = {
  /** The style and the project set at first. */
  style?: string;
  project?: string;
  /** The model that has a quality to choose as well. */
  quality?: boolean;
  text?: string;
  disabled?: boolean;
  surface?: "field" | "dock";
  attach?: boolean;
  menuOpen?: boolean;
  settingsOpen?: boolean;
};

/** A prompt for images as a product holds it: its settings, its options, what it costs. */
function ImagePrompt({
  style: firstStyle,
  project: firstProject,
  quality: withQuality = false,
  text,
  disabled,
  surface = "dock",
  attach,
  menuOpen,
  settingsOpen,
}: ImagePromptProps) {
  const [model, setModel] = useState(withQuality ? "gpt" : "bild");
  const [shape, setShape] = useState<Shape>("16:9");
  const [size, setSize] = useState<Size>("4K");
  const [quality, setQuality] = useState<Quality>("Hoch");
  const [style, setStyle] = useState<string | null>(firstStyle ?? null);
  const [project, setProject] = useState<string | null>(firstProject ?? null);
  const graded = model === "gpt";
  const price = (s: Size, q: Quality) => PRICE[s] * (graded ? FACTOR[q] : 1);

  const options: PromptInputOption[] = [
    {
      id: "style",
      label: "Stil",
      icon: PaintBoardIcon,
      value: style,
      onValueChange: setStyle,
      none: { label: "Ohne Stil", description: "Die Beschreibung, wie sie dasteht" },
      choices: [
        { value: "flaechen", label: "Helle Flächen", description: "Für Artikel und Beiträge" },
        { value: "werkstatt", label: "Werkstattfotos", description: "Holz, Metall, Tageslicht" },
      ],
    },
    {
      id: "project",
      label: "Projekt",
      icon: Folder01Icon,
      value: project,
      onValueChange: setProject,
      none: { label: "Kein Projekt" },
      heading: "Kosten zählen für",
      choices: [
        { value: "kornprobst", label: "Bäckerei Kornprobst" },
        { value: "huber", label: "Huber" },
      ],
    },
  ];

  return (
    <PromptInput
      surface={surface}
      defaultValue={text}
      disabled={disabled}
      options={options}
      onSubmit={sent}
    >
      <PromptInputTextarea
        label="Beschreibung"
        placeholder="z. B. Ein Schreibtisch am Fenster, Morgenlicht"
      />
      <PromptInputActions>
        <PromptInputMenu
          attach={attach}
          note="Landet in: Alle Bilder"
          defaultOpen={menuOpen}
          modal={menuOpen ? false : undefined}
        />
        <ButtonGroup aria-label="Einstellungen" disabled={disabled}>
          <Select items={MODELS} value={model} onValueChange={(next) => next && setModel(next)}>
            <SelectTrigger aria-label="Modell" />
            <SelectContent side="top" />
          </Select>
          <PromptInputSettings
            label="Format und Größe"
            defaultOpen={settingsOpen}
            picture={<Outline shape={shape} side={13} />}
            summary={[shape, size, graded ? quality : undefined].filter(Boolean).join(" · ")}
          >
            <PromptInputTiles
              label="Format"
              value={shape}
              onValueChange={setShape}
              items={SHAPES.map((each) => ({
                value: each,
                label: each,
                picture: <Outline shape={each} side={17} />,
              }))}
            />
            <PromptInputTiles
              label="Größe"
              value={size}
              onValueChange={setSize}
              items={SIZES.map((each) => ({
                value: each,
                label: each,
                detail: money(price(each, quality)),
              }))}
            />
            {graded ? (
              <PromptInputTiles
                label="Qualität"
                value={quality}
                onValueChange={setQuality}
                items={QUALITIES.map((each) => ({
                  value: each,
                  label: each,
                  detail: money(price(size, each)),
                }))}
              />
            ) : null}
            <Button variant="quiet" size="sm" className="-mx-2.5 -mt-1 -mb-1.5 self-start">
              Eigene Größe …
            </Button>
          </PromptInputSettings>
        </ButtonGroup>
        <PromptInputChosen />
        <PromptInputNote label="höchstens">
          <RollingNumber value={price(size, quality)} format={dollars} />
        </PromptInputNote>
        <PromptInputSubmit sendLabel="Bild erzeugen" />
      </PromptInputActions>
    </PromptInput>
  );
}

const CHOSEN = { style: "flaechen", project: "huber" } as const;

/** Nothing added: the + key, the model with its settings, and at the end the price and send. */
export const Default: Story = {
  render: () => <ImagePrompt />,
};

/** A style and a project are set: each is a chip, and the row is still one row. */
export const Chosen: Story = {
  parameters: {
    visual: {
      motion: [{ name: "take-back", click: '[data-slot="prompt-input-option-remove"]', frames: 8 }],
    },
  },
  render: () => <ImagePrompt {...CHOSEN} text="Ein Schreibtisch am Fenster, Morgenlicht" />,
};

/** As much as the row ever holds: a quality as well, and a long name, which gives way. */
export const Full: Story = {
  render: () => <ImagePrompt quality style="werkstatt" project="kornprobst" />,
};

/** Narrower than 40rem: the chips show their symbol, the note its figure. */
export const Medium: Story = {
  parameters: { visual: { viewport: { width: 592, height: 180 } } },
  render: () => <ImagePrompt {...CHOSEN} />,
};

/** On a phone the chips stand in the + menu, and its key says how many. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 200 } } },
  render: () => <ImagePrompt {...CHOSEN} />,
};

/** In a field of the page, with the files' row in the + menu in place of a paper clip. */
export const InField: Story = {
  render: () => <ImagePrompt surface="field" attach {...CHOSEN} />,
};

/** Nothing can be written now: the whole row lies flat. */
export const Disabled: Story = {
  render: () => <ImagePrompt {...CHOSEN} disabled />,
};

/** A place at the foot of a taller box, for a sheet that opens upwards. */
function AtFoot({ children }: { children: ReactNode }) {
  return <div className="flex h-[calc(100dvh-2rem)] flex-col justify-end">{children}</div>;
}

/** The + menu: each option with what it is set to, and a fact at the foot. */
export const MenuOpen: Story = {
  parameters: { visual: { viewport: { width: 832, height: 300 }, clip: "viewport" } },
  render: () => (
    <AtFoot>
      <ImagePrompt style="flaechen" attach menuOpen />
    </AtFoot>
  ),
};

/** The settings: every value in sight, with its price, and the sheet stays open. */
export const SettingsOpen: Story = {
  parameters: {
    visual: {
      viewport: { width: 832, height: 560 },
      clip: "viewport",
      motion: [
        { name: "choose", click: '[data-slot="prompt-input-tile"]', clip: "viewport", frames: 6 },
      ],
    },
  },
  render: () => (
    <AtFoot>
      <ImagePrompt quality settingsOpen />
    </AtFoot>
  ),
};

/** The + key turns into a cross while its menu grows out of it, and back. */
export const Opening: Story = {
  parameters: {
    visual: {
      viewport: { width: 832, height: 300 },
      clip: "viewport",
      motion: [
        {
          name: "open",
          click: '[data-slot="prompt-input-menu"]',
          clip: "viewport",
          frames: 8,
        },
      ],
    },
  },
  render: () => (
    <AtFoot>
      <ImagePrompt {...CHOSEN} />
    </AtFoot>
  ),
};

/**
 * As a test: at every width the row is one row, nothing in it reaches past the prompt, send
 * stands 4px from its end and the figure is whole.
 */
export const Widths: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {[768, 700, 640, 560, 432, 366, 320].map((width) => (
        <div key={width} style={{ width }}>
          <ImagePrompt quality style="werkstatt" project="kornprobst" />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const forms = canvasElement.querySelectorAll<HTMLElement>('[data-slot="prompt-input"]');
    await expect(forms).toHaveLength(7);
    for (const form of forms) {
      const part = (slot: string) => form.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;
      const box = form.getBoundingClientRect();
      const at = `at ${box.width}px`;
      const row = part("prompt-input-actions");
      await expect(row.scrollWidth, at).toBeLessThanOrEqual(row.clientWidth);
      await expect(row.getBoundingClientRect().height, at).toBeLessThan(44);
      const send = part("prompt-input-submit").getBoundingClientRect();
      await expect(Math.round(box.right - send.right), at).toBe(4);
      const note = part("prompt-input-note").getBoundingClientRect();
      const figure = part("prompt-input-note-figure").getBoundingClientRect();
      await expect(figure.width, at).toBeGreaterThan(20);
      await expect(figure.left, at).toBeGreaterThanOrEqual(note.left - 0.5);
      await expect(figure.right, at).toBeLessThanOrEqual(send.left);
      // The model's name is cut last: only once the chips have nothing more to give.
      const name = part("select-value");
      if (box.width >= 700) await expect(name.scrollWidth, at).toBe(name.clientWidth);
      // The chips stand in the row or are counted on the + key, never neither and never both.
      const chips = part("prompt-input-chosen").getBoundingClientRect().width > 0;
      const count = part("prompt-input-menu-count").getBoundingClientRect().width > 0;
      await expect(chips, at).toBe(!count);
    }
  },
};

/**
 * From the keyboard: the + menu sets an option, which then stands in the row as a chip; its name
 * opens the choices again, its cross takes it back and hands the focus to the + key; the tiles
 * of the settings are walked with the arrows, and their sheet stays open.
 */
export const Keyboard: Story = {
  render: () => (
    <AtFoot>
      <ImagePrompt />
    </AtFoot>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const page = within(document.body);
    const add = canvas.getByRole("button", { name: "Hinzufügen" });

    await step("the + menu says what is set, and sets a style", async () => {
      add.focus();
      await userEvent.keyboard("{Enter}");
      const style = await page.findByRole("menuitem", { name: /Stil.*Ohne Stil/ });
      await expect(page.getByText("Landet in: Alle Bilder")).toBeInTheDocument();
      await waitFor(() => expect(style).toHaveFocus());
      await userEvent.keyboard("{ArrowRight}");
      const choice = await page.findByRole("menuitemradio", { name: /Helle Flächen/ });
      await userEvent.click(choice);
      await canvas.findByRole("button", { name: "Stil: Helle Flächen" });
      await waitFor(() => expect(page.queryByRole("menu")).toBeNull());
      await waitFor(() => expect(add).toHaveFocus());
    });

    await step("the chip's name opens its choices again", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Stil: Helle Flächen" }));
      await userEvent.click(await page.findByRole("menuitemradio", { name: /Werkstattfotos/ }));
      await canvas.findByRole("button", { name: "Stil: Werkstattfotos" });
      await waitFor(() => expect(page.queryByRole("menu")).toBeNull());
    });

    await step("its cross takes it back, and the focus goes to the + key", async () => {
      canvas.getByRole("button", { name: "Werkstattfotos entfernen" }).focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() =>
        expect(canvas.queryByRole("button", { name: "Stil: Werkstattfotos" })).toBeNull(),
      );
      await expect(add).toHaveFocus();
    });

    await step("the settings are set one after the other in a sheet that stays", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Format und Größe: 16:9 · 4K" }));
      const shapes = await page.findByRole("radiogroup", { name: "Format" });
      const wide = within(shapes).getByRole("radio", { name: "16:9" });
      await expect(wide).toBeChecked();
      wide.focus();
      await userEvent.keyboard("{ArrowRight}");
      await waitFor(() =>
        expect(within(shapes).getByRole("radio", { name: "21:9" })).toBeChecked(),
      );
      await userEvent.click(page.getByRole("radio", { name: /2K/ }));
      await expect(shapes).toBeVisible();
      await userEvent.keyboard("{Escape}");
      await canvas.findByRole("button", { name: "Format und Größe: 21:9 · 2K" });
    });
  },
};

/**
 * A press on a sheet's empty edge stays in the sheet: it does not go through to the text of the
 * prompt that opened it, and a form in a sheet sends itself, never the prompt.
 */
export const PressInSheet: Story = {
  render: () => (
    <AtFoot>
      <PromptInput surface="dock" defaultValue="Ein Schreibtisch am Fenster" onSubmit={sent}>
        <PromptInputTextarea label="Beschreibung" />
        <PromptInputActions>
          <PromptInputSettings label="Eigene Größe" summary="Eigene Größe" defaultOpen>
            <form aria-label="Eigene Größe" onSubmit={(event) => event.preventDefault()}>
              <p className="py-2">1536 × 1024 Pixel</p>
              <Button type="submit">Größe übernehmen</Button>
            </form>
          </PromptInputSettings>
          <PromptInputSubmit />
        </PromptInputActions>
      </PromptInput>
    </AtFoot>
  ),
  play: async ({ canvas, userEvent }) => {
    sent.mockClear();
    const page = within(document.body);
    const field = canvas.getByRole("textbox", { name: "Beschreibung", hidden: true });
    await userEvent.click(await page.findByText("1536 × 1024 Pixel"));
    await expect(field).not.toHaveFocus();
    await userEvent.click(page.getByRole("button", { name: "Größe übernehmen" }));
    await expect(sent).not.toHaveBeenCalled();
    await expect(field).toHaveValue("Ein Schreibtisch am Fenster");
    await expect(page.getByText("1536 × 1024 Pixel")).toBeVisible();
  },
};
