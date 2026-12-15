import type { Meta, StoryObj } from "@storybook/react-vite";
import { createRef, useState } from "react";
import { expect, fn, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { FileTile } from "@/components/file-tile/file-tile";
import { DeckCover, DECKS } from "@/components/file-tile/story-decks";
import {
  ARRIVING,
  FILES,
  FOLDERS,
  SEE_THROUGH,
  type StoryEntry,
} from "@/components/file-tile/story-files";

import { FileGrid, FileGridSection } from "./file-grid";
import { FileGridSkeleton } from "./file-grid-skeleton";

const meta = {
  title: "Components/FileGrid",
  component: FileGrid,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 960, height: 640 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const byName = (a: StoryEntry, b: StoryEntry) => a.name.localeCompare(b.name, "de");

function Folder({
  folders = FOLDERS,
  files = FILES,
  chosen = [],
}: {
  folders?: StoryEntry[];
  files?: StoryEntry[];
  chosen?: string[];
}) {
  return (
    <FileGrid aria-label="Dateien in blogs/building-gbar">
      <FileGridSection key="ordner" label="Ordner">
        {folders.map(({ id, ...folder }) => (
          <FileTile key={id} variant="folder" {...folder} selected={chosen.includes(id)} />
        ))}
      </FileGridSection>
      <FileGridSection key="dateien" label="Dateien">
        {files.map(({ id, ...file }) => (
          <FileTile key={id} {...file} selected={chosen.includes(id)} />
        ))}
      </FileGridSection>
    </FileGrid>
  );
}

/**
 * A folder as tiles: its folders first, compact, then its files, as many columns as fit. Every
 * section starts on a row of its own and shares the grid's columns.
 */
export const Default: Story = {
  render: () => <Folder />,
};

/** While anything is chosen, every tile shows its mark, so the next one is one press away. */
export const Chosen: Story = {
  render: () => <Folder chosen={["hero", "angebot", "badge"]} />,
};

/** On a phone two tiles stand side by side; a folder's name is cut in its middle. */
export const Phone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 900 } } },
  render: () => <Folder />,
};

/** A narrow place takes the small tiles (`size="sm"`). */
export const Small: Story = {
  parameters: { visual: { viewport: { width: 620, height: 560 } } },
  render: () => (
    <FileGrid aria-label="Abzeichen" size="sm">
      <FileGridSection>
        {FILES.slice(0, 6).map(({ id, ...file }) => (
          <FileTile key={id} {...file} />
        ))}
      </FileGridSection>
    </FileGrid>
  ),
};

/**
 * A folder of logos: a mark for light pages, its `_dark` twin, a badge and the favicon,
 * see-through around them, lie on the quiet checker behind the picture only; the favicon keeps
 * its own small size, and the photo beside them keeps the plain well.
 */
export const Logos: Story = {
  parameters: { visual: { viewport: { width: 960, height: 320 } } },
  render: () => (
    <FileGrid aria-label="Dateien in blogs/building-gbar/logos">
      <FileGridSection>
        {[...SEE_THROUGH, FILES[6]!].map(({ id, ...file }) => (
          <FileTile key={id} {...file} />
        ))}
      </FileGridSection>
    </FileGrid>
  ),
};

/**
 * What a website's folder holds, of every shape: a wide photo, a four to three picture, a square
 * badge, an upright photo, a favicon at its own size, a song and a text without pictures, and an
 * upload that failed.
 */
const MIXED: (StoryEntry & { failed?: boolean })[] = [
  FILES[0]!,
  FILES[1]!,
  FILES[2]!,
  FILES[6]!,
  SEE_THROUGH[3]!,
  { id: "jingle", name: "jingle_theke.mp3", type: "audio/mpeg", meta: "3,1 MB · 12.11." },
  { id: "notizen", name: "notizen.txt", type: "text/plain", meta: "2 KB · 9.11." },
  { ...ARRIVING, meta: "Nicht hochgeladen", failed: true },
];

/** A folder of mixed files: every tile is as large as the others, whatever its picture's shape. */
function Mixed() {
  return (
    <FileGrid aria-label="Dateien in blogs/building-gbar">
      <FileGridSection>
        {MIXED.map(({ id, failed, ...file }) => (
          <FileTile
            key={id}
            {...file}
            {...(failed
              ? {
                  status: "error" as const,
                  error: "Die Verbindung wurde unterbrochen.",
                  onRetry: () => {},
                }
              : {})}
          />
        ))}
      </FileGridSection>
    </FileGrid>
  );
}

/**
 * Files of every shape, each tile as large as today: a picture is its own frame, the well's
 * colour, corners and edge on the picture alone, in the middle of the tile's picture area both
 * ways, so no band of the well shows beside an upright photo or under a wide one. The favicon,
 * smaller than the area both ways, stands in the full well, as a file without a picture does
 * (the song, the text); a failure covers the whole area.
 */
