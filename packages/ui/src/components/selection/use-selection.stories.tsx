import {
  CheckmarkSquare02Icon,
  Copy01Icon,
  Delete02Icon,
  Download04Icon,
  FolderTransferIcon,
  LinkSquare02Icon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type KeyboardEventHandler, type ReactNode, useId, useState } from "react";
import { expect, fn, waitFor, within } from "storybook/test";

import { ActionBar, ActionBarButton } from "@/components/action-bar/action-bar";
import { kindOf } from "@/components/attachment/kinds";
import { Button } from "@/components/button/button";
import { Card, CardBar } from "@/components/card/card";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/context-menu/context-menu";
import { EditableName } from "@/components/editable-name/editable-name";
import { FileGrid, FileGridSection } from "@/components/file-grid/file-grid";
import { FileKindSymbol } from "@/components/file-kind-symbol/file-kind-symbol";
import { FileTile } from "@/components/file-tile/file-tile";
import { FILES, FOLDERS } from "@/components/file-tile/story-files";
import { Heading } from "@/components/heading/heading";
import { Icon } from "@/components/icon/icon";
import { Link } from "@/components/link/link";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/menu/menu";
import { MiddleTruncate } from "@/components/middle-truncate/middle-truncate";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/table/table";

import {
  type Selection,
  type SelectionMenuProps,
  type SelectionMode,
  useSelection,
  type UseSelectionOptions,
} from "./use-selection";

