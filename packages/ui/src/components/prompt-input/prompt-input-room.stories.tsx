import { ChatGptIcon, Folder01Icon, PaintBoardIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { expect, fireEvent, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { ButtonGroup } from "@/components/button-group/button-group";
import { RollingNumber } from "@/components/rolling-number/rolling-number";
import { Select, SelectContent, SelectTrigger } from "@/components/select/select";

import {
  PromptInput,
  PromptInputActions,
  PromptInputSubmit,
  PromptInputTextarea,
} from "./prompt-input";
import { PromptInputChosen, PromptInputMenu } from "./prompt-input-options";
import { PromptInputNote, PromptInputSettings, PromptInputTiles } from "./prompt-input-settings";

// What gives way in a prompt's row, by the room there is (fit-row.ts, #675).
const meta = {
  title: "Components/PromptInputRoom",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const MODELS = {
  tiny: { value: "flux", label: "Flux 2", icon: PaintBoardIcon },
  short: { value: "gpt", label: "GPT Image 2.6", icon: ChatGptIcon },
  fifteen: { value: "pro", label: "Nano Banana Pro", icon: PaintBoardIcon },
  plain: { value: "plain", label: "Nano Banana Pro" },
  long: { value: "bild", label: "Nano Banana 3 mit Vorlage", icon: PaintBoardIcon },
};
const SHORT_CHIPS = ["Huber", "Werkbank", "Holz", "Sommer"];
const LONG_CHIPS = ["Helle Flächen", "Bäckerei Kornprobst", "Werkstattfotos", "Schreinerei Huber"];
const SHAPE = ["16:9", "4K", "Hoch"];
const PIXELS = ["1536 × 1024", "Automatisch"];

/** What a row holds, by what makes it tight. */
type Row = {
  model?: keyof typeof MODELS;
  /** The names of the chips. */
  chips?: readonly string[];
  /** The summary in parts, or as one text. */
  summary?: readonly string[] | string;
  /** The words before the price, or none. */
  words?: string;
  picture?: boolean;
  /** The figure before send, in dollars. */
  price?: number;
  /** The settings can be chosen, in a sheet that is open at first. */
  open?: boolean;
  nonce?: string;
  /** The page's own classes on the row. */
  className?: string;
  /** A key of the page's own, whose word goes by the prompt's width. */
  ownKey?: boolean;
  /** A second select and a second summary in the group. */
  second?: boolean;
};

const QUALITIES = ["Hoch", "Automatisch", "Niedrig"] as const;

function RowPrompt({
  model = "short",
  chips = [],
  summary = SHAPE,
  words = "höchstens",
  picture = true,
  price = 0.49,
  open,
  nonce,
  className,
  ownKey,
  second,
}: Row) {
  const [quality, setQuality] = useState<(typeof QUALITIES)[number]>("Hoch");
  const [gone, setGone] = useState<readonly string[]>([]);
  return (
    <PromptInput
      surface="dock"
      options={chips.map((label, index) => ({
        id: label,
        label: index % 2 === 0 ? "Stil" : "Projekt",
        icon: index % 2 === 0 ? PaintBoardIcon : Folder01Icon,
        value: gone.includes(label) ? null : label,
        onValueChange: (next) =>
          setGone(next === null ? [...gone, label] : gone.filter((each) => each !== label)),
        none: { label: "Keine Angabe" },
        choices: [{ value: label, label }],
      }))}
    >
      <PromptInputTextarea label="Beschreibung" placeholder="Was soll zu sehen sein?" />
      <PromptInputActions nonce={nonce} className={className}>
        <PromptInputMenu />
        <ButtonGroup aria-label="Einstellungen">
          <Select items={[MODELS[model]]} defaultValue={MODELS[model].value}>
            <SelectTrigger aria-label="Modell" />
            <SelectContent side="top" />
          </Select>
          <PromptInputSettings
            label="Format und Größe"
            summary={open === undefined ? summary : ["16:9", "4K", quality]}
            defaultOpen={open}
            picture={
              picture ? (
                <span className="block h-2.5 w-4.25 shrink-0 rounded-[1.5px] border border-current opacity-80" />
              ) : undefined
            }
          >
            <PromptInputTiles
              label="Qualität"
              value={quality}
              onValueChange={setQuality}
              items={QUALITIES.map((each) => ({ value: each, label: each }))}
            />
          </PromptInputSettings>
          {second ? (
            <Select items={[{ value: "auto", label: "Automatisch erkennen" }]} defaultValue="auto">
              <SelectTrigger aria-label="Sprache" />
              <SelectContent side="top" />
            </Select>
          ) : null}
          {second ? (
            <PromptInputSettings label="Länge" summary={["10 s"]}>
              Länge
            </PromptInputSettings>
          ) : null}
        </ButtonGroup>
        <PromptInputChosen />
        {ownKey ? (
          <Button variant="quiet">
            Text
            <span className="@max-[30rem]/prompt:hidden">vorlesen lassen</span>
          </Button>
        ) : null}
        <PromptInputNote label={words}>
          <RollingNumber value={price} format={{ style: "currency", currency: "USD" }} />
        </PromptInputNote>
        <PromptInputSubmit sendLabel="Bild erzeugen" />
      </PromptInputActions>
    </PromptInput>
  );
}

/** The rows the widths are walked with: what is long, how many chips, with and without words. */
const ROWS: Record<string, Row> = {
  "no chips": {},
  "no chips, no words": { model: "long", words: undefined },
  "one short chip": { chips: SHORT_CHIPS.slice(0, 1) },
  "one long chip, long settings": { chips: LONG_CHIPS.slice(0, 1), summary: PIXELS },
  "two chips": { chips: ["Helle Flächen", "Huber"] },
  "one short chip, short name": { model: "tiny", chips: SHORT_CHIPS.slice(0, 1) },
  "two chips, long model and settings": {
    model: "long",
    chips: ["Helle Flächen", "Huber"],
    summary: PIXELS,
    picture: false,
  },
  "three short chips, long settings": { chips: SHORT_CHIPS.slice(0, 3), summary: PIXELS },
  "four short chips": { chips: SHORT_CHIPS, summary: ["16:9", "4K", "Mittel"] },
  "four long chips": { model: "long", chips: LONG_CHIPS, words: undefined },
  "four short chips, settings in one text": { chips: SHORT_CHIPS, summary: "16:9 · 4K · Mittel" },
  "three short chips, long settings in one text": {
    chips: SHORT_CHIPS.slice(0, 3),
    summary: "1536 × 1024 · Automatisch",
  },
};

const box = (element: Element) => element.getBoundingClientRect();
const wide = (element: Element | null) => element !== null && box(element).width > 1.5;

/** How many letters of a text are drawn whole, left of where its box cuts it. */
function lettersSeen(element: Element) {
  const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode() as Text | null;
  if (!text || !wide(element)) return 0;
  const cut = element.scrollWidth > element.clientWidth;
  // The ellipsis takes about a letter's room.
  const ellipsis = 0.87 * parseFloat(getComputedStyle(element).fontSize);
  const end = box(element).right - (cut ? ellipsis : -1);
  const range = document.createRange();
  let seen = 0;
  for (let index = 0; index < text.length; index++) {
    range.setStart(text, index);
    range.setEnd(text, index + 1);
    if (range.getBoundingClientRect().right <= end) seen++;
  }
  return seen;
}

/** What a reader sees of a row, read from where things stand and never from its attributes. */
function seenIn(form: Element) {
  const one = (slot: string) => form.querySelector(`[data-slot="${slot}"]`);
  const all = (slot: string) => [...form.querySelectorAll(`[data-slot="${slot}"]`)];
  // With a picture before it the name has a box of its own.
  const name = one("select-value")!.querySelector(".truncate") ?? one("select-value")!;
  const chips = all("prompt-input-option");
  const inRow = chips.filter((chip) => wide(chip.closest('[data-slot="prompt-input-chosen"]')));
  return {
    label: wide(one("prompt-input-note-label")),
    names: inRow
      .filter((chip) => wide(chip.querySelector('[data-slot="prompt-input-option-label"]')))
      .map((chip) => lettersSeen(chip.querySelector('[data-slot="prompt-input-option-label"]')!)),
    chips: inRow.length,
    counted: wide(one("prompt-input-menu-count"))
      ? Number(one("prompt-input-menu-count")!.textContent)
      : 0,
    set: chips.length,
    parts: [...form.querySelectorAll("[data-part]")].map((part) => wide(part)),
    picture:
      wide(one("prompt-input-settings-picture")) || wide(one("prompt-input-settings-symbol")),
    chevrons: wide(one("select-icon")),
    letters: lettersSeen(name),
    whole: wide(name) && name.scrollWidth <= name.clientWidth,
    modelPicture: wide(one("select-value-pictures")),
  };
}
type Seen = ReturnType<typeof seenIn>;

/** The faces of a row from its start to its end, as they are drawn. */
function facesIn(form: Element) {
  return [
    ...form.querySelectorAll(
      [
        '[data-slot="prompt-input-menu"]',
        "[data-group-key]",
        '[data-slot="prompt-input-option"]',
        '[data-slot="prompt-input-note"]',
        '[data-slot="prompt-input-submit"]',
      ].join(","),
    ),
  ].filter((face) => {
    const group = face.closest('[data-slot="prompt-input-chosen"]');
    return wide(face) && (group === null || wide(group));
  });
}

const nextFrames = () =>
  new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

/** Throws where a row is not one line, or anything in it lies over anything else. */
function inOneLine(form: Element, at: string) {
  const row = form.querySelector('[data-slot="prompt-input-actions"]')!;
  const line = box(row);
  const faces = facesIn(form);
  for (const [place, face] of faces.entries()) {
    const edges = box(face);
    const next = faces[place + 1];
    const name = `${at}: ${face.getAttribute("data-slot")}`;
    if (edges.top < line.top - 0.5 || edges.bottom > line.bottom + 0.5) {
      throw new Error(`${name} is not in the line`);
    }
    const end = next ? box(next).left : line.right;
    if (edges.right > end + 0.5) throw new Error(`${name} is ${edges.right - end}px too far`);
    if (face.scrollWidth > face.clientWidth + 1 && face.matches("[data-group-key]")) {
      throw new Error(`${name} runs over by ${face.scrollWidth - face.clientWidth}px`);
    }
  }
  if (row.scrollWidth > row.clientWidth) throw new Error(`${at}: the row runs over`);
  const fitting = form.querySelector('[data-slot="button-group"]')!;
  const last = [...fitting.querySelectorAll("[data-group-key]")].at(-1)!;
  const over = box(last).right - box(fitting).right;
  if (over > 0.5) throw new Error(`${at}: the keys are ${over}px wider than their face`);
}

/** Throws where the words of the settings are not in their place in the key: cut, or on their way. */
function wordsInPlace(form: Element, at: string) {
  const key = form.querySelector('[data-slot="prompt-input-settings"]')!;
  const words = key.querySelector('[data-slot="ease-width"]')!;
  const seen = [...key.querySelectorAll("[data-part]")].filter((part) => wide(part));
  if (seen.length === 0) return;
  const pad = parseFloat(getComputedStyle(words).paddingLeft);
  const off = [
    box(seen[0]!).left - box(words).left - pad,
    box(words).right - box(seen.at(-1)!).right - pad,
  ];
  if (off.some((each) => Math.abs(each) > 1)) {
    throw new Error(
      `${at}: the settings' words are ${off.map((each) => each.toFixed(1)).join(", ")}px off`,
    );
  }
}

/**
 * Every row at every width from 832 to 320 in steps of 8, and back: how it looks when the window
 * gets narrower is how it looks when it gets wider again.
 */
async function walk(canvasElement: HTMLElement) {
  await document.fonts.ready;
  const holder = canvasElement.querySelector<HTMLElement>("[data-walk]")!;
  const forms = [...canvasElement.querySelectorAll('[data-slot="prompt-input"]')];
  await expect(forms).toHaveLength(Object.keys(ROWS).length);
  const widths = Array.from({ length: 65 }, (_, step) => 832 - step * 8);
  const down = new Map<number, Seen[]>();
  for (const [step, width] of [...widths, ...widths.toReversed()].entries()) {
    holder.style.width = `${width}px`;
    await nextFrames();
    const wider = down.get(width + 8);
    const before = down.get(width);
    const seenNow = forms.map((form, index) => {
      const at = `${Object.keys(ROWS)[index]} at ${width}px${step < widths.length ? "" : ", wider"}`;
      inOneLine(form, at);
      wordsInPlace(form, at);
      const seen = seenIn(form);
      if (before) {
        const same = JSON.stringify(before[index]) === JSON.stringify(seen);
        must(same, `${at}, not as it was`, seen);
      } else holds(seen, wider?.[index], at);
      return seen;
    });
    down.set(width, seenNow);
  }
}

function must(holds: boolean, what: string, seen: Seen) {
  if (!holds) throw new Error(`${what}: ${JSON.stringify(seen)}`);
}

/** How many letters of a longer name are read before the last two settings go. */
const SENSIBLE = 6;

/** The order of what goes, that nothing goes unsaid, and that wider never shows less. */
function holds(seen: Seen, wider: Seen | undefined, at: string): void {
  const { parts, set } = seen;
  must(seen.chips === 0 ? seen.counted === set : seen.counted === 0, `${at}, chips counted`, seen);
  must(seen.chips === 0 || seen.chips === set, `${at}, all chips or none`, seen);
  must(
    parts.every((part, index) => index === 0 || !part || parts[index - 1]!),
    `${at}, parts go from the last`,
    seen,
  );
  must(seen.picture || parts[0]!, `${at}, the settings say something`, seen);
  must(seen.letters >= 4 || (seen.letters === 0 && seen.modelPicture), `${at}, the model`, seen);
  must(!seen.label || seen.names.length === set, `${at}, the price's words go first`, seen);
  must(seen.names.length === 0 || seen.chips === set, `${at}, then the names`, seen);
  // The outline says what the first part does, so no chip goes for it.
  must(
    seen.chips === set || !(seen.picture && parts[0]!),
    `${at}, the outline before the chips`,
    seen,
  );
  must(seen.chips === 0 || !parts.includes(false), `${at}, then the chips`, seen);
  must(
    seen.whole || (seen.chips === 0 && !parts.slice(2).includes(true)),
    `${at}, the name after them and all but two of the settings`,
    seen,
  );
  must(seen.whole || seen.letters >= SENSIBLE || !parts.includes(true), `${at}, the rest`, seen);
  if (!wider) return;
  must(wider.label || !seen.label, `${at}, words of the price`, seen);
  must(wider.chips >= seen.chips, `${at}, chips`, seen);
  must(
    seen.names.every((letters, index) => (wider.names[index] ?? 0) >= letters),
    `${at}, names`,
    seen,
  );
  must(
    parts.every((part, index) => wider.parts[index]! || !part),
    `${at}, parts`,
    seen,
  );
  // The name takes the room a part has left, and gives it back once the part has room again.
  const back = wider.parts.filter(Boolean).length > parts.filter(Boolean).length;
  must(
    wider.letters >= (back && !wider.whole ? Math.min(SENSIBLE, seen.letters) : seen.letters),
    `${at}, letters of the model`,
    seen,
  );
  must(wider.chevrons || !seen.chevrons, `${at}, chevrons`, seen);
}

const Rows = () => (
  <div data-walk className="flex flex-col gap-3">
    {Object.entries(ROWS).map(([name, row]) => (
      <RowPrompt key={name} {...row} />
    ))}
  </div>
);

const BOARD: Row[] = [
  {},
  { chips: ["Helle Flächen"], model: "long", summary: PIXELS },
  { chips: ["Helle Flächen", "Huber"] },
  { chips: SHORT_CHIPS, model: "long", summary: ["16:9", "4K", "Mittel"], words: undefined },
];

const Board = () => (
  <div data-walk className="flex flex-col gap-3">
    {BOARD.map((row, index) => (
      <RowPrompt key={index} {...row} />
    ))}
  </div>
);

/** With room for everything but the names of four chips: no chips, one, two and four. */
export const Roomy: Story = {
  parameters: { visual: { viewport: { width: 864, height: 420 } } },
  render: () => <Board />,
};

/** The same rows in a pane: the chips go into the + key before the settings lose a word. */
export const Pane: Story = {
  parameters: { visual: { viewport: { width: 480, height: 420 } } },
  render: () => <Board />,
};

/** And on a phone: the name is cut for the settings, which go down to a word or their picture. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 420 } } },
  render: () => <Board />,
};

/** On the narrowest phone. */
export const Narrowest: Story = {
  parameters: { visual: { viewport: { width: 320, height: 420 } } },
  render: () => <Board />,
};

const NAMES: Row[] = (["tiny", "fifteen", "plain", "long"] as const).flatMap((model) =>
  [["16:9"], ["16:9", "1K"], ["16:9", "1K", "Hoch"]].map((summary) => ({
    ...{ model, summary, words: "höchstens" },
  })),
);

const Names = () => (
  <div data-walk className="flex flex-col gap-3">
    {NAMES.map((row, index) => (
      <RowPrompt key={index} {...row} />
    ))}
  </div>
);

/**
 * A short, a long and a longer name, one without a picture, each with one, two and three settings:
 * the name is cut to a width it can still be told by before the last two of the settings go.
 */
export const NameAndSettings: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1320 } } },
  render: () => <Names />,
};

