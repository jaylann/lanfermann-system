import { Presentation01Icon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect, userEvent, waitFor } from "storybook/test";

import { Button } from "@/components/button/button";
import { FileTile } from "@/components/file-tile/file-tile";
import {
  CHART_SLIDE as CHART,
  DeckTitle as Title,
  PHOTO_SLIDE as PHOTO,
  QUOTE_SLIDE as QUOTE,
  TITLE_SLIDE as TITLE,
} from "@/components/file-tile/story-decks";
import { HERO } from "@/components/file-tile/story-files";
import { Icon } from "@/components/icon/icon";

import { MediaFrame } from "./media-frame";

const meta = {
  title: "Components/MediaFrame",
  component: MediaFrame,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 440, height: 260 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** An address whose picture cannot be read. */
const BROKEN = "data:image/png;base64,AAAA";

/** A deck's cover in the gallery: its title slide, 16:9 on the well. */
export const Cover: Story = {
  render: () => (
    <MediaFrame
      src={TITLE}
      alt="Titelfolie: Angebot Website-Relaunch"
      fallback={<Title>Angebot Website-Relaunch</Title>}
      className="w-96"
    />
  ),
};

/** A deck that was never checked has no cover yet: its title stands on the well instead. */
export const WithoutPicture: Story = {
  render: () => (
    <MediaFrame
      src={null}
      alt=""
      fallback={<Title>Jahresrückblick 2026 für die Bäckerei Huber</Title>}
      className="w-96"
    />
  ),
};

/** A cover that cannot be loaded gives its place to the title, never to a broken image. */
export const Broken: Story = {
  render: () => (
    <MediaFrame
      src={BROKEN}
      alt="Titelfolie: Angebot Website-Relaunch"
      fallback={<Title>Angebot Website-Relaunch</Title>}
      className="w-96"
    />
  ),
};

/**
 * The slides of a deck as a strip of small frames (`w-28`, `rounded-sm`). A slide that has no
 * picture yet shows the symbol of a slide, in the middle of its frame.
 */
export const Filmstrip: Story = {
  parameters: { visual: { viewport: { width: 640, height: 110 } } },
  render: () => (
    <ol aria-label="Folien" className="flex gap-2">
      {[TITLE, CHART, QUOTE, PHOTO, null].map((src, index) => (
        <li key={index}>
          <MediaFrame
            src={src}
            alt={`Folie ${index + 1}`}
            fallback={
              <Icon icon={Presentation01Icon} label={`Folie ${index + 1}, noch ohne Bild`} />
            }
            className="w-28 rounded-sm"
          />
        </li>
      ))}
    </ol>
  ),
};

/** One picture at three ratios: it fills each frame and is cropped where it must be. */
export const Ratios: Story = {
  parameters: { visual: { viewport: { width: 680, height: 290 } } },
  render: () => (
    <div className="flex items-start gap-4">
      {[
        { ratio: 16 / 9, label: "16:9" },
        { ratio: 4 / 3, label: "4:3" },
        { ratio: 1, label: "1:1" },
      ].map(({ ratio, label }) => (
        <figure key={label} className="flex w-48 flex-col gap-2">
          <MediaFrame src={HERO} alt="Abendstimmung über dem Tresen" ratio={ratio} />
          <figcaption className="text-sm text-fg-muted tabular-nums">{label}</figcaption>
        </figure>
      ))}
    </div>
  ),
};

/** The drawing inside a `data:` address, to hand on as a `blob:` one. */
const drawingOf = (address: string) => decodeURIComponent(address.slice(address.indexOf(",") + 1));

/**
 * A frame whose picture comes with a press. Each press makes a new `blob:` address, which loads
 * in a task of its own as a picture from the network does; a `data:` address is there at once,
 * and a picture that is there at once does not fade.
 */
function Loading() {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(
    () => () => {
      if (src) URL.revokeObjectURL(src);
    },
    [src],
  );
  return (
    <div className="flex w-96 flex-col items-start gap-3">
      <Button
        size="sm"
        data-step="load"
        onClick={() =>
          setSrc(URL.createObjectURL(new Blob([drawingOf(HERO)], { type: "image/svg+xml" })))
        }
      >
        Titelbild laden
      </Button>
      <MediaFrame src={src} alt="Abendstimmung über dem Tresen" className="w-full" />
    </div>
  );
}

/** The picture fades in on `settle` once it has loaded; under reduced motion on a short fade. */
export const FadeIn: Story = {
  parameters: {
    visual: {
      viewport: { width: 440, height: 300 },
      target: '[data-step="load"]',
      motion: [{ name: "load", click: '[data-step="load"]', frames: 8 }],
    },
  },
  render: () => <Loading />,
};

/**
 * As a test: a picture that loads takes its place, lazily and decoded off the main thread; one
 * that cannot be loaded, and none at all, leave the fallback. The frame keeps its ratio.
 */
export const LoadsOrFallsBack: Story = {
  render: () => (
    <div className="flex gap-4">
      <MediaFrame src={TITLE} alt="Titelfolie" className="w-48" />
      <MediaFrame src={BROKEN} alt="Defekte Titelfolie" fallback="Angebot" className="w-48" />
      <MediaFrame src={null} alt="" fallback="Jahresrückblick" className="w-48" />
    </div>
  ),
  play: async ({ canvas }) => {
    const cover = canvas.getByRole("img", { name: "Titelfolie" });
    await waitFor(() => expect(cover).toHaveAttribute("data-loaded"));
    await expect(cover).toHaveAttribute("loading", "lazy");
    await expect(cover).toHaveAttribute("decoding", "async");
    await expect(getComputedStyle(cover).objectFit).toBe("cover");

    await waitFor(() => expect(canvas.getByText("Angebot")).toBeVisible());
    await expect(canvas.queryByRole("img", { name: "Defekte Titelfolie" })).toBeNull();
    await expect(canvas.getByText("Jahresrückblick")).toBeVisible();

    const frame = cover.parentElement?.getBoundingClientRect();
    await expect(frame?.height).toBeGreaterThan(0);
    await expect(Math.abs((frame?.width ?? 0) / (frame?.height ?? 1) - 16 / 9)).toBeLessThan(0.02);
  },
};

/** The same cover twice: the second shows a picture the page already holds. */
function Twice() {
  const [again, setAgain] = useState(false);
  return (
    <div className="flex flex-col items-start gap-3">
      <Button size="sm" onClick={() => setAgain(true)}>
        Noch einmal zeigen
      </Button>
      <div className="flex gap-4">
        <MediaFrame src={TITLE} alt="Titelfolie" className="w-48" />
        {again && <MediaFrame src={TITLE} alt="Titelfolie, noch einmal" className="w-48" />}
      </div>
    </div>
  );
}

/**
 * As a test: a picture that is already there when its frame appears (from the cache, or loaded
 * by the server's page before it woke up) is shown at once, without a fade, never left unseen.
 */
export const AlreadyThere: Story = {
  render: () => <Twice />,
  play: async ({ canvas }) => {
    const first = canvas.getByRole("img", { name: "Titelfolie" });
    await waitFor(() => expect(first).toHaveAttribute("data-loaded"));
    await userEvent.click(canvas.getByRole("button", { name: "Noch einmal zeigen" }));
    const second = await canvas.findByRole("img", { name: "Titelfolie, noch einmal" });
    await expect(second).toHaveAttribute("data-loaded");
    await expect(second).toHaveAttribute("data-instant");
    await expect(getComputedStyle(second).opacity).toBe("1");
  },
};

/**
 * A deck's cover as a file tile's picture, as a gallery shows it: the frame fills the width of
 * the well and leaves the edge to it, so there is one line around the picture, not two.
 */
export const InFileTile: Story = {
  parameters: { visual: { viewport: { width: 440, height: 300 } } },
  render: () => (
    <div className="grid grid-cols-[repeat(2,11rem)] gap-3">
      <FileTile
        name="Angebot Website-Relaunch"
        meta="12 Folien · gestern"
        preview={<MediaFrame src={TITLE} alt="" />}
      />
      <FileTile
        name="Jahresrückblick 2026"
        meta="24 Folien · vor 3 Tagen"
        preview={<MediaFrame src={null} alt="" fallback={<Icon icon={Presentation01Icon} />} />}
      />
    </div>
  ),
};

/** Steps one frame through three addresses: a cover, one that cannot be loaded, a chart. */
function Swapping() {
  const [src, setSrc] = useState(TITLE);
  return (
    <div className="flex w-72 flex-col items-start gap-3">
      <div className="flex gap-2">
        <Button size="sm" onClick={() => setSrc(BROKEN)}>
          Defekte Folie
        </Button>
        <Button size="sm" onClick={() => setSrc(CHART)}>
          Diagramm
        </Button>
        <Button size="sm" onClick={() => setSrc(TITLE)}>
          Titelfolie
        </Button>
      </div>
      <MediaFrame src={src} alt="Folie" fallback="Nicht geladen" />
    </div>
  );
}

/**
 * As a test: a new address starts over. A picture that cannot be loaded leaves the fallback,
 * the next one takes its place again, and an address that failed is tried again.
 */
export const NewAddress: Story = {
  render: () => <Swapping />,
  play: async ({ canvas }) => {
    const shown = () => canvas.getByRole("img", { name: "Folie" });
    await waitFor(() => expect(shown()).toHaveAttribute("data-loaded"));

    await userEvent.click(canvas.getByRole("button", { name: "Defekte Folie" }));
    await waitFor(() => expect(canvas.getByText("Nicht geladen")).toBeVisible());
    await expect(canvas.queryByRole("img", { name: "Folie" })).toBeNull();

    await userEvent.click(canvas.getByRole("button", { name: "Diagramm" }));
    await waitFor(() => expect(shown()).toHaveAttribute("data-loaded"));
    await expect(canvas.queryByText("Nicht geladen")).toBeNull();

    await userEvent.click(canvas.getByRole("button", { name: "Defekte Folie" }));
    await waitFor(() => expect(canvas.getByText("Nicht geladen")).toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: "Titelfolie" }));
    await waitFor(() => expect(shown()).toHaveAttribute("data-loaded"));
  },
};