const meta = {
  title: "Components/Selection",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 960, height: 720 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const ENTRIES = [
  ...FOLDERS.map((folder) => ({ ...folder, folder: true })),
  ...FILES.map((file) => ({ ...file, folder: false })),
];
const IDS = ENTRIES.map(({ id }) => id);
type Entry = (typeof ENTRIES)[number];

function Actions({ count, onClear }: { count: number; onClear: () => void }) {
  return (
    <ActionBar open={count > 0} count={count} onClear={onClear} position="absolute">
      <ActionBarButton>
        <Icon icon={Download04Icon} />
        Herunterladen
      </ActionBarButton>
      <ActionBarButton>
        <Icon icon={FolderTransferIcon} />
        Verschieben nach…
      </ActionBarButton>
      <ActionBarButton>
        <Icon icon={Delete02Icon} />
        In den Papierkorb
      </ActionBarButton>
    </ActionBar>
  );
}

/** The grid of a folder, chosen through `useSelection`, with what can be done in an ActionBar. */
function Files({
  initial = [],
  onOpen,
  mode,
  openOnClick,
  across,
  className = "",
}: {
  initial?: string[];
  onOpen?: (id: string) => void;
  mode?: SelectionMode;
  openOnClick?: UseSelectionOptions["openOnClick"];
  across?: UseSelectionOptions["across"];
  className?: string;
}) {
  const selection = useSelection({
    ids: IDS,
    defaultSelected: initial,
    layout: "grid",
    onOpen,
    mode,
    openOnClick,
    across,
  });
  const tile = (entry: Entry) => {
    const { id, folder, ...rest } = entry;
    return (
      <FileTile
        key={id}
        variant={folder ? "folder" : "file"}
        {...rest}
        selected={selection.isSelected(id)}
        {...selection.itemProps(id)}
      />
    );
  };
  return (
    <div className={`relative min-h-[40rem] pb-24 ${className}`}>
      <FileGrid aria-label="Dateien in blogs/building-gbar" {...selection.containerProps}>
        <FileGridSection key="ordner" label="Ordner">
          {ENTRIES.filter(({ folder }) => folder).map(tile)}
        </FileGridSection>
        <FileGridSection key="dateien" label="Dateien">
          {ENTRIES.filter(({ folder }) => !folder).map(tile)}
        </FileGridSection>
      </FileGrid>
      <Actions count={selection.selected.size} onClear={selection.clear} />
    </div>
  );
}

/**
 * Tiles chosen through `useSelection`: a click chooses one, Cmd-click adds one, Shift-click
 * takes a range, a press on a tile's mark adds or takes away that one. The ActionBar rises with
 * the first and counts them.
 */
export const Grid: Story = {
  render: () => <Files initial={["hero", "badge", "angebot"]} />,
};

/**
 * The folder as rows of a `Table` on a `Card`, chosen through `selection`: of `ids`, the name
 * (or what `name` makes of it), size and date, and `actions` at the end of the row. `live`: a
 * row that goes fades out (`TableBody live`).
 */
function FolderTable({
  selection,
  ids = IDS,
  name = (entry) => <MiddleTruncate text={entry.name} />,
  actions,
  live = false,
  onKeyDown,
}: {
  selection: Selection;
  ids?: readonly string[];
  name?: (entry: Entry) => ReactNode;
  actions?: (entry: Entry) => ReactNode;
  live?: boolean;
  onKeyDown?: KeyboardEventHandler<HTMLTableElement>;
}) {
  const heading = useId();
  return (
    <Card>
      <CardBar>
        <Heading level={2} size="label" id={heading}>
          blogs/building-gbar
        </Heading>
      </CardBar>
      <Table aria-labelledby={heading} {...selection.containerProps} onKeyDown={onKeyDown}>
        <TableHeader>
          <TableRow>
            <TableHead className="w-full">Name</TableHead>
            <TableHead numeric>Größe und Stand</TableHead>
            {actions ? (
              <TableHead>
                <span className="sr-only">Aktionen</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody live={live}>
          {ENTRIES.filter(({ id }) => ids.includes(id)).map((entry) => (
            <TableRow
              key={entry.id}
              selected={selection.isSelected(entry.id)}
              {...selection.itemProps(entry.id)}
            >
              <TableCell className="w-full max-w-0">
                <span className="flex min-w-0 items-center gap-2 font-medium text-fg">
                  <FileKindSymbol
                    kind={entry.folder ? "folder" : kindOf(entry)}
                    size={14}
                    className="shrink-0 text-fg-muted"
                  />
                  {name(entry)}
                </span>
              </TableCell>
              <TableCell numeric>{entry.meta}</TableCell>
              {actions ? <TableCell>{actions(entry)}</TableCell> : null}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

/** The same in a list: the rows of a `Table` stand on the tint when chosen. */
function List({ initial = [] }: { initial?: string[] }) {
  const selection = useSelection({ ids: IDS, defaultSelected: initial });
  return (
    <div className="relative min-h-[36rem] max-w-2xl pb-24">
      <FolderTable selection={selection} />
      <Actions count={selection.selected.size} onClear={selection.clear} />
    </div>
  );
}

export const ListView: Story = {
  parameters: { visual: { viewport: { width: 760, height: 640 } } },
  render: () => <List initial={["entwuerfe", "hero", "thumbnail"]} />,
};

const opened = fn();

/** The keyboard path through a grid: one stop for Tab, then the arrows by the real columns. */
export const Keyboard: Story = {
  // Four columns, whatever the size of the test's window.
  render: () => <Files onOpen={opened} className="w-[44rem]" />,
  play: async ({ canvas, userEvent, step }) => {
    opened.mockClear();
    const tile = (name: RegExp) => canvas.getByRole("row", { name });
    const chosen = () =>
      canvas
        .getAllByRole("row")
        .filter((row) => row.getAttribute("aria-selected") === "true")
        .map((row) => row.dataset.selectionItem);

    await step("the grid is one stop for Tab, on its first tile", async () => {
      await userEvent.tab();
      await expect(tile(/badges/)).toHaveFocus();
      await expect(canvas.getByRole("grid")).toHaveAttribute("aria-multiselectable", "true");
    });
    await step("an arrow moves on and chooses where it lands", async () => {
      await userEvent.keyboard("{ArrowRight}");
      await expect(tile(/entwürfe/)).toHaveFocus();
      await expect(chosen()).toEqual(["entwuerfe"]);
    });
    await step("down crosses from the folders into the files, by column", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await expect(tile(/thumbnail/)).toHaveFocus();
      await expect(chosen()).toEqual(["thumbnail"]);
    });
    await step("Shift and an arrow takes the way along", async () => {
      await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowRight}{/Shift}");
      await expect(chosen()).toEqual(["thumbnail", "badge", "logo"]);
    });
    await step("Space takes one away again", async () => {
      await userEvent.keyboard(" ");
      await expect(chosen()).toEqual(["thumbnail", "badge"]);
    });
    await step("Ctrl and A chooses all", async () => {
      await userEvent.keyboard("{Control>}a{/Control}");
      await expect(chosen()).toHaveLength(IDS.length);
      await waitFor(() => expect(canvas.getByText("ausgewählt")).toBeVisible());
    });
    await step("Escape lets go of all of it", async () => {
      await userEvent.keyboard("{Escape}");
      await expect(chosen()).toEqual([]);
    });
    await step("Enter opens the item with the focus", async () => {
      await userEvent.keyboard("{Enter}");
      await expect(opened).toHaveBeenCalledWith("logo");
    });
    await step(
      "Alt and an arrow is left to the browser, which goes back a page on it",
      async () => {
        const back = new KeyboardEvent("keydown", {
          key: "ArrowLeft",
          altKey: true,
          bubbles: true,
          cancelable: true,
        });
        // The file with the id „logo“, where the step before left the focus.
        tile(/building-gbar\.svg/).dispatchEvent(back);
        await expect(back.defaultPrevented).toBe(false);
        await expect(tile(/building-gbar\.svg/)).toHaveFocus();
        await expect(chosen()).toEqual([]);
      },
    );
  },
};

/** The pointer: a click, Cmd-click, Shift-click, and a press on the mark. */
export const Pointer: Story = {
  render: () => <Files onOpen={opened} className="w-[44rem]" />,
  play: async ({ canvas, userEvent, step }) => {
    opened.mockClear();
    const tile = (name: RegExp) => canvas.getByRole("row", { name });
    const chosen = () =>
      canvas
        .getAllByRole("row")
        .filter((row) => row.getAttribute("aria-selected") === "true")
        .map((row) => row.dataset.selectionItem);

    await step("a click chooses one", async () => {
      await userEvent.click(tile(/hero/));
      await expect(chosen()).toEqual(["hero"]);
      await expect(tile(/hero/)).toHaveFocus();
    });
    await step("Shift and a click takes the range from there", async () => {
      await userEvent.keyboard("{Shift>}");
      await userEvent.click(tile(/badge_neu/));
      await userEvent.keyboard("{/Shift}");
      await expect(chosen()).toEqual(["hero", "thumbnail", "badge"]);
    });
    await step("Cmd and a click takes one away", async () => {
      // Cmd, not Ctrl: on a Mac Ctrl and a click is a right click.
      await userEvent.keyboard("{Meta>}");
      await userEvent.click(tile(/thumbnail/));
      await userEvent.keyboard("{/Meta}");
      await expect(chosen()).toEqual(["hero", "badge"]);
    });
    await step("a press on a tile's mark adds it", async () => {
      const mark = tile(/Angebot/).querySelector("[data-selection-toggle]");
      if (!(mark instanceof HTMLElement)) throw new Error("the tile has no mark");
      await userEvent.click(mark);
      await expect(chosen()).toEqual(["hero", "badge", "angebot"]);
    });
    await step("a plain click chooses that one alone", async () => {
      await userEvent.click(tile(/teaser/));
      await expect(chosen()).toEqual(["teaser"]);
    });
    await step("a double click opens it", async () => {
      await userEvent.dblClick(tile(/archiv/));
      await expect(opened).toHaveBeenCalledWith("archiv");
    });
  },
};

const RENAMED = [FILES[0]!.id];

/** A tile whose name is being changed: the field in it keeps its own keys and presses. */
function Renaming() {
  const { id, ...file } = FILES[0]!;
  const selection = useSelection({ ids: RENAMED, layout: "grid" });
  return (
    <div className="w-48">
      <FileGrid aria-label="Dateien in blogs/building-gbar" {...selection.containerProps}>
        <FileGridSection>
          <FileTile
            {...file}
            selected={selection.isSelected(id)}
            {...selection.itemProps(id)}
            nameSlot={
              <EditableName
                value={file.name}
                editing
                onEditingChange={() => {}}
                onRename={() => undefined}
              />
            }
          />
        </FileGridSection>
      </FileGrid>
    </div>
  );
}

/**
 * As a test: Shift and a press on a tile is the selection's (no text is marked between two
 * tiles), but in a field inside the tile it marks the field's text, as in any field.
 */
export const FieldInside: Story = {
  render: () => <Renaming />,
  play: async ({ canvas }) => {
    const press = () =>
      new MouseEvent("mousedown", { shiftKey: true, bubbles: true, cancelable: true });
    const onTile = press();
    canvas.getByRole("row").dispatchEvent(onTile);
    await expect(onTile.defaultPrevented).toBe(true);
    const inField = press();
    canvas.getByRole("textbox", { name: "Name" }).dispatchEvent(inField);
    await expect(inField.defaultPrevented).toBe(false);
  },
};

/**
 * The entries of a file's menu, one list for the right click and for the menu behind a key
 * (`ContextMenu` cannot be opened from the keyboard).
 */
function FileMenuEntries({ onTrash }: { onTrash?: () => void }) {
  return (
    <>
      <MenuItem icon={LinkSquare02Icon}>Öffnen</MenuItem>
      <MenuItem icon={Copy01Icon}>Adresse kopieren</MenuItem>
      <MenuItem icon={PencilEdit02Icon}>Umbenennen</MenuItem>
      <MenuItem icon={FolderTransferIcon}>Verschieben nach…</MenuItem>
      <MenuSeparator />
      <MenuItem tone="danger" icon={Delete02Icon} onClick={onTrash}>
        In den Papierkorb
      </MenuItem>
    </>
  );
}

/**
 * Tiles whose own menu opens on a right click or a long press, choosing the tile it is about
 * (`menuProps`), in `browse` only while something else is chosen (`whileChoosing`).
 */
function FilesWithMenus({
  mode,
  whileChoosing,
}: {
  mode?: SelectionMode;
  whileChoosing?: boolean;
}) {
  const selection = useSelection({ ids: IDS, layout: "grid", mode });
  const tile = (entry: Entry) => {
    const { id, folder, ...rest } = entry;
    return (
      // A right click on a tile that is not chosen chooses it, as a file manager does, so the
      // menu is about what is chosen.
      <ContextMenu key={id} {...selection.menuProps(id, { whileChoosing })}>
        <ContextMenuTrigger
          render={
            <FileTile
              variant={folder ? "folder" : "file"}
              {...rest}
              selected={selection.isSelected(id)}
              {...selection.itemProps(id)}
            />
          }
        />
        <ContextMenuContent>
          <FileMenuEntries />
        </ContextMenuContent>
      </ContextMenu>
    );
  };
  return (
    <div className="w-[44rem]">
      <FileGrid aria-label="Dateien in blogs/building-gbar" {...selection.containerProps}>
        <FileGridSection key="ordner" label="Ordner">
          {ENTRIES.filter(({ folder }) => folder).map(tile)}
        </FileGridSection>
        <FileGridSection key="dateien" label="Dateien">
          {ENTRIES.filter(({ folder }) => !folder).map(tile)}
        </FileGridSection>
      </FileGrid>
    </div>
  );
}

/**
 * A tile's menu on a right click (a long press on a phone): the trigger renders the tile, so
 * the tile takes its handlers and ref and keeps choosing, its mark and dragging. While the menu
 * is open the tile shows its mark; a right click on a tile that is not chosen chooses it.
 */
export const WithMenu: Story = {
  render: () => <FilesWithMenus />,
  play: async ({ canvas, userEvent, step }) => {
    // Found before the menu opens: an open menu hides the page from assistive tech.
    const thumbnail = canvas.getByRole("row", { name: /thumbnail/ });
    const hero = canvas.getByRole("row", { name: /hero/ });
    await step("a right click opens the tile's menu and chooses the tile", async () => {
      await userEvent.pointer({ keys: "[MouseRight]", target: thumbnail });
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeInTheDocument());
      const entries = [...document.querySelectorAll('[role="menuitem"]')].map(
        (entry) => entry.textContent,
      );
      await expect(entries).toEqual([
        "Öffnen",
        "Adresse kopieren",
        "Umbenennen",
        "Verschieben nach…",
        "In den Papierkorb",
      ]);
      await expect(thumbnail).toHaveAttribute("data-popup-open");
      await expect(thumbnail).toHaveAttribute("aria-selected", "true");
    });
    await step("Escape closes it, and a click still chooses as before", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
      await userEvent.click(hero);
      await expect(hero).toHaveAttribute("aria-selected", "true");
      await expect(thumbnail).toHaveAttribute("aria-selected", "false");
    });
  },
};

/** Which tiles are chosen, by id, in the order shown. */
const chosenIn = (canvas: { getAllByRole: (role: string) => HTMLElement[] }) =>
  canvas
    .getAllByRole("row")
    .filter((row) => row.getAttribute("aria-selected") === "true")
    .map((row) => row.dataset.selectionItem);

/**
 * `mode="browse"`, as a test: a gallery that is looked through. A click opens, the arrows only
 * move, and choosing is begun on purpose; while anything is chosen every click adds or takes
 * away, and Shift adds the run from the last choice.
 */
export const Browse: Story = {
  render: () => <Files mode="browse" onOpen={opened} className="w-[44rem]" />,
  play: async ({ canvas, userEvent, step }) => {
    opened.mockClear();
    const tile = (name: RegExp) => canvas.getByRole("row", { name });
    const chosen = () => chosenIn(canvas);

    await step("a click opens the tile and chooses nothing", async () => {
      await userEvent.click(tile(/hero/));
      await expect(opened).toHaveBeenCalledWith("hero");
      await expect(chosen()).toEqual([]);
    });
    await step("the arrows move the focus and choose nothing", async () => {
      tile(/badges/).focus();
      await userEvent.keyboard("{ArrowRight}");
      await expect(tile(/entwürfe/)).toHaveFocus();
      await userEvent.keyboard("{ArrowDown}");
      await expect(tile(/thumbnail/)).toHaveFocus();
      await expect(chosen()).toEqual([]);
    });
    await step("Space chooses the tile with the focus", async () => {
      await userEvent.keyboard(" ");
      await expect(chosen()).toEqual(["thumbnail"]);
    });
    await step("Shift and an arrow adds the way along", async () => {
      await userEvent.keyboard("{Shift>}{ArrowRight}{ArrowRight}{/Shift}");
      await expect(tile(/building-gbar\.svg/)).toHaveFocus();
      await expect(chosen()).toEqual(["thumbnail", "badge", "logo"]);
    });
    await step("a plain arrow moves on and keeps what is chosen", async () => {
      await userEvent.keyboard("{ArrowDown}");
      await expect(chosen()).toEqual(["thumbnail", "badge", "logo"]);
    });
    opened.mockClear();
    await step("while choosing, a click adds a tile and opens nothing", async () => {
      await userEvent.click(tile(/teaser/));
      await expect(chosen()).toEqual(["thumbnail", "badge", "logo", "teaser"]);
      await expect(opened).not.toHaveBeenCalled();
    });
    await step("a second click takes it away, and a double click opens nothing", async () => {
      await userEvent.click(tile(/teaser/));
      await expect(chosen()).toEqual(["thumbnail", "badge", "logo"]);
      await userEvent.dblClick(tile(/hero/));
      await expect(opened).not.toHaveBeenCalled();
      await expect(chosen()).toEqual(["thumbnail", "badge", "logo"]);
    });
    await step("Shift and a click adds the run from the last choice", async () => {
      // The last choice was hero's second press, which took it away again: the run starts there.
      await userEvent.keyboard("{Shift>}");
      await userEvent.click(tile(/Angebot/));
      await userEvent.keyboard("{/Shift}");
      await expect(chosen()).toEqual(["hero", "thumbnail", "badge", "logo", "angebot"]);
    });
    await step("Escape lets go, and a click opens again", async () => {
      await userEvent.keyboard("{Escape}");
      await expect(chosen()).toEqual([]);
      await userEvent.click(tile(/archiv/));
      await expect(opened).toHaveBeenCalledWith("archiv");
    });
    await step("Cmd and a click begins choosing", async () => {
      await userEvent.keyboard("{Meta>}");
      await userEvent.click(tile(/preise/i));
      await userEvent.keyboard("{/Meta}");
      await expect(chosen()).toEqual(["preise"]);
    });
  },
};

/** A grid whose second file can be hidden and shown again, the way the trash takes and gives. */
function Restoring() {
  const [hidden, setHidden] = useState(false);
  const ids = hidden ? IDS.filter((id) => id !== "thumbnail") : IDS;
  const selection = useSelection({ ids, defaultSelected: ["thumbnail", "badge"], layout: "grid" });
  return (
    <div className="flex w-[44rem] flex-col items-start gap-4">
      <Button onClick={() => setHidden(!hidden)}>
        {hidden ? "Aus dem Papierkorb holen" : "In den Papierkorb"}
      </Button>
      <FileGrid aria-label="Dateien" {...selection.containerProps}>
        <FileGridSection label="Dateien">
          {FILES.filter(({ id }) => ids.includes(id)).map(({ id, ...rest }) => (
            <FileTile
              key={id}
              variant="file"
              {...rest}
              selected={selection.isSelected(id)}
              {...selection.itemProps(id)}
            />
          ))}
        </FileGridSection>
      </FileGrid>
    </div>
  );
}

/** An item that leaves and comes back (to the trash and out again) comes back unchosen. */
export const Restored: Story = {
  render: () => <Restoring />,
  play: async ({ canvas, userEvent, step }) => {
    const chosen = () => chosenIn(canvas);
    await step("two are chosen", async () => {
      await expect(chosen()).toEqual(["thumbnail", "badge"]);
    });
    await step("one goes to the trash and comes back unchosen", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "In den Papierkorb" }));
      await waitFor(() => expect(chosen()).toEqual(["badge"]));
      await userEvent.click(canvas.getByRole("button", { name: "Aus dem Papierkorb holen" }));
      await waitFor(() => expect(canvas.getByRole("row", { name: /thumbnail/ })).toBeVisible());
      await expect(chosen()).toEqual(["badge"]);
    });
  },
};

