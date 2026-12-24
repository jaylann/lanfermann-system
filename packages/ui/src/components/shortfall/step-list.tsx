"use client";

import { type ReactElement, useEffect, useRef, useState } from "react";

import { Menu, MenuCheckboxItem, MenuContent, MenuTrigger } from "@/components/menu/menu";
import { ScrollFade } from "@/components/scroll-fade/scroll-fade";

import type { Step } from "./gap";
import { isSeen, useKey, useSeenKey } from "./keys";
import { Brings, type View } from "./view";

/**
 * The list behind a key that stands for several steps: each by its name with what it brings, to be
 * picked there. The same behind „7 weitere“ of the fan and „10 Schritte“ of the measure. It stays open
 * while steps are picked; where they are many it scrolls, and fades where more wait. It closes when
 * its box takes another width and so another layout with a key of its own. The focus is then on the key
 * that has the step picked last.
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
  const { ref: key, handOn, onFocus, onBlur } = useKey(steps);
  const seenKey = useSeenKey();
  const last = useRef<string>(undefined);
  useEffect(() => {
    const element = key.current;
    if (!open || !element) return;
    const watch = new ResizeObserver(() => {
      if (!isSeen(element)) setOpen(false);
    });
    watch.observe(element);
    return () => watch.disconnect();
  }, [open, key]);
  // New data may have no use for the key while its list has the focus, which then goes on as the key's.
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = open;
  }, [open]);
  useEffect(() => {
    const element = key.current;
    return () => {
      // A frame later the keys that took its steps are there.
      if (element && isOpen.current) requestAnimationFrame(() => handOn(element));
    };
  }, [key, handOn]);
  const next = () => {
    if (!key.current || isSeen(key.current)) return true;
    const all = steps.map((step) => step.key);
    return (last.current && seenKey([last.current])) || seenKey(all) || true;
  };
  return (
    <Menu
      modal={false}
      open={open}
      onOpenChange={(opens) => {
        if (opens) last.current = undefined;
        setOpen(opens);
      }}
    >
      <MenuTrigger ref={key} onFocus={onFocus} onBlur={onBlur} render={trigger} />
      <MenuContent
        data-slot="shortfall-list"
        finalFocus={next}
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
              onCheckedChange={() => {
                last.current = step.key;
                view.toggle(step.key);
              }}
              detail={<Brings view={view} steps={[step]} />}
            >
              <span lang={step.lang} className="min-w-0 text-pretty whitespace-normal">
                {step.name}
              </span>
            </MenuCheckboxItem>
          ))}
        </ScrollFade>
      </MenuContent>
    </Menu>
  );
}
