import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card } from "@/components/card/card";
import { DescriptionGrid } from "@/components/description-grid/description-grid";
import { Heading } from "@/components/heading/heading";
import { Muted, Text } from "@/components/text/text";

import { LabeledPart } from "./labeled-part";

const meta = {
  title: "Components/LabeledPart",
  component: LabeledPart,
  parameters: { visual: { viewport: { width: 400, height: 460 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

/** The latest invoices of a customer, newest first. */
const invoices = [
  { number: "R-2026-0112", due: "fällig am 17. Dezember", amount: "1.240,00 €" },
  { number: "R-2026-0098", due: "bezahlt am 28. November", amount: "860,00 €" },
  { number: "R-2026-0071", due: "bezahlt am 30. Oktober", amount: "2.115,50 €" },
];

/**
 * A pane with two parts under their labels: the facts of a customer, and the latest of their
 * invoices with how many there are at the end of the label's row. Each is a region named by
 * its label.
 */
export const Default: Story = {
  render: () => (
    <Card className="flex w-80 flex-col gap-6 p-5">
      <Heading level={2} size="sub">
        Schreinerei Mustermann GmbH
      </Heading>
      <LabeledPart title="Angaben">
        <DescriptionGrid
          items={[
            { term: "Kundennummer", details: "40817" },
            { term: "Ort", details: "Rosenheim" },
            { term: "Ansprechpartnerin", details: "Anna Berger", wide: true },
          ]}
        />
      </LabeledPart>
      <LabeledPart title="Rechnungen" count="12">
        <ul className="flex flex-col divide-y divide-hairline">
          {invoices.map((invoice) => (
            <li key={invoice.number} className="flex items-baseline justify-between gap-3 py-2">
              <span className="flex min-w-0 flex-col">
                <Text as="span" size="sm" tone="strong">
                  {invoice.number}
                </Text>
                <Muted>{invoice.due}</Muted>
              </span>
              <Text as="span" size="sm" numeric tone="strong">
                {invoice.amount}
              </Text>
            </li>
          ))}
        </ul>
      </LabeledPart>
    </Card>
  ),
};
