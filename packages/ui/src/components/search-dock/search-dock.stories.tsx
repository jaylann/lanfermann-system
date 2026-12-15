import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { kindOf } from "@/components/attachment/kinds";
import { FILES, SEE_THROUGH } from "@/components/file-tile/story-files";

import { SearchDock, type SearchDockItem } from "./search-dock";
import { QuoteList, sampleFilters, sampleQuickFilters } from "./search-dock-sample";

const meta = {
  title: "Components/SearchDock",
  parameters: {
    layout: "fullscreen",
    visual: {
      viewport: { width: 900, height: 640 },
      clip: "viewport",
      target: '[data-slot="search-dock-item"]',
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const dock = '[data-slot="search-dock"]';
/** What Enter on the words hands the page, in the `Keyboard` story. */
const submitted = fn();

/**
 * A list of quotes with nothing searched for: the dock waits under the page, out of sight, and
 * F (or `/`) raises it. On a touch screen a round key stands at the foot instead.
 */
export const Default: Story = {
  render: () => <QuoteList />,
};

/**
 * Open, with words typed and a filter on: the filter is a chip in the field, the suggestions
 * stand on a sheet above it (the quotes that match nearest the field, then the searches made
 * before, then the filters), and the count says what the list shows. Leave the field and the
 * dock becomes the pill that says what is searched for, as one shape.
 */
export const Open: Story = {
  render: () => (
    <QuoteList defaultOpen start={{ text: "mu", tokens: [{ key: "status", value: "offen" }] }} />
  ),
};

/**
 * Two filters in the field. Take the first away: it fades where it stood, and the other and the
 * words glide into its place.
 */
export const Filters: Story = {
  render: () => (
    <QuoteList
      defaultOpen
      start={{ text: "", tokens: [{ key: "status", value: "offen" }, { key: "overdue" }] }}
    />
  ),
  parameters: {
    visual: {
      motion: [
        {
          name: "leave",
          click: '[data-slot="chip-place"]:nth-child(1) [data-slot="chip-remove"]',
          frames: 8,
        },
      ],
    },
  },
};

/** The suggestions in the dock itself, which grows upward from its field (`attached`). */
export const Attached: Story = {
  render: () => (
    <QuoteList
      suggestions="attached"
      defaultOpen
      start={{ text: "mu", tokens: [{ key: "status", value: "offen" }] }}
    />
  ),
};

/**
 * As a test, in a small phone's window (320px): the suggestions in the dock are rows wider than
 * the window when written out in full. The dock keeps 8px off both edges and its rows shorten
 * their text, rather than the dock reaching past the window's edge.
 */
export const AttachedNarrow: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  render: () => (
    <QuoteList
      suggestions="attached"
      defaultOpen
      start={{ text: "mu", tokens: [{ key: "status", value: "offen" }] }}
    />
  ),
  play: async ({ canvasElement }) => {
    await waitFor(async () => {
      const box = canvasElement.querySelector(dock)?.getBoundingClientRect();
      if (!box) throw new Error("The dock is not drawn");
      const rows = canvasElement.querySelectorAll('[data-slot="search-dock-item"]');
      await expect(rows.length).toBeGreaterThan(0);
      await expect(box.left).toBeGreaterThanOrEqual(7.5);
      await expect(box.right).toBeLessThanOrEqual(window.innerWidth - 7.5);
      for (const row of Array.from(rows)) {
        await expect(row.getBoundingClientRect().right).toBeLessThanOrEqual(box.right);
      }
    });
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

/** One wash that glides from row to row (`highlight="travel"`): point at the rows. */
export const Travelling: Story = {
  render: () => <QuoteList highlight="travel" defaultOpen start={{ text: "rei", tokens: [] }} />,
  parameters: {
    visual: { target: '[data-slot="search-dock-item"][data-kind="item"]' },
  },
};

/** A filter's name and a colon: only its choices are suggested, and Tab takes the one meant. */
export const FilterKey: Story = {
  render: () => <QuoteList defaultOpen start={{ text: "status:", tokens: [] }} />,
};

/**
 * Nothing typed: the searches made before, and the quick filters under the field. Type and the
 * dock grows upward to its suggestions with the field held where it is; the count arrives.
 */
export const Recent: Story = {
  render: () => <QuoteList defaultOpen />,
  parameters: {
    visual: {
      motion: [
        { name: "grow", click: '[data-slot="search-dock-input"]', type: "mu", frames: 8 },
        { name: "filter", click: '[data-slot="search-dock-quick-filter"]', frames: 6 },
      ],
    },
  },
};

/** A file as a suggestion: its name, its folder before it, its size at the end, its picture. */
const fileItem = (
  file: { name: string; type?: string; src?: string },
  folder: string,
  size: string,
): SearchDockItem => ({
  value: `${folder}/${file.name}`,
  label: file.name,
  prefix: `${folder}/`,
  thumb: { kind: kindOf(file), src: file.src, name: file.name, type: file.type },
  detail: size,
  action: "Öffnen",
});

/**
 * What the files of a website's assets offer for „gbar“: photos, a see-through mark, a document
 * and a video without a picture, and a picture that does not load.
 */
const FOUND_FILES: SearchDockItem[] = [
  fileItem(FILES[0]!, "blogs/building-gbar", "184 KB"),
  fileItem(SEE_THROUGH[0]!, "marke/gbar", "2 KB"),
  fileItem(FILES[4]!, "angebote/gbar", "2,4 MB"),
  fileItem(FILES[7]!, "blogs/building-gbar", "18,2 MB"),
  fileItem(
    { name: "hero_alt.webp", type: "image/webp", src: "data:image/webp;base64,AAAA" },
    "blogs/building-gbar",
    "96 KB",
  ),
];

/** A search made before, so a row with a symbol stands above the rows with pictures. */
const FILE_SEARCHES = [{ id: "logo", text: "gbar logo", tokens: [] }];

/** A file browser's search: its suggestions are files, each with its own small picture. */
function FileSearch() {
  return (
    <div className="relative h-dvh overflow-hidden bg-ground p-6">
      <SearchDock
        position="absolute"
        defaultOpen
        defaultValue={{ text: "gbar", tokens: [] }}
        recent={FILE_SEARCHES}
        items={FOUND_FILES}
        count={FOUND_FILES.length}
        placeholder="Dateien durchsuchen"
      />
    </div>
  );
}

/**
 * Files found, each with its picture in the symbol's place (`thumb`): a photo fills its square,
 * a see-through mark lies on the checker, a document and a video show their kind's symbol, and
 * a picture that does not load gives way to its kind's symbol too. The row keeps its height and
 * its label starts where the row with a symbol above it starts.
 */
export const Thumbnails: Story = {
  render: () => <FileSearch />,
};

/** As a test: the pictures are 24px, carry no mark, and leave rows and labels where they were. */
export const ThumbnailRows: Story = {
  render: () => <FileSearch />,
  play: async ({ canvasElement }) => {
    const rowOf = (kind: string) =>
      Array.from(
        canvasElement.querySelectorAll<HTMLElement>(
          `[data-slot="search-dock-item"][data-kind="${kind}"]`,
        ),
      );
    await waitFor(() => expect(rowOf("item")).toHaveLength(FOUND_FILES.length));
    const [recent] = rowOf("recent");
    if (!recent) throw new Error("the story has no search made before");
    const labelStart = (row: HTMLElement) => row.children[1]!.getBoundingClientRect().left;

    for (const row of rowOf("item")) {
      const thumb = row.querySelector<HTMLElement>('[data-slot="file-thumb"]');
      if (!thumb) throw new Error("a found file has no picture");
      await expect(thumb.getBoundingClientRect().height).toBe(24);
      await expect(row.querySelector('[data-slot="file-thumb-mark"]')).toBeNull();
      await expect(row.getBoundingClientRect().height).toBe(recent.getBoundingClientRect().height);
      await expect(Math.abs(labelStart(row) - labelStart(recent))).toBeLessThanOrEqual(0.5);
    }

    // The picture that does not load gives way to its kind's symbol.
    const broken = rowOf("item").at(-1)!;
    await waitFor(() => expect(broken.querySelector("img")).toBeNull());
    await expect(broken.querySelector('[data-slot="file-kind-symbol"]')).not.toBeNull();
  },
};

/** The list is on its way: the search symbol gives way to the arc, and the count waits. */
export const Busy: Story = {
  render: () => <QuoteList defaultOpen busy start={{ text: "theke", tokens: [] }} />,
};

/**
 * Closed while something is searched for: a pill at the foot says what, and how many it found.
 * A press opens the dock again; the cross clears the search.
 */
export const Pill: Story = {
  render: () => <QuoteList start={{ text: "mimi", tokens: [{ key: "status", value: "offen" }] }} />,
  parameters: {
    visual: {
      target: '[data-slot="search-dock-pill-open"]',
      motion: [
        { name: "reopen", click: '[data-slot="search-dock-pill-open"]', frames: 8 },
        { name: "clear", click: '[data-slot="search-dock-pill-clear"]', frames: 6 },
      ],
    },
  },
};

/** The pill with its face focused as the keyboard focuses it, for the still. */
function FocusedPill() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current
      ?.querySelector<HTMLElement>('[data-slot="search-dock-pill-open"]')
      ?.focus({ focusVisible: true });
  }, []);
  return (
    <div ref={box}>
      <QuoteList start={{ text: "mimi", tokens: [{ key: "status", value: "offen" }] }} />
    </div>
  );
}

/**
 * The pill's face with the keyboard's focus: one ring along the whole pill, round at both ends,
 * its cross inside it. The cross has a ring of its own when the focus is on it.
 */
export const PillFocused: Story = {
  render: () => <FocusedPill />,
};

/** Cut from the dark sheet the system speaks on (`ground="ink"`). In dark mode it is the same. */
export const Ink: Story = {
  render: () => (
    <QuoteList ground="ink" defaultOpen start={{ text: "mu", tokens: [{ key: "overdue" }] }} />
  ),
};

/** On a phone: no F, so a round key at the foot raises the dock, above the keyboard. */
export const Phone: Story = {
  render: () => <QuoteList trigger="always" className="p-3" />,
  parameters: {
    visual: {
      viewport: { width: 390, height: 700 },
      target: '[data-slot="search-dock-key"]',
      motion: [
        { name: "rise", click: '[data-slot="search-dock-key"]', frames: 8 },
        { name: "press", press: '[data-slot="search-dock-key"]', frames: 6 },
      ],
    },
  },
};

/** The key at the end of the foot, in reach of a right thumb (`triggerAlign="end"`). */
export const PhoneCorner: Story = {
  render: () => <QuoteList trigger="always" triggerAlign="end" className="p-3" />,
  parameters: {
    visual: {
      viewport: { width: 390, height: 700 },
      target: '[data-slot="search-dock-key"]',
      motion: [{ name: "rise", click: '[data-slot="search-dock-key"]', frames: 8 }],
    },
  },
};

/**
 * As an app places it on a phone: fixed to the window (`position="fixed"`, the default). Tap the
 * key, and the dock rises above the keyboard and keeps its suggestions in the room that is left.
 * The other phone stories stand in their frame (`position="absolute"`), which the keyboard does
 * not lift: on a phone, look at this one.
 */
export const PhoneKeyboard: Story = {
  render: () => <QuoteList trigger="always" position="fixed" className="p-3" />,
  // Not captured: as a picture it is `Phone` again, fixed or absolute, the key at the window's
  // foot. It is here for a real phone, where only a fixed dock rides above the keyboard.
  parameters: { visual: { skip: true } },
};

/**
 * A row ticked while a search is on: the action bar stands under the pill, the two in one
 * stack (`DockStack`). Take the selection back and the pill comes down into the bar's place.
 */
export const WithActionBar: Story = {
  render: () => (
    <QuoteList
      selectable
      startSelected={["2026-0379"]}
      start={{ text: "", tokens: [{ key: "overdue" }] }}
    />
  ),
  parameters: {
    visual: {
      target: '[data-slot="action-bar-button"]',
      motion: [{ name: "together", click: '[data-slot="action-bar-clear"]', frames: 10 }],
    },
  },
};

/** Tick a row while a search is on: the bar rises into the foot and the pill moves up for it. */
export const StackRising: Story = {
  render: () => <QuoteList selectable start={{ text: "", tokens: [{ key: "overdue" }] }} />,
  parameters: {
    visual: {
      target: 'tbody tr:nth-child(2) [data-slot="checkbox"]',
      motion: [
        { name: "apart", click: 'tbody tr:nth-child(2) [data-slot="checkbox"]', frames: 10 },
      ],
    },
  },
};

/**
 * The stack keeps its parts apart: with the bar there the pill stands above it and never on
 * it, and when the bar leaves the pill comes down into its place.
 */
export const StackApart: Story = {
  render: () => (
    <QuoteList
      selectable
      startSelected={["2026-0379"]}
      start={{ text: "", tokens: [{ key: "overdue" }] }}
    />
  ),
  play: async ({ canvasElement, step }) => {
    const pill = () =>
      canvasElement
        .querySelector<HTMLElement>('[data-slot="search-dock-pill"]')!
        .getBoundingClientRect();
    const bar = () =>
      canvasElement.querySelector<HTMLElement>('[data-slot="action-bar"]')!.getBoundingClientRect();
    await step("With the bar there, the pill stands 12px above it", async () => {
      await waitFor(() => expect(Math.round(bar().top - pill().bottom)).toBe(12));
    });
    await step("Without the bar, the pill comes down to where the bar stood", async () => {
      const barBottom = bar().bottom;
      await userEvent.click(
        canvasElement.querySelector<HTMLElement>('[data-slot="action-bar-clear"]')!,
      );
      await waitFor(() => expect(Math.abs(pill().bottom - barBottom)).toBeLessThan(1), {
        timeout: 2000,
      });
    });
  },
};

/**
 * The keyboard's way through: F opens, a filter's name and Tab turn a filter on, Enter searches
 * and leaves the pill, Backspace takes the filter back, and Escape clears and then closes.
 */
export const Keyboard: Story = {
  render: () => <QuoteList onSubmit={submitted} />,
  play: async ({ canvasElement, step }) => {
    submitted.mockClear();
    const canvas = within(canvasElement);
    const heading = canvas.getAllByRole("columnheader")[0] as HTMLElement;
    heading.tabIndex = -1;
    heading.focus();
    // Closed, the dock is out of reach of assistive tech: the field is found by its slot.
    const input = canvasElement.querySelector<HTMLInputElement>('[data-slot="search-dock-input"]')!;

    await step("F opens the dock and hands it the focus, without typing the F", async () => {
      await userEvent.keyboard("f");
      await waitFor(() => expect(input).toHaveFocus());
      await expect(input).toHaveValue("");
      await expect(canvasElement.querySelector(dock)).toHaveAttribute("data-open");
    });

    await step("A filter's name and a colon offer only its choices", async () => {
      await userEvent.type(input, "status:off");
      await waitFor(() => expect(input).toHaveAttribute("aria-expanded", "true"));
      const listId = input.getAttribute("aria-controls");
      await expect(listId).toBeTruthy();
      await expect(canvasElement.querySelector(`[id="${listId}"]`)).not.toBeNull();
      await expect(canvas.getAllByRole("option")).toHaveLength(1);
    });

    await step("Tab turns the one choice on as a chip and clears the words", async () => {
      await userEvent.keyboard("{Tab}");
      await waitFor(() => expect(input).toHaveValue(""));
      await expect(canvas.getByRole("group", { name: "Aktive Filter" })).toHaveTextContent(
        "Status Offen",
      );
      await expect(input).toHaveFocus();
    });

    await step("Enter on words searches, closes the dock and leaves the pill", async () => {
      await userEvent.type(input, "mimi{Enter}");
      await waitFor(() => expect(submitted).toHaveBeenCalledTimes(1));
      await expect(submitted).toHaveBeenCalledWith({
        text: "mimi",
        tokens: [{ key: "status", value: "offen" }],
      });
      await waitFor(() => expect(heading).toHaveFocus());
      const pill = canvas.getByRole("button", { name: /Suche öffnen: „mimi“, Status Offen/ });
      // It fades in: seen once its fade has begun to show it.
      await waitFor(() => expect(pill).toBeVisible());
    });

    await step(
      "The pill opens it again; Backspace at the start takes the filter back",
      async () => {
        await userEvent.click(canvas.getByRole("button", { name: /Suche öffnen: „mimi“/ }));
        await waitFor(() => expect(input).toHaveFocus());
        input.setSelectionRange(0, 0);
        await userEvent.keyboard("{Backspace}");
        await waitFor(() =>
          expect(canvas.queryByRole("group", { name: "Aktive Filter" })).toBeNull(),
        );
        await expect(input).toHaveValue("mimi");
      },
    );

    await step("Escape clears the words, and pressed again closes the dock", async () => {
      await userEvent.keyboard("{Escape}");
      await expect(input).toHaveValue("");
      await expect(canvasElement.querySelector(dock)).toHaveAttribute("data-open");
      await userEvent.keyboard("{Escape}");
      await waitFor(() =>
        expect(canvasElement.querySelector(dock)).not.toHaveAttribute("data-open"),
      );
    });
  },
};

/**
 * The keys rest where a letter means something else: in a field, with a command key held, and
 * while a word is being composed. `/` opens the dock as F does.
 */
export const ShortcutGuards: Story = {
  render: () => (
    <>
      <label className="absolute top-2 right-6 z-50 flex items-center gap-2 text-sm">
        Notiz
        <input data-slot="story-note" className="rounded-sm border border-line px-2" />
      </label>
      <QuoteList />
    </>
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const note = canvasElement.querySelector<HTMLInputElement>('[data-slot="story-note"]');
    const shown = () => canvasElement.querySelector(dock)?.hasAttribute("data-open");

    await step("F in a field is a letter of the field", async () => {
      note?.focus();
      await userEvent.keyboard("f");
      await expect(note).toHaveValue("f");
      await expect(shown()).toBe(false);
    });

    await step("Ctrl+F and a composed key leave the dock closed", async () => {
      note?.blur();
      await userEvent.keyboard("{Control>}f{/Control}");
      await expect(shown()).toBe(false);
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "f", isComposing: true }));
      await expect(shown()).toBe(false);
    });

    await step("`/` opens it", async () => {
      await userEvent.keyboard("/");
      await waitFor(() => expect(canvas.getByRole("combobox")).toHaveFocus());
      await expect(canvas.getByRole("combobox")).toHaveValue("");
    });
  },
};