/** The same on the narrowest phone. */
export const NameAndSettingsNarrowest: Story = {
  parameters: { visual: { viewport: { width: 320, height: 1320 } } },
  render: () => <Names />,
};

/** As a test, from 430 to 320: "16:9 · 1K" stands as long as the name can be cut for it. */
export const NameGivesWay: Story = {
  render: () => <Names />,
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const holder = canvasElement.querySelector<HTMLElement>("[data-walk]")!;
    const forms = [...canvasElement.querySelectorAll('[data-slot="prompt-input"]')];
    let wider: Seen[] = [];
    for (let width = 430; width >= 320; width -= 2) {
      holder.style.width = `${width}px`;
      await nextFrames();
      const seenNow = forms.map((form, index) => {
        const { model, summary } = NAMES[index]!;
        const at = `${model}, ${summary?.length} at ${width}px`;
        inOneLine(form, at);
        const seen = seenIn(form);
        holds(seen, wider[index], at);
        return seen;
      });
      wider = seenNow;
      // The row the issue tells of: 336px wide, a name of 15 letters with its picture.
      if (width === 344) {
        await expect(
          box(forms[4]!.querySelector('[data-slot="prompt-input-actions"]')!).width,
        ).toBe(336);
        await expect(seenNow[4]).toMatchObject({ parts: [true, true], whole: false });
      }
    }
  },
};