export const MixedFiles: Story = {
  parameters: { visual: { viewport: { width: 960, height: 520 } } },
  render: () => <Mixed />,
};

/** The same folder on a phone, two tiles side by side. */
export const MixedFilesPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 1000 } } },
  render: () => <Mixed />,
};

/**
 * As a test: every tile of the mixed folder is as wide and as tall as the others, and every
 * picture that is its own frame is a box of the picture's own shape, with no well beside it:
 * the frame is the picture as drawn, not the area it stands in.
 */
export const MixedFilesSameSize: Story = {
  render: () => (
    <div className="w-[900px]">
      <Mixed />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const tiles = Array.from(
      canvasElement.querySelectorAll<HTMLElement>('[data-slot="file-tile"]'),
    );
    await expect(tiles).toHaveLength(MIXED.length);
    await waitFor(() =>
      expect(canvasElement.querySelectorAll("img[data-loaded]").length).toBeGreaterThan(3),
    );
    const sizes = new Set(
      tiles.map((tile) => {
        const { width, height } = tile.getBoundingClientRect();
        return `${Math.round(width)}x${Math.round(height)}`;
      }),
    );
    await expect([...sizes]).toHaveLength(1);

    // The wide photo, the four to three picture, the square badge and the upright photo. The
    // failed upload's picture is one too, under its failure; the favicon stands in the full well.
    const framesNow = () =>
      Array.from(
        canvasElement.querySelectorAll<HTMLImageElement>(
          '[data-slot="file-tile-picture"][data-loaded]:not([data-small])',
        ),
      );
    await waitFor(() => expect(framesNow().length).toBeGreaterThanOrEqual(4));
    const frames = framesNow();
    for (const picture of frames) {
      const well = picture.parentElement;
      if (!well) throw new Error("a picture has no well");
      const box = picture.getBoundingClientRect();
      const area = well.getBoundingClientRect();
      // The frame's box has the picture's own shape: what is drawn fills it, to the pixel.
      const drawnHeight = (box.width * picture.naturalHeight) / picture.naturalWidth;
      await expect(Math.abs(box.height - drawnHeight)).toBeLessThanOrEqual(1);
      // It reaches the area one way and stays inside it the other, in its middle.
      const reachesWidth = Math.abs(box.width - area.width) <= 1;
      const reachesHeight = Math.abs(box.height - area.height) <= 1;
      await expect(reachesWidth || reachesHeight).toBe(true);
      await expect(box.width).toBeLessThanOrEqual(area.width + 0.5);
      await expect(box.height).toBeLessThanOrEqual(area.height + 0.5);
      await expect(Math.abs(box.left - area.left - (area.right - box.right))).toBeLessThanOrEqual(
        1,
      );
      await expect(Math.abs(box.top - area.top - (area.bottom - box.bottom))).toBeLessThanOrEqual(
        1,
      );
      // No well beside it: the area has given its colour and its hairline to the picture.
      await waitFor(() => expect(getComputedStyle(well).backgroundColor).toBe("rgba(0, 0, 0, 0)"));
      await expect(getComputedStyle(well, "::after").display).toBe("none");
      await expect(getComputedStyle(picture).outlineStyle).toBe("solid");
    }
    // At least one frame is narrower than its area and one shorter, or the check proves nothing.
    const shapes = frames.map((picture) => {
      const box = picture.getBoundingClientRect();
      const area = picture.parentElement?.getBoundingClientRect();
      return {
        narrower: box.width < (area?.width ?? 0) - 10,
        shorter: box.height < (area?.height ?? 0) - 10,
      };
    });
    await expect(shapes.some(({ narrower }) => narrower)).toBe(true);
    await expect(shapes.some(({ shorter }) => shorter)).toBe(true);
  },
};

/** A gallery of decks: every tile's well is 16:9, set once on the grid. */
function Decks({ chosen = [] }: { chosen?: string[] }) {
  return (
    <FileGrid aria-label="Präsentationen" previewRatio={16 / 9}>
      <FileGridSection>
        {DECKS.map((deck) => (
          <FileTile
            key={deck.id}
            name={deck.name}
            meta={deck.meta}
            preview={<DeckCover deck={deck} />}
            selected={chosen.includes(deck.id)}
          />
        ))}
      </FileGridSection>
    </FileGrid>
  );
}

/**
 * A gallery of decks (`previewRatio={16 / 9}` on the grid, which its tiles take): each cover
 * fills its well edge to edge, a deck without one has its title on the same well, and every
 * row is as tall.
 */
export const DeckGallery: Story = {
  parameters: { visual: { viewport: { width: 960, height: 520 } } },
  render: () => <Decks chosen={["zahlen"]} />,
};

/** On a phone two covers stand side by side. */
export const DeckGalleryPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 760 } } },
  render: () => <Decks />,
};

