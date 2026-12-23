import {
  Add01Icon,
  Analytics01Icon,
  Calendar03Icon,
  Clock01Icon,
  CreditCardIcon,
  DeliveryTruck01Icon,
  Home01Icon,
  InboxIcon,
  Invoice01Icon,
  Layout01Icon,
  Logout01Icon,
  MoreHorizontalIcon,
  NoteEditIcon,
  Notification01Icon,
  PackageIcon,
  Settings01Icon,
  Store01Icon,
  UserGroupIcon,
  UserIcon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import {
  AppShell,
  AppShellBar,
  AppShellMain,
  AppShellPage,
} from "@/components/app-shell/app-shell";
import { Avatar, AvatarFallback } from "@/components/avatar/avatar";
import { BreadcrumbItem, BreadcrumbPage, Breadcrumbs } from "@/components/breadcrumbs/breadcrumbs";
import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { Logomark } from "@/components/logo/logomark";
import { Wordmark } from "@/components/logo/wordmark";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/menu/menu";
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@/components/page-header/page-header";
import { ShortcutProvider } from "@/components/shortcut/shortcut";

import {
  Sidebar,
  SidebarBack,
  SidebarBrand,
  SidebarButton,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarMenu,
  type SidebarProps,
  SidebarSubItem,
  SidebarTrigger,
} from "./sidebar";

const meta = {
  title: "Components/Sidebar",
  component: Sidebar,
  args: { "aria-label": "Hauptnavigation" },
  parameters: {
    layout: "fullscreen",
    visual: {
      // Wider than the sidebar: the menu of „Mehr“ opens beside it.
      viewport: { width: 520, height: 640 },
      clip: "viewport",
      target: '[data-slot="sidebar-item"]:not([aria-current])',
    },
  },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

const pages = {
  uebersicht: "Übersicht",
  posteingang: "Posteingang",
  angebote: "Angebote",
  rechnungen: "Rechnungen",
  kunden: "Kunden",
  termine: "Termine",
  auswertung: "Auswertung",
  einstellungen: "Einstellungen",
} as const;

type Page = keyof typeof pages;

type Place = { name: string; icon?: IconSvgElement };

/** The pages that have pages of their own under them: one set without symbols, one with. */
const subpages: Partial<Record<Page, readonly Place[]>> = {
  angebote: [{ name: "Entwürfe" }, { name: "Gesendet" }, { name: "Angenommen" }],
  einstellungen: [
    { name: "Betrieb", icon: Store01Icon },
    { name: "Team", icon: UserGroupIcon },
    { name: "Abrechnung", icon: CreditCardIcon },
  ],
};

/** The places that are needed now and then: they wait in a menu beside the sidebar. */
const more: readonly Required<Place>[] = [
  { name: "Vorlagen", icon: Layout01Icon },
  { name: "Artikel", icon: PackageIcon },
  { name: "Zeiterfassung", icon: Clock01Icon },
  { name: "Lieferanten", icon: DeliveryTruck01Icon },
];

const businesses = [
  { value: "huber", name: "Schreinerei Huber", initials: "SH" },
  { value: "weiss", name: "Gärtnerei Weiß", initials: "GW" },
];

type EntriesProps = Partial<SidebarProps> & {
  /** The page the story opens on. */
  start?: Page;
  /** The subpage of that page that is being worked on, if any. */
  subpage?: string;
  /** Whether the groups with a name fold under it. */
  folds?: boolean;
  /** With `folds`: „Verwaltung“ is folded at first, as a reader left it. */
  folded?: boolean;
  /** Whether the menu beside the sidebar is open at first, so it shows in a still picture. */
  moreOpen?: boolean;
  /** The product's mark in the header, in place of the workspace's menu. */
  brand?: boolean;
  /** The workspace's menu with the brand as its trigger (`wordmark` and `mark`). */
  brandMenu?: boolean;
  /** With `brandMenu`: the menu is open at first, so it shows in a still picture. */
  brandMenuOpen?: boolean;
};

/**
 * The workspace switcher of a hub: Lanfermann's brand while everything is shown, a project's
 * avatar and name once one is chosen.
 */
function WorkspaceMenu({ open = false }: { open?: boolean }) {
  const [workspace, setWorkspace] = useState("");
  const project = businesses.find((entry) => entry.value === workspace);
  return (
    <Menu defaultOpen={open} modal={!open}>
      <MenuTrigger
        render={
          project ? (
            <SidebarButton
              menu
              media={
                <Avatar size="sm">
                  <AvatarFallback>{project.initials}</AvatarFallback>
                </Avatar>
              }
              className="font-medium text-fg"
            />
          ) : (
            <SidebarButton
              menu
              wordmark={<Wordmark variant="short" size={20} />}
              mark={<Logomark size={20} />}
            />
          )
        }
      >
        {project?.name ?? "Lanfermann"}
      </MenuTrigger>
      <MenuContent side="bottom" align="start" className="min-w-60">
        <MenuRadioGroup value={workspace} onValueChange={(value: string) => setWorkspace(value)}>
          <MenuRadioItem value="" closeOnClick>
            <span className="flex items-center gap-2">
              <Logomark size={16} aria-hidden />
              Lanfermann
              <span className="text-fg-muted">Alle Projekte</span>
            </span>
          </MenuRadioItem>
          <MenuSeparator />
          <MenuGroup>
            <MenuGroupLabel>Projekte</MenuGroupLabel>
            {businesses.map((entry) => (
              <MenuRadioItem key={entry.value} value={entry.value} closeOnClick>
                {entry.name}
              </MenuRadioItem>
            ))}
          </MenuGroup>
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

/**
 * The sidebar of a workshop's office: a few places, and where one is kept in state. The story
 * has no router, so a press only changes which page counts as current.
 */
function Entries({
  start = "angebote",
  subpage,
  folds = false,
  folded = false,
  moreOpen = false,
  brand = false,
  brandMenu = false,
  brandMenuOpen = false,
  ...props
}: EntriesProps) {
  const [at, setAt] = useState<{ page: Page | "mehr"; sub?: string }>({
    page: start,
    sub: subpage,
  });
  const [business, setBusiness] = useState("huber");
  const active = businesses.find((entry) => entry.value === business) ?? businesses[0];

  const item = (page: Page) => ({
    href: `#${page}`,
    current: at.page === page && !at.sub,
    open: at.page === page && Boolean(at.sub),
    onClick: (event: MouseEvent) => {
      event.preventDefault();
      setAt({ page });
    },
    children: pages[page],
    sub: subpages[page] && (
      <>
        {subpages[page].map(({ name, icon }) => (
          <SidebarSubItem
            key={name}
            icon={icon}
            href={`#${name}`}
            current={at.page === page && at.sub === name}
            onClick={(event) => {
              event.preventDefault();
              setAt({ page, sub: name });
            }}
          >
            {name}
          </SidebarSubItem>
        ))}
      </>
    ),
  });

  return (
    <Sidebar aria-label="Hauptnavigation" {...props}>
      <SidebarHeader>
        {brandMenu ? (
          <WorkspaceMenu open={brandMenuOpen} />
        ) : brand ? (
          <SidebarBrand href="#uebersicht" />
        ) : (
          <>
            <Menu>
              <MenuTrigger
                render={
                  <SidebarButton
                    menu
                    media={
                      <Avatar size="sm">
                        <AvatarFallback>{active?.initials}</AvatarFallback>
                      </Avatar>
                    }
                    className="font-medium text-fg"
                  />
                }
              >
                {active?.name}
              </MenuTrigger>
              <MenuContent className="min-w-56">
                <MenuGroup>
                  <MenuGroupLabel>Betriebe</MenuGroupLabel>
                  <MenuRadioGroup
                    value={business}
                    onValueChange={(value: string) => setBusiness(value)}
                  >
                    {businesses.map((entry) => (
                      <MenuRadioItem key={entry.value} value={entry.value}>
                        {entry.name}
                      </MenuRadioItem>
                    ))}
                  </MenuRadioGroup>
                </MenuGroup>
                <MenuSeparator />
                <MenuItem>
                  <Icon icon={Add01Icon} size={16} className="text-fg-muted" />
                  Betrieb hinzufügen
                </MenuItem>
              </MenuContent>
            </Menu>
          </>
        )}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarItem icon={Home01Icon} {...item("uebersicht")} />
          <SidebarItem icon={InboxIcon} detail="3" {...item("posteingang")} />
        </SidebarGroup>
        <SidebarGroup title="Arbeit" collapsible={folds}>
          <SidebarItem icon={NoteEditIcon} iconMotion="tilt" detail="12" {...item("angebote")} />
          <SidebarItem icon={Invoice01Icon} iconMotion="tilt" {...item("rechnungen")} />
          <SidebarItem icon={UserMultipleIcon} {...item("kunden")} />
          <SidebarItem icon={Calendar03Icon} {...item("termine")} />
          <SidebarMenu
            icon={MoreHorizontalIcon}
            current={at.page === "mehr"}
            defaultOpen={moreOpen}
            modal={!moreOpen}
            items={more.map(({ name, icon }) => (
              <MenuLinkItem
                key={name}
                href={`#${name}`}
                // The story has no router to take the reader away, so the menu closes itself.
                closeOnClick
                onClick={(event) => {
                  event.preventDefault();
                  setAt({ page: "mehr", sub: name });
                }}
              >
                <Icon icon={icon} size={16} className="text-fg-muted" />
                {name}
              </MenuLinkItem>
            ))}
          >
            Mehr
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup title="Verwaltung" collapsible={folds} defaultOpen={!folded}>
          <SidebarItem icon={Analytics01Icon} {...item("auswertung")} />
          <SidebarItem icon={Settings01Icon} iconMotion="turn" {...item("einstellungen")} />
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <Menu>
          <MenuTrigger
            render={
              <SidebarButton
                menu
                media={
                  <Avatar size="sm">
                    <AvatarFallback>MH</AvatarFallback>
                  </Avatar>
                }
              />
            }
          >
            Maria Huber
          </MenuTrigger>
          <MenuContent side="top" className="min-w-56">
            <MenuItem>
              <Icon icon={UserIcon} size={16} className="text-fg-muted" />
              Mein Profil
            </MenuItem>
            <MenuItem>
              <Icon icon={Notification01Icon} size={16} className="text-fg-muted" />
              Benachrichtigungen
            </MenuItem>
            <MenuSeparator />
            <MenuItem>
              <Icon icon={Logout01Icon} size={16} className="text-fg-muted" />
              Abmelden
            </MenuItem>
          </MenuContent>
        </Menu>
      </SidebarFooter>
    </Sidebar>
  );
}

/** The page beside the sidebar: enough of it to see that it is pushed, not covered. */
function Page({ children }: { children?: ReactNode }) {
  return (
    <AppShellPage>
      <AppShellBar>
        <SidebarTrigger />
        <Breadcrumbs label="Pfad">
          <BreadcrumbItem>
            <BreadcrumbPage>Angebote</BreadcrumbPage>
          </BreadcrumbItem>
        </Breadcrumbs>
      </AppShellBar>
      <AppShellMain className="flex flex-col gap-2">
        <PageHeader>
          <PageHeaderTitle>Angebote.</PageHeaderTitle>
          <PageHeaderDescription>
            Zwölf Angebote sind offen, drei davon laufen diese Woche ab.
          </PageHeaderDescription>
        </PageHeader>
        {children}
      </AppShellMain>
    </AppShellPage>
  );
}

const shell = { viewport: { width: 900, height: 560 }, clip: "viewport" } as const;

/**
 * The sidebar by itself, on the page „Angebote“, which has pages of its own under it. Press
 * another entry: the tint travels there while the subpages fold away, and „Einstellungen“
 * folds its own open, with a symbol before each subpage. Press a subpage: the tint comes down
 * to it. „Mehr“ opens a menu beside the sidebar; the workspace above and the person below each
 * open one too.
 *
 * The tint's travel is stepped by hand, which a frame strip cannot hold still: the strips show
 * the folding, and the travel is looked at in the running story.
 */
export const Default: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "fold", click: 'a[href="#termine"]', frames: 8 },
        { name: "unfold", click: 'a[href="#einstellungen"]', frames: 8 },
        { name: "popout", click: '[data-slot="sidebar-menu"]', frames: 6 },
      ],
    },
  },
  render: (args) => <Entries {...args} />,
};

