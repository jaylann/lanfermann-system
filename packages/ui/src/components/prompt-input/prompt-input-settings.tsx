"use client";

import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
import { SlidersHorizontalIcon } from "@hugeicons/core-free-icons";
import { type ComponentProps, Fragment, type ReactNode, useId, useRef, useState } from "react";

import { Button } from "@/components/button/button";
import { Icon } from "@/components/icon/icon";
import {
  Popover,
  PopoverContent,
  type PopoverContentProps,
  PopoverTrigger,
} from "@/components/popover/popover";
import { drawn } from "@/internal/drawn";
import { EaseWidth } from "@/internal/ease-width";
import { ChevronDownGlyph } from "@/internal/glyphs";
import { cn } from "@/lib/cn";

import { MOST_PARTS } from "./fit-row";
import { usePrompt } from "./prompt-context";
import { SHEET_OFFSET } from "./prompt-input-options";

export type PromptInputSettingsProps = {
  /** What is set here: „Format und Größe“. It names the sheet, and the key before its summary. */
  label: string;
  /**
   * How the settings stand. As an array of short parts, the most telling first: `[shape, size,
   * quality]` reads „16:9 · 4K · Hoch“. In a tight row they go one by one, each whole and the last
   * one first; they are still read out. The dots between them are the key's, so leave out
   * separators of your own, and an empty part (`null`, `false`, `""`) is not there at all. Anything
   * else is one part, which goes whole: a text of several nodes goes in a fragment.
   */
  summary: ReactNode | readonly ReactNode[];
  /**
   * The main one drawn small before the summary (a shape's outline). In a tight row it goes before
   * the chips and the parts do, since the first part says the same, and stands for them where none
   * has room; without one a symbol of the kit's does.
   */
  picture?: ReactNode;
  /** The settings: a `PromptInputTiles` for each, or fields and sliders. */
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Whether the page behind the open sheet is locked (the default), as `Menu`'s `modal`: a press
   * beside the sheet closes it and does nothing else. With `false` it also acts on what it hits.
   */
  modal?: boolean;
  /** On the sheet: its width, which never goes past the window's. */
  className?: string;
} & Pick<PopoverContentProps, "align">;

/**
 * Several settings behind one key that says how they stand: the shape, size and quality of an
 * image, the length and loop of a sound. Its sheet stays open, so all of them are set in one go;
 * where the window is too low for it, it scrolls.
 * Put it in the prompt's `ButtonGroup`, beside the model it belongs to.
 */
export function PromptInputSettings({
  label,
  summary,
  picture,
  children,
  open,
  defaultOpen,
  onOpenChange,
  modal = true,
  align = "start",
  className,
}: PromptInputSettingsProps) {
  const prompt = usePrompt("PromptInputSettings");
  const parts = (Array.isArray(summary) ? (summary as readonly ReactNode[]) : [summary]).filter(
    (part) => drawn(part),
  ) as readonly ReactNode[];
  const { key, anchor, forget } = useHeldPlace();
  return (
    <Popover
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(opened) => {
        if (!opened) forget();
      }}
      modal={modal}
    >
      <PopoverTrigger
        ref={key}
        disabled={prompt.disabled}
        render={
          <Button
            data-slot="prompt-input-settings"
            className={cn(
              "font-normal",
              // With its words gone it is a key with one symbol, and their box has no width, so
              // that words that change unseen draw nothing over it.
              "prompt-wordless:min-w-(--control-md) prompt-wordless:gap-0 prompt-least:min-w-0",
              "**:data-[slot=ease-width]:prompt-wordless:m-0 **:data-[slot=ease-width]:prompt-wordless:w-0 **:data-[slot=ease-width]:prompt-wordless:p-0 **:data-[slot=ease-width]:prompt-wordless:transition-none",
            )}
          />
        }
      >
        <span className="sr-only">{`${label}: `}</span>
        {drawn(picture) ? (
          <span
            aria-hidden
            data-slot="prompt-input-settings-picture"
            className={cn("flex items-center", parts.length > 0 && "prompt-picture:hidden")}
          >
            {picture}
          </span>
        ) : (
          <Icon
            icon={SlidersHorizontalIcon}
            size={16}
            data-slot="prompt-input-settings-symbol"
            className={cn("text-fg-muted", parts.length > 0 && "hidden prompt-wordless:block")}
          />
        )}
        {/* A summary that gets shorter or longer eases the key to its new width: what stands after
            it in the row moves along instead of jumping under a sheet that is still open. */}
        <EaseWidth className="tabular-nums">
          <span data-slot="prompt-input-summary">
            {parts.map((part, index) => (
              <Fragment key={index}>
                {/* Before a part that is gone the space ends the line, and takes no room. */}
                {index === 0 ? null : " "}
                <span data-part={Math.min(index + 1, MOST_PARTS)}>
                  {index === 0 ? null : "· "}
                  {part}
                </span>
              </Fragment>
            ))}
          </span>
        </EaseWidth>
        <ChevronDownGlyph data-slot="prompt-input-chevron" className="text-fg-muted" />
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align={align}
        anchor={modal ? anchor : undefined}
        sideOffset={SHEET_OFFSET}
        // On a phone as far off the window's edge as a docked prompt stands.
        collisionPadding={12}
        // Over or under its key, as the row's menus: beside it, it would lie on the price and send.
        collisionAvoidance={{ fallbackAxisSide: "none" }}
        aria-label={label}
        className={cn(
          "max-h-(--available-height) w-88 max-w-(--available-width) gap-4 *:shrink-0",
          // A field or tile that takes the focus comes into view clear of the edge, ring and all.
          "scroll-py-4 overflow-y-auto overscroll-contain",
          className,
        )}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}