/** A press elsewhere closes the dock and keeps the search; the focus stays where it went. */
export const FocusOut: Story = {
  render: () => <QuoteList defaultOpen start={{ text: "theke", tokens: [] }} />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole<HTMLInputElement>("combobox");
    await step("The field has the focus, then a press lands on the list", async () => {
      input.focus();
      await userEvent.click(canvas.getAllByRole("columnheader")[0] as HTMLElement);
      await waitFor(() =>
        expect(canvasElement.querySelector(dock)).not.toHaveAttribute("data-open"),
      );
      await waitFor(() =>
        expect(canvas.getByRole("button", { name: /Suche öffnen: „theke“/ })).toBeVisible(),
      );
    });
  },
};

/** The key a press at a point lands on, or `null`. */
const keyAt = (x: number, y: number) => document.elementFromPoint(x, y)?.closest("button") ?? null;

/** The middle of a box. */
const middle = (box: DOMRect) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });

/** The middle of an element, as the point `keyAt` takes. */
const pointOf = (element: Element): [number, number] => {
  const { x, y } = middle(element.getBoundingClientRect());
  return [x, y];
};

/** The part with this `data-slot` inside `root`, which the story has to show. */
const partOf = (root: Element, slot: string) => {
  const found = root.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
  if (!found) throw new Error(`The dock has no ${slot}.`);
  return found;
};

