import {
  Analytics01Icon,
  Invoice01Icon,
  Mail01Icon,
  Megaphone01Icon,
  NoteEditIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";

import {
  AppShell,
  AppShellBar,
  AppShellMain,
  AppShellPage,
} from "@/components/app-shell/app-shell";
import { BreadcrumbItem, BreadcrumbPage, Breadcrumbs } from "@/components/breadcrumbs/breadcrumbs";
import { Button } from "@/components/button/button";
import { Card } from "@/components/card/card";
import { Code } from "@/components/code/code";
import { CodeBlock } from "@/components/code-block/code-block";
import { Icon } from "@/components/icon/icon";
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@/components/page-header/page-header";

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
 * The whole content of an app's page: under its header, in a body that is a flex column filling
 * the window (`flex flex-1 flex-col`), the page-size empty state stands in the middle of the
 * room that is left, on both axes.
 */
export const OnAPage: Story = {
  parameters: {
    layout: "fullscreen",
    visual: { viewport: { width: 1100, height: 720 }, clip: "viewport" },
  },
  render: (args) => (
    <AppShell>
      <AppShellPage>
        <AppShellBar>
          <Breadcrumbs>
            <BreadcrumbItem>
              <BreadcrumbPage>Postfach</BreadcrumbPage>
            </BreadcrumbItem>
          </Breadcrumbs>
        </AppShellBar>
        <AppShellMain className="flex flex-col gap-6">
          <PageHeader>
            <PageHeaderTitle>Postfach.</PageHeaderTitle>
            <PageHeaderDescription>
              Die Nachrichten an Ihre Adressen, die neuesten zuerst.
            </PageHeaderDescription>
          </PageHeader>
          <div className="flex flex-1 flex-col">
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
          </div>
        </AppShellMain>
      </AppShellPage>
    </AppShell>
  ),
};

/**
 * With a first step its measure widens from 24rem to 36rem: here the line of code a site has to
 * send, which stands whole rather than wraps, and the text above it in two lines, not four. The
 * line is a one-line `CodeBlock`, a row as tall as a key with its copy beside it, as wide as the
 * line and centred; a longer one breaks at the measure.
 */
export const FirstStepCode: Story = {
  parameters: { visual: { viewport: { width: 760, height: 500 } } },
  render: (args) => (
    <Empty {...args}>
      <EmptyMedia variant="faint">
        <Icon icon={Analytics01Icon} />
      </EmptyMedia>
      <EmptyTitle>Ihre Seite hat noch kein Ereignis gesendet.</EmptyTitle>
      <EmptyText>
        Sobald Ihre Seite ein Ereignis sendet, erscheint es hier. Fügen Sie dazu diese Zeile dort
        ein, wo sich jemand für einen Tarif anmeldet.
      </EmptyText>
      <EmptyActions>
        <CodeBlock
          code={'umami.track("anmeldung", { tarif: "pro" })'}
          language="js"
          label="Beispielcode"
          wrap
        />
      </EmptyActions>
    </Empty>
  ),
};

/**
 * An inline one widens with its first step as well: a report with nothing in its range, open
 * under the report's head, and the address a link has to carry, in one line on a wide screen.
 */
export const InlineFirstStep: Story = {
  parameters: { visual: { viewport: { width: 760, height: 340 } } },
  render: (args) => (
    <Empty {...args} size="inline">
      <EmptyMedia variant="faint">
        <Icon icon={Megaphone01Icon} />
      </EmptyMedia>
      <EmptyTitle level={3}>Im gewählten Zeitraum kam kein Besuch über eine Kampagne.</EmptyTitle>
      <EmptyText>
        Hängen Sie die Angaben zur Kampagne an die Adresse eines Links, etwa in Ihrem Newsletter.
        Die Besuche über diesen Link erscheinen dann in diesem Bericht.
      </EmptyText>
      <EmptyActions>
        <Code className="max-w-full break-all">
          schreinerei-huber.de/?utm_source=newsletter&utm_campaign=fruehjahr
        </Code>
      </EmptyActions>
    </Empty>
  ),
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
