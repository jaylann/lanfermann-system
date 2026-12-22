import { Archive02Icon, Bookmark02Icon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { expect, fireEvent, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { Badge } from "@/components/badge/badge";
import { Button } from "@/components/button/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/dialog/dialog";
import { Input } from "@/components/input/input";

import { DatabaseView, type DatabaseViewProps } from "./database-view";
import { DatabaseViewContent } from "./database-view-content";
import type { DatabaseTableNarrow } from "./database-view-list";
import { CHANNEL_ITEMS, RUN_FIGURES } from "./story-widths";
import type { DatabaseItem, DatabaseRowAction, DatabaseViewConfig } from "./types";

// A page's line under a record's name: a state that asks for something and the button that
// answers it, in a table, a list and a board.
const meta = {
  title: "Components/DatabaseViewNotes",
  parameters: { layout: "padded", visual: { viewport: { width: 1290, height: 480 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const due = <Badge tone="warning">Anmeldung fällig</Badge>;
const waiting = <Badge>3 Beiträge warten</Badge>;
const signIn = (press: () => void) => (
  <Button size="sm" onClick={press}>
    Neu anmelden
  </Button>
);

/** What the page says of a channel, given what its button does. */
type Notes = Record<string, (press: () => void) => ReactNode>;

const NOTES: Notes = {
  "kanal-0": (press) => (
    <>
      {due}
      {signIn(press)}
    </>
  ),
  "kanal-2": (press) => (
    <>
      {due}
      {waiting}
      <span>Die Verbindung ist am 18. Dezember abgelaufen.</span>
      {signIn(press)}
    </>
  ),
  "kanal-3": () => <span>Neu verbunden, die ersten Zahlen kommen morgen.</span>,
};

/** Longer than a note should be: it wraps, and nothing of it is cut. */
const LONG: Notes = {
  "kanal-2": (press) => (
    <>
      {due}
      {waiting}
      <span>
        Die Verbindung ist am 18. Dezember abgelaufen. Seitdem ist hier nichts mehr erschienen, auch
        die Zahlen sind von diesem Tag.
      </span>
      {signIn(press)}
    </>
  ),
};

const FIGURES = ["aufrufe", "reichweite", "follower", "likes", "antworten", "geteilt", "gemerkt"];
const table: DatabaseViewConfig = {
  id: "tabelle",
  label: "Tabelle",
  type: "table",
  shown: ["traeger", ...FIGURES],
};
const list: DatabaseViewConfig = {
  id: "liste",
  label: "Liste",
  type: "list",
  shown: ["traeger", "aufrufe", "follower"],
};
const board: DatabaseViewConfig = {
  id: "board",
  label: "Board",
  type: "board",
  groupBy: "traeger",
  shown: ["aufrufe", "follower"],
};

const quickKeys = (): DatabaseRowAction[] => [
  { id: "merken", label: "Merken", icon: Bookmark02Icon, onAction: () => undefined },
  { id: "archiv", label: "Archivieren", icon: Archive02Icon, onAction: () => undefined },
];

type DemoProps = {
  view: DatabaseViewConfig;
  label?: string;
  /** What the page says; `null` for a view that gives no `renderNote`. */
  notes?: Notes | null;
  narrow?: DatabaseTableNarrow;
  pin?: boolean;
  /** The table is scrolled to its end from the start. */
  scrolled?: boolean;
  /** Told the channel whose button was pressed. */
  onSignIn?: (id: string) => void;
} & Pick<DatabaseViewProps, "onOpen" | "openOn" | "rowActions" | "defaultSelected" | "className">;

/** A studio's channels. Signed in again, a channel has nothing more to say. */
function Demo({
  view,
  label = "Kanäle",
  notes = NOTES,
  narrow,
  pin,
  scrolled,
  onSignIn,
  onOpen = () => undefined,
  ...props
}: DemoProps) {
  const [items, setItems] = useState<readonly DatabaseItem[]>(CHANNEL_ITEMS);
  const [done, setDone] = useState<readonly string[]>([]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const rows = box.current?.querySelector('[data-slot="database-view-table"]');
    if (scrolled && rows) rows.scrollLeft = rows.scrollWidth;
  }, [scrolled]);
  return (
    <div ref={box} data-testid="box">
      <DatabaseView
        aria-label={label}
        titleLabel="Kanal"
        properties={RUN_FIGURES}
        items={items}
        onItemsChange={(next) => setItems(next)}
        views={[view]}
        can={{ create: false }}
        onOpen={onOpen}
        renderNote={
          notes
            ? ({ id }) =>
                done.includes(id)
                  ? null
                  : notes[id]?.(() => {
                      onSignIn?.(id);
                      setDone((old) => [...old, id]);
                    })
            : undefined
        }
        {...props}
      >
        <DatabaseViewContent tableNarrow={narrow} tablePinTitle={pin} />
      </DatabaseView>
    </div>
  );
}

/**
 * In a table the note is the row's second line, under the name. The columns' rules run past it
 * to the row's line and end only where its words cross them.
 */
export const Table: Story = {
  parameters: {
    visual: { target: { role: "button", name: "Neu anmelden" } },
  },
  render: () => <Demo view={table} rowActions={quickKeys} />,
};

/** A chosen row wears its tint around the note as well, and the note's face with it. */
export const TableChosen: Story = {
  render: () => <Demo view={table} defaultSelected={["kanal-2", "kanal-3"]} />,
};

/** Each group is a table of its own, under its heading, which passes over the notes as they go. */
export const TableGrouped: Story = {
  parameters: { visual: { viewport: { width: 1290, height: 640 } } },
  render: () => (
    <Demo view={{ ...table, groupBy: "traeger", shown: FIGURES }} narrow="scroll-stuck" />
  ),
};

const phone = (height: number) => ({
  visual: { viewport: { width: 390, height } },
});

/**
 * On a phone the table scrolls sideways under its notes: the name stays with them, so a button
 * always says whose it is.
 */
export const TablePhone: Story = {
  parameters: phone(560),
  render: () => <Demo view={table} narrow="scroll" scrolled />,
};

/** The title may still scroll away (`pinTitle={false}`); the note stays all the same. */
export const TablePhoneUnpinned: Story = {
  parameters: phone(560),
  render: () => <Demo view={table} narrow="scroll" scrolled pin={false} />,
};

/** A note that is too long wraps under its chips, with its button beside the words. */
export const LongNote: Story = {
  parameters: { visual: { viewport: { width: 820, height: 480 } } },
  render: () => <Demo view={table} notes={LONG} narrow="scroll" />,
};

/** The same in a list, whose rows have no lines between them. */
export const List: Story = { render: () => <Demo view={list} /> };

export const ListPhone: Story = {
  parameters: phone(520),
  render: () => <Demo view={list} />,
};

/** On a card the note is the last line, under the values. */
export const Board: Story = {
  parameters: { visual: { viewport: { width: 1000, height: 640 } } },
  render: () => <Demo view={board} />,
};

const rowOf = (root: HTMLElement, id: string) => {
  const row = root.querySelector<HTMLElement>(`[data-selection-item="${id}"]`);
  if (!row) throw new Error(`No ${id}`);
  return row;
};
const noteOf = (row: HTMLElement) => {
  const note = row.querySelector<HTMLElement>('[data-slot="database-view-note"]');
  if (!note) throw new Error("No note");
  return note;
};
const buttonOf = (row: HTMLElement) => within(row).getByRole("button", { name: "Neu anmelden" });

const pressed = fn();
const opened = fn();
const told = { onSignIn: pressed, onOpen: opened };
const forget = () => {
  pressed.mockClear();
  opened.mockClear();
};

/**
 * What a press in a note does, as a test: its button acts alone, with Shift or pressed twice as
 * well; a click beside it chooses the row, and a double click there opens nothing.
 */
async function pressesIn(root: HTMLElement) {
  forget();
  const row = rowOf(root, "kanal-2");
  const words = within(row).getByText(/abgelaufen/);
  await userEvent.click(words);
  await expect(row).toHaveAttribute("aria-selected", "true");
  await userEvent.dblClick(words);
  await expect(opened).not.toHaveBeenCalled();
  const first = rowOf(root, "kanal-0");
  await userEvent.dblClick(buttonOf(first));
  await expect(pressed).toHaveBeenCalledWith("kanal-0");
  await expect(opened).not.toHaveBeenCalled();
  await expect(first).toHaveAttribute("aria-selected", "false");
  await expect(row).toHaveAttribute("aria-selected", "true");
}

export const TablePresses: Story = {
  render: () => <Demo view={table} {...told} />,
  play: ({ canvasElement }) => pressesIn(canvasElement),
};

export const ListPresses: Story = {
  render: () => <Demo view={list} {...told} />,
  play: ({ canvasElement }) => pressesIn(canvasElement),
};

/** Where a click opens a record (as a tap on a phone does), one in its note still does not. */
export const PressesWhereAClickOpens: Story = {
  render: () => <Demo view={list} openOn="click" {...told} />,
  play: async ({ canvasElement }) => {
    forget();
    const row = rowOf(canvasElement, "kanal-2");
    await userEvent.click(within(row).getByText(/abgelaufen/));
    await userEvent.click(within(row).getByText("3 Beiträge warten"));
    await expect(opened).not.toHaveBeenCalled();
    await expect(row).toHaveAttribute("aria-selected", "false");
    await userEvent.click(within(row).getByText("Kulturverein Alte Ziegelei"));
    await expect(opened).toHaveBeenCalledWith("kanal-2");
  },
};

/** A press in a note lifts no card; one on the card's title does. */
export const BoardPresses: Story = {
  render: () => <Demo view={board} {...told} />,
  play: async ({ canvasElement }) => {
    const card = rowOf(canvasElement, "kanal-2");
    const drag = async (from: HTMLElement) => {
      const { x, y } = from.getBoundingClientRect();
      const at = { pointerId: 1, pointerType: "mouse", button: 0, buttons: 1, isPrimary: true };
      await fireEvent.pointerDown(from, { ...at, clientX: x + 8, clientY: y + 8 });
      for (const step of [6, 20, 40]) {
        await fireEvent.pointerMove(from, { ...at, clientX: x + 8 + step, clientY: y + 8 + step });
      }
    };
    const lifted = () => document.querySelector('[data-slot="database-view-carry-face"]');
    const drop = async () => {
      await userEvent.keyboard("{Escape}");
      await fireEvent.pointerUp(document.body, { pointerId: 1, pointerType: "mouse" });
      await waitFor(() => expect(lifted()).toBeNull());
    };
    await drag(within(card).getByText(/abgelaufen/));
    await expect(lifted()).toBeNull();
    await drop();
    await drag(buttonOf(card));
    await expect(lifted()).toBeNull();
    await drop();
    // The copy a hand carries has the note as well, or it would be shorter than its card.
    await drag(within(card).getByText("Kulturverein Alte Ziegelei"));
    await waitFor(() => expect(lifted()).toHaveTextContent("3 Beiträge warten"));
    await drop();
    await pressesIn(canvasElement);
  },
};

/**
 * The keyboard's way through a note, as a test: Tab from the row reaches its button, Enter there
 * presses it and opens nothing. The note then goes, and the focus stays on its record.
 */
export const Keyboard: Story = {
  render: () => <Demo view={table} {...told} />,
  play: async ({ canvasElement }) => {
    forget();
    const row = rowOf(canvasElement, "kanal-0");
    await userEvent.click(within(row).getByText("Bäckerei Lindenhof am Viktualienmarkt"));
    const button = buttonOf(row);
    for (let stops = 0; stops < 5 && document.activeElement !== button; stops += 1) {
      await userEvent.tab();
    }
    await expect(button).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(pressed).toHaveBeenCalledTimes(1);
    await expect(opened).not.toHaveBeenCalled();
    await expect(row.querySelector('[data-slot="database-view-note"]')).toBeNull();
    await expect(row).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(rowOf(canvasElement, "kanal-1")).toHaveFocus();
    // Renamed in place, a row keeps its note and its line.
    const other = rowOf(canvasElement, "kanal-2");
    await userEvent.keyboard("{ArrowDown}{F2}");
    await expect(within(other).getByRole("textbox")).toHaveFocus();
    await expect(noteOf(other)).toBeVisible();
    await userEvent.keyboard("{Escape}");
  },
};

/** What assistive tech hears, as a test: the record by its title alone, described by its note. */
export const Named: Story = {
  render: () => <Demo view={table} />,
  play: async ({ canvasElement }) => {
    const row = rowOf(canvasElement, "kanal-0");
    await expect(row).toHaveAccessibleName("Bäckerei Lindenhof am Viktualienmarkt");
    await expect(row).toHaveAccessibleDescription(/Anmeldung fällig/);
    await expect(noteOf(row).closest('[role="gridcell"]')).toBe(
      within(row).getAllByRole("gridcell").at(-1),
    );
    // A record without a note is described by nothing.
    await expect(rowOf(canvasElement, "kanal-1")).not.toHaveAttribute("aria-describedby");
  },
};

/**
 * A table scrolled sideways, as a test: its notes and their buttons stand where they stood, over
 * whatever passes there. The title stays with them by itself, and scrolls away where the page
 * says so.
 */
async function staysInSight(root: HTMLElement, pinned: boolean) {
  const row = rowOf(root, "kanal-2");
  const rows = row.closest<HTMLElement>('[data-slot="database-view-table"]')!;
  await waitFor(() => expect(rows).toHaveAttribute("data-overflow"));
  const button = buttonOf(row);
  const title = within(row).getByText("Kulturverein Alte Ziegelei");
  const left = (element: Element) => Math.round(element.getBoundingClientRect().left);
  const before = [left(button), left(title)];
  for (const to of [200, rows.scrollWidth]) {
    rows.scrollLeft = to;
    await waitFor(() => expect(rows.scrollLeft).toBeGreaterThan(150));
    await expect(left(button)).toBe(before[0]);
    if (pinned) await expect(left(title)).toBe(before[1]);
    else await expect(left(title)).toBeLessThan(0);
    const { x, y, width, height } = button.getBoundingClientRect();
    await expect(button).toContainElement(
      document.elementFromPoint(x + width / 2, y + height / 2) as HTMLElement,
    );
    await expect(x + width).toBeLessThanOrEqual(rows.getBoundingClientRect().right);
  }
}

/** A page whose note opens a dialog of two steps, and which keeps the step itself. */
function DialogDemo({ view }: { view: DatabaseViewConfig }) {
  const [code, setCode] = useState(false);
  const notes: Notes = {
    "kanal-0": (press) => (
      <>
        {due}
        <Dialog>
          <DialogTrigger render={<Button size="sm" />}>Neu anmelden</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Neu anmelden.</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <Input aria-label="Code" />
              {code ? (
                <Button key="fertig" onClick={press}>
                  Fertig
                </Button>
              ) : (
                <Button key="weiter" onClick={() => setCode(true)}>
                  Weiter
                </Button>
              )}
            </DialogBody>
          </DialogContent>
        </Dialog>
      </>
    ),
  };
  return <Demo view={view} notes={notes} {...told} />;
}

/**
 * A dialog opened from a note is no part of its row, as a test, though React hands the row what
 * happens in it: the focus stays out of the row while the dialog stands, also where the button
 * under it went, and a right click or a long press in it opens no menu of the record. When the
 * note goes with its dialog, the record has the focus.
 */
async function keepsItsDialog(root: HTMLElement) {
  forget();
  const row = rowOf(root, "kanal-0");
  await userEvent.click(buttonOf(row));
  const dialog = await screen.findByRole("dialog");
  within(dialog).getByRole("button", { name: "Weiter" }).focus();
  await userEvent.keyboard("{Enter}");
  const done = await within(dialog).findByRole("button", { name: "Fertig" });
  await expect(row).not.toHaveFocus();
  await userEvent.keyboard("{Enter}");
  await expect(opened).not.toHaveBeenCalled();

  const field = within(dialog).getByRole("textbox", { name: "Code" });
  // Not prevented: the browser's own menu opens, with „Einfügen“.
  await expect(await fireEvent.contextMenu(field)).toBe(true);
  const { x, y } = field.getBoundingClientRect();
  const finger = new Touch({ identifier: 1, target: field, clientX: x + 9, clientY: y + 9 });
  await fireEvent.touchStart(field, { touches: [finger], targetTouches: [finger] });
  await new Promise((resolve) => setTimeout(resolve, 700));
  await fireEvent.touchEnd(field, { changedTouches: [finger] });
  await expect(screen.queryByRole("menu")).toBeNull();
  await expect(dialog).toBeVisible();

  done.focus();
  await userEvent.keyboard("{Enter}");
  await expect(pressed).toHaveBeenCalledWith("kanal-0");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() => expect(row).toHaveFocus());
}

export const TableDialog: Story = {
  render: () => <DialogDemo view={table} />,
  play: ({ canvasElement }) => keepsItsDialog(canvasElement),
};

export const BoardDialog: Story = {
  render: () => <DialogDemo view={board} />,
  play: ({ canvasElement }) => keepsItsDialog(canvasElement),
};

const narrowBox = (story: ReactNode) => <div style={{ width: 342 }}>{story}</div>;

export const ScrolledSideways: Story = {
  render: () => narrowBox(<Demo view={table} narrow="scroll" />),
  play: ({ canvasElement }) => staysInSight(canvasElement, true),
};

export const ScrolledSidewaysUnpinned: Story = {
  render: () => narrowBox(<Demo view={table} narrow="scroll" pin={false} />),
  play: ({ canvasElement }) => staysInSight(canvasElement, false),
};

/**
 * Notes ask for no room of their own, as a test: every column of a list and of a table whose
 * columns leave is as wide as without them, and a row without a note as high.
 */
export const ColumnsKeepTheirWidths: Story = {
  render: () => (
    <>
      {[table, list].flatMap((view) =>
        [NOTES, LONG, null].map((notes, index) => (
          <Demo
            key={`${view.id}${index}`}
            view={view}
            label={`${view.label} ${index + 1}`}
            notes={notes}
          />
        )),
      )}
    </>
  ),
  play: async ({ canvasElement }) => {
    const boxes = within(canvasElement).getAllByTestId("box");
    for (const width of [1240, 900, 640, 342]) {
      for (const box of boxes) box.style.width = `${width}px`;
      const measured = () =>
        boxes.map((box) => {
          const row = rowOf(box, "kanal-1");
          const cells = [row, ...within(row).getAllByRole("gridcell")];
          return cells.map((cell) => {
            const { width, height } = cell.getBoundingClientRect();
            return `${width.toFixed(1)}x${height.toFixed(1)}`;
          });
        });
      await waitFor(async () => {
        const [some, long, none, inList, longInList, noneInList] = measured();
        await expect(some, `${width}`).toEqual(none);
        await expect(long, `${width}`).toEqual(none);
        await expect(inList, `${width}`).toEqual(noneInList);
        await expect(longInList, `${width}`).toEqual(noneInList);
      });
    }
  },
};

const WORD = "Verbindungsabbruchsbenachrichtigungseinstellungen@kanaele.example";

/** A word longer than its line breaks, as a test: nothing of a note is cut or leaves its card. */
export const LongWord: Story = {
  render: () => (
    <>
      {[table, list, board].map((view) => (
        <div key={view.id} style={{ width: 342 }}>
          <Demo
            view={view}
            label={view.label}
            narrow="scroll"
            notes={{ "kanal-0": () => <span>{WORD}</span> }}
          />
        </div>
      ))}
    </>
  ),
  play: async ({ canvasElement }) => {
    const words = within(canvasElement).getAllByText(WORD);
    await expect(words).toHaveLength(3);
    for (const word of words) {
      const note = word.closest<HTMLElement>('[data-slot="database-view-note"]')!;
      await expect(note.scrollWidth).toBeLessThanOrEqual(note.clientWidth);
    }
  },
};

const asked = fn(() => due);

/**
 * A record that is deleted fades with the note it had, as a test, and the page is not asked for
 * the note of a record it no longer has.
 */
export const LeavesWithItsNote: Story = {
  render: () => <Demo view={list} notes={{ "kanal-0": asked }} />,
  play: async ({ canvasElement }) => {
    const row = rowOf(canvasElement, "kanal-0");
    await fireEvent.contextMenu(row);
    const remove = await screen.findByRole("menuitem", { name: "Löschen" });
    asked.mockClear();
    await userEvent.click(remove);
    await waitFor(() => expect(row).toHaveAttribute("data-leaving"));
    await expect(noteOf(row)).toHaveTextContent("Anmeldung fällig");
    await waitFor(() => expect(row).not.toBeInTheDocument());
    await expect(asked).not.toHaveBeenCalled();
  },
};

const pinnedTable = () => narrowBox(<Demo view={table} notes={null} narrow="scroll" pin />);

async function pinnedRow(root: HTMLElement) {
  const row = rowOf(root, "kanal-1");
  await waitFor(() =>
    expect(row.closest('[data-slot="database-view-table"]')).toHaveAttribute("data-overflow"),
  );
  return { row, title: within(row).getAllByRole("gridcell")[0]! };
}

/**
 * A pinned title lies over its row's face, as a test: the tint of a chosen row lies over
 * everything else the title wears, the wash under the pointer too, and is the row's own.
 */
export const PinnedTitleChosen: Story = {
  render: pinnedTable,
  play: async ({ canvasElement }) => {
    const { row, title } = await pinnedRow(canvasElement);
    await expect(getComputedStyle(title, "::before").opacity).toBe("0");
    await userEvent.click(within(row).getByText("Freiwillige Feuerwehr Oberammergau"));
    await waitFor(() => expect(getComputedStyle(title, "::before").opacity).toBe("1"));
    const tint = getComputedStyle(title, "::before");
    await expect(tint.position).toBe("absolute");
    await expect(tint.backgroundColor).toBe(getComputedStyle(row, "::before").backgroundColor);
    await expect(tint.borderInlineEndWidth).toBe("1px");
  },
};

/** The ring of a focused row is drawn over its pinned title, as a test. */
export const PinnedTitleFocused: Story = {
  render: pinnedTable,
  play: async ({ canvasElement }) => {
    const { row, title } = await pinnedRow(canvasElement);
    row.focus();
    await expect(row.matches(":focus-visible")).toBe(true);
    const ring = getComputedStyle(row, "::after");
    await expect(ring.outlineStyle).toBe("solid");
    await expect(ring.outlineWidth).toBe("2px");
    await expect(Number(ring.zIndex)).toBeGreaterThan(Number(getComputedStyle(title).zIndex));
  },
};