/**
 * On a touch screen (forced here with `data-pointer="coarse"`) the quick filters, 22px tall,
 * take a finger's 44px. Where their row wraps, a press anywhere on a chip is still that chip's:
 * the targets lie under the chips, so the lower line's never covers the line above.
 */
export const TouchFilters: Story = {
  render: () => (
    // Narrow, so the quick filters wrap.
    <div data-pointer="coarse" className="relative h-80 w-52">
      <SearchDock
        position="absolute"
        defaultOpen
        filters={sampleFilters}
        quickFilters={sampleQuickFilters}
        placeholder="Angebote durchsuchen"
        shortcut={false}
      />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const chips = [
      ...canvasElement.querySelectorAll<HTMLElement>('[data-slot="search-dock-quick-filter"]'),
    ];
    const [first] = chips;
    const last = chips.at(-1);
    if (!first || !last) throw new Error("The dock shows no quick filters.");

    await step("The quick filters stand on more than one line", async () => {
      const lines = new Set(chips.map((chip) => Math.round(chip.getBoundingClientRect().top)));
      await expect(lines.size).toBeGreaterThan(1);
    });

    await step("A press anywhere on a chip is that chip's", async () => {
      const misses: string[] = [];
      for (const chip of chips) {
        const face = chip.getBoundingClientRect();
        // Inside the rounded corners, from edge to edge.
        for (const x of [face.left + 3, face.left + face.width / 2, face.right - 3]) {
          for (const y of [face.top + 3, face.top + face.height / 2, face.bottom - 3]) {
            const hit = keyAt(x, y);
            if (hit !== chip) {
              misses.push(
                `${chip.textContent} at ${x - face.left}, ${y - face.top}: ${hit?.textContent}`,
              );
            }
          }
        }
      }
      await expect(misses).toEqual([]);
    });

    await step("A press just above the first line or below the last lands", async () => {
      const top = first.getBoundingClientRect();
      const bottom = last.getBoundingClientRect();
      const above = keyAt(middle(top).x, top.top - 5);
      const below = keyAt(middle(bottom).x, bottom.bottom + 5);
      await expect(above).toBe(first);
      await expect(below).toBe(last);
    });
  },
};

