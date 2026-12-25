import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { expect, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { Field, FieldLabel } from "@/components/field/field";
import { Input } from "@/components/input/input";
import {
  PromptInput,
  PromptInputActions,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/prompt-input/prompt-input";
import {
  PromptInputSettings,
  PromptInputTiles,
} from "@/components/prompt-input/prompt-input-settings";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { Select, SelectContent, SelectTrigger } from "@/components/select/select";

import {
  Popover,
  PopoverClose,
  PopoverContent,
  type PopoverContentProps,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "./popover";

// A sheet in a window that is lower than the sheet: a phone held sideways, a small window. It keeps
// to its room, scrolls and fades where it goes on. Drawn 240px high; the tests change the window.
const meta = {
  title: "Components/PopoverRoom",
  component: Popover,
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 500, height: 240 }, clip: "viewport" },
  },
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

const noop = () => {};

/** Holds a trigger at the head of the window, so that its sheet opens down, or at its foot. */
function At({ foot = false, children }: { foot?: boolean; children: ReactNode }) {
  return <div className={`fixed left-6 ${foot ? "bottom-6" : "top-6"}`}>{children}</div>;
}

const lines = ["Name", "Straße", "Ort", "Telefon", "Hinweis"];

function Address({ foot, open }: { foot?: boolean; open?: boolean }) {
  return (
    <At foot={foot}>
      <Popover defaultOpen={open} modal={false}>
        <PopoverTrigger render={<Button />}>Lieferadresse</PopoverTrigger>
        <PopoverContent
          align="start"
          side={foot ? "top" : "bottom"}
          collisionAvoidance={{ fallbackAxisSide: "none" }}
        >
          <div className="flex flex-col gap-1">
            <PopoverTitle>Lieferadresse ändern.</PopoverTitle>
            <PopoverDescription>Sie steht auch auf dem Lieferschein.</PopoverDescription>
          </div>
          {lines.map((line) => (
            <Field key={line}>
              <FieldLabel>{line}</FieldLabel>
              <Input />
            </Field>
          ))}
        </PopoverContent>
      </Popover>
    </At>
  );
}

function Settings({ foot, open }: { foot?: boolean; open?: boolean }) {
  const tiles = (label: string, values: readonly string[], detail?: string) => (
    <PromptInputTiles
      label={label}
      value={values.at(-1)!}
      onValueChange={noop}
      items={values.map((value) => ({ value, label: value, detail }))}
    />
  );
  return (
    <At foot={foot}>
      <PromptInput onSubmit={noop} className="w-96">
        <PromptInputTextarea aria-label="Bild beschreiben" placeholder="Bild beschreiben" />
        <PromptInputActions>
          <PromptInputSettings
            label="Format und Größe"
            summary="16:9 · 4K"
            defaultOpen={open}
            modal={false}
          >
            {tiles("Format", ["1:1", "4:3", "16:9"])}
            {tiles("Größe", ["1K", "2K", "4K"], "0,12 €")}
            {tiles("Güte", ["Niedrig", "Mittel", "Hoch"])}
          </PromptInputSettings>
          <PromptInputSubmit />
        </PromptInputActions>
      </PromptInput>
    </At>
  );
}

const woods =
  "Ahorn Birke Buche Eiche Erle Esche Fichte Kiefer Kirsche Lärche Linde Nussbaum Tanne Ulme".split(
    " ",
  );

function Woods({ foot, open, search }: { foot?: boolean; open?: boolean; search?: boolean }) {
  return (
    <At foot={foot}>
      <Select
        items={woods.map((value) => ({ value, label: value }))}
        defaultValue="Ahorn"
        defaultOpen={open}
        modal={false}
        search={search}
      >
        <SelectTrigger className="w-56" aria-label="Holz" />
        <SelectContent side={foot ? "top" : "bottom"} searchLabel="Holz suchen" />
      </Select>
    </At>
  );
}

/** Five fields where there is room for two: the sheet ends in the window and fades at its foot. */
export const Fields: Story = { render: () => <Address open /> };

/** The same over its key. */
export const FieldsOver: Story = { render: () => <Address open foot /> };

/** The settings of a prompt. */
export const PromptSettings: Story = { render: () => <Settings open foot /> };

/** The list of a `Select`. */
export const List: Story = { render: () => <Woods open /> };

/** The list of a `Select` that is searched: the search stays, the rows under it scroll. */
export const SearchedList: Story = { render: () => <Woods open search /> };

const frames = (count = 2) =>
  new Promise<void>((resolve) => {
    const next = (left: number) => (left ? requestAnimationFrame(() => next(left - 1)) : resolve());
    next(count);
  });

/** Gives the page a window of another height, and its own back afterwards. */
async function inWindows(heights: readonly number[], act: (height: number) => Promise<void>) {
  const frame = window.frameElement as HTMLElement | null;
  // Opened on its own, outside a frame, a page cannot change its window.
  if (!frame) return;
  const { height: own } = frame.style;
  try {
    for (const height of heights) {
      frame.style.height = `${height}px`;
      await waitFor(() => expect(window.innerHeight).toBe(height));
      await act(height);
    }
  } finally {
    frame.style.height = own;
  }
}

/** The open sheet, what scrolls in it, and the ground behind it. */
function parts() {
  const sheet = document.querySelector<HTMLElement>(
    ":is([data-slot=popover-content], [data-slot=select-content])[data-open]",
  )!;
  const scroller = sheet.querySelector<HTMLElement>("[data-slot=select-list]") ?? sheet;
  const ground = sheet.parentElement!.querySelector<HTMLElement>("[data-slot=sheet-ground]");
  return { sheet, scroller, ground };
}

const goesOn = (box: Element) => box.scrollHeight - box.clientHeight > 1;
const isFaded = (box: Element) => getComputedStyle(box).maskImage !== "none";

/** How far `part` stands clear of the edges of `box`, at the edge it is closer to. */
function clearOf(box: Element, part: Element) {
  const [outer, inner] = [box.getBoundingClientRect(), part.getBoundingClientRect()];
  return Math.min(inner.top - outer.top, outer.bottom - inner.bottom);
}

/**
 * Closes the sheet and looks at every frame until it has gone: it keeps its height, its place and its
 * fade, and its ground goes with it.
 */
async function closesWhole(press: () => Promise<void>) {
  const { sheet, scroller, ground } = parts();
  await waitFor(() => expect(getComputedStyle(sheet).opacity).toBe("1"));
  await frames();
  const look = () => ({
    height: sheet.offsetHeight,
    faded: isFaded(scroller),
    top: scroller.scrollTop,
    behind: ground && getComputedStyle(ground).visibility,
  });
  const before = look();
  const seen: { look: ReturnType<typeof look>; sheet: number; ground: number }[] = [];
  const isThere = () => sheet.isConnected && sheet.checkVisibility();
  const watch = () => {
    if (!isThere()) return;
    const opacity = (part: Element) => Number(getComputedStyle(part).opacity);
    // A searched list has no ground of its own: only its rows fade, and the sheet stands around them.
    seen.push({ look: look(), sheet: opacity(sheet), ground: opacity(ground ?? sheet) });
    requestAnimationFrame(watch);
  };
  watch();
  await press();
  await waitFor(() => expect(isThere()).toBe(false));
  await expect(seen.some((each) => each.sheet < 0.9 && each.sheet > 0.1)).toBe(true);
  for (const each of seen) {
    void expect(each.look).toEqual(before);
    void expect(Math.abs(each.sheet - each.ground)).toBeLessThan(0.02);
  }
}

type Play = NonNullable<Story["play"]>;
type User = Parameters<Play>[0]["userEvent"];

type Sheet = {
  /** What opens it: the first downwards, the second upwards. */
  opener: { role: "button" | "combobox"; name: RegExp };
  /** The windows in which it goes on. */
  goesOnIn: readonly number[];
  /** Takes the keyboard to the last thing in it, and says which that is. */
  toEnd: (user: User, sheet: HTMLElement) => Promise<Element | null>;
  end: string;
};

/**
 * Opens a sheet downwards and upwards in windows of 240, 380 and 560px. It stands in the window. Where
 * it goes on it scrolls and fades, with its ground around it, and where it fits it is a sheet as any
 * other. The keyboard's place is seen whole, clear of the edge, and it closes in one piece.
 */
const keepsToItsRoom =
  ({ opener, goesOnIn, toEnd, end }: Sheet): Play =>
  async ({ canvas, userEvent, step }) => {
    for (const [index, key] of canvas.getAllByRole(opener.role, { name: opener.name }).entries()) {
      await inWindows([240, 380, 560], async (height) => {
        await step(`${index === 0 ? "down" : "up"}, in a window of ${height}px`, async () => {
          await userEvent.click(key);
          await waitFor(() => expect(parts().sheet).toBeInTheDocument());
          const { sheet, scroller, ground } = parts();
          await waitFor(() => expect(getComputedStyle(sheet).opacity).toBe("1"));
          await frames();
          const box = sheet.getBoundingClientRect();
          await expect(box.top).toBeGreaterThanOrEqual(0);
          await expect(box.bottom).toBeLessThanOrEqual(height);
          const on = goesOnIn.includes(height);
          await expect(goesOn(scroller)).toBe(on);
          await expect(isFaded(scroller)).toBe(on);
          if (scroller === sheet) {
            // The mask cuts the sheet's own shadow and edge: the ground behind it stands in.
            const behind = ground!.getBoundingClientRect();
            for (const side of ["top", "left", "right", "bottom"] as const)
              await expect(behind[side]).toBeCloseTo(box[side], 1);
            await expect(getComputedStyle(ground!).visibility).toBe(on ? "visible" : "hidden");
          }

          const last = await toEnd(userEvent, sheet);
          await expect(last).toHaveTextContent(end);
          await frames(3);
          await expect(clearOf(scroller, last!)).toBeGreaterThanOrEqual(0);
          await closesWhole(() => userEvent.keyboard("{Escape}"));
        });
      });
    }
  };

/** As a test: a sheet of fields. */
export const FieldsKeepToTheirRoom: Story = {
  render: () => (
    <>
      <Address />
      <Address foot />
    </>
  ),
  play: keepsToItsRoom({
    opener: { role: "button", name: /Lieferadresse/ },
    goesOnIn: [240, 380],
    end: "Hinweis",
    toEnd: async (user, sheet) => {
      await waitFor(() => expect(document.activeElement).toHaveAccessibleName("Name"));
      for (const line of lines.slice(1)) {
        await user.keyboard("{Tab}");
        await expect(document.activeElement).toHaveAccessibleName(line);
        await frames(3);
        // The fade is 40px deep, and a field in the middle stands outside of it.
        if (goesOn(sheet) && line !== lines.at(-1))
          await expect(clearOf(sheet, document.activeElement!)).toBeGreaterThanOrEqual(39.5);
      }
      return document.activeElement!.closest("[data-slot=field]");
    },
  }),
};

/** As a test: the settings of a prompt. */
export const SettingsKeepToTheirRoom: Story = {
  render: () => (
    <>
      <Settings />
      <Settings foot />
    </>
  ),
  play: keepsToItsRoom({
    opener: { role: "button", name: /Format und Größe/ },
    goesOnIn: [240],
    end: "Hoch",
    toEnd: async (user) => {
      await waitFor(() => expect(document.activeElement).toHaveTextContent("16:9"));
      await user.keyboard("{Tab}{Tab}");
      return document.activeElement;
    },
  }),
};

/** As a test: the list of a `Select`. */
export const ListKeepsToItsRoom: Story = {
  render: () => (
    <>
      <Woods />
      <Woods foot />
    </>
  ),
  play: keepsToItsRoom({
    opener: { role: "combobox", name: /Holz/ },
    goesOnIn: [240, 380],
    end: "Ulme",
    toEnd: async (user, sheet) => {
      await user.keyboard("{End}");
      await waitFor(() =>
        expect(sheet.querySelector("[data-highlighted]")).toHaveTextContent("Ulme"),
      );
      return sheet.querySelector("[data-highlighted]");
    },
  }),
};

/** As a test: the list of a `Select` that is searched, at most 20rem tall in any window. */
export const SearchedListKeepsToItsRoom: Story = {
  render: () => (
    <>
      <Woods search />
      <Woods search foot />
    </>
  ),
  play: keepsToItsRoom({
    opener: { role: "combobox", name: /Holz/ },
    goesOnIn: [240, 380, 560],
    end: "Ulme",
    toEnd: async (user, sheet) => {
      await waitFor(() => expect(sheet.querySelector("[data-highlighted]")).toBeInTheDocument());
      await user.keyboard("{ArrowUp}");
      await waitFor(() =>
        expect(sheet.querySelector("[data-highlighted]")).toHaveTextContent("Ulme"),
      );
      return sheet.querySelector("[data-highlighted]");
    },
  }),
};

/**
 * As a test: a sheet of words with a height of its own, 20rem, in a window that is lower. It keeps to the
 * window. Nothing in it can take the focus, so the sheet has it, and is itself what the arrow keys scroll.
 */
export const WordsScrollByKeys: Story = {
  // The rule asks for a stop inside a box that scrolls. Here the sheet itself has the focus.
  parameters: {
    a11y: { config: { rules: [{ id: "scrollable-region-focusable", enabled: false }] } },
  },
  render: () => (
    <At>
      <Popover modal={false}>
        <PopoverTrigger render={<Button />}>Wie wird gerechnet?</PopoverTrigger>
        <PopoverContent align="start" className="max-h-80">
          <PopoverTitle>So wird gerechnet.</PopoverTitle>
          {["Raum", "Aufbau", "Reinigung", "Technik"].map((part) => (
            <PopoverDescription key={part}>
              {part}: Der Preis gilt für einen halben Tag und für bis zu acht Personen. Was länger
              dauert, wird nach Stunden gerechnet.
            </PopoverDescription>
          ))}
        </PopoverContent>
      </Popover>
    </At>
  ),
  play: async ({ canvas, userEvent }) => {
    await inWindows([240], async (height) => {
      canvas.getByRole("button", { name: "Wie wird gerechnet?" }).focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(parts().sheet).toHaveFocus());
      const { sheet, ground } = parts();
      await expect(sheet.getBoundingClientRect().bottom).toBeLessThanOrEqual(height);
      await expect(isFaded(sheet)).toBe(true);
      // A test's keys scroll nothing: that it is the box that scrolls has to do. The ring is the ground's.
      await expect(getComputedStyle(sheet).overflowY).toBe("auto");
      await expect(getComputedStyle(ground!).outlineStyle).toBe("solid");
    });
  },
};

