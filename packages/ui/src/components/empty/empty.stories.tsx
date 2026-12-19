import {
  Analytics01Icon,
  Invoice01Icon,
  Mail01Icon,
  NoteEditIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@/components/button/button";
import { Card } from "@/components/card/card";
import { Icon } from "@/components/icon/icon";

import { Empty, EmptyActions, EmptyCard, EmptyMedia, EmptyText, EmptyTitle } from "./empty";

const meta = {
  title: "Components/Empty",
  component: Empty,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 560, height: 360 } },
  },
} satisfies Meta<typeof Empty>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A page with nothing in it yet: the fact, what will appear, and the first step. */
export const Default: Story = {
  render: (args) => (
    <Empty {...args}>
      <EmptyMedia>
        <Icon icon={NoteEditIcon} size={20} />
      </EmptyMedia>
      <EmptyTitle>Sie haben noch kein Angebot geschrieben.</EmptyTitle>
      <EmptyText>Sobald Sie ein Angebot geschrieben haben, erscheint es in dieser Liste.</EmptyText>
      <EmptyActions>
        <Button variant="primary">Erstes Angebot schreiben</Button>
      </EmptyActions>
    </Empty>
  ),
};

/**
 * `size="inline"`, inside a card. A search that found nothing: one sentence that names what
 * was looked for, and no button.
 */
export const Inline: Story = {
  parameters: { visual: { viewport: { width: 560, height: 240 } } },
  render: (args) => (
    <Card className="mx-auto max-w-md">
      <Empty {...args} size="inline">
        <EmptyMedia>
          <Icon icon={Search01Icon} size={18} />
        </EmptyMedia>
        <EmptyTitle level={3}>Zu dieser Suche wurde kein Angebot gefunden.</EmptyTitle>
      </Empty>
    </Card>
  ),
};

/** `EmptyMedia variant="bare"`: the symbol alone, where its tile would be one box too many. */
export const Bare: Story = {
  render: (args) => (
    <Empty {...args}>
      <EmptyMedia variant="bare">
        <Icon icon={NoteEditIcon} size={24} />
      </EmptyMedia>
      <EmptyTitle>Sie haben noch kein Angebot geschrieben.</EmptyTitle>
      <EmptyText>Sobald Sie ein Angebot geschrieben haben, erscheint es in dieser Liste.</EmptyText>
      <EmptyActions>
        <Button variant="primary">Erstes Angebot schreiben</Button>
      </EmptyActions>
    </Empty>
  ),
};

/**
 * `EmptyMedia variant="faint"`: the page's empty state stands open, with no card, under a large
 * faint symbol, as a watermark card draws its own, and the first step right under the text.
 */
export const Faint: Story = {
  render: (args) => (
    <Empty {...args}>
      <EmptyMedia variant="faint">
        <Icon icon={Mail01Icon} />
      </EmptyMedia>
      <EmptyTitle>Sie haben noch keine Adresse angelegt.</EmptyTitle>
      <EmptyText>
        Sobald Sie eine Adresse angelegt haben, erscheinen hier Ihre Nachrichten.
      </EmptyText>
      <EmptyActions>
        <Button variant="primary">Erste Adresse anlegen</Button>
      </EmptyActions>
    </Empty>
  ),
};

/** The faint empty state on a phone: the lines wrap under the symbol, the key stays whole. */
export const FaintNarrow: Story = {
  ...Faint,
  parameters: { visual: { viewport: { width: 390, height: 420 } } },
};

/**
 * `EmptyCard`: a report with nothing in its range, on a card of its own in place of its figures.
 * The block's own symbol, the fact as a level 3 title under the section's heading, no button.
 */
export const CardReport: Story = {
  parameters: { visual: { viewport: { width: 560, height: 280 } } },
  render: () => (
    <EmptyCard className="mx-auto max-w-md">
      <EmptyMedia>
        <Icon icon={Analytics01Icon} size={18} />
      </EmptyMedia>
      <EmptyTitle level={3}>Im gewählten Zeitraum gab es keine Besuche.</EmptyTitle>
      <EmptyText>
        Sobald Ihre Seite besucht wird, erscheinen die Besuche in diesem Bericht.
      </EmptyText>
    </EmptyCard>
  ),
};

/**
 * `EmptyCard` with the first step as its action, and a quieter second way beside it: with
 * actions its measure widens, so the two keys stand in one row.
 */
export const CardFirstStep: Story = {
  parameters: { visual: { viewport: { width: 680, height: 320 } } },
  render: () => (
    <EmptyCard className="mx-auto max-w-xl">
      <EmptyMedia>
        <Icon icon={Invoice01Icon} size={18} />
      </EmptyMedia>
      <EmptyTitle level={3}>Sie haben noch keine Rechnung geschrieben.</EmptyTitle>
      <EmptyText>Jede Rechnung, die Sie schreiben, erscheint in dieser Liste.</EmptyText>
      <EmptyActions>
        <Button variant="primary">Erste Rechnung schreiben</Button>
        <Button variant="secondary">Rechnungen importieren</Button>
      </EmptyActions>
    </EmptyCard>
  ),
};
