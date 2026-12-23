"use client";

import { type ReactElement, useEffect, useRef, useState } from "react";

import { Menu, MenuCheckboxItem, MenuContent, MenuTrigger } from "@/components/menu/menu";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";

import type { Step } from "./gap";
import { Brings, type View } from "./view";

const isSeen = (element: Element) => element.getClientRects().length > 0;

/** The key to a list that is shown in place of one that is hidden now. */
const seenKey = (key: Element | null) =>
  key && !isSeen(key)
    ? [
        ...(key
          .closest("[data-slot=shortfall]")
          ?.querySelectorAll<HTMLElement>("[data-slot=shortfall-more]") ?? []),
      ].find(isSeen)
    : undefined;

/**
 * The list behind a key that stands for several steps: each by its name with what it brings, to be
 * picked there. The same behind „7 weitere“ of the fan and „10 Schritte“ of the measure. It stays open
 * while steps are picked; where they are many it scrolls, and fades where more wait. It closes when
 * its box takes another width and so another layout with a key of its own, which has the focus then.
 */
export function StepList({
  view,
  steps,
  trigger,
}: {
  view: View;
  steps: readonly Step[];
  /** The key that opens it. */
  trigger: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const key = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const element = key.current;
    if (!open || !element) return;
    const watch = new ResizeObserver(() => {
      if (!isSeen(element)) setOpen(false);
    });
    watch.observe(element);
    return () => watch.disconnect();
  }, [open]);
  return (
    <Menu modal={false} open={open} onOpenChange={setOpen}>
      <MenuTrigger ref={key} render={trigger} />
      <MenuContent
        data-slot="shortfall-list"
        finalFocus={() => seenKey(key.current) ?? true}
        align="start"
        // As far from the window's edge as a page's own content: on a phone it spans that.
        collisionPadding={16}
        // Beside a chart it moves over only as far as it has to, and leaves the chart in sight.
        collisionAvoidance={{ align: "shift", fallbackAxisSide: "none" }}
        className="w-96 max-w-[calc(100vw-2rem)] overflow-hidden p-0 data-closed:in-data-anchor-hidden:invisible"
      >
        <ScrollFade className="max-h-[min(24rem,var(--available-height))] p-1">
          {steps.map((step) => (
            <MenuCheckboxItem
              key={step.key}
              checked={view.picked.has(step.key)}
              onCheckedChange={() => view.toggle(step.key)}
              detail={<Brings view={view} steps={[step]} />}
            >
              <span className="min-w-0 text-pretty whitespace-normal">{step.name}</span>
            </MenuCheckboxItem>
          ))}
        </ScrollFade>
      </MenuContent>
    </Menu>
  );
}