/** A sheet on a key of its own at the head of the window. */
function Sheet({ children, ...props }: PopoverContentProps) {
  return (
    <At>
      <Popover modal={false}>
        <PopoverTrigger render={<Button />}>Öffnen</PopoverTrigger>
        <PopoverContent align="start" collisionAvoidance={{ fallbackAxisSide: "none" }} {...props}>
          {children}
        </PopoverContent>
      </Popover>
    </At>
  );
}

const rows = Array.from({ length: 12 }, (_, index) => `Termin ${index + 1}`);
const part = (name: string) => parts().sheet.querySelector<HTMLElement>(`[data-part=${name}]`)!;

/** Opens the one sheet of a story in a window of `height` and waits until it stands. */
async function opened({ canvas, userEvent }: Pick<Parameters<Play>[0], "canvas" | "userEvent">) {
  await userEvent.click(canvas.getByRole("button", { name: "Öffnen" }));
  await waitFor(() => expect(parts().sheet).toBeInTheDocument());
  const { sheet } = parts();
  await waitFor(() => expect(getComputedStyle(sheet).opacity).toBe("1"));
  await Promise.all(sheet.getAnimations().map((running) => running.finished));
  await frames(4);
  return parts();
}

/** As a test: a long title beside the key that closes the sheet breaks, and the key stays inside. */
export const LongTitleInARow: Story = {
  render: () => (
    <Sheet>
      <div className="flex items-start justify-between gap-2">
        <PopoverTitle>Lieferadresse für die Werkstatt im Hof ändern.</PopoverTitle>
        <PopoverClose render={<Button size="sm" />}>Zu</PopoverClose>
      </div>
    </Sheet>
  ),
  play: async (context) => {
    await inWindows([560], async () => {
      const { sheet } = await opened(context);
      const close = sheet.querySelector("[data-slot=popover-close]")!.getBoundingClientRect();
      await expect(close.right).toBeLessThanOrEqual(sheet.getBoundingClientRect().right - 15);
    });
  },
};

