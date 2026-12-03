import type { Meta, StoryObj } from "@storybook/react-vite";

import { Badge } from "@/components/badge/badge";
import { buttonVariants } from "@/components/button/button-variants";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/card/card";
import { CopyButton } from "@/components/copy-button/copy-button";

import type { DescriptionItem } from "./description-item";
import { DescriptionDetails, DescriptionList, DescriptionTerm } from "./description-list";

const meta = {
  title: "Components/DescriptionList",
  component: DescriptionList,
  parameters: { visual: { viewport: { width: 640, height: 340 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** The facts of a quote. */
function Quote({ rule }: { rule?: boolean }) {
  return (
    <DescriptionList rule={rule}>
      <DescriptionTerm>Kunde</DescriptionTerm>
      <DescriptionDetails>Bäckerei Kornprobst, Rosenheim</DescriptionDetails>
      <DescriptionTerm>Angebotsnummer</DescriptionTerm>
      <DescriptionDetails
        action={
          <a href="#angebot" className={buttonVariants({ variant: "quiet", size: "sm" })}>
            Öffnen
          </a>
        }
      >
        A-2026-0418
      </DescriptionDetails>
      <DescriptionTerm>Gültig bis</DescriptionTerm>
      <DescriptionDetails>15. Dezember 2026</DescriptionDetails>
      <DescriptionTerm>Summe</DescriptionTerm>
      <DescriptionDetails>4.860,00 € netto</DescriptionDetails>
      <DescriptionTerm>Stand</DescriptionTerm>
      <DescriptionDetails>
        <Badge tone="info">Versendet</Badge>
      </DescriptionDetails>
    </DescriptionList>
  );
}

/**
 * The label muted in a column of its own, the value beside it, a hairline under each row, the
 * 2px rule above. An action stands at the end of its row.
 */
export const Default: Story = {
  render: () => (
    <div className="w-[560px]">
      <Quote />
    </div>
  ),
};

/** Inside a card the card's edge opens the list: `rule={false}`. */
export const InCard: Story = {
  parameters: { visual: { viewport: { width: 560, height: 420 } } },
  render: () => (
    <Card className="w-[480px]">
      <CardHeader>
        <CardTitle>Angebot</CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        <Quote rule={false} />
      </CardContent>
    </Card>
  ),
};

/** A long value breaks where it must; an address keeps its lines. */
export const LongValues: Story = {
  render: () => (
    <div className="w-[560px]">
      <DescriptionList>
        <DescriptionTerm>Rechnungsadresse</DescriptionTerm>
        <DescriptionDetails>
          Schreinerei Mustermann GmbH
          <br />
          Am Mühlbach 12
          <br />
          83022 Rosenheim
        </DescriptionDetails>
        <DescriptionTerm>IBAN</DescriptionTerm>
        <DescriptionDetails className="font-mono text-sm">
          DE89 3704 0044 0532 0130 00
        </DescriptionDetails>
        <DescriptionTerm>Hinweis für die Buchhaltung</DescriptionTerm>
        <DescriptionDetails>
          Bitte auf jeder Rechnung die Bestellnummer des Kunden angeben, sonst wird sie nicht
          zugeordnet.
        </DescriptionDetails>
      </DescriptionList>
    </div>
  ),
};

/** On a phone the value goes under its label. */
export const Phone: Story = {
  parameters: { layout: "padded", visual: { viewport: { width: 390, height: 520 } } },
  render: () => <Quote />,
};

/** The facts of an invoice that is not paid yet, as an app reads them from its record. */
const invoice: readonly DescriptionItem[] = [
  {
    term: "Rechnungsnummer",
    details: "R-2026-0112",
    action: <CopyButton text="R-2026-0112" size="sm" copyLabel="Rechnungsnummer kopieren" />,
  },
  { term: "Kunde", details: "Schreinerei Mustermann GmbH" },
  { term: "Rechnungsdatum", details: "3. Dezember 2026" },
  { term: "Fällig am", details: "17. Dezember 2026" },
  // Not paid yet: the fact is left out, label and all.
  { term: "Bezahlt am", details: null },
  { term: "Betrag", details: "1.240,00 € brutto" },
];

/**
 * The facts as data (`items`): a fact without a value is left out, here the date it was paid
 * on, and an action stands at the end of its row.
 */
export const FromItems: Story = {
  parameters: { visual: { viewport: { width: 640, height: 300 } } },
  render: () => (
    <div className="w-[560px]">
      <DescriptionList items={invoice} />
    </div>
  ),
};