/**
 * On a touch screen a filter's cross in the field, 18px, takes a finger's 44px, which reaches
 * past its chip into the words typed after it. There the words win: a tap at their start puts
 * the caret in them and keeps the filter. Up to where they begin, the cross still answers.
 */
export const TouchWords: Story = {
  render: () => (
    <div data-pointer="coarse" className="relative h-80 w-80">
      <SearchDock
        position="absolute"
        defaultOpen
        filters={sampleFilters}
        defaultValue={{ text: "mu", tokens: [{ key: "status", value: "offen" }] }}
        shortcut={false}
      />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const chip = partOf(canvasElement, "search-dock-chip");
    const cross = partOf(chip, "chip-remove");
    const words = partOf(canvasElement, "search-dock-input");

    await step("The cross takes a press on itself and in the gap after its chip", async () => {
      // Seen once it is laid out: its own middle is its own.
      await waitFor(() => expect(keyAt(...pointOf(cross))).toBe(cross));
      const { y } = middle(cross.getBoundingClientRect());
      const inGap = keyAt(chip.getBoundingClientRect().right + 2, y);
      await expect(inGap).toBe(cross);
    });

    await step("A press at the start of the words is the words'", async () => {
      // 6px past the chip: beyond the 4px gap, where the cross's target still reaches.
      const { y } = middle(cross.getBoundingClientRect());
      const hit = document.elementFromPoint(chip.getBoundingClientRect().right + 6, y);
      await expect(hit).toBe(words);
    });
  },
};