/**
 * As a test: what reaches over the edge of a sheet that fits, a badge or an arrow, stands there whole. The
 * sheet neither fades nor scrolls for it.
 */
export const ReachesOver: Story = {
  render: () => (
    <Sheet>
      <PopoverTitle>Lieferadresse ändern.</PopoverTitle>
      <span data-part="badge" className="absolute right-3 -bottom-2 bg-tint px-2 text-sm text-fg">
        Neu
      </span>
      <PopoverPrimitive.Arrow className="-top-2 h-2 w-4 bg-sheet data-[side=top]:-bottom-2" />
    </Sheet>
  ),
  play: async (context) => {
    await inWindows([560], async () => {
      const { sheet, ground } = await opened(context);
      await expect(part("badge").getBoundingClientRect().bottom).toBeGreaterThan(
        sheet.getBoundingClientRect().bottom,
      );
      await expect(isFaded(sheet)).toBe(false);
      await expect(getComputedStyle(sheet).overflowY).toBe("visible");
      await expect(getComputedStyle(ground!).visibility).toBe("hidden");
    });
  },
};

/** As a test: a mark placed in a sheet scrolls with what it marks. */
export const PlacedPartsScroll: Story = {
  render: () => (
    <Sheet aria-label="Termine">
      <span data-part="mark" className="absolute top-4 right-4 size-2 rounded-full bg-accent" />
      {rows.map((row) => (
        <button key={row} type="button" className="text-left">
          {row}
        </button>
      ))}
    </Sheet>
  ),
  play: async (context) => {
    await inWindows([240], async () => {
      const { sheet } = await opened(context);
      await expect(isFaded(sheet)).toBe(true);
      const { top } = part("mark").getBoundingClientRect();
      sheet.scrollTop = 60;
      await expect(part("mark").getBoundingClientRect().top).toBeCloseTo(top - 60, 0);
    });
  },
};