/** „Mehr“, open: the places that are needed now and then, each with its symbol. */
export const MenuOpen: Story = {
  render: (args) => <Entries {...args} moreOpen />,
};

/**
 * „Mehr“ beside a sidebar that stands in a phone's window, as a test (it runs at a phone's
 * width): the menu has room on neither side of the entry, so it opens under it, inside the
 * window, and the page does not scroll sideways.
 */
export const MenuOpenNarrow: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  render: (args) => <Entries {...args} moreOpen />,
  play: async ({ canvasElement }) => {
    const entry = canvasElement.querySelector('[data-slot="sidebar-menu"]');
    if (!entry) throw new Error("The sidebar has no menu entry");
    await waitFor(async () => {
      const menu = document.querySelector('[data-slot="menu-content"]');
      if (!menu) throw new Error("The menu is not open");
      const sheet = menu.getBoundingClientRect();
      await expect(sheet.left).toBeGreaterThanOrEqual(0);
      await expect(sheet.right).toBeLessThanOrEqual(window.innerWidth + 0.5);
      await expect(sheet.top).toBeGreaterThanOrEqual(entry.getBoundingClientRect().bottom);
    });
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

/** Inside the shell, beside a page. The button in the bar, or ⌘B, collapses it to its rail. */
export const InShell: Story = {
  parameters: {
    visual: {
      ...shell,
      target: '[data-slot="sidebar-trigger"]',
      motion: [{ name: "collapse", click: '[data-slot="sidebar-trigger"]', frames: 10 }],
    },
  },
  render: (args) => (
    <AppShell>
      <Entries {...args} />
      <Page />
    </AppShell>
  ),
};

/**
 * Collapsed to the rail: the symbols stand where they stood, a hairline is left of each group's
 * name, and an entry names itself beside its symbol.
 */
export const Rail: Story = {
  parameters: {
    visual: {
      ...shell,
      target: '[data-slot="sidebar-item"]:not([aria-current])',
      motion: [
        { name: "expand", click: '[data-slot="sidebar-trigger"]', frames: 10 },
        { name: "name", hover: 'a[href="#kunden"]', frames: 6 },
      ],
    },
  },
  render: (args) => (
    <AppShell defaultSidebarOpen={false}>
      <Entries {...args} />
      <Page />
    </AppShell>
  ),
};

/** `collapse="hidden"`: collapsed, it leaves with its edge and the page has the whole window. */
export const Hidden: Story = {
  parameters: {
    visual: {
      ...shell,
      target: '[data-slot="sidebar-trigger"]',
      motion: [{ name: "leave", click: '[data-slot="sidebar-trigger"]', frames: 10 }],
    },
  },
  render: (args) => (
    <AppShell>
      <Entries {...args} collapse="hidden" />
      <Page />
    </AppShell>
  ),
};

const ARBEIT = 'button[data-slot="sidebar-group-title"]:has-text("Arbeit")';
const VERWALTUNG = 'button[data-slot="sidebar-group-title"]:has-text("Verwaltung")';

/**
 * Groups that fold under their name. Point at a name: the chevron comes out at its end; press
 * the name and the entries fold away, press it again and they come back. The tint goes with the
 * entry it stands on.
 */
export const Folding: Story = {
  parameters: {
    visual: {
      target: ARBEIT,
      motion: [
        { name: "reveal", hover: ARBEIT, frames: 6 },
        { name: "fold", click: VERWALTUNG, frames: 8 },
      ],
    },
  },
  render: (args) => <Entries {...args} start="auswertung" folds />,
};

/**
 * „Verwaltung“ folded, as the reader left it, over the page being read: its name stays in the
 * text colour, so the part of the app one is in can still be told. Collapse the sidebar with
 * the button in the bar: on the rail every group shows its symbols, and „Verwaltung“ folds again
 * when the sidebar comes back.
 */
export const Folded: Story = {
  parameters: { visual: { ...shell, target: VERWALTUNG } },
  render: (args) => (
    <AppShell>
      <Entries {...args} start="auswertung" folds folded />
      <Page />
    </AppShell>
  ),
};

/** The same on the rail: the folded group shows its symbols, and the tint stands on its page. */
export const FoldedRail: Story = {
  parameters: { visual: shell },
  render: (args) => (
    <AppShell defaultSidebarOpen={false}>
      <Entries {...args} start="auswertung" folds folded />
      <Page />
    </AppShell>
  ),
};

const MEHR = 'button[data-slot="sidebar-group-title"]:has-text("Mehr")';

/** Two groups that arrive open and, at the end, one that arrives folded. */
function FoldedLast(props: Partial<SidebarProps>) {
  const entry = (name: string) => ({
    href: `#${name}`,
    onClick: (event: MouseEvent<HTMLElement>) => event.preventDefault(),
    children: name,
  });
  return (
    <Sidebar aria-label="Hauptnavigation" {...props}>
      <SidebarHeader>
        <SidebarBrand href="#uebersicht" />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup title="Arbeit" collapsible>
          <SidebarItem icon={Home01Icon} current {...entry(pages.uebersicht)} />
          <SidebarItem icon={InboxIcon} {...entry(pages.posteingang)} />
          <SidebarItem icon={NoteEditIcon} {...entry(pages.angebote)} />
        </SidebarGroup>
        <SidebarGroup title="Verwaltung" collapsible>
          <SidebarItem icon={Analytics01Icon} {...entry(pages.auswertung)} />
          <SidebarItem icon={Settings01Icon} {...entry(pages.einstellungen)} />
        </SidebarGroup>
        <SidebarGroup title="Mehr" collapsible defaultOpen={false}>
          {more.map(({ name, icon }) => (
            <SidebarItem key={name} icon={icon} {...entry(name)} />
          ))}
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

/**
 * „Mehr“ arrives folded, the groups above it open. Its chevron stands, quietly, so the name does
 * not read as a heading with nothing under it; the open groups' come out under the pointer.
 */
export const FoldedAtFirst: Story = {
  parameters: {
    visual: {
      target: MEHR,
      motion: [
        { name: "unfold", click: MEHR, frames: 8 },
        { name: "unfold and fold", click: MEHR, frames: 10, then: { click: MEHR, at: 120 } },
        { name: "fold", click: VERWALTUNG, frames: 8 },
      ],
    },
  },
  render: (args) => <FoldedLast {...args} />,
};

/**
 * As a test: the chevron of the folded group stands without a pointer, those of the open ones do
 * not, and each follows as its group folds and opens. Also in an app with a `group` of its own
 * around the sidebar.
 */
export const FoldedKeepsChevron: Story = {
  render: (args) => (
    <div className="group">
      <FoldedLast {...args} />
    </div>
  ),
  play: async ({ canvas, step }) => {
    const chevron = (name: string) =>
      canvas
        .getByRole("button", { name })
        .querySelector<HTMLElement>('[data-slot="sidebar-group-chevron"]')!;
    const stands = async (name: string, yes: boolean) =>
      waitFor(() => expect(getComputedStyle(chevron(name)).opacity).toBe(yes ? "1" : "0"));
    // By script, so neither a pointer nor the keyboard's focus rests on the name.
    const press = (name: string) => canvas.getByRole("button", { name }).click();
    await step("at rest", async () => {
      await stands("Mehr", true);
      await stands("Arbeit", false);
      await stands("Verwaltung", false);
    });
    await step("opened, it goes", async () => {
      press("Mehr");
      await stands("Mehr", false);
    });
    await step("folded, it comes", async () => {
      press("Verwaltung");
      await stands("Verwaltung", true);
      await stands("Arbeit", false);
    });
  },
};

/** What a folded group tells its app, kept across runs of the test below. */
const foldChanges = fn();

/**
 * As a test: the rail opens a folded group without telling the app, which keeps it folded, and
 * the group folds again when the sidebar comes back. A press on its name opens it and says so.
 */
export const FoldingOnTheRail: Story = {
  parameters: { visual: shell },
  render: (args) => (
    <AppShell>
      <Sidebar {...args}>
        <SidebarContent>
          <SidebarGroup
            title="Verwaltung"
            collapsible
            defaultOpen={false}
            onOpenChange={foldChanges}
          >
            <SidebarItem icon={Analytics01Icon} href="#auswertung" current>
              Auswertung
            </SidebarItem>
            <SidebarItem icon={Settings01Icon} href="#einstellungen">
              Einstellungen
            </SidebarItem>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <Page />
    </AppShell>
  ),
  play: async ({ canvas, userEvent, step }) => {
    foldChanges.mockClear();
    const name = canvas.getByRole("button", { name: "Verwaltung" });
    const trigger = canvas.getByRole("button", { name: "Seitenleiste" });

    await step("folded, its pages are out of reach", async () => {
      await expect(name).toHaveAttribute("aria-expanded", "false");
      await expect(canvas.queryByRole("link", { name: "Auswertung" })).toBeNull();
    });

    await step("on the rail it shows its symbols, and tells the app nothing", async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(canvas.getByRole("link", { name: "Auswertung" })).toBeVisible());
      await expect(foldChanges).not.toHaveBeenCalled();
    });

    await step("back from the rail it is folded again", async () => {
      await userEvent.click(trigger);
      await waitFor(() => expect(name).toHaveAttribute("aria-expanded", "false"));
      await expect(foldChanges).not.toHaveBeenCalled();
    });

    await step("a press on its name opens it and says so", async () => {
      await userEvent.click(name);
      await expect(name).toHaveAttribute("aria-expanded", "true");
      await expect(foldChanges).toHaveBeenCalledTimes(1);
      await expect(foldChanges).toHaveBeenCalledWith(true);
    });
  },
};

/**
 * On a subpage, „Team“ under „Einstellungen“: the tint has come down to the subpage, and the
 * page above it stays in the text colour.
 */
export const Subpage: Story = {
  parameters: { visual: { target: '[data-slot="sidebar-sub-item"]:not([aria-current])' } },
  render: (args) => <Entries {...args} start="einstellungen" subpage="Team" />,
};

/** On a subpage, collapsed to the rail: the subpages are folded away, so their page wears the tint. */
export const RailSubpage: Story = {
  parameters: { visual: shell },
  render: (args) => (
    <AppShell defaultSidebarOpen={false}>
      <Entries {...args} start="einstellungen" subpage="Team" />
      <Page />
    </AppShell>
  ),
};

/**
 * The sidebar as a plate of its own beside the page: `bg-well` as its class. The page's ground
 * with a hairline is the default; both are in use.
 */
export const Plate: Story = {
  parameters: { visual: shell },
  render: (args) => (
    <AppShell>
      <Entries {...args} className="bg-well" />
      <Page />
    </AppShell>
  ),
};

/** Presses the trigger once the story stands, so the drawer shows in a still picture. */
function Opened({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>('[data-slot="sidebar-trigger"]')?.click();
  }, []);
  return <div ref={box}>{children}</div>;
}