/** The gallery while it loads: the shapes take the grid's 16:9 too. */
export const DeckGalleryLoading: Story = {
  parameters: { visual: { viewport: { width: 960, height: 480 } } },
  render: () => <FileGrid aria-label="Präsentationen" loading previewRatio={16 / 9} />,
};

const SORTED = FILES.slice(0, 6).sort(byName);

/** Files come and go: a new one joins at its place in the order, one is taken away. */
/**
 * A folder that is still loading: tiles in the grid's own columns, in whole rows. The shapes are
 * where the pictures, names and facts will stand, without the tile's face: nothing can be
 * handled yet.
 */
export const Loading: Story = {
  parameters: { visual: { viewport: { width: 960, height: 520 } } },
  render: () => <FileGrid aria-label="Dateien in blogs/building-gbar" loading />,
};

/** On a phone the same two rows are two tiles wide. */
export const LoadingPhone: Story = {
  parameters: { visual: { viewport: { width: 390, height: 520 } } },
  render: () => <FileGridSkeleton label="Die Dateien werden geladen." />,
};

/** As a test: at every width the skeleton shows whole rows, and it says what is on its way. */
export const LoadingRows: Story = {
  render: () => (
    <div className="w-[640px]">
      <FileGridSkeleton label="Die Dateien werden geladen." rows={2} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent("Die Dateien werden geladen.");
    const box = canvas.getByRole("status").getBoundingClientRect();
    const tiles = Array.from(
      document.querySelectorAll<HTMLElement>('[data-slot="file-tile-skeleton"]'),
    ).filter((tile) => tile.getBoundingClientRect().top < box.bottom - 1);
    const tops = new Set(tiles.map((tile) => Math.round(tile.getBoundingClientRect().top)));
    await expect(tops.size).toBe(2);
    await expect(tiles.length % 2).toBe(0);
  },
};

function Changing() {
  const [files, setFiles] = useState(SORTED);
  const arriving = files.some(({ id }) => id === ARRIVING.id);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-2">
        <Button
          size="sm"
          data-step="add"
          onClick={() =>
            setFiles((all) =>
              all.some(({ id }) => id === ARRIVING.id) ? all : [...all, ARRIVING].sort(byName),
            )
          }
        >
          Hochladen
        </Button>
        <Button
          size="sm"
          variant="quiet"
          data-step="remove"
          onClick={() => setFiles((all) => all.filter(({ id }) => id !== "badge"))}
        >
          badge_neu.webp löschen
        </Button>
        <Button size="sm" variant="quiet" data-step="reset" onClick={() => setFiles(SORTED)}>
          Zurücksetzen
        </Button>
      </div>
      <FileGrid aria-label="Dateien in blogs/building-gbar">
        <FileGridSection key="dateien" label="Dateien">
          {files.map(({ id, ...file }) => (
            <FileTile
              key={id}
              {...file}
              status={id === ARRIVING.id && arriving ? "uploading" : "done"}
              progress={0.42}
            />
          ))}
        </FileGridSection>
      </FileGrid>
    </div>
  );
}

/**
 * What is there on load stands still. A file that joins fades in at its place while the tiles
 * after it glide aside; one that is taken away fades, and the rest glide into its place.
 */
export const Arriving: Story = {
  parameters: {
    visual: {
      viewport: { width: 760, height: 620 },
      motion: [
        { name: "join", click: '[data-step="add"]', frames: 8 },
        { name: "leave", click: '[data-step="remove"]', frames: 10 },
      ],
    },
  },
  render: () => <Changing />,
};

const report = fn();
/** Refs of the caller's own, which the grid and a section fill beside theirs. */
const ownGrid = createRef<HTMLDivElement>();
const ownSection = createRef<HTMLDivElement>();

/** The grid measures its columns and says how many it has: on load and when it is resized. */
export const Columns: Story = {
  render: () => (
    <div className="w-[34rem]" data-testid="frame">
      <FileGrid ref={ownGrid} aria-label="Dateien" onColumnsChange={report}>
        <FileGridSection ref={ownSection}>
          {FILES.slice(0, 4).map(({ id, ...file }) => (
            <FileTile key={id} {...file} />
          ))}
        </FileGridSection>
      </FileGrid>
    </div>
  ),
  play: async ({ canvas, step }) => {
    const grid = canvas.getByRole("grid", { name: "Dateien" });
    await step("34rem hold three tiles of at least 10rem", async () => {
      await waitFor(() => expect(report).toHaveBeenLastCalledWith(3));
      await expect(grid).toHaveAttribute("data-columns", "3");
    });
    await step("narrowed, it says the new count", async () => {
      canvas.getByTestId("frame").style.width = "22rem";
      await waitFor(() => expect(report).toHaveBeenLastCalledWith(2));
    });
    await step("a ref of the caller's is filled, and the grid still measures", async () => {
      await expect(ownGrid.current).toBe(grid);
      await expect(ownSection.current).toBe(grid.querySelector('[data-slot="file-grid-section"]'));
    });
  },
};