/** As a test: a card that clips what it holds keeps its height, and the sheet scrolls to its end. */
export const CardsAreNotSqueezed: Story = {
  render: () => (
    <Sheet>
      <PopoverTitle className="truncate">
        Alle Termine im Frühjahr in der Werkstatt im Hof
      </PopoverTitle>
      <div data-part="card" className="overflow-hidden rounded-lg border border-line">
        {rows.map((row) => (
          <button key={row} type="button" className="flex h-9 w-full items-center px-2">
            {row}
          </button>
        ))}
      </div>
    </Sheet>
  ),
  play: async (context) => {
    await inWindows([240], async () => {
      const { sheet } = await opened(context);
      await expect(isFaded(sheet)).toBe(true);
      const card = part("card");
      await expect(card.scrollHeight).toBeLessThanOrEqual(card.clientHeight);
      const title = sheet.querySelector<HTMLElement>("[data-slot=popover-title]")!;
      await expect(title.offsetHeight).toBeGreaterThanOrEqual(20);
    });
  },
};

/**
 * As a test: a list that scrolls by itself takes what room there is, so the title and the key stay. In a
 * window too low for that the whole sheet scrolls, and once there is room again it is as before.
 */
export const ListGivesWay: Story = {
  render: () => (
    <Sheet>
      <PopoverTitle>Termine</PopoverTitle>
      <ScrollFade data-part="list" className="max-h-72">
        {rows.map((row) => (
          <button key={row} type="button" className="flex h-9 w-full items-center">
            {row}
          </button>
        ))}
      </ScrollFade>
      <Button>Neuer Termin</Button>
    </Sheet>
  ),
  play: async (context) => {
    const seen: { faded: boolean; list: number; sheet: number }[] = [];
    let sheet: HTMLElement | undefined;
    await inWindows([320, 175, 192, 150, 320], async () => {
      if (!sheet) ({ sheet } = await opened(context));
      await frames(8);
      // Scrolled to its key: a lower or higher window moves that, and the sheet waits for it to rest.
      sheet.scrollTop = sheet.scrollHeight;
      await frames(2);
      await waitFor(() => expect(sheet).not.toHaveAttribute("data-scrolling"), { timeout: 3000 });
      await frames(4);
      seen.push({
        faded: isFaded(sheet),
        list: part("list").clientHeight,
        sheet: sheet.offsetHeight,
      });
    });
    const [before, ...lower] = seen;
    const after = lower.pop();
    await expect(before!.faded).toBe(false);
    await expect(before!.list).toBeGreaterThanOrEqual(79);
    // Too low for two rows of the list: it has its whole height, and the sheet scrolls to its end.
    for (const low of lower) await expect(low).toMatchObject({ faded: true, list: 288 });
    await expect(after).toEqual(before);
  },
};