const phone = { viewport: { width: 390, height: 700 }, clip: "viewport" } as const;

/** On a phone there is no room beside the page: the button opens the sidebar as a drawer. */
export const Phone: Story = {
  parameters: {
    visual: {
      ...phone,
      target: '[data-slot="sidebar-trigger"]',
      motion: [{ name: "open", click: '[data-slot="sidebar-trigger"]', frames: 10 }],
    },
  },
  render: (args) => (
    <AppShell>
      <Entries {...args} />
      <Page />
    </AppShell>
  ),
};

/** The drawer, open. It can be swiped back to the left, or closed by a press beside it. */
export const PhoneOpen: Story = {
  parameters: { visual: phone },
  render: (args) => (
    <Opened>
      <AppShell>
        <Entries {...args} />
        <Page />
      </AppShell>
    </Opened>
  ),
};

/**
 * The product's mark in the header. It starts where the entries' symbols start; collapse the
 * sidebar and the word gives its place to the symbol, which stands in the symbols' column.
 */
export const Brand: Story = {
  parameters: {
    visual: {
      ...shell,
      target: '[data-slot="sidebar-brand"]',
      motion: [{ name: "collapse", click: '[data-slot="sidebar-trigger"]', frames: 10 }],
    },
  },
  render: (args) => (
    <AppShell>
      <Entries {...args} brand />
      <Page />
    </AppShell>
  ),
};