/** Up and down by a rule of the page's own: here five places along, as a masonry might count. */
const fiveAlong: UseSelectionOptions["across"] = (boxes, from, direction) => {
  const index = boxes.findIndex((box) => box.id === from);
  return boxes[index + (direction === "down" ? 5 : -5)]?.id ?? null;
};

/** A grid without rows brings its own way up and down (`across`), as a test. */
export const OwnAcross: Story = {
  render: () => <Files mode="browse" across={fiveAlong} className="w-[44rem]" />,
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole("row", { name: /hero/ }).focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(canvas.getByRole("row", { name: /Preise/ })).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    await expect(canvas.getByRole("row", { name: /hero/ })).toHaveFocus();
  },
};

/**
 * Which items are chosen, by id, in the order shown; read also while a menu hides the page. An
 * item that is fading out of a live list is no longer in it.
 */
const chosenOn = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>('[data-selection-item][aria-selected="true"]')]
    .filter((item) => item.closest("[data-leaving]") === null)
    .map((item) => item.dataset.selectionItem);

/**
 * A folder whose chosen entries go to the trash with Entf or ⌫, or with the key above it: the
 * rows of a table (`live`: rows that fade out as they go) or the tiles of a grid. `initial`: the
 * entries chosen when it shows.
 */