/**
 * On a touch screen the pill, 36px tall, opens on a finger's 44px, and its cross keeps a target
 * of its own over the pill's end.
 */
export const TouchPill: Story = {
  render: () => (
    <div data-pointer="coarse" className="relative h-40 w-80">
      <SearchDock
        position="absolute"
        filters={sampleFilters}
        defaultValue={{ text: "mimi", tokens: [{ key: "status", value: "offen" }] }}
        count={1}
        shortcut={false}
      />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const pill = partOf(canvasElement, "search-dock-pill");
    const open = partOf(canvasElement, "search-dock-pill-open");
    const clear = partOf(canvasElement, "search-dock-pill-clear");

    await step("The pill opens from just above and below it", async () => {
      // Seen once it is laid out: its own middle is its own.
      await waitFor(() => expect(keyAt(...pointOf(open))).toBe(open));
      const face = pill.getBoundingClientRect();
      const { x } = middle(open.getBoundingClientRect());
      const above = keyAt(x, face.top - 3);
      const below = keyAt(x, face.bottom + 3);
      await expect(above).toBe(open);
      await expect(below).toBe(open);
    });

    await step("Its cross keeps its own target, beyond the pill as well", async () => {
      const face = pill.getBoundingClientRect();
      const cross = middle(clear.getBoundingClientRect());
      const onIt = keyAt(cross.x, cross.y);
      const above = keyAt(cross.x, face.top - 3);
      await expect(onIt).toBe(clear);
      await expect(above).toBe(clear);
    });
  },
};

