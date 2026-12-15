import {
  AudioWave01Icon,
  CloudIcon,
  CloudServerIcon,
  CreditCardIcon,
  GithubIcon,
  Image01Icon,
  Mail01Icon,
  WorkflowSquare03Icon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";

import { Badge } from "@/components/badge/badge";
import { Icon } from "@/components/icon/icon";
import { cn } from "@/lib/cn";

import { IconTile, IconTileImage } from "./icon-tile";
import { STORY_PROVIDERS, StoryLogo } from "./story-marks";

const meta = {
  title: "Components/IconTile",
  component: IconTile,
  parameters: { layout: "padded", visual: { viewport: { width: 520, height: 320 } } },
} satisfies Meta<typeof IconTile>;

export default meta;
type Story = StoryObj;

const INTEGRATIONS = [
  { name: "GitHub", line: "Repositories und Deployments", icon: GithubIcon, set: true },
  { name: "Zahlungsdienst", line: "Rechnungen und Abbuchungen", icon: CreditCardIcon, set: true },
  { name: "E-Mail-Versand", line: "Angebote und Erinnerungen", icon: Mail01Icon, set: false },
  { name: "Dateiablage", line: "Bilder und Dokumente", icon: CloudIcon, set: false },
];

/** The symbol of an integration in a list: one plate per row, the name and a line beside it. */
export const Default: Story = {
  render: () => (
    <ul className="flex w-full max-w-md flex-col">
      {INTEGRATIONS.map((entry) => (
        <li
          key={entry.name}
          className="flex items-center gap-3 border-b border-hairline py-3 last:border-b-0"
        >
          <IconTile>
            <Icon icon={entry.icon} size={20} />
          </IconTile>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-control font-medium text-fg">{entry.name}</span>
            <span className="text-sm text-fg-muted">{entry.line}</span>
          </span>
          <Badge tone={entry.set ? "success" : "neutral"}>
            {entry.set ? "Verbunden" : "Nicht verbunden"}
          </Badge>
        </li>
      ))}
    </ul>
  ),
};

/** The three sizes: 40px, 36px, and 24px for the rows of a menu, a select or a list. */
export const Sizes: Story = {
  parameters: { visual: { viewport: { width: 520, height: 140 } } },
  render: () => (
    <div className="flex items-center gap-4">
      <IconTile>
        <Icon icon={GithubIcon} size={20} />
      </IconTile>
      <IconTile size="sm">
        <Icon icon={GithubIcon} size={18} />
      </IconTile>
      <IconTile size="xs">
        <Icon icon={GithubIcon} size={14} />
      </IconTile>
    </div>
  ),
};

const SYMBOL = { md: 20, sm: 18, xs: 14 } as const;

/**
 * The accent tone beside the muted one, on both faces and at every size: the product's own
 * parts take the wash and the accent symbol, and the face keeps its edge.
 */
export const Tones: Story = {
  parameters: { visual: { viewport: { width: 420, height: 280 } } },
  render: () => (
    <div className="grid w-fit grid-cols-[auto_auto_auto_auto] items-center gap-x-6 gap-y-4 text-sm text-fg-muted">
      {(["flat", "raised"] as const).map((variant) =>
        (["muted", "accent"] as const).map((tone) => (
          <div key={`${variant}-${tone}`} className="contents">
            <span>
              {variant === "flat" ? "Flach" : "Erhaben"}, {tone === "muted" ? "grau" : "Akzent"}
            </span>
            {(["md", "sm", "xs"] as const).map((size) => (
              <IconTile key={size} variant={variant} tone={tone} size={size}>
                <Icon icon={Image01Icon} size={SYMBOL[size]} />
              </IconTile>
            ))}
          </div>
        )),
      )}
    </div>
  ),
};

const OWN_PARTS = [
  { name: "Bilder", line: "Erzeugte Bilder", icon: Image01Icon },
  { name: "Abläufe", line: "Geplante Läufe", icon: WorkflowSquare03Icon },
  { name: "Audio", line: "Vertonte Texte", icon: AudioWave01Icon },
  { name: "Dateiablage", line: "Ausgelieferte Dateien", icon: CloudServerIcon },
];

/** A row of a list: a 24px tile, the name, and a quieter line. */
function ServiceRow({ tile, name, line }: { tile: ReactNode; name: string; line: string }) {
  return (
    <li className="flex items-center gap-2.5 border-b border-hairline py-2 last:border-b-0">
      {tile}
      <span className="text-control text-fg">{name}</span>
      <span className="ml-auto text-sm text-fg-muted">{line}</span>
    </li>
  );
}

/**
 * Logos and symbols in one list, each on the same 24px raised tile: another company's logo in
 * its own colours inside an `IconTileImage`, which gives it the room of the tile's symbol, and
 * the product's own parts in the accent tone. One outer size, one optical size.
 */
export const Logos: Story = {
  parameters: { visual: { viewport: { width: 420, height: 400 } } },
  render: () => (
    <ul className="flex w-full max-w-sm flex-col">
      {OWN_PARTS.map((part) => (
        <ServiceRow
          key={part.name}
          name={part.name}
          line={part.line}
          tile={
            <IconTile size="xs" variant="raised" tone="accent">
              <Icon icon={part.icon} size={14} />
            </IconTile>
          }
        />
      ))}
      {STORY_PROVIDERS.map((provider) => (
        <ServiceRow
          key={provider.id}
          name={provider.name}
          line={provider.line}
          tile={
            <IconTile size="xs" variant="raised">
              <IconTileImage>
                <StoryLogo provider={provider.id} />
              </IconTileImage>
            </IconTile>
          }
        />
      ))}
    </ul>
  ),
};

/** The narrow no-break space before a unit, written as an escape so no editor loses it. */
const NNBSP = String.fromCodePoint(0x202f);

/** One candidate of the board below: a symbol tile and a logo tile, as a row would pair them. */
function Candidate({
  label,
  shape,
  wash,
}: {
  label: string;
  /** The candidate's side or radius, for both tiles. */
  shape?: string;
  /** The candidate's accent ground, for the symbol's tile alone. */
  wash?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <IconTile size="xs" variant="raised" tone="accent" className={cn(shape, wash)}>
        <Icon icon={Image01Icon} size={14} />
      </IconTile>
      <IconTile size="xs" variant="raised" className={shape}>
        <IconTileImage>
          <StoryLogo provider="lumen" />
        </IconTileImage>
      </IconTile>
      <span className="text-control text-fg">{label}</span>
    </div>
  );
}

/**
 * The open picks of the small tile, side by side at real size (DESIGN.md, Decisions, "Small
 * icon tile"): its side, its radius, and how strong the accent wash is. The first of each
 * column is what `size="xs"` and `tone="accent"` draw now. Gone once they are decided.
 */
export const Picks: Story = {
  parameters: { visual: { viewport: { width: 760, height: 260 } } },
  render: () => (
    <div className="grid w-fit grid-cols-3 gap-x-10 text-sm text-fg-muted">
      <div className="flex flex-col gap-3">
        <span>Größe</span>
        <Candidate label={`24${NNBSP}px`} />
        <Candidate label={`22${NNBSP}px`} shape="size-5.5" />
        <Candidate label={`26${NNBSP}px`} shape="size-6.5" />
        <Candidate label={`28${NNBSP}px`} shape="size-7" />
      </div>
      <div className="flex flex-col gap-3">
        <span>Radius</span>
        <Candidate label={`6${NNBSP}px`} />
        <Candidate label={`5${NNBSP}px`} shape="rounded-xs" />
        <Candidate label={`8${NNBSP}px`} shape="rounded-md" />
        <Candidate label="Rund" shape="rounded-full" />
      </div>
      <div className="flex flex-col gap-3">
        <span>Akzentgrund</span>
        <Candidate label="Tint" />
        <Candidate
          label={`Akzent 8${NNBSP}%`}
          wash="bg-[color-mix(in_srgb,var(--lf-accent)_8%,var(--lf-raised))]"
        />
        <Candidate
          label={`Akzent 14${NNBSP}%`}
          wash="bg-[color-mix(in_srgb,var(--lf-accent)_14%,var(--lf-raised))]"
        />
        <Candidate
          label={`Akzent 20${NNBSP}%`}
          wash="bg-[color-mix(in_srgb,var(--lf-accent)_20%,var(--lf-raised))]"
        />
      </div>
    </div>
  ),
};

/**
 * Flat beside raised, at both sizes: raised where the plate stands among raised parts. The third
 * row is the plug's face, the open pick beside `depth-raised`.
 */
export const Variants: Story = {
  parameters: { visual: { viewport: { width: 320, height: 200 } } },
  render: () => (
    <div className="grid w-fit grid-cols-[auto_auto_auto] items-center gap-x-6 gap-y-4 text-sm text-fg-muted">
      {(["flat", "raised"] as const).map((variant) => (
        <div key={variant} className="contents">
          <span>{variant === "flat" ? "Flach" : "Erhaben"}</span>
          <IconTile variant={variant}>
            <Icon icon={GithubIcon} size={20} />
          </IconTile>
          <IconTile variant={variant} size="sm">
            <Icon icon={Mail01Icon} size={18} />
          </IconTile>
        </div>
      ))}
      {/* The open pick (DESIGN.md, Decisions, "Raised icon tile"): the plug's face, a raised
          part that stays put, without the ambient shadow. Gone once it is decided. */}
      <span>Zur Wahl: Plug</span>
      <IconTile variant="raised" className="depth-plug">
        <Icon icon={GithubIcon} size={20} />
      </IconTile>
      <IconTile variant="raised" size="sm" className="depth-plug">
        <Icon icon={Mail01Icon} size={18} />
      </IconTile>
    </div>
  ),
};