/** As a test: with a short name a chip has the room that the outline would take. */
export const ChipBeforeTheOutline: Story = {
  render: () => (
    <div data-walk>
      <RowPrompt model="tiny" chips={["Huber"]} summary={["16:9", "1K"]} words={undefined} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const holder = canvasElement.querySelector<HTMLElement>("[data-walk]")!;
    const form = canvasElement.querySelector('[data-slot="prompt-input"]')!;
    const stages = new Set<string>();
    for (let width = 460; width >= 300; width -= 2) {
      holder.style.width = `${width}px`;
      await nextFrames();
      const { chips, picture, parts } = seenIn(form);
      if (parts[0]) stages.add(`${chips ? "chip" : "no chip"}, ${picture ? "outline" : "none"}`);
    }
    await expect([...stages]).toEqual(["chip, outline", "chip, none", "no chip, none"]);
  },
};

/** As a test, narrower and wider again: one row, nothing over anything, the order of what goes. */
export const Walk: Story = {
  render: () => <Rows />,
  play: async ({ canvasElement }) => {
    await walk(canvasElement);
  },
};

/** The same with the page's text at 200 %. */
export const WalkLargeText: Story = {
  render: () => <Rows />,
  play: async ({ canvasElement }) => {
    const { style } = document.documentElement;
    style.fontSize = "200%";
    try {
      await nextFrames();
      await walk(canvasElement);
    } finally {
      style.removeProperty("font-size");
    }
  },
};