function Trashing({
  live = false,
  grid = false,
  initial,
}: {
  live?: boolean;
  grid?: boolean;
  initial?: readonly string[];
}) {
  const [ids, setIds] = useState(IDS);
  const selection = useSelection({ ids, layout: grid ? "grid" : "list", defaultSelected: initial });
  const trash = () => setIds(ids.filter((id) => !selection.isSelected(id)));
  const onKeyDown: KeyboardEventHandler<HTMLElement> = (event) => {
    if (event.key !== "Delete" && event.key !== "Backspace") return;
    event.preventDefault();
    trash();
  };
  const tiles = (folders: boolean) =>
    ENTRIES.filter((entry) => entry.folder === folders && ids.includes(entry.id)).map(
      ({ id, folder, ...rest }) => (
        <FileTile
          key={id}
          variant={folder ? "folder" : "file"}
          {...rest}
          selected={selection.isSelected(id)}
          {...selection.itemProps(id)}
        />
      ),
    );
  return (
    <div className={`flex flex-col gap-4 ${grid ? "w-[44rem]" : "max-w-2xl"}`}>
      <Button className="self-start" data-step="trash" onClick={trash}>
        <Icon icon={Delete02Icon} />
        In den Papierkorb
      </Button>
      {grid ? (
        <FileGrid
          aria-label="Dateien in blogs/building-gbar"
          {...selection.containerProps}
          onKeyDown={onKeyDown}
        >
          <FileGridSection key="ordner" label="Ordner">
            {tiles(true)}
          </FileGridSection>
          <FileGridSection key="dateien" label="Dateien">
            {tiles(false)}
          </FileGridSection>
        </FileGrid>
      ) : (
        <FolderTable selection={selection} ids={ids} live={live} onKeyDown={onKeyDown} />
      )}
    </div>
  );
}

