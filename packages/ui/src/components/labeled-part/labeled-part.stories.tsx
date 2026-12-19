import { Add01Icon, Download04Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { BarList } from "@/components/bar-list/bar-list";
import { Button } from "@/components/button/button";
import { Card } from "@/components/card/card";
import { CopyButton } from "@/components/copy-button/copy-button";
import { DescriptionGrid } from "@/components/description-grid/description-grid";
import { Heading } from "@/components/heading/heading";
import { Icon } from "@/components/icon/icon";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/menu/menu";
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

/** The invoices as a list, the part's content in the stories that show them. */
function InvoiceList() {
  return (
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
  );
}

/** The two files a transcript downloads as, small keys side by side. */
function DownloadKeys() {
  return (
    <>
      <Button variant="secondary" size="sm">
        <Icon icon={Download04Icon} size={14} />
        TXT
      </Button>
      <Button variant="secondary" size="sm">
        <Icon icon={Download04Icon} size={14} />
        SRT
      </Button>
    </>
  );
}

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
        <InvoiceList />
      </LabeledPart>
    </Card>
  ),
};

/**
 * One small key at the end of the label's row: it stands on the label's line, its middle the
 * line's middle, and the address under the label starts where it would without the key.
 */
export const WithAction: Story = {
  parameters: { visual: { viewport: { width: 400, height: 220 } } },
  render: () => (
    <Card className="flex w-80 flex-col gap-6 p-5">
      <Heading level={2} size="sub">
        Begrüßung der Warteschleife
      </Heading>
      <LabeledPart
        title="Öffentliche Adresse"
        actions={
          <CopyButton
            text="https://cdn.lanfermann.dev/audio/begruessung.mp3"
            copyLabel="Adresse kopieren"
            size="sm"
          />
        }
      >
        <Text size="sm" className="break-all">
          https://cdn.lanfermann.dev/audio/begruessung.mp3
        </Text>
      </LabeledPart>
    </Card>
  ),
};

/**
 * A count and a key: the count stands beside the label, as many as the part holds, and the key
 * at the row's end.
 */
export const CountAndActions: Story = {
  parameters: { visual: { viewport: { width: 400, height: 320 } } },
  render: () => (
    <Card className="flex w-80 flex-col gap-6 p-5">
      <Heading level={2} size="sub">
        Schreinerei Mustermann GmbH
      </Heading>
      <LabeledPart
        title="Rechnungen"
        count="12"
        actions={
          <Button variant="quiet" size="sm">
            <Icon icon={Add01Icon} size={14} />
            Neue Rechnung
          </Button>
        }
      >
        <InvoiceList />
      </LabeledPart>
    </Card>
  ),
};

/** The most visited pages of a site, with what to make of them: a key, and a menu for the rest. */
const pages = [
  { name: "/", value: 4210 },
  { name: "/preise", value: 1874 },
  { name: "/blog/fase", value: 932 },
  { name: "/kontakt", value: 415 },
];

/**
 * Two controls, a key and a menu's trigger, side by side at the row's end. They stand 8px apart;
 * on a touch screen each face keeps its own press.
 */
export const TwoActions: Story = {
  parameters: { visual: { viewport: { width: 480, height: 300 } } },
  render: () => (
    <Card className="flex w-100 flex-col gap-6 p-5">
      <Heading level={2} size="sub">
        lanfermann.dev
      </Heading>
      <LabeledPart
        title="Meistbesuchte Seiten"
        actions={
          <>
            <Button variant="quiet" size="sm">
              <Icon icon={Download04Icon} size={14} />
              Als CSV laden
            </Button>
            <Menu>
              <MenuTrigger
                render={
                  <Button
                    variant="quiet"
                    size="sm"
                    iconOnly
                    aria-label="Mehr zu den meistbesuchten Seiten"
                  >
                    <Icon icon={MoreHorizontalIcon} size={16} />
                  </Button>
                }
              />
              <MenuContent align="end">
                <MenuItem>Als Bericht speichern</MenuItem>
                <MenuItem>Auf die Startseite heften</MenuItem>
              </MenuContent>
            </Menu>
          </>
        }
      >
        <BarList data={pages} aria-label="Besuche je Seite" />
      </LabeledPart>
    </Card>
  ),
};

/**
 * A narrow part: where the label and its keys fit side by side they stay so (the address and
 * its key); where they do not, the keys go under the label, still at the row's end (the
 * transcript's two files).
 */
export const Narrow: Story = {
  parameters: { visual: { viewport: { width: 300, height: 340 } } },
  render: () => (
    <Card className="flex w-60 flex-col gap-6 p-5">
      <Heading level={2} size="sub">
        Rückruf Frau Berger
      </Heading>
      <LabeledPart
        title="Adresse"
        actions={
          <CopyButton
            text="https://cdn.lanfermann.dev/audio/rueckruf.mp3"
            copyLabel="Adresse kopieren"
            size="sm"
          />
        }
      >
        <Text size="sm" className="break-all">
          https://cdn.lanfermann.dev/audio/rueckruf.mp3
        </Text>
      </LabeledPart>
      <LabeledPart title="Transkript" actions={<DownloadKeys />}>
        <Text size="sm">
          Guten Tag, hier ist Anna Berger. Ich bitte um Rückruf wegen der Lieferung am Freitag.
        </Text>
      </LabeledPart>
    </Card>
  ),
};

/**
 * A label longer than its row in a part 24rem wide or more: it wraps its words beside the key,
 * which keeps the end of its first line. (A label is a word or two; this is what a longer one
 * does.)
 */
export const LongLabel: Story = {
  parameters: { visual: { viewport: { width: 520, height: 260 } } },
  render: () => (
    <Card className="flex w-md flex-col gap-6 p-5">
      <Heading level={2} size="sub">
        Suche bei Google
      </Heading>
      <LabeledPart
        title="Suchbegriffe, die in dieser Woche die meisten neuen Klicks gebracht haben"
        actions={
          <Button variant="secondary" size="sm">
            <Icon icon={Download04Icon} size={14} />
            Als CSV laden
          </Button>
        }
      >
        <BarList
          data={[
            { name: "schreinerei rosenheim", value: 312 },
            { name: "küche nach maß", value: 188 },
            { name: "einbauschrank dachschräge", value: 96 },
          ]}
          aria-label="Neue Klicks je Suchbegriff"
        />
      </LabeledPart>
    </Card>
  ),
};