/** The server's page as it stands before any script has run, as a policy without the nonce has it. */
function Served(row: Row) {
  return <div dangerouslySetInnerHTML={{ __html: renderToString(<RowPrompt {...row} />) }} />;
}

/** Without the script that measures it the row goes by a few fixed widths, until React is there. */
export const WithoutScript: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      {[800, 592, 448, 390, 320].map((width) => (
        <div key={width} data-width={width} className="flex flex-col gap-1" style={{ width }}>
          <Served />
          <Served chips={["Helle Flächen", "Huber"]} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const forms = [...canvasElement.querySelectorAll('[data-slot="prompt-input"]')];
    await expect(forms).toHaveLength(10);
    for (const form of forms) {
      const at = `at ${box(form).width}px`;
      await expect(form.querySelector("[data-gone]"), at).toBeNull();
      inOneLine(form, at);
      const seen = seenIn(form);
      must(seen.letters >= 4, `${at}, the model`, seen);
      must(seen.chips === 0 ? seen.counted === seen.set : seen.counted === 0, `${at}, chips`, seen);
    }
  },
};

/** As a test: the script in the server's page leaves the row exactly as React then finds it. */
export const ServerPage: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      {[800, 592, 448, 390, 320].map((width) => (
        <div key={width} style={{ width }}>
          <Served chips={["Helle Flächen", "Huber"]} nonce="only-once" />
          <RowPrompt chips={["Helle Flächen", "Huber"]} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    for (const script of canvasElement.querySelectorAll("script")) {
      await expect(script.nonce).toBe("only-once");
      // What the parser runs in a page, but not in `innerHTML`.
      const run = document.createElement("script");
      run.textContent = script.textContent;
      script.replaceWith(run);
    }
    await nextFrames();
    const forms = [...canvasElement.querySelectorAll('[data-slot="prompt-input"]')];
    await expect(forms).toHaveLength(10);
    for (let index = 0; index < forms.length; index += 2) {
      const [served, live] = [forms[index]!, forms[index + 1]!];
      const at = `at ${box(live).width}px`;
      await expect(served.querySelector("[data-gone]"), at).not.toBeNull();
      const places = (form: Element) =>
        facesIn(form).map((face) => [box(face).left, box(face).right].map(Math.round));
      await expect(places(served), at).toEqual(places(live));
      await expect(seenIn(served), at).toEqual(seenIn(live));
    }
  },
};

/**
 * As a test: a choice in the open sheet changes the words on the key, and with them what has room
 * in the row, but the sheet stays where it is under the finger.
 */
export const SheetStays: Story = {
  render: () => (
    <div data-walk className="flex h-[calc(100dvh-2rem)] flex-col justify-end">
      <RowPrompt open chips={["Helle Flächen", "Huber"]} />
    </div>
  ),
  play: async ({ canvasElement, userEvent }) => {
    await document.fonts.ready;
    const page = within(document.body);
    const holder = canvasElement.querySelector<HTMLElement>("[data-walk]")!;
    const sheet = await page.findByRole("dialog", { name: "Format und Größe" });
    const key = canvasElement.querySelector('[data-slot="prompt-input-settings"]')!;
    let moved = 0;
    for (const width of [560, 540, 520, 500, 480]) {
      holder.style.width = `${width}px`;
      await userEvent.click(page.getByRole("radio", { name: "Hoch" }));
      await waitFor(() => expect(getComputedStyle(sheet).scale).toBe("none"));
      await new Promise((done) => setTimeout(done, 500));
      const [stood, hung] = [box(key).left, box(sheet).left];
      await userEvent.click(page.getByRole("radio", { name: "Automatisch" }));
      await new Promise((done) => setTimeout(done, 500));
      moved = Math.max(moved, Math.abs(box(key).left - stood));
      await expect(box(sheet).left, `at ${width}px`).toBe(hung);
    }
    // Else this proves nothing.
    await expect(moved).toBeGreaterThan(5);
  },
};

/** As a test: in a window of another width the open sheet hangs where the row then has its key. */
export const SheetFindsItsKey: Story = {
  render: () => (
    <div data-walk className="flex h-[calc(100dvh-2rem)] flex-col justify-end">
      <RowPrompt open model="long" chips={["Helle Flächen", "Huber"]} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const holder = canvasElement.querySelector<HTMLElement>("[data-walk]")!;
    const sheet = await within(document.body).findByRole("dialog", { name: "Format und Größe" });
    const key = canvasElement.querySelector('[data-slot="prompt-input-settings"]')!;
    const away = () => box(sheet).left - box(key).left;
    const wide = window.innerWidth;
    // The window tells the sheet of its new width before the row has fitted itself to it.
    const turn = async (inner: number, width: number) => {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: inner });
      holder.style.width = `${width}px`;
      window.dispatchEvent(new Event("resize"));
      await new Promise((done) => setTimeout(done, 500));
    };
    try {
      await turn(wide, 560);
      await turn(wide - 1, 560);
      const stood = away();
      await turn(wide - 2, 380);
      await turn(wide - 1, 560);
      await expect(Math.abs(away() - stood)).toBeLessThan(1);
    } finally {
      Reflect.deleteProperty(window, "innerWidth");
      window.dispatchEvent(new Event("resize"));
    }
  },
};