/**
 * The steps of the `FocusAfterDelete` stories: `back` is the key that, with Shift, takes the
 * item before in the layout at hand.
 */
function deletingSteps(back: "ArrowUp" | "ArrowLeft"): Story["play"] {
  return async ({ canvas, canvasElement, userEvent, step }) => {
    const item = (name: RegExp) => canvas.getByRole("row", { name });
    // Out of the list: taken off the page, or fading out (a live list keeps it, inert).
    const left = (name: RegExp) =>
      waitFor(() => {
        const gone = canvas.queryByRole("row", { name });
        return expect(gone === null || gone.closest("[data-leaving]") !== null).toBe(true);
      });
    const focusOn = (name: RegExp) => waitFor(() => expect(item(name)).toHaveFocus());

    await step("Entf takes the chosen item away, and the focus goes to the next", async () => {
      await userEvent.click(item(/hero/));
      await userEvent.keyboard("{Delete}");
      await left(/hero/);
      await focusOn(/thumbnail/);
    });
    await step("the last item hands the focus to the one before it", async () => {
      await userEvent.keyboard("{End}");
      await expect(item(/teaser/)).toHaveFocus();
      await userEvent.keyboard("{Backspace}");
      await left(/teaser/);
      await focusOn(/Backstube/);
    });
    await step("of several items that go, the focus goes past all of them", async () => {
      await userEvent.keyboard(`{Shift>}{${back}}{/Shift}`);
      await expect(chosenOn(canvasElement)).toEqual(["preise", "ofen"]);
      await userEvent.keyboard("{Delete}");
      await left(/Preise/);
      await focusOn(/Angebot/);
    });
    await step("a focus on a key outside the list stays on it", async () => {
      await userEvent.click(item(/badge_neu/));
      const trash = canvas.getByRole("button", { name: "In den Papierkorb" });
      await userEvent.click(trash);
      await left(/badge_neu/);
      await expect(trash).toHaveFocus();
    });
  };
}

/**
 * As a test: when the row with the focus goes (to the trash with Entf), the focus goes to the
 * row that now stands in its place, or at the end to the one before it, so the keys keep
 * working. A focus the page has put elsewhere stays there.
 */
export const FocusAfterDelete: Story = {
  render: () => <Trashing />,
  play: deletingSteps("ArrowUp"),
};

/**
 * As a test: the same in a `TableBody live`, which keeps a row that goes, inert, while it fades
 * out; the focus does not wait for it.
 */
export const FocusAfterDeleteLive: Story = {
  render: () => <Trashing live />,
  play: deletingSteps("ArrowUp"),
};

/**
 * Two chosen rows of a `TableBody live` go to the trash: they fade as one wash, and the rows
 * below glide up into their place, each with the line under it, so no text crosses a line.
 */
export const LeavingRowsLive: Story = {
  name: "Leaving rows, live",
  parameters: {
    visual: {
      viewport: { width: 760, height: 640 },
      motion: [{ name: "leave", click: '[data-step="trash"]', frames: 10 }],
    },
  },
  render: () => <Trashing live initial={["hero", "thumbnail"]} />,
};

/** As a test: the same with the tiles of a `FileGrid`, whose sections let tiles fade out too. */
export const FocusAfterDeleteGrid: Story = {
  render: () => <Trashing grid />,
  play: deletingSteps("ArrowLeft"),
};