/**
 * As a test: the ring of the pill's face is drawn by the pill's outer box and the face draws
 * none; on the cross it is the cross's own, and the pill's is gone. Never both.
 */
export const PillRing: Story = {
  render: () => (
    <div className="relative h-40 w-80">
      <SearchDock
        position="absolute"
        filters={sampleFilters}
        defaultValue={{ text: "mimi", tokens: [{ key: "status", value: "offen" }] }}
        count={1}
        shortcut={false}
      />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const pill = partOf(canvasElement, "search-dock-pill");
    const open = partOf(canvasElement, "search-dock-pill-open");
    const clear = partOf(canvasElement, "search-dock-pill-clear");
    const ring = (part: Element) => getComputedStyle(part);
    // It fades in: reached by Tab once it is seen.
    await waitFor(() => expect(open).toBeVisible());
    await expect(ring(pill).outlineStyle).toBe("none");

    await step("Tab to the face: the pill wears the ring, 2px wide and 2px off it", async () => {
      await userEvent.tab();
      await expect(open).toHaveFocus();
      await expect(ring(pill).outlineStyle).toBe("solid");
      await expect(ring(pill).outlineWidth).toBe("2px");
      await expect(ring(pill).outlineOffset).toBe("2px");
      // Round at both ends: the ring follows the pill's corners, half its height or more.
      await expect(parseFloat(ring(pill).borderTopRightRadius)).toBeGreaterThanOrEqual(
        pill.getBoundingClientRect().height / 2,
      );
      await expect(parseFloat(ring(open).outlineWidth)).toBe(0);
    });

    await step("Tab to the cross: its own ring, and the pill's is gone", async () => {
      await userEvent.tab();
      await expect(clear).toHaveFocus();
      await expect(ring(clear).outlineStyle).toBe("solid");
      await expect(ring(clear).outlineWidth).toBe("2px");
      await expect(ring(pill).outlineStyle).toBe("none");
    });
  },
};