/**
 * As a test: a small text field that holds more than it shows was not squeezed, so beside it the list
 * gives way as ever and the sheet stays still.
 */
export const ListGivesWayBesideAField: Story = {
  render: () => (
    <Sheet aria-label="Termine">
      <textarea
        aria-label="Notiz"
        rows={2}
        className="w-full"
        defaultValue={"Bitte vorher anrufen.\n".repeat(6)}
      />
      <ScrollFade data-part="list" className="max-h-72">
        {rows.map((row) => (
          <button key={row} type="button" className="flex h-9 w-full items-center">
            {row}
          </button>
        ))}
      </ScrollFade>
    </Sheet>
  ),
  play: async (context) => {
    await inWindows([300], async () => {
      const { sheet } = await opened(context);
      await expect(isFaded(sheet)).toBe(false);
      await expect(part("list").clientHeight).toBeLessThan(200);
      await expect(part("list").clientHeight).toBeGreaterThan(79);
    });
  },
};

/** As a test: parts that stand in a row still share its width in a window that is too low. */
export const PartsInARow: Story = {
  render: () => (
    <Sheet aria-label="Termine" className="w-80 flex-row">
      <p data-part="left">{"Was gebucht ist, steht hier. ".repeat(8)}</p>
      <div data-part="right">
        {rows.map((row) => (
          <button key={row} type="button">
            {row}
          </button>
        ))}
      </div>
    </Sheet>
  ),
  play: async (context) => {
    await inWindows([240, 560], async () => {
      if (!document.querySelector("[data-slot=popover-content][data-open]")) await opened(context);
      await frames(8);
      const { sheet } = parts();
      await expect(part("right").getBoundingClientRect().right).toBeLessThanOrEqual(
        sheet.getBoundingClientRect().right,
      );
    });
  },
};