/** A row's ⋯ key. Its menu stands in a portal, outside the row. */
function RowMenu({
  name,
  menu,
  onTrash,
}: {
  name: string;
  menu?: SelectionMenuProps;
  onTrash?: () => void;
}) {
  return (
    <Menu {...menu}>
      <MenuTrigger
        render={
          <Button iconOnly size="sm" variant="quiet" aria-label={`Aktionen für ${name}`}>
            <Icon icon={MoreHorizontalIcon} size={14} />
          </Button>
        }
      />
      <MenuContent align="end">
        <FileMenuEntries onTrash={onTrash} />
      </MenuContent>
    </Menu>
  );
}

/** Rows with a ⋯ key each; a plain click on a row opens it in `browse`. */
function RowsWithMenus({ mode }: { mode?: SelectionMode }) {
  const selection = useSelection({ ids: IDS, mode, onOpen: opened });
  return (
    <div className="max-w-2xl">
      <FolderTable selection={selection} actions={(entry) => <RowMenu name={entry.name} />} />
    </div>
  );
}

/**
 * As a test: a row's ⋯ key keeps its press, and so does its menu, whose clicks React hands up
 * through the row although the menu stands outside it. Neither chooses the row.
 */
export const MenuInRow: Story = {
  render: () => <RowsWithMenus />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const page = within(document.body);
    await step("a click chooses a row", async () => {
      await userEvent.click(canvas.getByRole("row", { name: /hero/ }));
      await expect(chosenOn(canvasElement)).toEqual(["hero"]);
    });
    await step("another row's ⋯ key opens its menu and chooses nothing", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /Aktionen für Angebot/ }));
      await page.findByRole("menu");
      await expect(chosenOn(canvasElement)).toEqual(["hero"]);
    });
    await step("an entry of the menu leaves what is chosen as it was", async () => {
      await userEvent.click(page.getByRole("menuitem", { name: "Umbenennen" }));
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
      await expect(chosenOn(canvasElement)).toEqual(["hero"]);
    });
  },
};

/** As a test: the same in `mode="browse"`, where a plain click on a row opens it. */
export const MenuInRowBrowse: Story = {
  render: () => <RowsWithMenus mode="browse" />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    opened.mockClear();
    const page = within(document.body);
    await step("a row's ⋯ key opens its menu and nothing else", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /Aktionen für Angebot/ }));
      await page.findByRole("menu");
      await expect(opened).not.toHaveBeenCalled();
    });
    await step("an entry of the menu neither opens the row nor chooses it", async () => {
      await userEvent.click(page.getByRole("menuitem", { name: "Adresse kopieren" }));
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
      await expect(opened).not.toHaveBeenCalled();
      await expect(chosenOn(canvasElement)).toEqual([]);
    });
    await step("a plain click on the row still opens it", async () => {
      await userEvent.click(canvas.getByRole("row", { name: /Angebot/ }));
      await expect(opened).toHaveBeenCalledWith("angebot");
    });
  },
};

const FOLDER_IDS = new Set(FOLDERS.map(({ id }) => id));

/**
 * As a test: `openOnClick` for the folders of a folder that is worked in. A plain click on a
 * folder opens it; on a file it chooses, and so does any click with a key held or on a mark.
 */
export const OpenOnClick: Story = {
  render: () => (
    <Files onOpen={opened} openOnClick={(id) => FOLDER_IDS.has(id)} className="w-[44rem]" />
  ),
  play: async ({ canvas, userEvent, step }) => {
    opened.mockClear();
    const tile = (name: RegExp) => canvas.getByRole("row", { name });
    const chosen = () => chosenIn(canvas);

    await step("a plain click on a folder opens it and chooses nothing", async () => {
      await userEvent.click(tile(/archiv/));
      await expect(opened).toHaveBeenCalledWith("archiv");
      await expect(chosen()).toEqual([]);
    });
    opened.mockClear();
    await step("a plain click on a file chooses it alone", async () => {
      await userEvent.click(tile(/hero/));
      await expect(chosen()).toEqual(["hero"]);
      await expect(opened).not.toHaveBeenCalled();
    });
    await step("Cmd and a click on a folder adds it and opens nothing", async () => {
      await userEvent.keyboard("{Meta>}");
      await userEvent.click(tile(/badges/));
      await userEvent.keyboard("{/Meta}");
      await expect(chosen()).toEqual(["badges", "hero"]);
      await expect(opened).not.toHaveBeenCalled();
    });
    await step("a press on a folder's mark adds it as well", async () => {
      const mark = tile(/entwürfe/).querySelector("[data-selection-toggle]");
      if (!(mark instanceof HTMLElement)) throw new Error("the folder has no mark");
      await userEvent.click(mark);
      await expect(chosen()).toEqual(["badges", "entwuerfe", "hero"]);
      await expect(opened).not.toHaveBeenCalled();
    });
    await step("a double click on a file still opens it", async () => {
      await userEvent.dblClick(tile(/teaser/));
      await expect(opened).toHaveBeenCalledWith("teaser");
      await expect(chosen()).toEqual(["teaser"]);
    });
  },
};

/**
 * As a test: in a gallery whose plain click opens, a tile's menu chooses its tile only while
 * something else is chosen (`whileChoosing`), and leaves a choice that holds the tile as it is.
 */
