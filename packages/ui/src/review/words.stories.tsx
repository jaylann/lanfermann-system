import type { Meta, StoryObj } from "@storybook/react-vite";

import { localeWords, playerControlsWords, WordTable } from "./story-words";

// Interface words that wait for Justin (5 December 2026): each text with what stands today and
// what is proposed, in German and English. Wording is his to decide; nothing here changes the
// locale table. Not part of the library.
const meta = {
  title: "Review/Words (5 Dec)",
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 1290, height: 900 }, grounds: ["paper"] },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** PR #186: the words of `PlayerControls`, today in the hub's replay. */
export const PlayerControlsWords: Story = {
  name: "#186 Player controls",
  render: () => (
    <div className="flex max-w-[78rem] flex-col gap-4">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-fg-muted">kit#186 (PR) · hub#815</p>
        <h2 className="text-xl font-medium text-fg">Die Wörter der Wiedergabeleiste</h2>
        <p className="text-sm text-pretty text-fg-muted">
          Neu im Kit. „Heute“ ist das Replay des Hubs; nur der Name des Schiebers ändert sich.
        </p>
      </header>
      <WordTable
        label="Wörter der Wiedergabeleiste"
        todayLabel="im Hub"
        rows={playerControlsWords}
      />
    </div>
  ),
};

/** hub#954: words of the locale table found while the hub moved onto the kit's provider. */
export const LocaleTable: Story = {
  name: "hub#954 Locale table",
  parameters: { visual: { viewport: { width: 1290, height: 2000 } } },
  render: () => (
    <div className="flex max-w-[78rem] flex-col gap-4">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-fg-muted">hub#954</p>
        <h2 className="text-xl font-medium text-fg">Wörter der Sprachtabelle</h2>
        <p className="text-sm text-pretty text-fg-muted">
          „Heute“ ist gelesen aus der Sprachtabelle des Kits, mit Beispielwerten. Die Fehler der
          Felder wechseln vom Sie zum Du.
        </p>
      </header>
      <WordTable label="Wörter der Sprachtabelle" rows={localeWords} />
    </div>
  ),
};
