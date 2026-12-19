import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card } from "@/components/card/card";

import { type DiffLine, DiffView, type FileDiff } from "./diff-view";

const equal = (oldLine: number, newLine: number, text: string): DiffLine => ({
  kind: "equal",
  text,
  oldLine,
  newLine,
});

/** A slide whose figure and source changed, with eleven lines folded between the two places. */
const zahlen: FileDiff = {
  path: "folien/03-umsatz.tsx",
  status: "changed",
  added: 3,
  removed: 2,
  hunks: [
    {
      oldStart: 4,
      oldLines: 7,
      newStart: 4,
      newLines: 7,
      lines: [
        equal(4, 4, "export function Umsatz() {"),
        equal(5, 5, "  return ("),
        equal(6, 6, '    <Folie titel="Umsatz im dritten Quartal">'),
        { kind: "remove", text: '      <Zahl wert="1,2 Mio. €" />', oldLine: 7 },
        { kind: "add", text: '      <Zahl wert="1,4 Mio. €" />', newLine: 7 },
        equal(8, 8, ""),
        equal(9, 9, "      <Text>"),
        equal(10, 10, "        Mehr als im Vorjahr, vor allem durch die neuen Filialen in Köln."),
      ],
    },
    {
      oldStart: 22,
      oldLines: 5,
      newStart: 22,
      newLines: 6,
      lines: [
        equal(22, 22, "      </Text>"),
        {
          kind: "remove",
          text: '      <Quelle text="Buchhaltung, Stand 30. September" />',
          oldLine: 23,
        },
        {
          kind: "add",
          text: '      <Quelle text="Buchhaltung, Stand 31. Oktober" />',
          newLine: 23,
        },
        { kind: "add", text: '      <Fussnote text="Vorläufige Zahlen" />', newLine: 24 },
        equal(24, 25, "    </Folie>"),
        equal(25, 26, "  );"),
        equal(26, 27, "}"),
      ],
    },
  ],
};

const neu: FileDiff = {
  path: "folien/04-ausblick.tsx",
  status: "added",
  added: 5,
  removed: 0,
  hunks: [
    {
      oldStart: 0,
      oldLines: 0,
      newStart: 1,
      newLines: 5,
      lines: [
        { kind: "add", text: "export function Ausblick() {", newLine: 1 },
        { kind: "add", text: "  return (", newLine: 2 },
        { kind: "add", text: '    <Folie titel="Was 2027 kommt" />', newLine: 3 },
        { kind: "add", text: "  );", newLine: 4 },
        { kind: "add", text: "}", newLine: 5 },
      ],
    },
  ],
};

const entfernt: FileDiff = {
  path: "folien/99-entwurf.md",
  status: "removed",
  added: 0,
  removed: 2,
  hunks: [
    {
      oldStart: 1,
      oldLines: 2,
      newStart: 0,
      newLines: 0,
      lines: [
        { kind: "remove", text: "# Entwurf", oldLine: 1 },
        { kind: "remove", text: "Hier fehlen noch die Zahlen aus dem Vertrieb.", oldLine: 2 },
      ],
    },
  ],
};

const zeilenumbruch: FileDiff = {
  path: "praesentation.json",
  status: "changed",
  added: 0,
  removed: 0,
  hunks: [],
};

const leer: FileDiff = { path: "notizen.md", status: "added", added: 0, removed: 0, hunks: [] };

const langeZeile: FileDiff = {
  path: "folien/05-kontakt.tsx",
  status: "changed",
  added: 1,
  removed: 1,
  hunks: [
    {
      oldStart: 3,
      oldLines: 3,
      newStart: 3,
      newLines: 3,
      lines: [
        equal(3, 3, '    <Folie titel="Kontakt">'),
        {
          kind: "remove",
          text: "      <Text>Fragen zu den Zahlen beantwortet das Team der Buchhaltung unter buchhaltung@beispiel.de.</Text>",
          oldLine: 4,
        },
        {
          kind: "add",
          text: "      <Text>Fragen zu den Zahlen beantwortet das Team der Buchhaltung unter buchhaltung@beispiel.de, Fragen zu den neuen Filialen das Team in Köln unter koeln@beispiel.de oder telefonisch montags bis freitags von 9 bis 17 Uhr.</Text>",
          newLine: 4,
        },
        equal(5, 5, "    </Folie>"),
      ],
    },
  ],
};

/** A long table changed far down: its line numbers take four digits. */
const filialen: FileDiff = {
  path: "daten/filialen.csv",
  status: "changed",
  added: 1,
  removed: 1,
  hunks: [
    {
      oldStart: 1201,
      oldLines: 5,
      newStart: 1201,
      newLines: 5,
      lines: [
        equal(1201, 1201, "Köln-Ehrenfeld;Venloer Straße 412;2024"),
        equal(1202, 1202, "Köln-Nippes;Neusser Straße 230;2025"),
        { kind: "remove", text: "Köln-Sülz;Berrenrather Straße 180;2026", oldLine: 1203 },
        { kind: "add", text: "Köln-Sülz;Berrenrather Straße 182;2026", newLine: 1203 },
        equal(1204, 1204, "Leverkusen;Wiesdorfer Platz 1;2026"),
        equal(1205, 1205, "Bonn;Poststraße 4;2026"),
      ],
    },
  ],
};

const meta = {
  title: "Components/DiffView",
  component: DiffView,
  parameters: { visual: { viewport: { width: 900, height: 1240 } } },
  args: { files: [zahlen, neu, entfernt, zeilenumbruch, leer, langeZeile, filialen] },
  render: (args) => (
    <Card className="max-w-[56rem] overflow-hidden">
      <DiffView {...args} />
    </Card>
  ),
} satisfies Meta<typeof DiffView>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A new version of a deck against the one before: a slide changed in two places with the lines
 * between folded, a slide added, a draft removed, a file whose only change is its final line
 * break, an empty file, a line too long for the width that breaks, and a long table changed
 * far down, whose line numbers take four digits.
 */
export const Changes: Story = {};

/** On a phone the long line breaks inside its column and four-digit numbers keep theirs. */
export const Narrow: Story = {
  parameters: { visual: { viewport: { width: 390, height: 560 } } },
  args: { files: [langeZeile, filialen] },
};