export const MenuWhileChoosing: Story = {
  render: () => <FilesWithMenus mode="browse" whileChoosing />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    // Found before a menu opens: an open menu hides the page from assistive tech.
    const hero = canvas.getByRole("row", { name: /hero/ });
    const thumbnail = canvas.getByRole("row", { name: /thumbnail/ });
    const badge = canvas.getByRole("row", { name: /badge_neu/ });
    const chosen = () => chosenOn(canvasElement);
    const openMenu = async (target: HTMLElement) => {
      await userEvent.pointer({ keys: "[MouseRight]", target });
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeInTheDocument());
    };
    const closeMenu = async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
    };
    const commandClick = async (target: HTMLElement) => {
      await userEvent.keyboard("{Meta>}");
      await userEvent.click(target);
      await userEvent.keyboard("{/Meta}");
    };

    await step("with nothing chosen, a tile's menu chooses nothing", async () => {
      await openMenu(thumbnail);
      await expect(chosen()).toEqual([]);
      await closeMenu();
    });
    await step("while choosing, it chooses its tile alone", async () => {
      await commandClick(hero);
      await expect(chosen()).toEqual(["hero"]);
      await openMenu(thumbnail);
      await expect(chosen()).toEqual(["thumbnail"]);
      await closeMenu();
    });
    await step("on a tile that is chosen, it keeps the choice", async () => {
      await commandClick(badge);
      await openMenu(badge);
      await expect(chosen()).toEqual(["thumbnail", "badge"]);
      await closeMenu();
    });
  },
};

/**
 * A list that is looked through, whose names are links, as on a page of links: a plain click on
 * a name follows it, and with Cmd or Shift the name hands its press to the list (`press`).
 */
function LinkedRows() {
  const selection = useSelection({ ids: IDS, mode: "browse", onOpen: opened });
  return (
    <div className="max-w-2xl">
      <FolderTable
        selection={selection}
        name={(entry) => (
          <Link
            href={`#${entry.id}`}
            variant="quiet"
            className="min-w-0 truncate"
            onClick={(event) => {
              if (!(event.metaKey || event.ctrlKey || event.shiftKey)) return;
              event.preventDefault();
              selection.press(entry.id, { range: event.shiftKey, toggle: true });
            }}
          >
            {entry.name}
          </Link>
        )}
      />
    </div>
  );
}

/**
 * As a test: a press handed to the list from a link inside a row chooses as a click on the row
 * with the same key does, and takes the focus to the row.
 */
export const PressFromLink: Story = {
  render: () => <LinkedRows />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    opened.mockClear();
    const link = (name: string) => canvas.getByRole("link", { name });
    const row = (name: RegExp) => canvas.getByRole("row", { name });
    const address = window.location.href;

    await step("Cmd and a click on a name chooses its row and follows nothing", async () => {
      await userEvent.keyboard("{Meta>}");
      await userEvent.click(link("hero.webp"));
      await userEvent.keyboard("{/Meta}");
      await expect(chosenOn(canvasElement)).toEqual(["hero"]);
      await expect(row(/hero/)).toHaveFocus();
      await expect(window.location.href).toBe(address);
    });
    await step("Shift and a click on a name adds the run from there", async () => {
      await userEvent.keyboard("{Shift>}");
      await userEvent.click(link("badge_neu.webp"));
      await userEvent.keyboard("{/Shift}");
      await expect(chosenOn(canvasElement)).toEqual(["hero", "thumbnail", "badge"]);
      await expect(row(/badge_neu/)).toHaveFocus();
    });
    await step("Cmd and a click on a name takes its row away again", async () => {
      await userEvent.keyboard("{Meta>}");
      await userEvent.click(link("thumbnail.webp"));
      await userEvent.keyboard("{/Meta}");
      await expect(chosenOn(canvasElement)).toEqual(["hero", "badge"]);
      await expect(opened).not.toHaveBeenCalled();
    });
  },
};

/** As a test: in `browse`, Shift and Space adds, as Shift and a click does; it never takes away. */
export const BrowseShiftSpace: Story = {
  render: () => <Files mode="browse" onOpen={opened} className="w-[44rem]" />,
  play: async ({ canvas, userEvent, step }) => {
    const chosen = () => chosenIn(canvas);

    await step("after Ctrl and A, with no run begun, Shift and Space keeps the tile", async () => {
      canvas.getByRole("row", { name: /building-gbar\.svg/ }).focus();
      await userEvent.keyboard("{Control>}a{/Control}");
      await userEvent.keyboard("{Shift>} {/Shift}");
      await expect(chosen()).toHaveLength(IDS.length);
    });
    await step("with nothing chosen, Shift and Space adds the tile", async () => {
      await userEvent.keyboard("{Escape}");
      await userEvent.keyboard("{Shift>} {/Shift}");
      await expect(chosen()).toEqual(["logo"]);
    });
  },
};

/**
 * A folder chosen in as a file manager does, until „Auswählen“ in a tile's menu (a long press
 * on a phone) begins choosing several there: then a tap adds or takes away (`mode="browse"`),
 * until „Fertig“.
 */
function ChoosingSeveral() {
  const [choosing, setChoosing] = useState(false);
  const selection = useSelection({
    ids: IDS,
    layout: "grid",
    mode: choosing ? "browse" : "select",
  });
  const tile = (entry: Entry) => {
    const { id, folder, ...rest } = entry;
    return (
      <ContextMenu key={id}>
        <ContextMenuTrigger
          render={
            <FileTile
              variant={folder ? "folder" : "file"}
              {...rest}
              selected={selection.isSelected(id)}
              {...selection.itemProps(id)}
            />
          }
        />
        <ContextMenuContent>
          <MenuItem
            icon={CheckmarkSquare02Icon}
            onClick={() => {
              setChoosing(true);
              selection.select([id]);
            }}
          >
            Auswählen
          </MenuItem>
        </ContextMenuContent>
      </ContextMenu>
    );
  };
  return (
    <div className="flex w-[44rem] flex-col gap-4">
      <Button className="self-start" disabled={!choosing} onClick={() => setChoosing(false)}>
        Fertig
      </Button>
      <FileGrid aria-label="Dateien in blogs/building-gbar" {...selection.containerProps}>
        <FileGridSection key="ordner" label="Ordner">
          {ENTRIES.filter(({ folder }) => folder).map(tile)}
        </FileGridSection>
        <FileGridSection key="dateien" label="Dateien">
          {ENTRIES.filter(({ folder }) => !folder).map(tile)}
        </FileGridSection>
      </FileGrid>
    </div>
  );
}