/**
 * Where a settings' sheet hangs: at its key, but sideways where the key stood when it opened. A
 * choice in the sheet changes the words on the key, and with them what has room in the row, which
 * may move the key; the tiles would move with it from under the finger that is choosing. Up and
 * down it follows the key, and in a window of another width it finds it again: it follows the key
 * until the frame after, since the row fits itself only once the window has its new width.
 */
function useHeldPlace() {
  const key = useRef<HTMLButtonElement>(null);
  const held = useRef<{ window: number; place?: DOMRect } | null>(null);
  const [anchor] = useState(() => () => {
    const element = key.current;
    if (!element) return null;
    return {
      contextElement: element,
      getBoundingClientRect: () => {
        const now = element.getBoundingClientRect();
        if (held.current?.window !== window.innerWidth) {
          const next: { window: number; place?: DOMRect } = { window: window.innerWidth };
          held.current = next;
          requestAnimationFrame(() =>
            requestAnimationFrame(() => (next.place = element.getBoundingClientRect())),
          );
        }
        const { left, width } = held.current.place ?? now;
        return new DOMRect(left, now.top, width, now.height);
      },
    };
  });
  const [forget] = useState(() => () => {
    held.current = null;
  });
  return { key, anchor, forget };
}

/** One tile: a value drawn small, or said in a word, with a fact under it. */
export interface PromptInputTile<Value extends string = string> {
  value: Value;
  /** „16:9“, „4K“, „Hoch“. */
  label: string;
  /** The value drawn small, over its label: the outline of a shape. */
  picture?: ReactNode;
  /** A fact to choose by, under the label: a price. */
  detail?: ReactNode;
  disabled?: boolean;
}

export type PromptInputTilesProps<Value extends string = string> = {
  /** What is chosen: „Format“, „Größe“. It stands over the tiles and names them. */
  label: string;
  items: readonly PromptInputTile<Value>[];
  /** The tile chosen, or `null` where the setting is none of them (a size of one's own). */
  value: Value | null;
  onValueChange: (value: Value) => void;
  /** How many stand in a row. Left out, all of them do, up to five. */
  columns?: number;
};

/**
 * One setting as small tiles, all in sight: a shape as its outline, a size with its price. One is
 * chosen, and the arrow keys move between them, as with radios. For up to about ten short values
 * in the sheet of a `PromptInputSettings`; longer names belong in a `Select`.
 */
export function PromptInputTiles<Value extends string = string>({
  label,
  items,
  value,
  onValueChange,
  columns = Math.min(items.length, 5),
}: PromptInputTilesProps<Value>) {
  const labelId = useId();
  return (
    <div data-slot="prompt-input-tiles" className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm font-medium text-fg-muted">
        {label}
      </span>
      <RadioGroupPrimitive
        aria-labelledby={labelId}
        value={value}
        onValueChange={(next: unknown) => {
          const item = items.find((each) => each.value === next);
          if (item) onValueChange(item.value);
        }}
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {items.map((item) => (
          <RadioPrimitive.Root
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            data-slot="prompt-input-tile"
            nativeButton
            render={<button type="button" />}
            className={cn(
              "group/tile relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 py-1.5 text-sm text-fg-body select-none",
              "inset-ring inset-ring-hairline transition-[background-color,box-shadow,scale] spring-seat",
              "hover:bg-hover hover:text-fg hover:spring-snap active:scale-(--motion-press-scale) active:spring-snap",
              "data-checked:bg-tint data-checked:text-fg data-checked:inset-ring-accent",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              "data-disabled:pointer-events-none data-disabled:text-on-disabled",
              "forced-colors:data-checked:[outline:2px_solid_Highlight]",
            )}
          >
            {item.picture === undefined ? null : (
              <span aria-hidden className="flex h-6 items-center justify-center">
                {item.picture}
              </span>
            )}
            <span className="max-w-full truncate leading-4 font-medium tabular-nums">
              {item.label}
            </span>
            {item.detail === undefined ? null : (
              <span className="leading-4 text-fg-muted tabular-nums group-data-checked/tile:text-fg-body">
                {item.detail}
              </span>
            )}
          </RadioPrimitive.Root>
        ))}
      </RadioGroupPrimitive>
    </div>
  );
}

export type PromptInputNoteProps = ComponentProps<"span"> & {
  /** Words before the figure, which give way first in a narrow row: „höchstens“. */
  label?: string;
};

/**
 * A quiet figure right before the send key: what sending costs at most, how much of the text's
 * limit is used. It stands at the row's end with send and never leaves it; its `label` goes
 * whole where there is no room for both, and is still read.
 */
export function PromptInputNote({ label, className, children, ...props }: PromptInputNoteProps) {
  return (
    <span
      data-slot="prompt-input-note"
      className={cn("text-sm whitespace-nowrap text-fg-muted tabular-nums", className)}
      {...props}
    >
      {label === undefined ? null : (
        <span data-slot="prompt-input-note-label" className="prompt-label:sr-only">
          {label}
        </span>
      )}
      <span data-slot="prompt-input-note-figure">{children}</span>
    </span>
  );
}