/** As a test: a header that sticks to the top of the sheet stays whole with `data-fade-edges="end"`. */
export const StickyHeader: Story = {
  render: () => (
    <Sheet className="max-h-60 overflow-y-auto pt-0" data-fade-edges="end">
      <PopoverTitle data-part="head" className="sticky top-0 bg-sheet pt-4 pb-2">
        Termine
      </PopoverTitle>
      {rows.map((row) => (
        <button key={row} type="button" className="text-left">
          {row}
        </button>
      ))}
    </Sheet>
  ),
  play: async (context) => {
    await inWindows([560], async () => {
      const { sheet } = await opened(context);
      sheet.scrollTop = 60;
      await waitFor(() => expect(sheet.dataset.overflow).toBe("start end"));
      await Promise.all(sheet.getAnimations().map((running) => running.finished));
      await expect(part("head").getBoundingClientRect().top).toBeCloseTo(
        sheet.getBoundingClientRect().top,
        0,
      );
      const depth = (edge: string) =>
        getComputedStyle(sheet).getPropertyValue(`--scroll-fade-${edge}`);
      await expect([depth("start"), depth("end")]).toEqual(["0px", "40px"]);
    });
  },
};

/** As a test: Escape gives the focus back at once, and Space opens the sheet again while it leaves. */
export const OpensAgainAsItLeaves: Story = {
  render: () => <Address />,
  play: async ({ canvas, userEvent }) => {
    await inWindows([240], async (height) => {
      const key = canvas.getByRole("button", { name: "Lieferadresse" });
      key.focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(document.activeElement).toHaveAccessibleName("Name"));
      const { sheet } = parts();
      await waitFor(() => expect(isFaded(sheet)).toBe(true));
      await userEvent.keyboard("{Tab}{Tab}{Tab}{Escape}");
      await waitFor(() => expect(key).toHaveFocus());
      await expect(sheet).toBeInTheDocument();
      await userEvent.keyboard("{ }");
      await waitFor(() => expect(key).toHaveAttribute("aria-expanded", "true"));
      await waitFor(() => expect(document.activeElement).toHaveAccessibleName("Name"));
      await waitFor(() => expect(getComputedStyle(parts().sheet).opacity).toBe("1"));
      const again = parts();
      await expect(isFaded(again.sheet)).toBe(true);
      await expect(getComputedStyle(again.ground!).opacity).toBe("1");
      await expect(again.sheet.getBoundingClientRect().bottom).toBeLessThanOrEqual(height);
    });
  },
};

