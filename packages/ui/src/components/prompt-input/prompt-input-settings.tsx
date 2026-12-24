"use client";

import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";
import { type ComponentProps, type ReactNode, useId } from "react";

import { Button } from "@/components/button/button";
import {
  Popover,
  PopoverContent,
  type PopoverContentProps,
  PopoverTrigger,
} from "@/components/popover/popover";
import { EaseWidth } from "@/internal/ease-width";
import { ChevronDownGlyph } from "@/internal/glyphs";
import { cn } from "@/lib/cn";

import { usePrompt } from "./prompt-context";
import { SHEET_OFFSET } from "./prompt-input-options";

export type PromptInputSettingsProps = {
  /** What is set here: „Format und Größe“. It names the sheet, and the key before its summary. */
  label: string;
  /** How the settings stand, in a few short parts: „16:9 · 4K“. */
  summary: ReactNode;
  /** The main one drawn small before the summary (a shape's outline); not on a phone. */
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
  return (
    <Popover open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange} modal={modal}>
      <PopoverTrigger
        disabled={prompt.disabled}
        render={<Button data-slot="prompt-input-settings" className="font-normal" />}
      >
        <span className="sr-only">{`${label}: `}</span>
        {picture === undefined ? null : (
          <span aria-hidden className="flex items-center @max-[27rem]/prompt:hidden">
            {picture}
          </span>
        )}
        {/* A summary that gets shorter or longer eases the key to its new width: what stands after
            it in the row moves along instead of jumping under a sheet that is still open. */}
        <EaseWidth className="tabular-nums">{summary}</EaseWidth>
        <ChevronDownGlyph data-slot="prompt-input-chevron" className="text-fg-muted" />
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align={align}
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
      {label === undefined ? null : <span data-slot="prompt-input-note-label">{label}</span>}
      <span data-slot="prompt-input-note-figure">{children}</span>
    </span>
  );
}