/** On the rail: the symbol over the symbols, and the person below named beside the avatar. */
export const BrandRail: Story = {
  parameters: {
    visual: {
      ...shell,
      motion: [
        { name: "expand", click: '[data-slot="sidebar-trigger"]', frames: 10 },
        { name: "name", hover: '[data-slot="sidebar-button"]', frames: 6 },
      ],
    },
  },
  render: (args) => (
    <AppShell defaultSidebarOpen={false}>
      <Entries {...args} brand />
      <Page />
    </AppShell>
  ),
};

/**
 * In the comfortable density the rows are taller and their symbols start further in; the brand
 * follows, because its inset is the rows' own.
 */
export const BrandComfortable: Story = {
  parameters: { visual: shell },
  render: (args) => (
    <div data-density="comfortable" className="flex gap-6">
      <div className="flex h-[26rem] overflow-hidden rounded-xl border border-hairline">
        <Entries {...args} inline brand aria-label="Ausgeklappt" className="border-r-0" />
      </div>
      <div className="flex h-[26rem] overflow-hidden rounded-xl border border-hairline">
        <Entries {...args} inline collapsed brand aria-label="Eingeklappt" className="border-r-0" />
      </div>
    </div>
  ),
};

/**
 * As a test: the brand is one link with one name whatever the sidebar shows, and on the rail the
 * person's row names itself in a tooltip, which gives way once its menu is open.
 */
export const BrandAndRailNames: Story = {
  parameters: { visual: shell },
  render: (args) => (
    <AppShell defaultSidebarOpen={false}>
      <Entries {...args} brand />
      <Page />
    </AppShell>
  ),
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getAllByRole("link", { name: "Lanfermann" })).toHaveLength(1);
    await expect(canvas.queryAllByRole("img", { name: /Lanfermann/ })).toHaveLength(0);
    // Its name begins with the initials on the avatar.
    const person = canvas.getByRole("button", { name: /Maria Huber/ });
    const named = () => document.querySelector('[data-slot="tooltip-content"]');
    await userEvent.tab();
    await userEvent.tab();
    person.focus();
    await waitFor(() => expect(named()).toHaveTextContent("Maria Huber"));
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
    await waitFor(() => expect(named()).toBeNull());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    // Under the pointer as well, once the keyboard has left the row.
    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.hover(person);
    await waitFor(() => expect(named()).toHaveTextContent("Maria Huber"), { timeout: 3000 });
    await userEvent.unhover(person);
    await userEvent.keyboard("{Escape}");
  },
};