/** As a test: a part that grows while the sheet scrolls does not stop the scroll. */
export const GrowsWhileItScrolls: Story = {
  render: () => (
    <Sheet>
      <PopoverTitle>Termine</PopoverTitle>
      {[...rows, ...rows, ...rows, ...rows].map((row, index) => (
        <button key={index} type="button" className="h-9 text-left">
          {row}
        </button>
      ))}
      <div data-part="more" style={{ height: 10 }} />
    </Sheet>
  ),
  play: async (context) => {
    await inWindows([300], async () => {
      const { sheet } = await opened(context);
      sheet.scrollTo({ top: 1500, behavior: "smooth" });
      await waitFor(() => expect(sheet.scrollTop).toBeGreaterThan(20));
      part("more").style.height = "30px";
      await waitFor(() => expect(sheet.scrollTop).toBeCloseTo(1500, 0), { timeout: 3000 });
      // It is looked at again once the scroll has come to rest, and stays where it is.
      await waitFor(() => expect(sheet).not.toHaveAttribute("data-scrolling"), { timeout: 3000 });
      await frames(4);
      await expect(sheet.scrollTop).toBeCloseTo(1500, 0);
      await expect(sheet.dataset.overflow).toBe("start end");
    });
  },
};

/** As a test: a sheet with a margin of its own keeps to its room as well, its ground behind it. */
export const WithAMargin: Story = {
  render: () => (
    <Sheet className="my-2">
      <PopoverTitle>Termine</PopoverTitle>
      {rows.map((row) => (
        <button key={row} type="button" className="text-left">
          {row}
        </button>
      ))}
    </Sheet>
  ),
  play: async (context) => {
    await inWindows([240], async (height) => {
      const { sheet, ground } = await opened(context);
      const [box, behind] = [sheet.getBoundingClientRect(), ground!.getBoundingClientRect()];
      await expect(box.bottom).toBeLessThanOrEqual(height);
      await expect(isFaded(sheet)).toBe(true);
      await expect(behind.top).toBeCloseTo(box.top, 0);
      await expect(behind.bottom).toBeCloseTo(box.bottom, 0);
    });
  },
};

/**
 * As a test: the list of a `Select` always scrolls, so nothing is tried out on it when its window changes.
 * With a thousand rows each try would be a frame that stands still.
 */
export const LongListIsLeftAlone: Story = {
  render: () => <Woods />,
  play: async ({ canvas, userEvent }) => {
    const removed: (string | null)[] = [];
    let watch: MutationObserver | undefined;
    await inWindows([240, 300], async () => {
      if (!watch) {
        await userEvent.click(canvas.getByRole("combobox", { name: /Holz/ }));
        await waitFor(() => expect(parts().sheet).toBeInTheDocument());
        const { sheet } = parts();
        await waitFor(() => expect(isFaded(sheet)).toBe(true));
        watch = new MutationObserver((records) => {
          for (const { attributeName, oldValue } of records)
            if (oldValue === null) removed.push(attributeName);
        });
        const attributeFilter = ["data-overflow", "data-capped"];
        watch.observe(sheet, { attributeFilter, attributeOldValue: true });
      }
      await frames(8);
    });
    watch?.disconnect();
    await expect(removed).toEqual([]);
  },
};
