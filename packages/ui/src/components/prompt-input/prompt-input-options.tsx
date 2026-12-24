"use client";

import { Attachment01Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { type ReactNode, use, useId, useRef, useState } from "react";

import { Button } from "@/components/button/button";
import { ChipGroup } from "@/components/chip/chip-group";
import { chipRemoveKey } from "@/components/chip/chip-variants";
import { Icon } from "@/components/icon/icon";
import {
  Menu,
  MenuContent,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@/components/menu/menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/tooltip/tooltip";
import { CloseGlyph } from "@/internal/glyphs";
import { pictureColumn, Pictures } from "@/internal/list-pictures";
import { listItemIcon } from "@/internal/popup";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import { ChipsCounted, choiceOf, type PromptInputOption, usePrompt } from "./prompt-context";
import { PromptFileInput } from "./prompt-file-input";

/** How far a sheet of the prompt stands from its key: clear of the text's line above it. */
export const SHEET_OFFSET = 6;

/** The choices of one option as rows: none first, then each with its picture and its line. */
export function OptionRows({ option }: { option: PromptInputOption }) {
  const column = pictureColumn(option.choices);
  const row = (label: string, description: string | undefined) => (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="truncate">{label}</span>
      {description === undefined ? null : (
        <span className="text-sm text-fg-muted">{description}</span>
      )}
    </span>
  );
  return (
    <MenuRadioGroup
      value={choiceOf(option)?.value ?? null}
      onValueChange={(next: unknown) =>
        option.onValueChange(typeof next === "string" ? next : null)
      }
    >
      <MenuRadioItem value={null} label={option.none.label} closeOnClick>
        {row(option.none.label, option.none.description)}
      </MenuRadioItem>
      {option.heading === undefined ? null : <MenuGroupLabel>{option.heading}</MenuGroupLabel>}
      {option.choices.map((choice) => (
        <MenuRadioItem key={choice.value} value={choice.value} label={choice.label} closeOnClick>
          <Pictures
            mark={choice.mark}
            icon={choice.icon}
            column={column}
            size={16}
            slot="prompt-input-choice-pictures"
            className={listItemIcon}
          />
          {row(choice.label, choice.description)}
        </MenuRadioItem>
      ))}
    </MenuRadioGroup>
  );
}

export type PromptInputMenuProps = {
  /** The key's name. „Hinzufügen“, in the language of the nearest `LocaleProvider`. */
  label?: string;
  /** A first row that opens the file picker, in place of a `PromptInputAttach` in the row. */
  attach?: boolean;
  /** Rows of the page's own, before the options: `MenuItem`s, each with an `icon`. */
  children?: ReactNode;
  /** A quiet line at the foot: a fact about what is sent that is not chosen here. */
  note?: ReactNode;
  /** Whether the menu is open when it first shows. */
  defaultOpen?: boolean;
  /** Whether the page behind the open menu is locked (the default), as `Menu`'s `modal`. */
  modal?: boolean;
  className?: string;
};

/**
 * The + key at the start of a prompt's row: everything that can be added to the prompt and
 * usually is not, so the row holds only what is always there and what has been set. It lists the
 * prompt's `options`, each with what it is set to and its choices in a submenu; an option alone
 * shows its choices at once. What is set stands in the row as a chip (`PromptInputChosen`).
 *
 * Where the row is too narrow for the chips, the key says how many it holds.
 */
export function PromptInputMenu({
  label: labelProp,
  attach = false,
  children,
  note,
  defaultOpen,
  modal,
  className,
}: PromptInputMenuProps) {
  const { messages } = useLocale();
  const label = labelProp ?? messages.promptInput.add;
  const prompt = usePrompt("PromptInputMenu");
  const file = useRef<HTMLInputElement>(null);
  const noteId = useId();
  const { options } = prompt;
  const set = options.filter((option) => choiceOf(option)).length;
  const own = attach || (children !== undefined && children !== null && children !== false);
  const alone = !own && options.length === 1 ? options[0] : undefined;
  return (
    <>
      <Menu defaultOpen={defaultOpen} modal={modal}>
        <Tooltip>
          <TooltipTrigger
            render={
              <MenuTrigger
                id={prompt.menuId}
                disabled={prompt.disabled}
                render={
                  <Button
                    variant="quiet"
                    data-slot="prompt-input-menu"
                    data-set={set === 0 ? undefined : ""}
                    className={cn(
                      "group/add relative w-(--control-md) shrink-0 gap-1 rounded-[calc(var(--field-radius)-4px)] px-0 text-fg-muted hover:text-fg aria-expanded:text-fg",
                      "prompt-chips:data-set:w-auto prompt-chips:data-set:px-2 prompt-least:w-auto prompt-least:gap-0.5 prompt-least:px-2 prompt-least:data-set:px-1",
                      className,
                    )}
                  />
                }
              />
            }
          >
            <span className="sr-only">{label}</span>
            {/* `aria-expanded` is the menu's alone; `data-popup-open` is also set by the tooltip,
                which would show the cross over a menu that is shut. */}
            <Icon
              icon={PlusSignIcon}
              size={18}
              className="transition-[rotate] spring-seat group-aria-expanded/add:rotate-45 motion-reduce:transition-none"
            />
            {set === 0 ? null : (
              <span
                data-slot="prompt-input-menu-count"
                className="hidden tabular-nums prompt-chips:inline"
              >
                {set}
              </span>
            )}
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
        <MenuContent
          side="top"
          sideOffset={SHEET_OFFSET}
          aria-describedby={note === undefined ? undefined : noteId}
          className="min-w-56"
        >
          {attach ? (
            <MenuItem icon={Attachment01Icon} onClick={() => file.current?.click()}>
              {messages.promptInput.attach}
            </MenuItem>
          ) : null}
          {children}
          {own && options.length > 0 ? <MenuSeparator /> : null}
          {alone ? (
            <OptionRows option={alone} />
          ) : (
            options.map((option) => (
              <MenuSub key={option.id}>
                <MenuSubTrigger
                  icon={option.icon}
                  detail={choiceOf(option)?.label ?? option.none.label}
                >
                  {option.label}
                </MenuSubTrigger>
                <MenuSubContent className="max-w-80 min-w-56">
                  <OptionRows option={option} />
                </MenuSubContent>
              </MenuSub>
            ))
          )}
          {note === undefined ? null : (
            <>
              <MenuSeparator />
              <p id={noteId} className="px-2.5 py-1.5 text-sm text-fg-muted">
                {note}
              </p>
            </>
          )}
        </MenuContent>
      </Menu>
      {attach ? <PromptFileInput ref={file} /> : null}
    </>
  );
}

/** A name of so few letters is never cut on its chip: the longer ones beside it give way. */
const SHORT = 8;

/** One option that is set: its picture and name, which open its choices again, and a cross. */
function ChosenOption({ option }: { option: PromptInputOption }) {
  const { messages } = useLocale();
  const prompt = usePrompt("PromptInputChosen");
  const counted = use(ChipsCounted);
  const [open, setOpen] = useState(false);
  // Its menu would hang from nothing once the chip is in the + key, and open again with the room.
  if (open && counted) setOpen(false);
  const choice = choiceOf(option);
  if (!choice) return null;
  return (
    <span
      data-slot="prompt-input-option"
      data-short={choice.label.length <= SHORT ? "" : undefined}
      className={cn(
        "flex h-(--control-sm) max-w-40 min-w-0 items-center rounded-sm bg-surface-quiet pr-0.5 text-sm font-medium text-fg-body inset-ring inset-ring-current/15 forced-colors:outline prompt-names:pr-0",
        "transition-[opacity,scale] delay-75 spring-seat in-data-live:starting:scale-90 in-data-live:starting:opacity-0 motion-reduce:in-data-live:starting:scale-100",
      )}
    >
      <Menu open={open} onOpenChange={setOpen}>
        <Tooltip>
          <TooltipTrigger
            render={
              <MenuTrigger
                disabled={prompt.disabled}
                className="touch-target relative flex h-full min-w-0 items-center gap-1.5 rounded-[inherit] px-2 outline-offset-2 select-none hover:text-fg focus-visible:outline-2 focus-visible:outline-accent aria-expanded:text-fg data-disabled:text-on-disabled"
              />
            }
          >
            <span className="sr-only">{`${option.label}: `}</span>
            <Pictures
              mark={choice.mark}
              icon={choice.icon ?? option.icon}
              column={0}
              size={14}
              slot="prompt-input-option-pictures"
              className="text-fg-muted"
            />
            <span data-slot="prompt-input-option-label" className="truncate prompt-names:sr-only">
              {choice.label}
            </span>
          </TooltipTrigger>
          <TooltipContent>{`${option.label}: ${choice.label}`}</TooltipContent>
        </Tooltip>
        <MenuContent
          side="top"
          sideOffset={SHEET_OFFSET + 3}
          aria-label={option.label}
          // Closed because the chip went into the + key, the keyboard goes there too.
          finalFocus={() => (counted ? document.getElementById(prompt.menuId) : true)}
          className="max-w-80 min-w-56"
        >
          <OptionRows option={option} />
        </MenuContent>
      </Menu>
      <button
        type="button"
        data-slot="prompt-input-option-remove"
        aria-label={messages.promptInput.remove(choice.label)}
        disabled={prompt.disabled}
        onClick={(event) => {
          // The key is about to go: the keyboard goes on from the + key, which adds it again.
          if (event.currentTarget === document.activeElement) {
            document.getElementById(prompt.menuId)?.focus();
          }
          option.onValueChange(null);
        }}
        className={cn(chipRemoveKey, "-ml-1 prompt-names:hidden")}
      >
        <CloseGlyph width={8} height={8} />
      </button>
    </span>
  );
}

export type PromptInputChosenProps = { className?: string };

/**
 * What has been set in the + menu, as flat chips: the choice's picture and name, and a cross
 * that takes it back. Pressing the name opens its choices. What is not set takes no room. In a
 * narrow row the chips show their picture alone, and on a phone they stand in the + menu, whose
 * key says how many there are.
 */
export function PromptInputChosen({ className }: PromptInputChosenProps) {
  const { messages } = useLocale();
  const { options } = usePrompt("PromptInputChosen");
  const set = options.filter((option) => choiceOf(option));
  return (
    <ChipGroup
      aria-label={messages.promptInput.chosen}
      data-slot="prompt-input-chosen"
      className={cn(
        // Never narrower than what its chips need: a short one its whole width, a longer one 5rem.
        "min-w-min shrink-[100000] flex-nowrap empty:hidden",
        "[&_[data-slot=prompt-input-option]]:shrink [&>[data-slot=chip-place]]:min-w-0 [&>[data-slot=chip-place]]:shrink",
        "[&>[data-slot=chip-place]:has([data-short])]:shrink-0",
        // A track from 5rem up to the chip's own width: the place then counts as 5rem in the
        // group's least width, where a line of text would count whole.
        "[&>[data-slot=chip-place]:not(:has([data-short]))]:grid [&>[data-slot=chip-place]:not(:has([data-short]))]:min-w-20 [&>[data-slot=chip-place]:not(:has([data-short]))]:grid-cols-[minmax(5rem,max-content)]",
        "prompt-names:[&>[data-slot=chip-place]:not(:has([data-short]))]:min-w-0 prompt-names:[&>[data-slot=chip-place]:not(:has([data-short]))]:grid-cols-[max-content]",
        "prompt-names:min-w-0 prompt-names:shrink-0",
        // Out of the row, but not `display: none`: measuring the row (fit-row.ts) would else
        // make them come in again each time.
        "prompt-chips:invisible prompt-chips:absolute prompt-chips:size-0 prompt-chips:overflow-hidden",
        // While the row is measured, and the price's words are gone, they count as narrow as they
        // can get: their names are cut before they go.
        "prompt-fitting:prompt-label:w-min",
        className,
      )}
    >
      {set.map((option) => (
        <ChosenOption key={option.id} option={option} />
      ))}
    </ChipGroup>
  );
}