/**
 * The brand as the workspace's switcher, a menu's trigger: the row of a `SidebarButton` with
 * Lanfermann's word (`wordmark`) and its chevrons. Collapse the sidebar and the word gives its
 * place to the symbol (`mark`), as a `SidebarBrand`'s does. Choose a project and the row shows
 * its avatar and name instead.
 */
export const BrandMenu: Story = {
  parameters: {
    visual: {
      ...shell,
      target: '[data-slot="sidebar-button"][data-brand]',
      motion: [{ name: "collapse", click: '[data-slot="sidebar-trigger"]', frames: 10 }],
    },
  },
  render: (args) => (
    <AppShell>
      <Entries {...args} brandMenu />
      <Page />
    </AppShell>
  ),
};

/** The switcher, open: Lanfermann for everything, or one of the projects. */
export const BrandMenuOpen: Story = {
  parameters: { visual: shell },
  render: (args) => (
    <AppShell>
      <Entries {...args} brandMenu brandMenuOpen />
      <Page />
    </AppShell>
  ),
};

/** On the rail: the brand's symbol in the symbols' column, and the row names itself beside it. */
export const BrandMenuRail: Story = {
  parameters: {
    visual: {
      ...shell,
      target: '[data-slot="sidebar-button"][data-brand]',
      motion: [
        { name: "expand", click: '[data-slot="sidebar-trigger"]', frames: 10 },
        { name: "name", hover: '[data-slot="sidebar-button"][data-brand]', frames: 6 },
      ],
    },
  },
  render: (args) => (
    <AppShell defaultSidebarOpen={false}>
      <Entries {...args} brandMenu />
      <Page />
    </AppShell>
  ),
};

/**
 * As a test: the switcher is one button with one name whatever the sidebar shows, and its word
 * and mark say nothing. On the rail it names itself in a tooltip, which gives way while its menu
 * is open.
 */
export const BrandMenuNames: Story = {
  parameters: { visual: shell },
  render: (args) => (
    <AppShell defaultSidebarOpen={false}>
      <Entries {...args} brandMenu />
      <Page />
    </AppShell>
  ),
  play: async ({ canvas, userEvent }) => {
    const brand = canvas.getByRole("button", { name: "Lanfermann" });
    await expect(brand).toHaveAttribute("aria-haspopup", "menu");
    await expect(canvas.queryAllByRole("img", { name: /Lanfermann/ })).toHaveLength(0);
    const named = () => document.querySelector('[data-slot="tooltip-content"]');
    await userEvent.tab();
    brand.focus();
    await waitFor(() => expect(named()).toHaveTextContent("Lanfermann"), { timeout: 3000 });
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
    await waitFor(() => expect(named()).toBeNull());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  },
};

/**
 * The workspace's switcher and the person's row of an app, each named by what it shows and a
 * word after it for assistive tech alone (`srSuffix`): „NeatPass (Arbeitsbereich)“, „Dev Login
 * (Konto)“. Their avatars are not read.
 */
function NamedTriggers(props: Partial<SidebarProps>) {
  return (
    <Sidebar aria-label="Hauptnavigation" {...props}>
      <SidebarHeader>
        <Menu>
          <MenuTrigger
            render={
              <SidebarButton
                menu
                media={<Avatar size="sm" shape="square" name="NeatPass" />}
                srSuffix="Arbeitsbereich"
                className="font-medium text-fg"
              />
            }
          >
            NeatPass
          </MenuTrigger>
          <MenuContent side="bottom" align="start" className="min-w-56">
            <MenuRadioGroup defaultValue="neatpass">
              <MenuRadioItem value="lanfermann">Lanfermann</MenuRadioItem>
              <MenuRadioItem value="neatpass">NeatPass</MenuRadioItem>
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarItem icon={Home01Icon} href="#uebersicht" current>
            {pages.uebersicht}
          </SidebarItem>
          <SidebarItem icon={InboxIcon} href="#posteingang" detail="3">
            {pages.posteingang}
          </SidebarItem>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <Menu>
          <MenuTrigger
            render={
              <SidebarButton menu media={<Avatar size="sm" name="Dev Login" />} srSuffix="Konto" />
            }
          >
            Dev Login
          </MenuTrigger>
          <MenuContent side="top" className="min-w-56">
            <MenuItem>
              <Icon icon={Logout01Icon} size={16} className="text-fg-muted" />
              Abmelden
            </MenuItem>
          </MenuContent>
        </Menu>
      </SidebarFooter>
    </Sidebar>
  );
}

/**
 * axe's check that a control's name holds its visible text („label in name“) is still
 * experimental and off by default; these stories turn it on. A story's `rules` replace the
 * preview's, so its two entries are repeated here.
 */
const labelInName = {
  a11y: {
    config: {
      rules: [
        {
          id: "aria-hidden-focus",
          selector: '[aria-hidden="true"]:not([data-base-ui-focus-guard])',
        },
        {
          id: "aria-command-name",
          selector:
            '[role="link"]:not([data-base-ui-focus-guard]), [role="button"]:not([data-base-ui-focus-guard]), [role="menuitem"]:not([data-base-ui-focus-guard])',
        },
        { id: "label-content-name-mismatch", enabled: true },
      ],
    },
  },
};

/** The two names, as assistive tech computes them: the text first, the word after it. */
const triggerNames = ["NeatPass (Arbeitsbereich)", "Dev Login (Konto)"] as const;

/**
 * As a test: the workspace's switcher and the person's row are named „NeatPass
 * (Arbeitsbereich)“ and „Dev Login (Konto)“, by their text and not by an `aria-label`, and the
 * initials on their avatars are seen but not read.
 */
export const TriggerNames: Story = {
  parameters: { visual: shell, ...labelInName },
  render: (args) => (
    <AppShell>
      <NamedTriggers {...args} />
      <Page />
    </AppShell>
  ),
  play: async ({ canvas }) => {
    for (const name of triggerNames) {
      const trigger = canvas.getByRole("button", { name });
      await expect(trigger).toHaveAttribute("aria-haspopup", "menu");
      await expect(trigger).not.toHaveAttribute("aria-label");
    }
    await expect(canvas.getByText("DL")).toBeVisible();
    await expect(canvas.getByText("N")).toBeVisible();
    await expect(canvas.getByText("(Konto)", { exact: false })).toHaveClass("sr-only");
  },
};

