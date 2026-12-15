import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";

import { Avatar } from "@/components/avatar/avatar";
import type { GroundName } from "@/components/ground/ground";
import { Logomark } from "@/components/logo/logomark";
import { Wordmark } from "@/components/logo/wordmark";
import { Text } from "@/components/text/text";

import { AppFramePreview } from "./app-frame-preview";

const meta = {
  title: "Components/AppFramePreview",
  component: AppFramePreview,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 400, height: 260 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** A preview with the words under it, as a choice or a brand card would set it. */
function Captioned({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {children}
      <Text size="sm" tone="muted">
        {caption}
      </Text>
    </div>
  );
}

/** The sidebar open, on Paper, in the page's mode: the toolbar's mode changes it. */
export const Default: Story = {
  render: () => <AppFramePreview className="w-80" />,
};

/** The sidebar collapsed to its rail: the symbols stay where they stood, the names are gone. */
export const Rail: Story = {
  render: () => <AppFramePreview sidebar="rail" className="w-80" />,
};

/** The four grounds and what each says, in the names an appearance setting would show. */
const GROUNDS: { ground: GroundName; name: string }[] = [
  { ground: "paper", name: "Papier" },
  { ground: "tint", name: "Tönung" },
  { ground: "ink", name: "Tinte" },
  { ground: "indigo", name: "Indigo" },
];

/**
 * Every ground in light and dark side by side, as an appearance setting shows a choice that
 * follows the system. Each preview fixes its mode, so the page's mode changes only the space
 * between them; on a dark page the light ones are light scopes, which only that capture shows.
 * Each is named (`label`) as one would be that stands alone.
 */
export const Grounds: Story = {
  parameters: {
    visual: { viewport: { width: 840, height: 360 } },
  },
  render: () => (
    <div className="grid grid-cols-2 gap-x-8 gap-y-6">
      {GROUNDS.map(({ ground, name }) => (
        <Captioned key={ground} caption={name}>
          <div className="grid w-[22.5rem] grid-cols-2 gap-2">
            <AppFramePreview ground={ground} mode="light" label={`Die App auf ${name}, hell`} />
            <AppFramePreview ground={ground} mode="dark" label={`Die App auf ${name}, dunkel`} />
          </div>
        </Captioned>
      ))}
    </div>
  ),
};

/**
 * What the sidebar stands on, side by side: the page's ground behind a hairline (the default, as
 * the kit's `Sidebar` stands) and a quieter surface of its own (`sidebarSurface="quiet"`), open
 * and on the rail.
 */
export const SidebarSurfaces: Story = {
  parameters: {
    visual: { viewport: { width: 720, height: 540 } },
  },
  render: () => (
    <div className="grid gap-6 sm:grid-cols-[repeat(2,20rem)]">
      <Captioned caption="Auf dem Grund der Seite">
        <AppFramePreview />
      </Captioned>
      <Captioned caption="Auf eigener, ruhiger Fläche">
        <AppFramePreview sidebarSurface="quiet" />
      </Captioned>
      <Captioned caption="Auf dem Grund der Seite, eingeklappt">
        <AppFramePreview sidebar="rail" />
      </Captioned>
      <Captioned caption="Auf eigener, ruhiger Fläche, eingeklappt">
        <AppFramePreview sidebar="rail" sidebarSurface="quiet" />
      </Captioned>
    </div>
  ),
};

/**
 * The quieter sidebar on every ground in light and dark, as an appearance setting would show it.
 */
export const QuietSidebarGrounds: Story = {
  parameters: {
    visual: { viewport: { width: 840, height: 360 } },
  },
  render: () => (
    <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
      {GROUNDS.map(({ ground, name }) => (
        <Captioned key={ground} caption={name}>
          <div className="grid w-full max-w-[22.5rem] grid-cols-2 gap-2">
            <AppFramePreview
              ground={ground}
              mode="light"
              sidebarSurface="quiet"
              label={`Die App auf ${name}, hell, die Seitenleiste abgesetzt`}
            />
            <AppFramePreview
              ground={ground}
              mode="dark"
              sidebarSurface="quiet"
              label={`Die App auf ${name}, dunkel, die Seitenleiste abgesetzt`}
            />
          </div>
        </Captioned>
      ))}
    </div>
  ),
};

/**
 * The brand in the header, drawn at the size the real sidebar gives it and shrunk with the
 * rest: Lanfermann's `Wordmark` and `Logomark`, and a project's icon with its name beside it.
 */
export const WithBrand: Story = {
  parameters: {
    visual: { viewport: { width: 720, height: 540 } },
  },
  render: () => (
    <div className="grid grid-cols-[repeat(2,20rem)] gap-6">
      <Captioned caption="Lanfermann, offen">
        <AppFramePreview brand={<Wordmark variant="short" size={20} aria-hidden />} />
      </Captioned>
      <Captioned caption="Lanfermann, eingeklappt">
        <AppFramePreview sidebar="rail" mark={<Logomark size={20} aria-hidden />} />
      </Captioned>
      <Captioned caption="Bäckerei Kornprobst, offen">
        <AppFramePreview
          brand={
            <>
              <Avatar name="Bäckerei Kornprobst" shape="square" size="sm" />
              <span className="min-w-0 truncate">Bäckerei Kornprobst</span>
            </>
          }
        />
      </Captioned>
      <Captioned caption="Bäckerei Kornprobst, eingeklappt">
        <AppFramePreview
          sidebar="rail"
          mark={<Avatar name="Bäckerei Kornprobst" shape="square" size="sm" />}
        />
      </Captioned>
    </div>
  ),
};