/**
 * As a test: a chip that goes into the + key while the keyboard is on it, or in its open menu,
 * hands the keyboard to the + key and closes the menu.
 */
export const ChipGoesWithTheKeyboard: Story = {
  render: () => (
    <div data-walk className="flex h-[calc(100dvh-2rem)] flex-col justify-end">
      <RowPrompt chips={["Helle Flächen", "Huber"]} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    await document.fonts.ready;
    const page = within(document.body);
    const holder = canvasElement.querySelector<HTMLElement>("[data-walk]")!;
    const width = async (px: number) => {
      holder.style.width = `${px}px`;
      await nextFrames();
    };
    const add = canvas.getByRole("button", { name: /^Hinzufügen/ });
    const chip = () => canvas.getByRole("button", { name: "Stil: Helle Flächen" });

    await step("the cross of a chip that loses its name hands it to the chip", async () => {
      await width(800);
      canvas.getByRole("button", { name: "Helle Flächen entfernen" }).focus();
      await width(592);
      await expect(chip()).toHaveFocus();
    });
    await step("a chip that goes hands it to the + key", async () => {
      await width(400);
      await expect(add).toHaveFocus();
    });
    await step("so does its open menu, which closes", async () => {
      await width(592);
      await userEvent.click(chip());
      await page.findByRole("menu");
      await width(400);
      await waitFor(() => expect(page.queryByRole("menu")).toBeNull());
      await waitFor(() => expect(add).toHaveFocus());
      // And it does not open again once there is room.
      await width(592);
      await expect(page.queryByRole("menu")).toBeNull();
    });
  },
};

