import { RestoreBinIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@/components/context-menu/context-menu";
import { FileGrid, FileGridSection } from "@/components/file-grid/file-grid";
import { MenuItem, MenuSeparator } from "@/components/menu/menu";

import { FileTile, type FileTileStatus } from "./file-tile";
import { ARRIVING, FILES, FOLDERS, PORTRAIT, SEE_THROUGH, type StoryEntry } from "./story-files";

const meta = {
  title: "Components/FileTile",
  component: FileTile,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 820, height: 340 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** Tiles stand in a `FileGrid`; alone in a story they take a tile's width. */
function Row({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[repeat(4,11rem)] gap-3">{children}</div>;
}

/**
 * A picture shows itself on the well, contained; a file without one carries the symbol of its
 * kind. Under each, the name cut in its middle and the facts in one line.
 */
export const Default: Story = {
  render: () => (
    <Row>
      {[FILES[0]!, FILES[3]!, FILES[4]!, FILES[5]!].map(({ id, ...file }) => (
        <FileTile key={id} {...file} />
      ))}
    </Row>
  ),
};

/** Chosen: the accent edge and the closed mark. Under the pointer the mark shows as a ring. */
export const Chosen: Story = {
  parameters: { visual: { target: '[data-slot="file-tile"]:not([data-selected])' } },
  render: () => (
    <Row>
      {FILES.slice(0, 3).map(({ id, ...file }, index) => (
        <FileTile key={id} {...file} selected={index === 1} />
      ))}
    </Row>
  ),
};

/** A long name is cut in its middle, so its end and the extension stay. */
export const LongName: Story = {
  parameters: { visual: { viewport: { width: 640, height: 320 } } },
  render: () => (
    <Row>
      <FileTile {...FILES[6]!} />
      <FileTile name="Seminarplan_Wintersemester_2026_Gruppe_B_endgueltig.pdf" meta="96 KB" />
    </Row>
  ),
};

/** A folder is a compact tile: its symbol before its name, what it holds at the end. */
export const Folders: Story = {
  parameters: { visual: { viewport: { width: 820, height: 200 } } },
  render: () => (
    <Row>
      {FOLDERS.map(({ id, ...folder }, index) => (
        <FileTile key={id} variant="folder" {...folder} selected={index === 2} />
      ))}
    </Row>
  ),
};

/** What a trash holds: two folders and four files, each with when it was deleted. */
const TRASH: (StoryEntry & { folder?: boolean })[] = [
  { id: "entwuerfe", name: "entwürfe", folder: true, meta: "gelöscht 26.11." },
  { id: "archiv", name: "archiv 2024", folder: true, meta: "gelöscht 2.11." },
  { ...FILES[0]!, meta: "184 KB · gelöscht gestern" },
  { ...FILES[4]!, meta: "2,4 MB · gelöscht vor 3 Tagen" },
  { ...SEE_THROUGH[0]!, meta: "2 KB · gelöscht 20.11." },
  { ...FILES[7]!, meta: "18,2 MB · gelöscht 9.11." },
];

/**
 * One deleted file or folder, whose menu brings it back or deletes it for good. It takes the focus
 * (`tabIndex={0}`), so the context-menu key or Shift+F10 opens the menu from the keyboard.
 */
function Deleted({ entry }: { entry: (typeof TRASH)[number] }) {
  const { id: _id, folder, ...shown } = entry;
  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={
          <FileTile
            variant={folder ? "folder" : "file"}
            selectable={false}
            tabIndex={0}
            {...shown}
          />
        }
      />
      <ContextMenuContent>
        <MenuItem icon={RestoreBinIcon}>Wiederherstellen</MenuItem>
        <MenuSeparator />
        <MenuItem remove>Endgültig löschen</MenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

/**
 * A grid nothing is chosen from, as a trash (`selectable={false}`): no mark on any tile, not
 * under the pointer either (the `states` capture points at the first file), and each tile opens
 * its own menu instead.
 */
export const NotSelectable: Story = {
  parameters: {
    visual: { viewport: { width: 960, height: 420 }, target: '[data-variant="file"]' },
  },
  render: () => (
    <FileGrid aria-label="Papierkorb">
      <FileGridSection key="ordner" label="Ordner">
        {TRASH.filter(({ folder }) => folder).map((entry) => (
          <Deleted key={entry.id} entry={entry} />
        ))}
      </FileGridSection>
      <FileGridSection key="dateien" label="Dateien">
        {TRASH.filter(({ folder }) => !folder).map((entry) => (
          <Deleted key={entry.id} entry={entry} />
        ))}
      </FileGridSection>
    </FileGrid>
  ),
};

/**
 * As a test: pointed at, a tile nothing is chosen from shows no mark and no chosen edge; the
 * keyboard reaches it, and a right-click on it opens its menu.
 */
export const NotSelectablePointed: Story = {
  render: () => (
    <FileGrid aria-label="Papierkorb">
      <FileGridSection>
        {TRASH.slice(2, 4).map((entry) => (
          <Deleted key={entry.id} entry={entry} />
        ))}
      </FileGridSection>
    </FileGrid>
  ),
  play: async ({ canvasElement, userEvent }) => {
    // The menu's trigger renders the tile and gives it its own slot.
    const tile = canvasElement.querySelector<HTMLElement>('[data-variant="file"]');
    if (!tile) throw new Error("the story has no tile");
    await userEvent.hover(tile);
    await expect(canvasElement.querySelector('[data-slot="file-tile-mark"]')).toBeNull();
    await expect(canvasElement.querySelector("[data-selection-toggle]")).toBeNull();
    await expect(tile).not.toHaveAttribute("aria-selected");
    await expect(tile).not.toHaveAttribute("data-selected");

    await userEvent.tab();
    await expect(tile).toHaveFocus();
    await userEvent.pointer({ keys: "[MouseRight]", target: tile });
    const body = within(canvasElement.ownerDocument.body);
    const restore = await body.findByRole("menuitem", { name: "Wiederherstellen" });
    await waitFor(() => expect(restore).toBeVisible());
    await userEvent.keyboard("{Escape}");
  },
};

/** Files hang over a folder that would take them: it wears the field's halo. */
export const DropTarget: Story = {
  parameters: { visual: { viewport: { width: 820, height: 340 } } },
  render: () => (
    <Row>
      <FileTile variant="folder" {...FOLDERS[0]!} dropOver />
      <FileTile variant="folder" {...FOLDERS[1]!} />
    </Row>
  ),
};

/**
 * A picture that may be see-through (here an SVG for a light page, its `_dark` twin, a PNG
 * badge and a 32px favicon) lies on the quiet checker, behind the picture only, so the black
 * mark shows in the dark and the white one in the light. The favicon keeps its own size, in the
 * middle of the full well.
 */
export const Transparent: Story = {
  render: () => (
    <Row>
      {SEE_THROUGH.map(({ id, ...file }) => (
        <FileTile key={id} {...file} />
      ))}
    </Row>
  ),
};

/** A tile's picture element, the box the checker is drawn on. */
function pictureOf(tile: Element | undefined): HTMLElement | null {
  return tile?.querySelector<HTMLElement>('[data-slot="file-tile-picture"]') ?? null;
}

/** What stands behind a tile's picture, as the browser computed it. */
function backdropOf(tile: Element | undefined): string | undefined {
  const picture = pictureOf(tile);
  return picture ? getComputedStyle(picture).backgroundImage : undefined;
}

/** The checker goes by the file's format: under an SVG and a PNG, never under a JPEG. */
export const CheckerByFormat: Story = {
  render: () => (
    <Row>
      {[SEE_THROUGH[0]!, SEE_THROUGH[2]!, FILES[6]!].map(({ id, ...file }) => (
        <FileTile key={id} {...file} />
      ))}
    </Row>
  ),
  play: async ({ canvasElement }) => {
    const [svg, png, jpeg] = canvasElement.querySelectorAll('[data-slot="file-tile"]');
    await expect(backdropOf(svg)).toContain("conic-gradient");
    await expect(backdropOf(png)).toContain("conic-gradient");
    await expect(backdropOf(jpeg)).toBe("none");
  },
};

/** The size a tile's loaded picture is drawn at, and the size of the well it stands in. */
async function drawnSize(tile: Element | undefined) {
  const picture = pictureOf(tile);
  await waitFor(() => expect(picture).toHaveAttribute("data-loaded"));
  const box = picture?.getBoundingClientRect();
  const well = picture?.parentElement?.getBoundingClientRect();
  return {
    width: box?.width ?? 0,
    height: box?.height ?? 0,
    wellWidth: well?.width ?? 0,
    wellHeight: well?.height ?? 0,
  };
}

/**
 * The picture's box is the picture as it is drawn, so the checker never reaches the well beside
 * it: a square badge is a square inside the wider well, a wide picture spans the well's width
 * only, and a 32px favicon stays 32px instead of filling the tile.
 */
export const PictureBox: Story = {
  render: () => (
    <Row>
      {[SEE_THROUGH[2]!, SEE_THROUGH[3]!, FILES[0]!].map(({ id, ...file }) => (
        <FileTile key={id} {...file} />
      ))}
    </Row>
  ),
  play: async ({ canvasElement }) => {
    const [badge, favicon, wide] = canvasElement.querySelectorAll('[data-slot="file-tile"]');

    const square = await drawnSize(badge);
    await expect(Math.abs(square.width - square.height)).toBeLessThanOrEqual(1);
    await expect(Math.abs(square.height - square.wellHeight)).toBeLessThanOrEqual(1);
    await expect(square.width).toBeLessThan(square.wellWidth - 20);

    const small = await drawnSize(favicon);
    await expect(small.width).toBe(32);
    await expect(small.height).toBe(32);

    const hero = await drawnSize(wide);
    await expect(Math.abs(hero.width - hero.wellWidth)).toBeLessThanOrEqual(1);
    await expect(hero.height).toBeLessThan(hero.wellHeight - 10);
  },
};

/** Pictures smaller than the well both ways: a 32px favicon and a 64px portrait. */
const SMALL: StoryEntry[] = [
  SEE_THROUGH[3]!,
  {
    id: "portrait",
    name: "gast_bewertung.jpg",
    type: "image/jpeg",
    src: PORTRAIT,
    meta: "4 KB · 30.11.",
  },
];

/**
 * A picture smaller than the well both ways (a 32px favicon, a 64px portrait) is no frame of its
 * own: it stands at its own size in the middle of the full well, which keeps its colour, corners
 * and hairline, as a symbol does, at a tile's width and at the small grid's. Beside them a
 * picture that fills the well, which stays its own frame.
 */
export const SmallPicture: Story = {
  parameters: { visual: { viewport: { width: 920, height: 300 } } },
  render: () => (
    <div className="grid grid-cols-[repeat(3,11rem)_repeat(2,8rem)] items-start gap-3">
      {[...SMALL, SEE_THROUGH[2]!].map(({ id, ...file }) => (
        <FileTile key={id} {...file} />
      ))}
      {SMALL.map(({ id, ...file }) => (
        <FileTile key={`${id}-small`} {...file} />
      ))}
    </div>
  ),
};

/**
 * As a test: a picture smaller than the well leaves the well its colour and hairline and draws
 * no frame of its own; one that fills the well is its own frame, and the well gives way.
 */
export const SmallPictureWell: Story = {
  render: () => (
    <Row>
      {[SEE_THROUGH[3]!, SEE_THROUGH[2]!].map(({ id, ...file }) => (
        <FileTile key={id} {...file} />
      ))}
    </Row>
  ),
  play: async ({ canvasElement }) => {
    const [favicon, badge] = canvasElement.querySelectorAll('[data-slot="file-tile"]');
    const small = pictureOf(favicon);
    const large = pictureOf(badge);
    if (!small || !large) throw new Error("a tile has no picture");
    await waitFor(() => expect(small).toHaveAttribute("data-small"));
    await waitFor(() => expect(large).toHaveAttribute("data-loaded"));
    await expect(large).not.toHaveAttribute("data-small");

    const smallWell = small.parentElement;
    const largeWell = large.parentElement;
    if (!smallWell || !largeWell) throw new Error("a picture has no well");
    // The full well keeps its colour and its edge; the small picture draws none of its own.
    await waitFor(() =>
      expect(getComputedStyle(smallWell).backgroundColor).not.toBe("rgba(0, 0, 0, 0)"),
    );
    await expect(getComputedStyle(smallWell, "::after").display).not.toBe("none");
    await expect(getComputedStyle(small).outlineStyle).toBe("none");
    // The picture that fills its well is the frame instead.
    await waitFor(() =>
      expect(getComputedStyle(largeWell).backgroundColor).toBe("rgba(0, 0, 0, 0)"),
    );
    await expect(getComputedStyle(largeWell, "::after").display).toBe("none");
    await expect(getComputedStyle(large).outlineStyle).toBe("solid");
  },
};

/** A picture that cannot be loaded gives its place to the symbol of its kind. */
export const BrokenPicture: Story = {
  render: () => (
    <Row>
      <FileTile
        name="hero_alt.webp"
        type="image/webp"
        src="data:image/webp;base64,AAAA"
        meta="96 KB · gestern"
      />
    </Row>
  ),
};

/** On its way, then arrived or failed: the buttons switch the tile's state. */
function Arriving({ start }: { start: FileTileStatus }) {
  const [status, setStatus] = useState<FileTileStatus>(start);
  const [progress, setProgress] = useState(0.42);
  return (
    <div className="flex flex-col items-start gap-4">
      <div className="flex gap-2">
        <Button
          size="sm"
          data-step="more"
          onClick={() => setProgress((was) => Math.min(1, was + 0.3))}
        >
          Weiter
        </Button>
        <Button size="sm" data-step="finish" onClick={() => setStatus("done")}>
          Fertig
        </Button>
        <Button size="sm" variant="quiet" data-step="fail" onClick={() => setStatus("error")}>
          Abbrechen
        </Button>
      </div>
      <Row>
        <FileTile
          {...ARRIVING}
          meta={status === "done" ? "2,6 MB · gerade eben" : ARRIVING.meta}
          status={status}
          progress={progress}
          error="Die Verbindung wurde unterbrochen."
          onRetry={() => {
            setProgress(0);
            setStatus("uploading");
          }}
        />
        <FileTile
          name="Angebot_Kowalski_Herbst.pdf"
          type="application/pdf"
          meta="Wird hochgeladen"
          status="uploading"
        />
      </Row>
    </div>
  );
}

/**
 * A file on its way shows its own picture with a bar across its foot. Arrived, the bar is seen
 * full for a moment and fades; nothing changes the tile's size.
 */
export const Uploading: Story = {
  parameters: {
    visual: {
      viewport: { width: 560, height: 360 },
      target: '[data-step="finish"]',
      motion: [
        { name: "progress", click: '[data-step="more"]', frames: 6 },
        { name: "arrive", click: '[data-step="finish"]', frames: 8 },
        { name: "fail", click: '[data-step="fail"]', frames: 6 },
      ],
    },
  },
  render: () => <Arriving start="uploading" />,
};

/** A file that did not arrive says why over its picture, with a key that tries again. */
export const Failed: Story = {
  parameters: {
    visual: { viewport: { width: 560, height: 360 }, target: '[data-slot="file-tile-retry"]' },
  },
  render: () => <Arriving start="error" />,
};

/**
 * A failed upload at the narrowest tiles of a grid (10rem, and 8rem in the small grid), in both
 * shapes of the well: the reason and the key that tries again stay inside the well, also in a
 * short 16:9 one. Where the reason does not fit (8rem), symbol and key stay, and the reason
 * shows in the kit's tooltip while the pointer is over the tile or the keyboard on its key.
 */
export const FailedInShapes: Story = {
  parameters: {
    visual: {
      viewport: { width: 760, height: 520 },
      target: '[data-slot="file-tile"].w-32 [data-slot="file-tile-retry"]',
    },
  },
  render: () => <FailedTiles />,
};

/** As a test: in every shape and width the failure stays in the well, and its reason is never cut. */
export const FailedInShapesFit: Story = {
  render: () => <FailedTiles />,
  play: async ({ canvasElement }) => {
    await document.fonts.ready;
    const wells = canvasElement.querySelectorAll<HTMLElement>('[data-slot="file-tile-error"]');
    await expect(wells).toHaveLength(4);
    let whole = 0;
    for (const well of wells) {
      const box = well.getBoundingClientRect();
      // The symbol and the reason's lines, and the key under them.
      const content = well.firstElementChild;
      const reason = well.querySelector<HTMLElement>('[data-slot="file-tile-reason"]');
      if (!(content instanceof HTMLElement) || !reason) throw new Error("a failed tile is empty");
      const rect = content.getBoundingClientRect();
      await expect(rect.top).toBeGreaterThanOrEqual(box.top - 0.5);
      await expect(rect.bottom).toBeLessThanOrEqual(box.bottom + 0.5);
      // Where the reason does not fit, it is not cut: it is read out (and shown in the tile's
      // tooltip), never the browser's own `title` hint.
      await expect(well).not.toHaveAttribute("title");
      if (!well.hasAttribute("data-tight")) whole += 1;
    }
    // The tiles at 10rem have room for the whole reason, in both shapes.
    await expect(whole).toBe(2);
  },
};

/** The tile's tooltip, once it shows: the popup the kit's `Tooltip` portals to the page. */
async function tooltipOf(canvasElement: HTMLElement) {
  const body = within(canvasElement.ownerDocument.body);
  return body.findByText("Die Verbindung wurde unterbrochen.", {
    selector: '[data-slot="file-tile-tooltip"]',
  });
}

/** Whether a tooltip of a tile is open on the page. */
function tooltipShown(canvasElement: HTMLElement) {
  return canvasElement.ownerDocument.querySelector('[data-slot="file-tile-tooltip"]') !== null;
}

/**
 * As a test: on a small failed tile the reason is the kit's tooltip, which opens under the
 * pointer anywhere on the tile, also over its name and facts, and closes when the pointer
 * leaves. A tile with room for the reason opens none. The reason is still read out in the well.
 */
export const FailedReasonOnHover: Story = {
  render: () => <FailedTiles />,
  play: async ({ canvasElement, userEvent }) => {
    await document.fonts.ready;
    const tiles = canvasElement.querySelectorAll<HTMLElement>('[data-slot="file-tile"]');
    const [roomy, small] = tiles;
    if (!roomy || !small) throw new Error("the story has too few tiles");
    await waitFor(() =>
      expect(small.querySelector('[data-slot="file-tile-error"]')).toHaveAttribute("data-tight"),
    );
    // Read out where it stands, as on a tile with room for it.
    await expect(small.querySelector('[data-slot="file-tile-reason"]')).toHaveTextContent(
      "Die Verbindung wurde unterbrochen.",
    );

    const name = small.querySelector('[data-slot="file-tile-name"]');
    if (!name) throw new Error("the tile has no name");
    await userEvent.hover(name);
    const tooltip = await tooltipOf(canvasElement);
    await waitFor(() => expect(tooltip).toBeVisible());
    await userEvent.unhover(name);
    await waitFor(() => expect(tooltipShown(canvasElement)).toBe(false));

    // A tile that shows the whole reason has nothing to add.
    await userEvent.hover(roomy);
    await new Promise((resolve) => setTimeout(resolve, 900));
    await expect(tooltipShown(canvasElement)).toBe(false);
    await userEvent.unhover(roomy);
  },
};

/**
 * As a test: the keyboard reaches the small failed tile's retry key, which keeps its own name,
 * and its focus opens the tile's tooltip with the reason. The tile itself adds no stop: the
 * next Tab leaves it. A press on the key still tries again.
 */
export const FailedReasonOnFocus: Story = {
  render: () => <FailedReasonTile />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    await document.fonts.ready;
    const tile = canvasElement.querySelector('[data-slot="file-tile"]');
    await waitFor(() =>
      expect(tile?.querySelector('[data-slot="file-tile-error"]')).toHaveAttribute("data-tight"),
    );
    await userEvent.tab();
    const retry = canvas.getByRole("button", { name: "Noch einmal versuchen" });
    await expect(retry).toHaveFocus();
    const tooltip = await tooltipOf(canvasElement);
    await waitFor(() => expect(tooltip).toBeVisible());
    await expect(tile).not.toHaveAttribute("tabindex");
    // The tooltip is no menu of the tile's: the mark stays hidden while it shows.
    await expect(tile).not.toHaveAttribute("data-popup-open");
    const mark = tile?.querySelector('[data-slot="file-tile-mark"]');
    if (!mark) throw new Error("the tile has no mark");
    await expect(getComputedStyle(mark).opacity).toBe("0");

    await userEvent.tab();
    await expect(retry).not.toHaveFocus();
    await expect(tile?.contains(document.activeElement)).toBe(false);
    await waitFor(() => expect(tooltipShown(canvasElement)).toBe(false));

    await userEvent.tab({ shift: true });
    await expect(retry).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(tile).toHaveAttribute("data-status", "uploading"));
    await waitFor(() => expect(tooltipShown(canvasElement)).toBe(false));
  },
};

/**
 * As a test: a right-click on a small failed tile whose tooltip shows opens its menu and closes
 * the tooltip, so the two never stand over each other.
 */
export const FailedReasonAndMenu: Story = {
  render: () => (
    <ContextMenu>
      <ContextMenuTrigger
        render={
          <FileTile
            className="w-32"
            name={ARRIVING.name}
            type={ARRIVING.type}
            src={ARRIVING.src}
            meta="Nicht hochgeladen"
            status="error"
            error="Die Verbindung wurde unterbrochen."
            onRetry={() => {}}
          />
        }
      />
      <ContextMenuContent>
        <MenuItem>Noch einmal versuchen</MenuItem>
        <MenuSeparator />
        <MenuItem remove>Entfernen</MenuItem>
      </ContextMenuContent>
    </ContextMenu>
  ),
  play: async ({ canvasElement, userEvent }) => {
    await document.fonts.ready;
    // The menu's trigger renders the tile and gives it its own slot.
    const tile = canvasElement.querySelector<HTMLElement>('[data-variant="file"]');
    if (!tile) throw new Error("the story has no tile");
    await waitFor(() =>
      expect(tile.querySelector('[data-slot="file-tile-error"]')).toHaveAttribute("data-tight"),
    );
    const name = tile.querySelector('[data-slot="file-tile-name"]');
    if (!name) throw new Error("the tile has no name");
    await userEvent.hover(name);
    const tooltip = await tooltipOf(canvasElement);
    await waitFor(() => expect(tooltip).toBeVisible());

    await userEvent.pointer({ keys: "[MouseRight]", target: name });
    const body = within(canvasElement.ownerDocument.body);
    const remove = await body.findByRole("menuitem", { name: "Entfernen" });
    await waitFor(() => expect(remove).toBeVisible());
    await waitFor(() => expect(tooltipShown(canvasElement)).toBe(false));
    // The menu's own mark shows; the tooltip had none.
    await expect(tile).toHaveAttribute("data-popup-open");
    await userEvent.keyboard("{Escape}");
  },
};

/** A failed tile of the small grid that tries again when asked, then a key after it. */
function FailedReasonTile() {
  const [status, setStatus] = useState<FileTileStatus>("error");
  return (
    <div className="flex items-start gap-3">
      <FileTile
        className="w-32"
        name={ARRIVING.name}
        type={ARRIVING.type}
        src={ARRIVING.src}
        meta="Nicht hochgeladen"
        status={status}
        error="Die Verbindung wurde unterbrochen."
        onRetry={() => setStatus("uploading")}
      />
      <Button size="sm">Weiter</Button>
    </div>
  );
}

/** Failed tiles at the two narrowest widths, in both shapes of the well. */
function FailedTiles() {
  return (
    <div className="flex flex-col gap-6">
      {[undefined, 16 / 9].map((ratio) => (
        <div key={String(ratio)} className="flex items-start gap-3">
          {["w-40", "w-32"].map((width) => (
            <FileTile
              key={width}
              className={width}
              name={ARRIVING.name}
              type={ARRIVING.type}
              src={ARRIVING.src}
              meta="Nicht hochgeladen"
              previewRatio={ratio}
              status="error"
              error="Die Verbindung wurde unterbrochen."
              onRetry={() => {}}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/** An upload that can be stopped. Stopped, it says so and offers to start again. */
function Stoppable({
  file,
  progress,
  start = "uploading",
}: {
  file: StoryEntry;
  progress?: number;
  start?: FileTileStatus;
}) {
  const [status, setStatus] = useState<FileTileStatus>(start);
  const { id: _id, ...shown } = file;
  return (
    <FileTile
      {...shown}
      status={status}
      progress={progress}
      error="Das Hochladen wurde abgebrochen."
      onCancel={() => setStatus("error")}
      onRetry={() => setStatus("uploading")}
    />
  );
}

const OFFER: StoryEntry = {
  id: "angebot",
  name: "Angebot_Kowalski_Herbst.pdf",
  type: "application/pdf",
  meta: "Wird hochgeladen",
};

/**
 * A file on its way offers to stop: a small x at the top right, across from the mark, clear of
 * the symbol in the middle and of the bar, at a tile's width and at the small grid's. It shows
 * under the pointer and with the keyboard (the `states` capture hovers the first tile). Stopped,
 * the tile says so over its picture, and the key that tries again comes as the x fades.
 */
export const Cancel: Story = {
  parameters: {
    visual: {
      viewport: { width: 720, height: 280 },
      target: '[data-slot="file-tile"]',
      motion: [
        { name: "show", hover: '[data-slot="file-tile"]', frames: 6 },
        { name: "cancel", click: '[data-slot="file-tile-cancel"]', frames: 8 },
      ],
    },
  },
  render: () => (
    <div className="grid grid-cols-[repeat(2,11rem)_repeat(2,8rem)] items-start gap-3">
      <Stoppable file={ARRIVING} progress={0.42} />
      <Stoppable file={OFFER} />
      <Stoppable file={ARRIVING} progress={0.42} />
      <Stoppable file={OFFER} />
    </div>
  ),
};

/**
 * As a test: Tab reaches the x, which shows while it has the focus and says whose upload it
 * stops. Pressed, it hands the focus to the key that tries again, and that one hands it back.
 */
export const CancelKeyboard: Story = {
  render: () => (
    <div className="w-44">
      <Stoppable file={ARRIVING} progress={0.42} />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const tile = canvasElement.querySelector('[data-slot="file-tile"]');
    await userEvent.tab();
    const stop = canvas.getByRole("button", {
      name: "Hochladen von eingang_abends.webp abbrechen",
    });
    await expect(stop).toHaveFocus();
    // No words on it: the name is for assistive tech alone.
    await expect(stop.textContent).toBe("");
    // Seen while it has the focus, not only under the pointer.
    await waitFor(() => expect(getComputedStyle(stop).opacity).toBe("1"));

    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(tile).toHaveAttribute("data-status", "error"));
    await expect(canvas.getByRole("button", { name: "Noch einmal versuchen" })).toHaveFocus();
    await expect(stop).toHaveAttribute("inert");

    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(tile).toHaveAttribute("data-status", "uploading"));
    await expect(stop).toHaveFocus();
    await waitFor(() => expect(getComputedStyle(stop).opacity).toBe("1"));
  },
};

/** The box a finger can press a control in on a touch screen: at least 44px around its middle. */
function fingerTarget(element: Element) {
  const box = element.getBoundingClientRect();
  const width = Math.max(box.width, 44);
  const height = Math.max(box.height, 44);
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  return { left: x - width / 2, right: x + width / 2, top: y - height / 2, bottom: y + height / 2 };
}

/**
 * As a test: on a touch screen the small x takes a press on the finger's target around it, and
 * in a tile of the small grid (8rem) that target and the mark's do not meet, so a press meant
 * for one never reaches the other.
 */
export const CancelOnTouch: Story = {
  render: () => (
    <div data-pointer="coarse" className="w-32">
      <Stoppable file={ARRIVING} progress={0.42} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const mark = canvasElement.querySelector('[data-slot="file-tile-mark"]');
    const stop = canvasElement.querySelector('[data-slot="file-tile-cancel"]');
    if (!mark || !stop) throw new Error("the tile has no mark or no stop");
    const target = getComputedStyle(stop, "::after");
    await expect(target.content).not.toBe("none");
    await expect(target.width).toBe("44px");
    await expect(target.height).toBe("44px");
    const markTarget = fingerTarget(mark);
    const stopTarget = fingerTarget(stop);
    await expect(stopTarget.left).toBeGreaterThanOrEqual(markTarget.right);
  },
};

/**
 * The small x and the mark as a tile shows them under the pointer, held shown on every tile for
 * the picture (only in this story): a plug that reads on a photo and on the well, its middle
 * across from the mark's, at a tile's width and at the small grid's.
 */
export const CancelShown: Story = {
  parameters: { visual: { viewport: { width: 720, height: 280 } } },
  render: () => (
    <div className="grid grid-cols-[repeat(2,11rem)_repeat(2,8rem)] items-start gap-3 [&_[data-slot=file-tile-cancel]]:opacity-100 [&_[data-slot=file-tile-mark]]:opacity-100">
      <Stoppable file={ARRIVING} progress={0.42} />
      <Stoppable file={OFFER} />
      <Stoppable file={ARRIVING} progress={0.42} />
      <Stoppable file={OFFER} />
    </div>
  ),
};

/** A wide photo (16:9) and an upright one (3:4) on their way: each its own frame in the area. */
const WIDE: StoryEntry = { ...FILES[0]!, meta: "0,8 von 1,9 MB" };
const UPRIGHT: StoryEntry = {
  id: "ofen",
  name: "backstube_ofen.jpg",
  type: "image/jpeg",
  src: FILES[6]!.src,
  meta: "2,0 von 4,8 MB",
};

/**
 * A wide photo and an upright one, each its own frame, on their way and failed. The failure lies
 * over the whole picture area with the well's corners and hairline, and the picture under it
 * keeps its frame: as the upload fails (the x) or is tried again, the failure only fades, and
 * no well comes back or goes under it at once.
 */
export const FailedFramed: Story = {
  parameters: {
    visual: {
      viewport: { width: 820, height: 280 },
      motion: [
        {
          name: "fail-wide",
          click: '[data-status="uploading"] [data-slot="file-tile-cancel"]',
          frames: 8,
        },
        {
          name: "retry-wide",
          click: '[data-status="error"] [data-slot="file-tile-retry"]',
          frames: 8,
        },
      ],
    },
  },
  render: () => (
    <Row>
      <Stoppable file={WIDE} progress={0.42} />
      <Stoppable file={WIDE} start="error" />
      <Stoppable file={UPRIGHT} progress={0.42} />
      <Stoppable file={UPRIGHT} start="error" />
    </Row>
  ),
};

/**
 * As a test: a failure leaves the frame on a picture that is its own frame and draws the well's
 * hairline itself, at once, so nothing changes under it while it fades; tried again, the frame
 * is still there. On a tile without a picture the well keeps its own hairline and the failure
 * adds none.
 */
export const FailedKeepsFrame: Story = {
  render: () => (
    <Row>
      <Stoppable file={WIDE} progress={0.42} />
      <Stoppable file={OFFER} />
    </Row>
  ),
  play: async ({ canvasElement, userEvent }) => {
    const [wide, plain] = canvasElement.querySelectorAll<HTMLElement>('[data-slot="file-tile"]');
    const picture = pictureOf(wide);
    const well = picture?.parentElement;
    if (!wide || !plain || !picture || !well) throw new Error("the story has too few tiles");
    await waitFor(() => expect(picture).toHaveAttribute("data-loaded"));
    const framed = async () => {
      await expect(getComputedStyle(well, "::after").display).toBe("none");
      await expect(getComputedStyle(picture).outlineStyle).toBe("solid");
      await expect(picture).not.toHaveAttribute("data-small");
    };
    await framed();
    const box = () => picture.getBoundingClientRect();
    const before = box();

    const stopOf = (tile: HTMLElement) =>
      tile.querySelector<HTMLElement>('[data-slot="file-tile-cancel"]');
    const failureOf = (tile: HTMLElement) =>
      tile.querySelector<HTMLElement>('[data-slot="file-tile-error"]');
    const stop = stopOf(wide);
    if (!stop) throw new Error("the tile has no stop");
    await userEvent.click(stop);
    await waitFor(() => expect(wide).toHaveAttribute("data-status", "error"));
    // In the frame the failure starts in: the picture has not moved and keeps its frame.
    await framed();
    await expect(box().top).toBe(before.top);
    await expect(box().left).toBe(before.left);
    const failure = failureOf(wide);
    if (!failure) throw new Error("the tile says no failure");
    // The failure's own edge, with the well's corners.
    await expect(getComputedStyle(failure).boxShadow).not.toBe("none");
    await expect(getComputedStyle(failure).borderTopLeftRadius).toBe(
      getComputedStyle(well).borderTopLeftRadius,
    );

    const retry = wide.querySelector<HTMLElement>('[data-slot="file-tile-retry"]');
    if (!retry) throw new Error("the tile has no key that tries again");
    await userEvent.click(retry);
    await waitFor(() => expect(wide).toHaveAttribute("data-status", "uploading"));
    await framed();
    await expect(box().top).toBe(before.top);

    // Without a picture the well is the frame: it keeps its hairline, the failure adds none.
    const plainStop = stopOf(plain);
    if (!plainStop) throw new Error("the second tile has no stop");
    await userEvent.click(plainStop);
    await waitFor(() => expect(plain).toHaveAttribute("data-status", "error"));
    const plainFailure = failureOf(plain);
    const plainWell = plainFailure?.parentElement;
    if (!plainFailure || !plainWell) throw new Error("the second tile says no failure");
    await expect(getComputedStyle(plainWell, "::after").display).not.toBe("none");
    await expect(getComputedStyle(plainFailure).boxShadow).toBe("none");
  },
};

/** The marks held shown on every tile, as a tile shows them under the pointer (for a picture). */
const marksShown =
  "[&_[data-slot=file-tile-cancel]]:opacity-100 [&_[data-slot=file-tile-mark]]:opacity-100";

/**
 * A wide and an upright photo on their way and chosen at a tile's width, then at the small
 * grid's the upright photo on its way and a picture that fills its area.
 */
function FramedMarks() {
  return (
    <div
      className={`grid grid-cols-[repeat(4,11rem)_repeat(2,8rem)] items-start gap-3 ${marksShown}`}
    >
      <Stoppable file={WIDE} progress={0.42} />
      <Stoppable file={UPRIGHT} progress={0.42} />
      <FileTile {...FILES[0]!} selected />
      <FileTile {...FILES[6]!} selected />
      <Stoppable file={UPRIGHT} progress={0.42} />
      <Stoppable file={ARRIVING} progress={0.42} />
    </div>
  );
}

/**
 * The upload bar, the cancel key and the selection mark stand on the picture's own frame: 8px in
 * from the corners of a wide photo and of an upright one, on their way and chosen, never on the
 * tile's bare surface beside the picture. In the small grid the upright photo's frame is too
 * narrow for mark and key at 8px: they keep a finger's target between their middles and stand a
 * little nearer its edges. The last tile's picture fills its area, where nothing has changed.
 * The marks are held shown on every tile for the picture (only in this story).
 */
export const MarksOnPicture: Story = {
  parameters: { visual: { viewport: { width: 1060, height: 280 } } },
  render: () => <FramedMarks />,
};

/**
 * As a test: the mark, the key and the bar lie inside the picture's box, 8px in from its
 * corners; on a picture that fills its area they stand where they always stood. On the narrow
 * frame of the small grid the finger targets of mark and key do not meet, and both still lie on
 * the picture.
 */
export const MarksOnPictureFit: Story = {
  render: () => <FramedMarks />,
  play: async ({ canvasElement }) => {
    const partsOf = async (index: number) => {
      const tile = canvasElement.querySelectorAll<HTMLElement>('[data-slot="file-tile"]')[index];
      const picture = pictureOf(tile);
      await waitFor(() => expect(picture).toHaveAttribute("data-loaded"));
      const well = picture?.parentElement;
      const mark = tile?.querySelector('[data-slot="file-tile-mark"]');
      const stop = tile?.querySelector('[data-slot="file-tile-cancel"]');
      const bar = tile?.querySelector(
        '[data-slot="file-tile-progress"] [data-slot="progress-track"]',
      );
      if (!picture || !well || !mark) throw new Error("a tile misses a part");
      // The frame is written before the loaded picture is painted.
      await expect(well.style.getPropertyValue("--frame-x")).toMatch(/^\d+px$/);
      await expect(well.style.getPropertyValue("--frame-y")).toMatch(/^\d+px$/);
      return {
        picture: picture.getBoundingClientRect(),
        area: well.getBoundingClientRect(),
        mark,
        stop,
        bar,
      };
    };
    const inside = async (part: Element | null | undefined, box: DOMRect) => {
      if (!part) throw new Error("a tile misses a part");
      const rect = part.getBoundingClientRect();
      await expect(rect.left).toBeGreaterThanOrEqual(box.left - 0.5);
      await expect(rect.right).toBeLessThanOrEqual(box.right + 0.5);
      await expect(rect.top).toBeGreaterThanOrEqual(box.top - 0.5);
      await expect(rect.bottom).toBeLessThanOrEqual(box.bottom + 0.5);
      return rect;
    };

    // The wide photo, then the upright one, on their way, at a tile's width.
    for (const index of [0, 1]) {
      const { picture, mark, stop, bar } = await partsOf(index);
      const markBox = await inside(mark, picture);
      await inside(stop, picture);
      const barBox = await inside(bar, picture);
      await expect(Math.abs(markBox.left - picture.left - 8)).toBeLessThanOrEqual(1);
      await expect(Math.abs(markBox.top - picture.top - 8)).toBeLessThanOrEqual(1);
      await expect(Math.abs(picture.bottom - barBox.bottom - 8)).toBeLessThanOrEqual(1);
    }
    // Chosen: the mark alone, on the frame as well.
    for (const index of [2, 3]) {
      const { picture, mark } = await partsOf(index);
      const markBox = await inside(mark, picture);
      await expect(Math.abs(markBox.left - picture.left - 8)).toBeLessThanOrEqual(1);
    }
    // The frames differ: the wide one stands in from the top, the upright one from the side.
    const wide = await partsOf(0);
    const upright = await partsOf(1);
    await expect(wide.picture.top).toBeGreaterThan(wide.area.top + 10);
    await expect(upright.picture.left).toBeGreaterThan(upright.area.left + 10);

    // The small grid's upright photo: too narrow for both at 8px. Their targets do not meet,
    // and both still lie on the picture.
    const narrow = await partsOf(4);
    if (!narrow.stop) throw new Error("the narrow tile has no stop");
    const markTarget = fingerTarget(narrow.mark);
    const stopTarget = fingerTarget(narrow.stop);
    await expect(stopTarget.left).toBeGreaterThanOrEqual(markTarget.right - 0.5);
    const markBox = await inside(narrow.mark, narrow.picture);
    await inside(narrow.stop, narrow.picture);
    // Nearer the frame's edge than 8px, which is what keeps them apart.
    await expect(markBox.left - narrow.picture.left).toBeLessThan(7);

    // A picture that fills its area: the marks 8px in from the area's corners, as before.
    const full = await partsOf(5);
    const fullMark = full.mark.getBoundingClientRect();
    await expect(Math.abs(fullMark.left - full.area.left - 8)).toBeLessThanOrEqual(0.5);
    await expect(Math.abs(fullMark.top - full.area.top - 8)).toBeLessThanOrEqual(0.5);
    if (!full.bar) throw new Error("the last tile has no bar");
    const fullBar = full.bar.getBoundingClientRect();
    await expect(Math.abs(full.area.bottom - fullBar.bottom - 8)).toBeLessThanOrEqual(0.5);
  },
};

/** An upright photo whose picture comes only when asked for: on its way, and chosen. */
function PictureArrives() {
  const [src, setSrc] = useState<string | undefined>(undefined);
  return (
    <div className="flex flex-col items-start gap-4">
      <Button size="sm" data-step="load" onClick={() => setSrc(UPRIGHT.src)}>
        Bild laden
      </Button>
      <div className={`grid grid-cols-[repeat(2,11rem)] gap-3 ${marksShown}`}>
        <FileTile
          name={UPRIGHT.name}
          type={UPRIGHT.type}
          meta={UPRIGHT.meta}
          src={src}
          status="uploading"
          progress={0.42}
          onCancel={() => {}}
        />
        <FileTile
          name={UPRIGHT.name}
          type={UPRIGHT.type}
          meta="4,8 MB · 9.11."
          src={src}
          selected
        />
      </div>
    </div>
  );
}

/**
 * A tile before its picture is there and as it comes („Bild laden“): until then the well is the
 * frame and the marks stand on its corners; in the frame the picture starts to fade in they are
 * on the picture's frame, in one step, with no travel of their own. The marks are held shown
 * (only in this story).
 */
export const MarksAsPictureArrives: Story = {
  parameters: {
    visual: {
      viewport: { width: 460, height: 320 },
      motion: [{ name: "arrive", click: '[data-step="load"]', frames: 8 }],
    },
  },
  render: () => <PictureArrives />,
};

/**
 * As a test: on a touch screen the mark, which is the only way there to choose several, takes a
 * press on the finger's target around it, not only on its own 16px.
 */
export const MarkOnTouch: Story = {
  render: () => (
    <div data-pointer="coarse" className="w-44">
      <FileTile {...FILES[0]!} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const mark = canvasElement.querySelector('[data-slot="file-tile-mark"]');
    if (!mark) throw new Error("the tile has no mark");
    const target = getComputedStyle(mark, "::after");
    await expect(target.content).not.toBe("none");
    await expect(target.width).toBe("44px");
    await expect(target.height).toBe("44px");
  },
};
