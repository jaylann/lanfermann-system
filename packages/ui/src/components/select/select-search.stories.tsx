import { AiBrain01Icon, FlashIcon, ImageIcon, MicIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { expect, screen, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { ButtonGroup } from "@/components/button-group/button-group";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/dialog/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/field/field";
import { Input } from "@/components/input/input";
import {
  PromptInput,
  PromptInputActions,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/prompt-input/prompt-input";
import { PromptInputMenu } from "@/components/prompt-input/prompt-input-options";
import { PromptInputSettings } from "@/components/prompt-input/prompt-input-settings";

import {
  Select,
  SelectContent,
  type SelectOption,
  type SelectOptionGroup,
  SelectTrigger,
} from "./select";

const meta = {
  title: "Components/Select/Search",
  parameters: {
    layout: "padded",
    visual: {
      viewport: { width: 640, height: 480 },
      clip: "viewport",
      target: '[data-slot="select-trigger"]',
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const FEW: SelectOption[] = [
  { value: "ahorn-2", label: "Ahorn 2" },
  { value: "ahorn-2-mini", label: "Ahorn 2 Mini" },
  { value: "birke", label: "Birke" },
  { value: "eiche-4", label: "Eiche 4" },
  { value: "eiche-4-lang", label: "Eiche 4 Lang" },
  { value: "kiefer", label: "Kiefer" },
  { value: "laerche", label: "Lärche" },
  { value: "ulme-1", label: "Ulme 1" },
];

const TREES =
  "Ahorn Birke Buche Douglasie Eberesche Eibe Eiche Erle Esche Espe Fichte Ginkgo Hainbuche Hasel Holunder Kastanie Kiefer Kirsche Lärche Linde Mammutbaum Mehlbeere Mispel Nussbaum Pappel Platane Quitte Robinie Rosskastanie Schlehe Schwarzerle Silberweide Speierling Stechpalme Tanne Traubeneiche Ulme Wacholder Weide Zeder".split(
    " ",
  );
const KINDS = ["1", "2", "2 Mini", "2 Lang", "3 Vorschau"];

/** Two hundred models, as an account with many providers lists them. */
const MANY: SelectOption[] = TREES.flatMap((tree) =>
  KINDS.map((kind) => ({ value: `${tree} ${kind}`, label: `${tree} ${kind}` })),
);

const GROUPS: SelectOptionGroup[] = [
  { value: "Zuletzt genutzt", items: FEW.slice(3, 5) },
  { value: "Nordlicht", items: MANY.slice(0, 12) },
  { value: "Südwind", items: MANY.slice(60, 80) },
];

const DETAILED: SelectOption[] = [
  { value: "ahorn-2", label: "Ahorn 2", icon: AiBrain01Icon, detail: "0,04 €" },
  { value: "ahorn-2-mini", label: "Ahorn 2 Mini", icon: FlashIcon, detail: "0,01 €" },
  { value: "birke", label: "Birke", icon: ImageIcon, detail: "0,12 €" },
  { value: "eiche-4", label: "Eiche 4", icon: AiBrain01Icon, detail: "0,06 €" },
  { value: "eiche-4-lang", label: "Eiche 4 Lang", icon: AiBrain01Icon, detail: "0,09 €" },
  { value: "kiefer", label: "Kiefer", icon: ImageIcon, detail: "0,08 €" },
  { value: "laerche", label: "Lärche", icon: MicIcon, detail: "0,02 €" },
  { value: "ulme-1", label: "Ulme 1", icon: FlashIcon, detail: "0,01 €" },
];

const LONG: SelectOption[] = [
  ...FEW,
  { value: "mammut", label: "Mammutbaum 3 Vorschau mit langem Gedächtnis und Bildern" },
];

type ModelProps = {
  items: readonly SelectOption[] | readonly SelectOptionGroup[];
  value: string | null;
  open?: boolean;
  /** Not modal, for a sheet that stands open in a picture. */
  still?: boolean;
  disabled?: boolean;
  side?: "top" | "bottom";
  searchPlaceholder?: string;
  className?: string;
};

function Model({
  items,
  value,
  open,
  still = open,
  disabled,
  side,
  searchPlaceholder = "z. B. Ahorn",
  className,
}: ModelProps) {
  const [model, setModel] = useState(value);
  return (
    <Select
      search
      items={items}
      value={model}
      onValueChange={setModel}
      defaultOpen={open}
      modal={still ? false : undefined}
      disabled={disabled}
    >
      <SelectTrigger aria-label="Modell" placeholder="Modell wählen" className={className} />
      <SelectContent
        side={side}
        searchLabel="Modell suchen"
        searchPlaceholder={searchPlaceholder}
        empty="Kein Modell gefunden."
      />
    </Select>
  );
}

/** The row under a prompt at the foot of the window: the sheet opens upwards. */
function PromptRow(props: ModelProps) {
  return (
    <div className="flex h-[calc(100dvh-2rem)] flex-col justify-end">
      <PromptInput onSubmit={() => undefined} disabled={props.disabled}>
        <PromptInputTextarea label="Nachricht" placeholder="z. B. Fasse das Angebot zusammen" />
        <PromptInputActions>
          <PromptInputMenu attach />
          <ButtonGroup aria-label="Einstellungen" disabled={props.disabled}>
            <Model side="top" {...props} />
            <PromptInputSettings label="Antwort" summary="Kurz">
              <span>Kurz oder ausführlich</span>
            </PromptInputSettings>
          </ButtonGroup>
          <PromptInputSubmit />
        </PromptInputActions>
      </PromptInput>
    </div>
  );
}

/** One field among others: the sheet opens downwards. */
function AgentForm(props: ModelProps) {
  return (
    <div className="flex w-80 flex-col gap-5">
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input defaultValue="Angebote prüfen" />
      </Field>
      <Field>
        <FieldLabel nativeLabel={false} render={<div />}>
          Modell
        </FieldLabel>
        <Model className="w-full" {...props} />
        <FieldDescription>Es liest jedes neue Angebot.</FieldDescription>
      </Field>
      <Button className="self-start">Speichern</Button>
    </div>
  );
}

/** Opens the sheet and types into its search, for a picture: a letter on the key opens it. */
function Typing({ text, children }: { text: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState(true);
  useEffect(() => {
    const key = box.current?.querySelector<HTMLElement>('[data-slot="select-trigger"]');
    key?.focus();
    key?.dispatchEvent(
      new KeyboardEvent("keydown", { key: text.charAt(0), bubbles: true, cancelable: true }),
    );
    let frame = 0;
    const type = () => {
      const input = document.querySelector<HTMLInputElement>('[data-slot="select-search-input"]');
      if (!input) {
        frame = requestAnimationFrame(type);
        return;
      }
      input.setRangeText(text, 0, input.value.length, "end");
      input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
      setPending(false);
    };
    frame = requestAnimationFrame(type);
    return () => cancelAnimationFrame(frame);
  }, [text]);
  return (
    <div ref={box} data-visual-pending={pending ? "" : undefined}>
      {children}
    </div>
  );
}

const alone = (children: ReactNode) => <div className="flex">{children}</div>;

/** A key that says what is chosen; its sheet is typed into as soon as it opens. */
export const Default: Story = {
  parameters: {
    visual: {
      viewport: { width: 400, height: 460 },
      motion: [{ name: "open", click: '[data-slot="select-trigger"]', frames: 8 }],
    },
  },
  render: () => alone(<Model items={MANY} value="Kiefer 2" />),
};

/** In the row of a prompt, out of two hundred: the search stands at the key, the list over it. */
export const InRow: Story = {
  parameters: {
    visual: {
      motion: [{ name: "type", click: '[data-slot="select-search-input"]', type: "larche 2" }],
    },
  },
  render: () => <PromptRow items={MANY} value="Kiefer 2" open />,
};

/** Something is typed: the sheet holds what was found, and the search has not moved. */
export const Typed: Story = {
  parameters: {
    visual: {
      motion: [{ name: "clear", click: '[data-slot="select-search-clear"]' }],
    },
  },
  render: () => (
    <Typing text="larche 2">
      <PromptRow items={MANY} value="Kiefer 2" still />
    </Typing>
  ),
};

/** One is left: Enter takes it. */
export const OneMatch: Story = {
  render: () => (
    <Typing text="zeder 3">
      <PromptRow items={MANY} value="Kiefer 2" still />
    </Typing>
  ),
};

/** Nothing matches: the sheet says so, in words that name what was looked for. */
export const NothingFound: Story = {
  render: () => (
    <Typing text="Zimt">
      <PromptRow items={MANY} value="Kiefer 2" still />
    </Typing>
  ),
};

/** Out of eight: all of them stand there. */
export const Few: Story = {
  render: () => <PromptRow items={FEW} value="eiche-4" open />,
};

/** Under headings; a heading goes with its last row while something is typed. */
export const Grouped: Story = {
  render: () => <PromptRow items={GROUPS} value="eiche-4" open />,
};

/** A long name gives way in the key, and in its row. */
export const LongName: Story = {
  parameters: { visual: { viewport: { width: 390, height: 480 } } },
  render: () => <PromptRow items={LONG} value="mammut" open />,
};

/** As one field of a form: downwards the search is the sheet's first line. */
export const OpensDown: Story = {
  parameters: { visual: { viewport: { width: 400, height: 560 } } },
  render: () => <AgentForm items={MANY} value="Kiefer 2" open />,
};

/** With a symbol and a price: the chosen one stands on the tint. */
export const Detailed: Story = {
  parameters: { visual: { viewport: { width: 400, height: 400 } } },
  render: () => alone(<Model items={DETAILED} value="eiche-4" open />),
};

/** Nothing chosen yet, and no example given: the search says „Suchen“. */
export const NothingChosen: Story = {
  parameters: { visual: { viewport: { width: 400, height: 400 } } },
  render: () =>
    alone(
      <Select search items={FEW} defaultOpen modal={false}>
        <SelectTrigger aria-label="Modell" placeholder="Modell wählen" />
        <SelectContent />
      </Select>,
    ),
};

/** Several can be chosen: the sheet stays open, and each row taken empties the search. */
export const Multiple: Story = {
  parameters: { visual: { viewport: { width: 400, height: 400 } } },
  render: () =>
    alone(
      <Select
        search
        multiple
        items={FEW}
        defaultValue={["birke", "eiche-4", "eiche-4-lang"]}
        defaultOpen
        modal={false}
      >
        <SelectTrigger aria-label="Modelle" className="w-64" />
        <SelectContent
          searchLabel="Modell suchen"
          searchPlaceholder="z. B. Ahorn"
          empty="Kein Modell gefunden."
        />
      </Select>,
    ),
};

/** It cannot be opened: flat, as every key. */
export const Disabled: Story = {
  parameters: { visual: { viewport: { width: 400, height: 120 }, clip: "content" } },
  render: () => alone(<Model items={FEW} value="eiche-4" disabled />),
};

const search = () => screen.getByRole<HTMLInputElement>("searchbox", { name: "Modell suchen" });
const list = () => screen.getByRole("listbox", { name: "Auswahl" });
const options = () => within(list()).getAllByRole("option");
const marked = () => list().querySelector<HTMLElement>("[data-highlighted]");
const closed = () => waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
const settled = (element: Element) =>
  Promise.all(element.getAnimations({ subtree: true }).map((running) => running.finished));

/** Whether a row stands whole inside the list's view. */
function inSight(row: HTMLElement | null) {
  const view = list().getBoundingClientRect();
  const at = row?.getBoundingClientRect();
  return at !== undefined && at.top >= view.top - 1 && at.bottom <= view.bottom + 1;
}

/**
 * The keyboard path, as a test: the sheet opens on the chosen one with the caret in its search,
 * typing marks the first match and Enter takes it, Escape changes nothing, and the focus goes
 * back to the key.
 */
export const Keyboard: Story = {
  render: () => alone(<Model items={MANY} value="Kiefer 2" />),
  play: async ({ canvas, userEvent, step }) => {
    const key = canvas.getByRole("combobox", { name: "Modell" });

    await step("A press opens it on the chosen one, the caret in the search", async () => {
      await userEvent.click(key);
      await waitFor(() => expect(search()).toHaveFocus());
      await waitFor(() => expect(marked()).toHaveTextContent(/^Kiefer 2$/));
      await waitFor(() => expect(inSight(marked())).toBe(true));
      await userEvent.keyboard("{Enter}");
      await closed();
      await expect(key).toHaveTextContent("Kiefer 2");
      await waitFor(() => expect(key).toHaveFocus());
    });

    await step("Typing finds without an umlaut and marks the first match", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await waitFor(() => expect(search()).toHaveFocus());
      await userEvent.keyboard("larche 2");
      await waitFor(() => expect(options()).toHaveLength(3));
      await waitFor(() => expect(marked()).toHaveTextContent(/^Lärche 2$/));
    });

    await step("The mark stays when the pointer leaves the list; Enter takes the row", async () => {
      await userEvent.hover(options()[2]!);
      await expect(marked()).toHaveTextContent("Lärche 2 Lang");
      await userEvent.unhover(options()[2]!);
      await expect(marked()).toHaveTextContent("Lärche 2 Lang");
      await userEvent.keyboard("{Enter}");
      await closed();
      await expect(key).toHaveTextContent("Lärche 2 Lang");
      await waitFor(() => expect(key).toHaveFocus());
    });

    await step("Nothing found says so, and Escape keeps the choice", async () => {
      await userEvent.click(key);
      await waitFor(() => expect(search()).toHaveFocus());
      await expect(search()).toHaveValue("");
      await userEvent.keyboard("Zimt");
      await waitFor(() => expect(screen.getByText("Kein Modell gefunden.")).toBeVisible());
      await userEvent.keyboard("{Escape}");
      await closed();
      await expect(key).toHaveTextContent("Lärche 2 Lang");
      await waitFor(() => expect(key).toHaveFocus());
    });
  },
};

/**
 * As a test: whoever chose with the keyboard and goes on writing has the focus on the key. The
 * letters open the sheet and stand in its search; nothing is chosen by them. A command is no
 * letter, and a plain `Select` keeps choosing by the first letter.
 */
export const LettersOnTheKey: Story = {
  render: () => (
    <div className="flex gap-4">
      <Model items={MANY} value="Eiche 2" />
      <Select items={FEW} defaultValue="birke">
        <SelectTrigger aria-label="Ohne Suche" />
        <SelectContent />
      </Select>
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const key = canvas.getByRole("combobox", { name: "Modell" });
    key.focus();

    await step("Letters open the sheet and are typed, and nothing is chosen", async () => {
      await userEvent.keyboard("fasse das");
      await waitFor(() => expect(search()).toHaveFocus());
      await expect(search()).toHaveValue("fasse das");
      await expect(key).toHaveTextContent("Eiche 2");
      await waitFor(() => expect(screen.getByText("Kein Modell gefunden.")).toBeVisible());
      await userEvent.keyboard("{Escape}");
      await closed();
      await expect(key).toHaveTextContent("Eiche 2");
      await waitFor(() => expect(key).toHaveFocus());
    });

    await step("The next sheet starts empty", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(search()).toHaveFocus());
      await expect(search()).toHaveValue("");
      await userEvent.keyboard("{Escape}");
      await closed();
    });

    await step("A command opens nothing", async () => {
      await userEvent.keyboard("{Meta>}c{/Meta}{Control>}c{/Control}");
      await expect(key).toHaveAttribute("aria-expanded", "false");
    });

    await step("A plain select chooses by the letter", async () => {
      const plain = canvas.getByRole("combobox", { name: "Ohne Suche" });
      plain.focus();
      await userEvent.keyboard("k");
      await expect(plain).toHaveTextContent("Kiefer");
      await expect(plain).toHaveAttribute("aria-expanded", "false");
    });
  },
};

/**
 * As a test: with little room below the key the sheet opens upwards, and stays there although
 * the few rows that are left while something is typed would fit below. The search keeps its place
 * in every frame.
 */
export const KeepsItsSide: Story = {
  parameters: { visual: { viewport: { width: 400, height: 640 } } },
  render: () => (
    <div className="flex h-[calc(100dvh-2rem)] flex-col justify-end pb-48">
      <Model items={MANY} value="Kiefer 2" className="self-start" />
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    await userEvent.click(canvas.getByRole("combobox", { name: "Modell" }));
    await waitFor(() => expect(search()).toHaveFocus());
    const sheet = search().closest<HTMLElement>('[data-slot="select-content"]')!;
    const line = sheet.querySelector<HTMLElement>('[data-slot="select-search"]')!;
    await waitFor(() => expect(sheet).toHaveAttribute("data-side", "top"));
    await settled(sheet);

    const sides = new Set<string | undefined>();
    const places: number[] = [];
    let frame = 0;
    const watch = () => {
      sides.add(sheet.dataset.side);
      places.push(line.getBoundingClientRect().bottom);
      frame = requestAnimationFrame(watch);
    };
    watch();

    await step("Typed down to three rows, and deleted again", async () => {
      const height = sheet.offsetHeight;
      await userEvent.keyboard("larche 2");
      await waitFor(() => expect(options()).toHaveLength(3));
      await settled(sheet);
      await expect(sheet.offsetHeight).toBeLessThan(height / 2);
      await userEvent.clear(search());
      await waitFor(() => expect(options().length).toBeGreaterThan(100));
      await settled(sheet);
      await expect(sheet.offsetHeight).toBe(height);
    });

    cancelAnimationFrame(frame);
    await expect([...sides]).toEqual(["top"]);
    await expect(Math.max(...places) - Math.min(...places)).toBeLessThan(0.5);

    await step("A press beside the sheet, in the room it left free, closes it", async () => {
      await userEvent.keyboard("larche 2");
      await waitFor(() => expect(options()).toHaveLength(3));
      await settled(sheet);
      const { left, top } = sheet.getBoundingClientRect();
      const free = document.elementFromPoint(left + 20, top - 40)!;
      await expect(sheet.parentElement!.contains(free)).toBe(false);
      await userEvent.click(free);
      await closed();
    });
  },
};

/**
 * As a test: once what was typed is gone, the chosen row is marked again and in sight, so Enter
 * changes nothing. With several to choose, the row just taken keeps the mark.
 */
export const MarksTheChosenAgain: Story = {
  render: () => (
    <div className="flex gap-4">
      <Model items={MANY} value="Kiefer 2" />
      <Select search multiple items={MANY} defaultValue={["Birke 1"]}>
        <SelectTrigger aria-label="Modelle" className="w-64" />
        <SelectContent searchLabel="Modell suchen" />
      </Select>
    </div>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const key = canvas.getByRole("combobox", { name: "Modell" });

    await step("Deleted letter by letter, or with the cross", async () => {
      await userEvent.click(key);
      await waitFor(() => expect(search()).toHaveFocus());
      await userEvent.keyboard("ul");
      await waitFor(() => expect(marked()).toHaveTextContent("Ulme 1"));
      await userEvent.keyboard("{Backspace}{Backspace}");
      await waitFor(() => expect(marked()).toHaveTextContent(/^Kiefer 2$/));
      await expect(inSight(marked())).toBe(true);
      await userEvent.keyboard("ul");
      await waitFor(() => expect(marked()).toHaveTextContent("Ulme 1"));
      await userEvent.click(document.querySelector('[data-slot="select-search-clear"]')!);
      await waitFor(() => expect(marked()).toHaveTextContent(/^Kiefer 2$/));
      await expect(inSight(marked())).toBe(true);
    });

    await step("A space that is left over is no text", async () => {
      await userEvent.keyboard("u ");
      await waitFor(() => expect(marked()).not.toHaveTextContent(/^Kiefer 2$/));
      await userEvent.type(search(), "{Backspace}", { initialSelectionStart: 1 });
      await expect(search()).toHaveValue(" ");
      await waitFor(() => expect(marked()).toHaveTextContent(/^Kiefer 2$/));
      await userEvent.keyboard("{Enter}");
      await closed();
      await expect(key).toHaveTextContent("Kiefer 2");
    });

    await step("Several: the row just taken keeps the mark", async () => {
      const several = canvas.getByRole("combobox", { name: "Modelle" });
      await userEvent.click(several);
      await waitFor(() => expect(search()).toHaveFocus());
      await userEvent.keyboard("ulme 2 lang{Enter}");
      await waitFor(() => expect(search()).toHaveValue(""));
      await waitFor(() => expect(marked()).toHaveTextContent("Ulme 2 Lang"));
      await waitFor(() => expect(inSight(marked())).toBe(true));
      await expect(several).toHaveTextContent("Birke 1, Ulme 2 Lang");
      await userEvent.keyboard("{Escape}");
      await closed();
    });
  },
};

/** As a test: the first match cannot be chosen, so Enter takes the first that can be. */
export const PassesWhatCannotBeChosen: Story = {
  render: () =>
    alone(
      <Model
        items={FEW.map((model) => ({ ...model, disabled: model.value === "eiche-4" }))}
        value="birke"
      />,
    ),
  play: async ({ canvas, userEvent }) => {
    const key = canvas.getByRole("combobox", { name: "Modell" });
    await userEvent.click(key);
    await waitFor(() => expect(search()).toHaveFocus());
    await userEvent.keyboard("eiche");
    await waitFor(() => expect(options()).toHaveLength(2));
    await waitFor(() => expect(marked()).toHaveTextContent("Eiche 4 Lang"));
    await userEvent.keyboard("{Enter}");
    await closed();
    await expect(key).toHaveTextContent("Eiche 4 Lang");
  },
};

/**
 * As a test: the window is made smaller while the sheet is open, as a phone's keyboard does. The
 * sheet has no room left under its key, so it goes to the other side instead of showing nothing.
 */
export const LosesItsRoom: Story = {
  render: () => <div className="pt-60">{alone(<Model items={MANY} value="Kiefer 2" still />)}</div>,
  play: async ({ canvas, userEvent }) => {
    const frame = window.frameElement as HTMLElement | null;
    // Opened on its own, outside a frame, a page cannot change its window.
    if (!frame) return;
    const { height } = frame.style;
    try {
      frame.style.height = "760px";
      await waitFor(() => expect(window.innerHeight).toBe(760));
      await userEvent.click(canvas.getByRole("combobox", { name: "Modell" }));
      await waitFor(() => expect(search()).toHaveFocus());
      const sheet = search().closest<HTMLElement>('[data-slot="select-content"]')!;
      await expect(sheet).toHaveAttribute("data-side", "bottom");
      await settled(sheet);
      frame.style.height = "380px";
      await waitFor(() => expect(sheet).toHaveAttribute("data-side", "top"));
      await waitFor(() => expect(list().offsetHeight).toBeGreaterThan(150));
      await userEvent.keyboard("larche 2");
      await waitFor(() => expect(options()).toHaveLength(3));
      await settled(sheet);
      await expect(sheet).toHaveAttribute("data-side", "top");
      await expect(inSight(options()[2]!)).toBe(true);
      await userEvent.keyboard("{Escape}");
      await closed();
    } finally {
      frame.style.height = height;
    }
  },
};

/**
 * As a test, in the form of a dialog: Escape closes the sheet and not the dialog, Enter takes a
 * row or does nothing and never sends the form, and the form carries the choice, not the search.
 */
export const InDialog: Story = {
  render: function Render() {
    const [sent, setSent] = useState<string[]>([]);
    return (
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Neuer Agent</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <form
              className="flex flex-col items-start gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                const names = [...new FormData(event.currentTarget).keys()];
                const chosen = new FormData(event.currentTarget).get("modell") as string;
                setSent((before) => [...before, `${names.join(",")}: ${chosen}`]);
              }}
            >
              <Select search name="modell" items={FEW} defaultValue="birke">
                <SelectTrigger aria-label="Modell" />
                <SelectContent searchLabel="Modell suchen" />
              </Select>
              <Button type="submit">Speichern</Button>
              <output>{sent.join(" ")}</output>
            </form>
          </DialogBody>
        </DialogContent>
      </Dialog>
    );
  },
  play: async ({ userEvent, step }) => {
    const key = await screen.findByRole("combobox", { name: "Modell" });
    const dialog = key.closest<HTMLElement>('[role="dialog"]')!;
    const sent = () => dialog.querySelector("output")!;

    await step("Enter with nothing found, then Escape", async () => {
      await userEvent.click(key);
      await waitFor(() => expect(search()).toHaveFocus());
      await userEvent.keyboard("Zimt{Enter}");
      await expect(search()).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      await closed();
      await expect(dialog).toBeVisible();
      await waitFor(() => expect(key).toHaveFocus());
    });

    await step("Enter takes a row", async () => {
      await userEvent.keyboard("kie{Enter}");
      await closed();
      await expect(key).toHaveTextContent("Kiefer");
      await expect(sent()).toBeEmptyDOMElement();
      await userEvent.click(within(dialog).getByRole("button", { name: "Speichern" }));
      await expect(sent()).toHaveTextContent("modell: kiefer");
    });
  },
};