function Prices() {
  const [price, setPrice] = useState(9.99);
  const [summary, setSummary] = useState("4K");
  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={() => setPrice(10.49)}>
        Teurer
      </button>
      <button type="button" onClick={() => setSummary("2K")}>
        Kleiner
      </button>
      <div data-walk>
        <RowPrompt chips={["Helle Flächen", "Huber"]} price={price} summary={["16:9", summary]} />
      </div>
    </div>
  );
}

/** As a test: a price that gains a digit is measured once its place is open, not on the way. */
export const PriceGainsADigit: Story = {
  render: () => <Prices />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await document.fonts.ready;
    const holder = canvasElement.querySelector<HTMLElement>("[data-walk]")!;
    const form = canvasElement.querySelector('[data-slot="prompt-input"]')!;
    // The least width that has room for the chips.
    let width = 592;
    for (; width > 400; width--) {
      holder.style.width = `${width}px`;
      await nextFrames();
      if (seenIn(form).chips === 0) break;
    }
    holder.style.width = `${width + 1}px`;
    await nextFrames();
    await expect(seenIn(form).chips).toBe(2);
    await userEvent.click(canvas.getByRole("button", { name: "Teurer" }));
    await waitFor(() => expect(seenIn(form).chips).toBe(0));
    await new Promise((done) => setTimeout(done, 800));
    await expect(seenIn(form).whole).toBe(true);
    inOneLine(form, "10,49");
  },
};

