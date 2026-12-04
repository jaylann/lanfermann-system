import type { Meta, StoryObj } from "@storybook/react-vite";

import type { SearchDockLook } from "@/components/search-dock/search-dock";
import { QuoteList } from "@/components/search-dock/search-dock-sample";

/**
 * The looks of the `SearchDock` still to be picked, each beside its other candidate at real
 * size. Every frame is a live list. The keys F and `/` are off here (two docks would answer at
 * once); the round key opens a closed one.
 */
const meta = {
  title: "Lab/SearchDock picks",
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 900, height: 800 }, clip: "viewport" },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const candidates = [
  { name: "Mitte", note: "Wo die Leiste aufsteigt", look: {} },
  { name: "Ecke", note: "Rechts unten", look: { key: "corner" } },
] satisfies { name: string; note: string; look: SearchDockLook }[];

/** On a phone, where the round key stands: in the middle of the foot, or at its right. */
export const PhoneKey: Story = {
  render: () => (
    <div className="flex gap-6 bg-ground p-6">
      {candidates.map((candidate) => (
        <figure key={candidate.name} className="flex w-[390px] flex-col gap-2">
          <figcaption className="flex items-baseline gap-2 px-1">
            <span className="font-medium text-fg">{candidate.name}</span>
            <span className="text-sm text-fg-muted">{candidate.note}</span>
          </figcaption>
          <QuoteList
            look={candidate.look}
            aria-label={`Angebote suchen: ${candidate.name}`}
            shortcut={false}
            trigger="always"
            className="h-[700px] rounded-xl border border-hairline p-3"
          />
        </figure>
      ))}
    </div>
  ),
};