/**
 * On the rail, as a test: the two keep their names, and each one's tooltip shows the name alone,
 * without the word that only assistive tech hears.
 */
export const TriggerNamesRail: Story = {
  parameters: { visual: shell, ...labelInName },
  render: (args) => (
    <AppShell defaultSidebarOpen={false}>
      <NamedTriggers {...args} />
      <Page />
    </AppShell>
  ),
  play: async ({ canvas, userEvent }) => {
    const named = () => document.querySelector('[data-slot="tooltip-content"]');
    // The keyboard first, so a focus shows the tooltip as it does for a reader who tabs.
    await userEvent.tab();
    for (const [name, shown] of [
      [triggerNames[0], "NeatPass"],
      [triggerNames[1], "Dev Login"],
    ] as const) {
      const trigger = canvas.getByRole("button", { name });
      await expect(trigger).not.toHaveAttribute("aria-label");
      trigger.focus();
      await waitFor(() => expect(named()?.textContent).toBe(shown), { timeout: 3000 });
    }
  },
};

/**
 * A sidebar that is shown rather than used: on a design page, beside the app's own. `inline`
 * leaves the shell around it alone, so collapsing the real sidebar does not collapse the
 * specimen, and it is as tall as its place. `collapsed` shows the rail of the same specimen.
 */
export const Inline: Story = {
  parameters: { visual: { viewport: { width: 1100, height: 640 }, clip: "viewport" } },
  render: (args) => (
    <AppShell>
      <Entries {...args} />
      <Page>
        <div className="mt-4 flex items-stretch gap-4">
          <div className="flex h-[26rem] overflow-hidden rounded-xl border border-hairline">
            <Entries
              {...args}
              inline
              aria-label="Beispiel, ausgeklappt"
              start="rechnungen"
              className="border-r-0"
            />
          </div>
          <div className="flex h-[26rem] overflow-hidden rounded-xl border border-hairline">
            <Entries
              {...args}
              inline
              collapsed
              aria-label="Beispiel, eingeklappt"
              className="border-r-0"
            />
          </div>
        </div>
      </Page>
    </AppShell>
  ),
};

/** As a test: the shell's trigger collapses the app's sidebar and leaves the specimen as it is. */
export const InlineKeepsItsState: Story = {
  parameters: { visual: { viewport: { width: 1100, height: 640 } } },
  render: (args) => (
    <AppShell>
      <Entries {...args} />
      <Page>
        <div className="mt-4 flex h-[26rem]">
          <Entries {...args} inline aria-label="Beispiel" />
        </div>
      </Page>
    </AppShell>
  ),
  play: async ({ canvas, userEvent }) => {
    const [own, specimen] = Array.from(
      document.querySelectorAll<HTMLElement>('[data-slot="sidebar"]:not([data-drawer])'),
    );
    await expect(specimen).toHaveAttribute("data-inline");
    await expect(getComputedStyle(specimen!).position).toBe("relative");
    await userEvent.click(canvas.getByRole("button", { name: "Seitenleiste" }));
    await waitFor(() => expect(own).toHaveAttribute("data-state", "collapsed"));
    await expect(specimen).toHaveAttribute("data-state", "expanded");
    await expect(specimen).not.toHaveAttribute("id");
  },
};

/**
 * The keyboard path, as a test: Tab goes from entry to entry, the current page says so, Strg B
 * collapses the sidebar and an entry of the rail names itself when it takes the focus.
 */
export const Keyboard: Story = {
  parameters: { visual: shell },
  render: (args) => (
    <ShortcutProvider platform="other">
      <AppShell>
        <Entries {...args} />
        <Page />
      </AppShell>
    </ShortcutProvider>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const nav = canvas.getByRole("navigation", { name: "Hauptnavigation" });
    const trigger = canvas.getByRole("button", { name: "Seitenleiste" });
    const sidebar = nav.closest<HTMLElement>('[data-slot="sidebar"]');

    await step("the workspace opens its menu, and Escape gives the focus back", async () => {
      await userEvent.tab();
      const workspace = canvas.getByRole("button", { name: /Schreinerei Huber/ });
      await expect(workspace).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() =>
        expect(screen.getByRole("menuitemradio", { name: "Schreinerei Huber" })).toHaveFocus(),
      );
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
      await expect(workspace).toHaveFocus();
    });

    await step("Tab walks the entries in order, and the current page says so", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("link", { name: "Übersicht" })).toHaveFocus();
      await userEvent.tab();
      await userEvent.tab();
      const current = canvas.getByRole("link", { name: /Angebote/ });
      await expect(current).toHaveFocus();
      await expect(current).toHaveAttribute("aria-current", "page");
    });

    await step("its subpages follow it, and one of them takes the page over", async () => {
      await userEvent.tab();
      const drafts = canvas.getByRole("link", { name: "Entwürfe" });
      await expect(drafts).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await expect(drafts).toHaveAttribute("aria-current", "page");
      // The tint is the subpage's now; the page above only says that one is inside it.
      await expect(drafts).toHaveAttribute("data-current");
      const above = canvas.getByRole("link", { name: /Angebote/ });
      await expect(above).not.toHaveAttribute("aria-current");
      await expect(above).not.toHaveAttribute("data-current");
      await expect(above).toHaveAttribute("data-within");
    });

    await step(
      "Enter on another entry makes it current, and the subpages are out of reach",
      async () => {
        await userEvent.tab();
        await userEvent.tab();
        await userEvent.tab();
        await userEvent.keyboard("{Enter}");
        await expect(canvas.getByRole("link", { name: "Rechnungen" })).toHaveAttribute(
          "aria-current",
          "page",
        );
        // Folded away they stay in the page, unseen and out of the reach of the keyboard.
        await waitFor(() =>
          expect(canvas.queryByRole("link", { name: "Entwürfe" })).not.toBeInTheDocument(),
        );
      },
    );

    await step("Strg and B collapses the sidebar, and the button says so", async () => {
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await userEvent.keyboard("{Control>}b{/Control}");
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(sidebar).toHaveAttribute("data-state", "collapsed");
    });

    await step("on the rail the entry that has the focus names itself", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("link", { name: "Kunden" })).toHaveFocus();
      // The tooltip is a label for the eye: the link keeps its own name for assistive tech.
      await waitFor(() =>
        expect(document.querySelector('[data-slot="tooltip-content"]')).toHaveTextContent("Kunden"),
      );
    });

    await step("the same keys bring it back", async () => {
      await userEvent.keyboard("{Control>}b{/Control}");
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(sidebar).toHaveAttribute("data-state", "expanded");
    });

    await step("„Mehr“ opens its menu, and a place in it takes the page over", async () => {
      await userEvent.tab();
      await userEvent.tab();
      const moreEntry = canvas.getByRole("button", { name: "Mehr" });
      await expect(moreEntry).toHaveFocus();
      await expect(moreEntry).not.toHaveAttribute("aria-current");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(screen.getByRole("menuitem", { name: "Vorlagen" })).toHaveFocus());
      await userEvent.keyboard("{ArrowDown}");
      await expect(screen.getByRole("menuitem", { name: "Artikel" })).toHaveFocus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
      await expect(moreEntry).toHaveFocus();
      // Not a page itself: the current one is among what it holds.
      await expect(moreEntry).toHaveAttribute("aria-current", "true");
      await expect(canvas.getByRole("link", { name: "Rechnungen" })).not.toHaveAttribute(
        "aria-current",
      );
    });
  },
};