/** As a test: words that change while none of them has room draw nothing over the outline. */
export const UnseenWordsChange: Story = {
  render: () => <Prices />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await document.fonts.ready;
    canvasElement.querySelector<HTMLElement>("[data-walk]")!.style.width = "270px";
    await nextFrames();
    const form = canvasElement.querySelector('[data-slot="prompt-input"]')!;
    await expect(seenIn(form).parts).toEqual([false, false]);
    // The letters that leave are drawn in it, and cut at its sides.
    const words = form.querySelector('[data-slot="ease-width"]')!;
    await userEvent.click(canvas.getByRole("button", { name: "Kleiner" }));
    await nextFrames();
    await expect(box(words).width).toBe(0);
    await expect(getComputedStyle(words).overflowX).toBe("clip");
    await expect(form.querySelector('[data-slot="prompt-input-settings"]')).toHaveAccessibleName(
      "Format und Größe: 16:9 · 2K",
    );
  },
};

/** As a test: a group with a second select and a second summary stays in its line. */
export const TwoOfEach: Story = {
  render: () => (
    <div data-walk>
      <RowPrompt model="long" chips={SHORT_CHIPS.slice(0, 1)} second />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const holder = canvasElement.querySelector<HTMLElement>("[data-walk]")!;
    const form = canvasElement.querySelector('[data-slot="prompt-input"]')!;
    const parts = new Set<number>();
    for (let width = 760; width >= 440; width -= 8) {
      holder.style.width = `${width}px`;
      await nextFrames();
      inOneLine(form, `at ${width}px`);
      const seen = seenIn(form);
      must(seen.letters >= 4 || seen.letters === 0, `at ${width}px, the model`, seen);
      parts.add(seen.parts.slice(0, 3).filter(Boolean).length);
    }
    // The first summary goes part by part, however few the second one has.
    await expect([...parts]).toEqual([3, 2, 1, 0]);
  },
};

