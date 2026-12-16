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

import { IconTile, IconTileImage } from "./icon-tile";
import { STORY_PROVIDERS, STORY_TILE_PROVIDERS, StoryLogo, StoryTileLogo } from "./story-marks";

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

/** The three sizes: 40px, 36px, and 22px for the rows of a menu, a select or a list. */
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
        <Icon icon={GithubIcon} size={12} />
      </IconTile>
    </div>
  ),
};

const SYMBOL = { md: 20, sm: 18, xs: 12 } as const;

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

/** A row of a list: a 22px tile, the name, and a quieter line. */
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
 * Logos and symbols in one list, each on the same 22px raised tile: another company's logo in
 * its own colours inside an `IconTileImage`, which gives it the room of the tile's symbol, and
 * the product's own parts in the accent tone. One outer size, one optical size.
 */
export const Logos: Story = {
  parameters: { visual: { viewport: { width: 420, height: 480 } } },
  render: () => (
    <ul className="flex w-full max-w-sm flex-col">
      {OWN_PARTS.map((part) => (
        <ServiceRow
          key={part.name}
          name={part.name}
          line={part.line}
          tile={
            <IconTile size="xs" variant="raised" tone="accent">
              <Icon icon={part.icon} size={12} />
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
      {STORY_TILE_PROVIDERS.map((provider) => (
        <ServiceRow
          key={provider.id}
          name={provider.name}
          line={provider.line}
          tile={
            <IconTile size="xs" variant="raised">
              <IconTileImage fill>
                <StoryTileLogo provider={provider.id} />
              </IconTileImage>
            </IconTile>
          }
        />
      ))}
    </ul>
  ),
};

/**
 * Flat beside raised, at two sizes: raised where the plate stands among raised parts, with a
 * clear bevel (a lit top edge, a darker foot). A logo that is a square of its own fills a
 * raised tile (`IconTileImage fill`), and the same cut lies over it.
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
      <span>Erhaben, Bild</span>
      <IconTile variant="raised">
        <IconTileImage fill>
          <StoryTileLogo provider="wolkenlager" />
        </IconTileImage>
      </IconTile>
      <IconTile variant="raised" size="sm">
        <IconTileImage fill>
          <StoryTileLogo provider="datenkiste" />
        </IconTileImage>
      </IconTile>
    </div>
  ),
};

/**
 * A picture as the whole face of a raised tile, at every size: the cut of a raised tile (its
 * light, shade and gloss) lies over the picture, in the tile's tone, or in the key's tone given
 * on the tile (`depth-tone-key`), as the hub's integration tiles wore it. For review from the
 * pictures (hub#1411).
 */
export const Pictures: Story = {
  parameters: { visual: { viewport: { width: 420, height: 260 } } },
  render: () => (
    <div className="grid w-fit grid-cols-[auto_auto_auto_auto] items-center gap-x-6 gap-y-4 text-sm text-fg-muted">
      {(
        [
          ["Kachel", undefined],
          ["Taste", "depth-tone-key"],
        ] as const
      ).map(([name, tone]) =>
        STORY_TILE_PROVIDERS.map((provider) => (
          <div key={`${name}-${provider.id}`} className="contents">
            <span>
              {name}, {provider.name}
            </span>
            {(["md", "sm", "xs"] as const).map((size) => (
              <IconTile key={size} variant="raised" size={size} className={tone}>
                <IconTileImage fill>
                  <StoryTileLogo provider={provider.id} />
                </IconTileImage>
              </IconTile>
            ))}
          </div>
        )),
      )}
    </div>
  ),
};
