import type { Meta, StoryObj } from "@storybook/react-vite";
import { type MouseEvent, useEffect, useRef } from "react";
import { expect, fn, screen, waitFor } from "storybook/test";

import { FileDropArea, useDropTarget } from "@/components/file-drop-area/file-drop-area";
import { hangFilesOver } from "@/components/file-drop-area/story-browser";

import { BreadcrumbEllipsis } from "./breadcrumb-ellipsis";
import { BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, Breadcrumbs } from "./breadcrumbs";

const meta = {
  title: "Components/BreadcrumbEllipsis",
  component: BreadcrumbEllipsis,
  parameters: {
    layout: "padded",
    visual: { viewport: { width: 640, height: 280 } },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const FOLDED = [
  { label: "blogs", href: "#blogs" },
  { label: "2026", href: "#blogs/2026" },
  { label: "herbst", href: "#blogs/2026/herbst" },
];

type TrailProps = {
  /** The menu is open at first, so it shows in a still picture. */
  open?: boolean;
  /**
   * The page opens a place itself, as a file browser does in its transition: a plain click on a
   * folded place goes here instead of to the link.
   */
  onOpen?: (href: string) => void;
};

function Trail({ open = false, onOpen }: TrailProps) {
  const items = onOpen
    ? FOLDED.map((place) => ({
        ...place,
        onClick: (event: MouseEvent<HTMLAnchorElement>) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onOpen(place.href);
        },
      }))
    : FOLDED;
  return (
    <Breadcrumbs label="Ordner">
      <BreadcrumbItem>
        <BreadcrumbLink href="#">Dateien</BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbEllipsis items={items} defaultOpen={open} modal={false} />
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbLink href="#blogs/2026/herbst/building-gbar">building-gbar</BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbItem>
        <BreadcrumbPage>entwürfe</BreadcrumbPage>
      </BreadcrumbItem>
    </Breadcrumbs>
  );
}

/** A long trail folds its middle: „Dateien › … › building-gbar › entwürfe“. */
export const Default: Story = {
  parameters: {
    visual: { motion: [{ name: "open", click: '[data-slot="breadcrumb-ellipsis"]', frames: 8 }] },
  },
  render: () => <Trail />,
};

/** The folded places open as a menu of links, from the outside in. */
export const Open: Story = {
  parameters: {
    visual: { motion: [{ name: "close", click: '[data-slot="breadcrumb-ellipsis"]', frames: 6 }] },
  },
  render: () => <Trail open />,
};

/** A link of the trail that takes a drop, inside the drop area of a file browser. */
function DropLink({ id, children }: { id: string; children: string }) {
  const { dropProps } = useDropTarget({ id, label: `In ${children} ablegen` });
  return (
    <BreadcrumbLink href={`#${id}`} {...dropProps}>
      {children}
    </BreadcrumbLink>
  );
}

function DropTrail() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const link = box.current?.querySelector('[data-drop-target="blogs/2026"]');
    if (link) hangFilesOver(link);
  }, []);
  return (
    <div ref={box} className="w-full max-w-lg">
      <FileDropArea label="In entwürfe ablegen" onFiles={() => {}} className="h-40 p-4">
        <Breadcrumbs label="Ordner">
          <BreadcrumbItem>
            <DropLink id="">Dateien</DropLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <DropLink id="blogs/2026">2026</DropLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbPage>entwürfe</BreadcrumbPage>
          </BreadcrumbItem>
        </Breadcrumbs>
      </FileDropArea>
    </div>
  );
}

/** Files hang over a link of the trail: it wears the field's halo and the plate names it. */
export const DropOnALink: Story = {
  parameters: { visual: { viewport: { width: 640, height: 260 } } },
  render: () => <DropTrail />,
};

/** The key is a stop for Tab; Enter opens the folded places, each a link. */
export const Keyboard: Story = {
  render: () => <Trail />,
  play: async ({ canvas, userEvent, step }) => {
    await step("the ellipsis is the second stop and names itself", async () => {
      await userEvent.tab();
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Weitere Orte" })).toHaveFocus();
    });
    await step("Enter opens the folded places as links", async () => {
      await userEvent.keyboard("{Enter}");
      await waitFor(() => expect(document.querySelector('[role="menu"]')).toBeInTheDocument());
      const entries = [...document.querySelectorAll('[role="menuitem"]')];
      await expect(entries.map((entry) => entry.textContent)).toEqual(["blogs", "2026", "herbst"]);
      await expect(entries[1]).toHaveAttribute("href", "#blogs/2026");
    });
  },
};

/**
 * As a test: a folded place can take `onClick`, so the page opens it in its own transition, as it
 * opens the written-out places, and the link is not followed. Choosing it closes the menu.
 */
export const OpensInThePage: Story = {
  args: { onOpen: fn() },
  render: (args: TrailProps) => <Trail onOpen={args.onOpen} />,
  play: async ({ args, canvas, userEvent }) => {
    const { onOpen } = args as { onOpen: ReturnType<typeof fn> };
    const before = window.location.hash;
    await userEvent.click(canvas.getByRole("button", { name: "Weitere Orte" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "2026" }));
    await expect(onOpen).toHaveBeenCalledWith("#blogs/2026");
    await expect(onOpen).toHaveBeenCalledTimes(1);
    await expect(window.location.hash).toBe(before);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  },
};