/** As a test: a word that is narrower than the outline comes back at the width it went at. */
export const ShortWord: Story = {
  render: () => (
    <div data-walk>
      <RowPrompt model="long" summary={["S"]} words={undefined} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const holder = canvasElement.querySelector<HTMLElement>("[data-walk]")!;
    const form = canvasElement.querySelector('[data-slot="prompt-input"]')!;
    const at = async (width: number) => {
      holder.style.width = `${width}px`;
      await nextFrames();
      return seenIn(form);
    };
    let width = 440;
    while ((await at(width)).parts[0]) width--;
    // The name was cut before it went.
    await expect(await at(width + 1)).toMatchObject({ whole: false, parts: [true] });
    await expect((await at(width)).parts).toEqual([false]);
    await expect((await at(width + 1)).parts).toEqual([true]);
  },
};

/** As a test: a width the page gave the row does not get in the way of measuring it. */
export const OwnWidth: Story = {
  render: () => (
    <div data-walk className="flex flex-col gap-3">
      {[undefined, "w-full", "max-w-lg"].map((className) => (
        <RowPrompt key={className} chips={["Helle Flächen", "Huber"]} className={className} />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const holder = canvasElement.querySelector<HTMLElement>("[data-walk]")!;
    for (const width of [500, 448, 390, 320, 448]) {
      holder.style.width = `${width}px`;
      await nextFrames();
      const [plain, ...own] = [...canvasElement.querySelectorAll('[data-slot="prompt-input"]')];
      for (const form of own) {
        await expect(seenIn(form), `at ${width}px`).toEqual(seenIn(plain!));
      }
    }
  },
};

const OwnKeys = ({ width }: { width: number }) => (
  <div style={{ width }}>
    <RowPrompt chips={["Helle Flächen", "Huber"]} ownKey />
  </div>
);

function Dragged() {
  const [width, setWidth] = useState(640);
  return (
    <div className="flex flex-col gap-3">
      <input
        type="range"
        aria-label="Breite"
        min={320}
        max={640}
        value={width}
        onChange={(event) => setWidth(Number(event.target.value))}
      />
      <OwnKeys width={width} />
      <OwnKeys key={width} width={width} />
    </div>
  );
}

/**
 * As a test: a key of the page's own that loses its word at some width is measured anew, so a row
 * that was dragged to a width stands as one that opened at it.
 */
export const OwnKeyGoesByWidth: Story = {
  render: () => <Dragged />,
  play: async ({ canvas, canvasElement }) => {
    await document.fonts.ready;
    for (const width of [600, 500, 470, 440, 400, 360, 400, 440, 470, 500, 600]) {
      await fireEvent.change(canvas.getByRole("slider"), { target: { value: width } });
      await nextFrames();
      const [dragged, opened] = canvasElement.querySelectorAll('[data-slot="prompt-input"]');
      inOneLine(dragged!, `at ${width}px`);
      await expect(seenIn(dragged!), `at ${width}px`).toEqual(seenIn(opened!));
    }
  },
};

/** As a test: what is typed changes nothing in the row, so no letter costs a measurement. */
export const TypingMeasuresNothing: Story = {
  render: () => (
    <div style={{ width: 480 }}>
      <RowPrompt chips={["Helle Flächen", "Huber"]} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    await document.fonts.ready;
    await nextFrames();
    const row = canvasElement.querySelector('[data-slot="prompt-input-actions"]')!;
    let written = 0;
    const watch = new MutationObserver((records) => (written += records.length));
    watch.observe(row, { attributes: true });
    await userEvent.type(canvas.getByRole("textbox"), "Eine Werkbank");
    await nextFrames();
    await expect(written).toBe(0);
    watch.disconnect();
  },
};