/**
 * Where the keyboard is left when Strg B takes away what it stood on, as a test. The rail folds
 * the subpages away and switches off the name a group folds under: from there the focus goes to
 * the button that brings the sidebar back. An entry that stays on the rail keeps it.
 */
export const RailFocus: Story = {
  parameters: { visual: shell },
  render: (args) => (
    <ShortcutProvider platform="other">
      <AppShell>
        <Entries {...args} folds />
        <Page />
      </AppShell>
    </ShortcutProvider>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: "Seitenleiste" });
    const toggle = () => userEvent.keyboard("{Control>}b{/Control}");

    await step("from a subpage the focus goes to the sidebar's button", async () => {
      canvas.getByRole("link", { name: "Entwürfe" }).focus();
      await toggle();
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await waitFor(() => expect(trigger).toHaveFocus());
      await toggle();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
    });

    await step("and from the name a group folds under", async () => {
      canvas.getByRole("button", { name: "Verwaltung" }).focus();
      await toggle();
      await waitFor(() => expect(trigger).toHaveFocus());
      await toggle();
    });

    await step("an entry that stays on the rail keeps the focus", async () => {
      const customers = canvas.getByRole("link", { name: "Kunden" });
      customers.focus();
      await toggle();
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(customers).toHaveFocus();
    });
  },
};

/** The same for a sidebar that leaves entirely: whatever held the focus hands it to the button. */
export const HiddenFocus: Story = {
  parameters: { visual: shell },
  render: (args) => (
    <ShortcutProvider platform="other">
      <AppShell>
        <Entries {...args} collapse="hidden" />
        <Page />
      </AppShell>
    </ShortcutProvider>
  ),
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "Seitenleiste" });
    canvas.getByRole("link", { name: "Kunden" }).focus();
    await userEvent.keyboard("{Control>}b{/Control}");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

/**
 * The drawer of a narrow window, as a test: Tab stays on what can be seen (the way out that is
 * kept for assistive tech is not one of its stops), a press on the sheet of „Mehr“ that
 * chooses nothing leaves the drawer open, and a place chosen there closes it.
 */
export const PhoneKeyboard: Story = {
  // The test's window is as narrow as a phone's, so the button opens the drawer.
  globals: { viewport: { value: "mobile2", isRotated: false } },
  parameters: { visual: phone },
  render: (args) => (
    <AppShell>
      <Entries {...args} />
      <Page />
    </AppShell>
  ),
  play: async ({ canvas, userEvent, step }) => {
    const trigger = canvas.getByRole("button", { name: "Seitenleiste" });
    const drawer = () => screen.findByRole("dialog", { name: "Hauptnavigation" });

    await step("the button opens the sidebar as a drawer", async () => {
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await userEvent.click(trigger);
      await drawer();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
    });

    await step(
      "Tab comes round from the last row to the first, past the unseen way out",
      async () => {
        const sheet = within(await drawer());
        sheet.getByRole("button", { name: /Maria Huber/ }).focus();
        await userEvent.tab();
        await waitFor(() =>
          expect(sheet.getByRole("button", { name: /Schreinerei Huber/ })).toHaveFocus(),
        );
        // The way out is still there for assistive tech, which reaches it without Tab.
        await expect(sheet.getByRole("button", { name: "Schließen" })).toHaveAttribute(
          "tabindex",
          "-1",
        );
      },
    );

    await step("a press on the menu's sheet chooses nothing, and the drawer stays", async () => {
      await userEvent.click(within(await drawer()).getByRole("button", { name: "Mehr" }));
      await userEvent.click(await screen.findByRole("menu"));
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
    });

    await step("a place chosen there closes the drawer", async () => {
      await userEvent.click(screen.getByRole("menuitem", { name: "Vorlagen" }));
      await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    });
  },
};

/**
 * The shortcut on a narrow window, as a test: Strg B opens the drawer, and from inside the open
 * drawer, which is a dialog that holds the focus, the same keys close it again.
 */
export const PhoneShortcut: Story = {
  globals: { viewport: { value: "mobile2", isRotated: false } },
  parameters: { visual: phone },
  render: (args) => (
    <ShortcutProvider platform="other">
      <AppShell>
        <Entries {...args} />
        <Page />
      </AppShell>
    </ShortcutProvider>
  ),
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole("button", { name: "Seitenleiste" });
    await userEvent.keyboard("{Control>}b{/Control}");
    const drawer = await screen.findByRole("dialog", { name: "Hauptnavigation" });
    const customers = within(drawer).getByRole("link", { name: "Kunden" });
    customers.focus();
    await waitFor(() => expect(customers).toHaveFocus());
    await userEvent.keyboard("{Control>}b{/Control}");
    await waitFor(() => expect(trigger).toHaveAttribute("aria-expanded", "false"));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  },
};

/** The settings' own places: the second level of the navigation. */
const settings: readonly Required<Place>[] = [
  { name: "Betrieb", icon: Store01Icon },
  { name: "Team", icon: UserGroupIcon },
  { name: "Abrechnung", icon: CreditCardIcon },
  { name: "Benachrichtigungen", icon: Notification01Icon },
];

const places: readonly (Required<Place> & { page: Page })[] = [
  { page: "uebersicht", name: pages.uebersicht, icon: Home01Icon },
  { page: "posteingang", name: pages.posteingang, icon: InboxIcon },
  { page: "angebote", name: pages.angebote, icon: NoteEditIcon },
  { page: "rechnungen", name: pages.rechnungen, icon: Invoice01Icon },
  { page: "kunden", name: pages.kunden, icon: UserMultipleIcon },
];

/**
 * A sidebar on two levels: the app's places, and the settings' own list with a way back on
 * top. `inner` opens it on the settings, as a page under them loads. With `folds` the places
 * fold under „Arbeit“, and stay folded over a visit to the settings, as an app keeps them.
 */
