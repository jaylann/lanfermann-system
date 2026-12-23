import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { expect, screen, waitFor, within } from "storybook/test";

import { Button } from "@/components/button/button";
import { Card, CardContent, CardFooter } from "@/components/card/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/dialog/dialog";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/drawer/drawer";
import { FigureFrame } from "@/components/figure/figure";
import { Ground } from "@/components/ground/ground";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/popover/popover";

import { FunnelRiver } from "./funnel-river";
import { alone } from "./river-story-data";

const meta = {
  title: "Components/FunnelRiverSurfaces",
  parameters: { layout: "padded", visual: { viewport: { width: 1000, height: 1000 } } },
} satisfies Meta;

export default meta;
type Story = StoryObj;

const river = (on: string) => <FunnelRiver aria-label={`Downloads, ${on}`} data={alone} />;

const Place = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-2">
    <p className="text-sm font-medium text-fg">{name}</p>
    {children}
  </div>
);

/** The surfaces that lie in the page, and one of another ground. */
const Places = () => (
  <div className="grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] items-start gap-6">
    <Place name="Seite">{river("Seite")}</Place>
    <Place name="Karte und ihr Fuß">
      <Card>
        <CardContent>{river("Karte")}</CardContent>
        <CardFooter>
          <div className="w-full">{river("Fuß der Karte")}</div>
        </CardFooter>
      </Card>
    </Place>
    <Place name="Mulde, darin eine Karte">
      <div className="flex flex-col gap-4 rounded-xl bg-well p-4">
        {river("Mulde")}
        <Card>
          <CardContent>{river("Karte in der Mulde")}</CardContent>
        </Card>
      </div>
    </Place>
    <Place name="Rahmen">
      <FigureFrame className="block">{river("Rahmen")}</FigureFrame>
    </Place>
    <Place name="Grund Ink">
      <Card>
        <CardContent>
          <Ground ground="ink" className="rounded-lg p-4">
            {river("Ink")}
          </Ground>
        </CardContent>
      </Card>
    </Place>
  </div>
);

/** What a river mixes its tones with, and the colour of the nearest surface painted under it. */
function beds(within: ParentNode) {
  return [...within.querySelectorAll('[data-slot="funnel-river"]')].map((each) => {
    const probe = document.createElement("span");
    probe.style.backgroundColor = "var(--river-bed)";
    each.append(probe);
    const bed = getComputedStyle(probe).backgroundColor;
    probe.remove();
    let under: Element | null = each;
    let painted = "rgba(0, 0, 0, 0)";
    while (under && painted === "rgba(0, 0, 0, 0)") {
      painted = getComputedStyle(under).backgroundColor;
      under = under.parentElement;
    }
    return { on: each.getAttribute("aria-label"), bed, painted };
  });
}

/**
 * The river's tones are mixed with what it stands on (`--surface-below`), so the parts that step back
 * go towards that colour: the page, a card, its footer, a well, a frame, a ground of its own.
 */
export const Surfaces: Story = { render: () => <Places /> };

/** The same as a test, and on the sheets that open over the page. */
export const EverySurface: Story = {
  name: "Every surface",
  render: () => (
    <div className="flex flex-col gap-6">
      <div className="flex gap-3">
        <Drawer>
          <DrawerTrigger render={<Button />}>Schublade</DrawerTrigger>
          <DrawerContent>
            <DrawerTitle>Downloads in der Schublade.</DrawerTitle>
            <DrawerBody>
              {river("Schublade")}
              <Card>
                <CardContent>{river("Karte in der Schublade")}</CardContent>
              </Card>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
        <Dialog>
          <DialogTrigger render={<Button />}>Dialog</DialogTrigger>
          <DialogContent>
            <DialogTitle>Downloads im Dialog.</DialogTitle>
            <DialogBody>{river("Dialog")}</DialogBody>
          </DialogContent>
        </Dialog>
        <Popover>
          <PopoverTrigger render={<Button />}>Fenster</PopoverTrigger>
          <PopoverContent>
            <PopoverTitle>Downloads im Fenster.</PopoverTitle>
            {river("Fenster")}
          </PopoverContent>
        </Popover>
      </div>
      <Places />
    </div>
  ),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const inPage = beds(canvasElement);
    await expect(inPage).toHaveLength(7);
    for (const { on, bed, painted } of inPage)
      await expect(`${on} ${bed}`).toBe(`${on} ${painted}`);
    for (const [name, title, count] of [
      ["Schublade", "Downloads in der Schublade.", 2],
      ["Dialog", "Downloads im Dialog.", 1],
      ["Fenster", "Downloads im Fenster.", 1],
    ] as const) {
      await userEvent.click(canvas.getByRole("button", { name }));
      const sheet = await screen.findByRole("dialog", { name: title });
      await within(sheet).findByText(title);
      const inSheet = beds(sheet);
      await expect(inSheet).toHaveLength(count);
      for (const { on, bed, painted } of inSheet) {
        await expect(`${on} ${bed}`).toBe(`${on} ${painted}`);
      }
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(sheet).not.toBeInTheDocument());
    }
  },
};
