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
import { SkeletonGroup } from "@/components/skeleton/skeleton";

import { FileTile, type FileTileStatus } from "./file-tile";
import { FileTileSkeleton } from "./file-tile-skeleton";
import { DeckCover, DECKS } from "./story-decks";
import { ARRIVING, FILES, FOLDERS, SEE_THROUGH, type StoryEntry } from "./story-files";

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

/** A deck with a cover, one without, and one with a photo as its cover. */
const [COVERED, BARE, PHOTO_DECK] = [DECKS[0]!, DECKS[3]!, DECKS[4]!];
/** A 16:9 photo, a file's own picture. */
const { id: _heroId, ...HERO_FILE } = FILES[0]!;

/** One shape of the well in a row: a cover, a deck without one, a photo, chosen, loading. */
function RatioRow({ label, ratio }: { label: string; ratio?: number }) {
  return (
    <section aria-label={label} className="flex flex-col gap-2">
      <span className="text-sm text-fg-muted">{label}</span>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
        {[COVERED, BARE].map((deck) => (
          <FileTile
            key={deck.id}
            name={deck.name}
            meta={deck.meta}
            preview={<DeckCover deck={deck} />}
            previewRatio={ratio}
          />
        ))}
        <FileTile {...HERO_FILE} previewRatio={ratio} />
        <FileTile
          name={PHOTO_DECK.name}
          meta={PHOTO_DECK.meta}
          preview={<DeckCover deck={PHOTO_DECK} />}
          previewRatio={ratio}
          selected
        />
        <SkeletonGroup label="Eine Präsentation wird geladen.">
          <FileTileSkeleton previewRatio={ratio} nameWidth="60%" metaWidth="40%" />
        </SkeletonGroup>
      </div>
    </section>
  );
}

/**
 * The well's shape (`previewRatio`). Above, four to three, as a tile has it by default: a deck's
 * 16:9 cover lies in a band of the well. Below, `16 / 9`: the cover fills the well edge to edge
 * and the well's edge runs round it; a deck without a cover has its title on the same well, a
 * photo stays contained, the mark keeps its corner, and the loading shape takes the shape too.
 */
export const PreviewRatios: Story = {
  parameters: { visual: { viewport: { width: 1000, height: 640 } } },
  render: () => (
    <div className="flex flex-col gap-6">
      <RatioRow label="4:3, wie bisher" />
      <RatioRow label="16:9, für Folien und Videos" ratio={16 / 9} />
    </div>
  ),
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
 * mark shows in the dark and the white one in the light. The favicon keeps its own size.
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
 * short 16:9 one.
 */
export const FailedInShapes: Story = {
  parameters: { visual: { viewport: { width: 760, height: 520 } } },
  render: () => <FailedTiles />,
};

/** As a test: in every shape and width the reason shows at least a line, and nothing leaves the well. */
export const FailedInShapesFit: Story = {
  render: () => <FailedTiles />,
  play: async ({ canvasElement }) => {
    const wells = canvasElement.querySelectorAll<HTMLElement>('[data-slot="file-tile-error"]');
    await expect(wells).toHaveLength(4);
    for (const well of wells) {
      const box = well.getBoundingClientRect();
      // The symbol and the reason's lines, as far as they are shown.
      const reason = well.querySelector<HTMLElement>(":scope > span");
      const retry = well.querySelector<HTMLElement>('[data-slot="file-tile-retry"]');
      if (!reason || !retry) throw new Error("a failed tile has no reason or no key");
      for (const part of [reason, retry]) {
        const rect = part.getBoundingClientRect();
        await expect(rect.top).toBeGreaterThanOrEqual(box.top - 0.5);
        await expect(rect.bottom).toBeLessThanOrEqual(box.bottom + 0.5);
      }
      await expect(reason.getBoundingClientRect().height).toBeGreaterThanOrEqual(16);
    }
  },
};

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
function Stoppable({ file, progress }: { file: StoryEntry; progress?: number }) {
  const [status, setStatus] = useState<FileTileStatus>("uploading");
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