function TwoLevels({
  inner = false,
  folds = false,
  ...props
}: Partial<SidebarProps> & { inner?: boolean; folds?: boolean }) {
  const [open, setOpen] = useState(true);
  const [at, setAt] = useState<string>(inner ? "Team" : "angebote");
  const [back, setBack] = useState<string>("angebote");
  const inSettings = settings.some((entry) => entry.name === at);
  const go = (next: string) => (event: MouseEvent) => {
    event.preventDefault();
    if (!inSettings) setBack(at);
    setAt(next);
  };
  return (
    <Sidebar aria-label="Hauptnavigation" {...props}>
      <SidebarHeader>
        <SidebarBrand href="#uebersicht" />
      </SidebarHeader>
      <SidebarContent level={inSettings ? 1 : 0}>
        {inSettings ? (
          <>
            <SidebarGroup>
              <SidebarBack href={`#${back}`} onClick={go(back)} />
            </SidebarGroup>
            <SidebarGroup title="Einstellungen">
              {settings.map(({ name, icon }) => (
                <SidebarItem
                  key={name}
                  icon={icon}
                  href={`#${name}`}
                  current={at === name}
                  onClick={go(name)}
                >
                  {name}
                </SidebarItem>
              ))}
            </SidebarGroup>
          </>
        ) : (
          <>
            <SidebarGroup
              title={folds ? "Arbeit" : undefined}
              collapsible={folds}
              open={open}
              onOpenChange={setOpen}
            >
              {places.map(({ page, name, icon }) => (
                <SidebarItem
                  key={page}
                  icon={icon}
                  href={`#${page}`}
                  current={at === page}
                  onClick={go(page)}
                >
                  {name}
                </SidebarItem>
              ))}
            </SidebarGroup>
            <SidebarGroup title="Betrieb">
              <SidebarItem icon={Settings01Icon} href="#Betrieb" onClick={go("Betrieb")}>
                {pages.einstellungen}
              </SidebarItem>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>
    </Sidebar>
  );
}

const toSettings = 'a[href="#Betrieb"]';
const wayBack = '[data-slot="sidebar-item"][data-back]';

/**
 * Two levels (`SidebarContent`'s `level`). „Einstellungen“ gives way to the settings' own list:
 * it is pushed in from the end, with the tint on its current entry at once.
 */
export const Levels: Story = {
  parameters: {
    visual: {
      motion: [
        { name: "push in", click: toSettings, frames: 8 },
        {
          name: "push in, then back",
          click: toSettings,
          frames: 10,
          then: { click: wayBack, at: 100 },
        },
      ],
    },
  },
  render: (args) => <TwoLevels {...args} />,
};

/**
 * A page under the settings, as it loads: the inner level stands still, „Zurück“ on top.
 * Pressed, the app's places come back from the start.
 */
export const LevelsInner: Story = {
  parameters: {
    visual: {
      target: wayBack,
      motion: [{ name: "push back", click: wayBack, frames: 8 }],
    },
  },
  render: (args) => <TwoLevels {...args} inner />,
};

/** The inner level on the rail: the way back is its arrow, named in a tooltip. */
export const LevelsRail: Story = {
  parameters: { visual: shell },
  render: (args) => (
    <AppShell defaultSidebarOpen={false}>
      <TwoLevels {...args} inner />
      <Page />
    </AppShell>
  ),
};

/**
 * Levels, as a test: a page that loads on a level shows it without an entrance; a change of
 * level mounts a new list that comes in from its side, and the focus goes from the entry that
 * left to the new level's current entry.
 */
export const LevelsKeyboard: Story = {
  render: (args) => <TwoLevels {...args} />,
  play: async ({ canvas, canvasElement, userEvent, step }) => {
    const list = () => canvasElement.querySelector<HTMLElement>('[data-slot="sidebar-list"]')!;

    await step("the level it loads on stands still", async () => {
      await expect(list()).not.toHaveAttribute("data-from");
      await expect(list().className).not.toContain("starting:");
    });

    await step(
      "into the settings: a new list from the end, the focus on its current entry",
      async () => {
        const first = list();
        const entry = canvas.getByRole("link", { name: "Einstellungen" });
        entry.focus();
        await userEvent.keyboard("{Enter}");
        await waitFor(() => expect(list()).toHaveAttribute("data-from", "end"));
        await expect(list()).not.toBe(first);
        const current = canvas.getByRole("link", { name: "Betrieb" });
        await expect(current).toHaveAttribute("aria-current", "page");
        await expect(current).toHaveFocus();
        // The tint is placed on the new list.
        await waitFor(() => expect(list()).toHaveAttribute("data-placed"));
      },
    );

    await step("back: the places from the start, the focus on the page left before", async () => {
      const back = canvas.getByRole("link", { name: "Zurück" });
      back.focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(list()).toHaveAttribute("data-from", "start"));
      await expect(canvas.getByRole("link", { name: "Angebote" })).toHaveFocus();
    });

    await step("a press elsewhere keeps the focus where it went", async () => {
      const outside = document.createElement("button");
      outside.textContent = "Außerhalb";
      canvasElement.append(outside);
      outside.focus();
      canvas.getByRole("link", { name: "Einstellungen" }).click();
      await waitFor(() => expect(list()).toHaveAttribute("data-from", "end"));
      await expect(outside).toHaveFocus();
      outside.remove();
    });
  },
};

/**
 * Levels over a folded group, as a test: the way back with the keyboard goes to the current
 * entry while its group is open, and to the group's name while the group hides it.
 */
export const LevelsFoldedKeyboard: Story = {
  render: (args) => <TwoLevels {...args} folds />,
  play: async ({ canvas, userEvent, step }) => {
    const group = () => canvas.getByRole("button", { name: "Arbeit" });
    const thereAndBack = async () => {
      canvas.getByRole("link", { name: "Einstellungen" }).focus();
      await userEvent.keyboard("{Enter}");
      const back = await canvas.findByRole("link", { name: "Zurück" });
      back.focus();
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(group()).toBeVisible());
    };

    await step("Open, the focus goes to the page left before", async () => {
      await thereAndBack();
      await expect(canvas.getByRole("link", { name: "Angebote" })).toHaveFocus();
    });

    await step("Folded, it goes to the group's name, which opens it", async () => {
      await userEvent.click(group());
      await waitFor(() => expect(canvas.queryByRole("link", { name: "Angebote" })).toBeNull());
      await thereAndBack();
      await expect(group()).toHaveFocus();
      await expect(group()).toHaveAttribute("aria-expanded", "false");
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(canvas.getByRole("link", { name: "Angebote" })).toBeVisible());
    });
  },
};
