import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card, CardContent } from "@/components/card/card";
import type { DescriptionItem } from "@/components/description-list/description-item";

import { DescriptionGrid, DescriptionGridItem } from "./description-grid";

/** The facts of an invoice that is not paid yet, as an app reads them from its record. */
const invoice: readonly DescriptionItem[] = [
  { term: "Rechnungsnummer", details: "R-2026-0112" },
  { term: "Betrag", details: "1.240,00 €" },
  { term: "Fällig am", details: "17. Dezember" },
  // Not paid yet: the fact is left out, label and all.
  { term: "Bezahlt am", details: null },
  { term: "Verwendungszweck", details: "Rechnung R-2026-0112, Kundennummer 40817", wide: true },
];

const meta = {
  title: "Components/DescriptionGrid",
  component: DescriptionGrid,
  parameters: { visual: { viewport: { width: 420, height: 260 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** The facts of a file in a pane: short values two to a row, a long one across the row. */
export const Default: Story = {
  render: () => (
    <Card className="w-80">
      <CardContent>
        <DescriptionGrid>
          <DescriptionGridItem term="Art">PDF-Dokument</DescriptionGridItem>
          <DescriptionGridItem term="Größe" className="tabular-nums">
            1,2 MB
          </DescriptionGridItem>
          <DescriptionGridItem term="Seiten" className="tabular-nums">
            4
          </DescriptionGridItem>
          <DescriptionGridItem term="Geändert">31. März</DescriptionGridItem>
          <DescriptionGridItem term="Im Browser" className="col-span-2">
            Öffnet sich im Browser, statt heruntergeladen zu werden.
          </DescriptionGridItem>
        </DescriptionGrid>
      </CardContent>
    </Card>
  ),
};

/**
 * The facts as data (`items`): a fact without a value is left out, here the date it was paid
 * on, and a `wide` one takes the whole row.
 */
export const FromItems: Story = {
  render: () => (
    <Card className="w-80">
      <CardContent>
        <DescriptionGrid items={invoice} />
      </CardContent>
    </Card>
  ),
};