/**
 * As a test: `select` begins a run where it chooses, also as the page switches `mode` with it,
 * and a switch of `mode` lets go of where a press began one.
 */
export const AnchorAcrossModes: Story = {
  render: () => <ChoosingSeveral />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    // Found before a menu opens: an open menu hides the page from assistive tech.
    const tile = (name: RegExp) => canvas.getByRole("row", { name });
    const hero = tile(/hero/);
    const logo = tile(/building-gbar\.svg/);
    const angebot = tile(/Angebot/);
    const preise = tile(/Preise/);
    const chosen = () => chosenOn(canvasElement);
    const shiftClick = async (target: HTMLElement) => {
      await userEvent.keyboard("{Shift>}");
      await userEvent.click(target);
      await userEvent.keyboard("{/Shift}");
    };

    await step("a click chooses a tile, where a run with Shift would begin", async () => {
      await userEvent.click(hero);
      await expect(chosen()).toEqual(["hero"]);
    });
    await step("„Auswählen“ in another tile's menu begins choosing there", async () => {
      await userEvent.pointer({ keys: "[MouseRight]", target: logo });
      const entry = await within(document.body).findByRole("menuitem", { name: "Auswählen" });
      await userEvent.click(entry);
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
      await expect(chosen()).toEqual(["logo"]);
    });
    await step("Shift and a tap adds the run from there, not from the click before", async () => {
      await shiftClick(angebot);
      await expect(chosen()).toEqual(["logo", "angebot"]);
    });
    await step("after „Fertig“, Shift and a click runs from the tile pressed last", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Fertig" }));
      await shiftClick(preise);
      await expect(chosen()).toEqual(["angebot", "preise"]);
    });
  },
};

/**
 * A folder whose entries go to the trash from their own menu, which takes `menuProps`: the ⋯
 * key of a row in a live table, or the right click on a tile of a grid, whose menu stands
 * around the tile rather than in it.
 */
function TrashingFromMenus({ grid = false }: { grid?: boolean }) {
  const [ids, setIds] = useState(IDS);
  const selection = useSelection({ ids, layout: grid ? "grid" : "list" });
  const trash = (id: string) => setIds((shown) => shown.filter((other) => other !== id));
  if (!grid) {
    return (
      <div className="max-w-2xl">
        <FolderTable
          selection={selection}
          ids={ids}
          live
          actions={(entry) => (
            <RowMenu
              name={entry.name}
              menu={selection.menuProps(entry.id)}
              onTrash={() => trash(entry.id)}
            />
          )}
        />
      </div>
    );
  }
  const tile = ({ id, folder, ...rest }: Entry) => (
    <ContextMenu key={id} {...selection.menuProps(id)}>
      <ContextMenuTrigger
        render={
          <FileTile
            variant={folder ? "folder" : "file"}
            {...rest}
            selected={selection.isSelected(id)}
            {...selection.itemProps(id)}
          />
        }
      />
      <ContextMenuContent>
        <FileMenuEntries onTrash={() => trash(id)} />
      </ContextMenuContent>
    </ContextMenu>
  );
  return (
    <div className="w-[44rem]">
      <FileGrid aria-label="Dateien in blogs/building-gbar" {...selection.containerProps}>
        <FileGridSection key="ordner" label="Ordner">
          {ENTRIES.filter((entry) => entry.folder && ids.includes(entry.id)).map(tile)}
        </FileGridSection>
        <FileGridSection key="dateien" label="Dateien">
          {ENTRIES.filter((entry) => !entry.folder && ids.includes(entry.id)).map(tile)}
        </FileGridSection>
      </FileGrid>
    </div>
  );
}

/**
 * As a test: „In den Papierkorb“ in a row's ⋯ menu takes the row away, and the focus goes from
 * the menu to the row that now stands in its place. It stays there once the menu has closed
 * (which gives the focus back to its key, gone by then) and the row has faded out.
 */
export const MenuDeleteLive: Story = {
  render: () => <TrashingFromMenus />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    // Found before a menu opens: an open menu hides the page from assistive tech.
    const thumbnail = canvas.getByRole("row", { name: /thumbnail/ });
    const key = canvas.getByRole("button", { name: /Aktionen für hero/ });

    await step("the menu's entry takes its row away, and the focus goes to the next", async () => {
      await userEvent.click(key);
      const entry = await within(document.body).findByRole("menuitem", {
        name: "In den Papierkorb",
      });
      await userEvent.click(entry);
      await waitFor(() => expect(thumbnail).toHaveFocus());
    });
    await step("once the menu has closed and the row has gone, it is still there", async () => {
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
      await waitFor(() =>
        expect(canvasElement.querySelector('[data-selection-item="hero"]')).toBeNull(),
      );
      await expect(thumbnail).toHaveFocus();
    });
  },
};

/** As a test: the same from a tile's right-click menu, which stands around the tile. */
export const ContextMenuDeleteGrid: Story = {
  render: () => <TrashingFromMenus grid />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    // Found before a menu opens: an open menu hides the page from assistive tech.
    const hero = canvas.getByRole("row", { name: /hero/ });
    const thumbnail = canvas.getByRole("row", { name: /thumbnail/ });

    await step("the menu's entry takes its tile away, and the focus goes to the next", async () => {
      await userEvent.pointer({ keys: "[MouseRight]", target: hero });
      const entry = await within(document.body).findByRole("menuitem", {
        name: "In den Papierkorb",
      });
      await userEvent.click(entry);
      await waitFor(() => expect(thumbnail).toHaveFocus());
    });
    await step("once the menu has closed and the tile has gone, it is still there", async () => {
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeNull());
      await waitFor(() =>
        expect(canvasElement.querySelector('[data-selection-item="hero"]')).toBeNull(),
      );
      await expect(thumbnail).toHaveFocus();
    });
  },
};
