"use client";

import { ArrowUp02Icon, Attachment01Icon } from "@hugeicons/core-free-icons";
import {
  Children,
  type ClipboardEvent,
  type ComponentProps,
  type DragEvent,
  isValidElement,
  type KeyboardEvent,
  type ReactElement,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { AttachmentVariantContext } from "@/components/attachment/attachment";
import { Button } from "@/components/button/button";
import { ChipGroup } from "@/components/chip/chip-group";
import { type FileRejection, sortFiles } from "@/components/file-upload/files";
import { Grow } from "@/components/grow/grow";
import { Icon } from "@/components/icon/icon";
import { useScrollEdges } from "@/components/scroll-fade/use-scroll-edges";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/tooltip/tooltip";
import {
  fieldShellDock,
  fieldShellDockFocus,
  fieldShellGrowing,
  focusFieldControl,
} from "@/internal/field";
import { StopGlyph } from "@/internal/glyphs";
import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";
import { useMediaQuery } from "@/lib/use-media-query";
import { useLocale } from "@/locale/locale";

import { fitRow, fitScript, type FittedRow } from "./fit-row";
import { promptKey, TOUCH_ONLY } from "./keys";
import {
  ChipsCounted,
  PromptContext,
  type PromptContextValue,
  type PromptInputOption,
  usePrompt,
} from "./prompt-context";
import { PromptFileInput } from "./prompt-file-input";

export type PromptInputProps = Omit<
  ComponentProps<"form">,
  "onSubmit" | "defaultValue" | "onChange"
> & {
  /** The text (controlled). */
  value?: string;
  /** The text at first. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /**
   * Sends the prompt: called with the text, trimmed. The field is emptied at once; when the
   * promise rejects, the text comes back if nothing new was typed.
   */
  onSubmit?: (text: string) => void | Promise<void>;
  /** An answer is being written: the send key is the stop key. The field stays open. */
  running?: boolean;
  /** Halts the answer being written. */
  onStop?: () => void;
  /** Files that were chosen, dropped or pasted and are of a kind and size it takes. */
  onFilesAdded?: (files: File[]) => void;
  /** Files it did not take, each with its reason. */
  onReject?: (rejections: FileRejection[]) => void;
  /** As on a file input: `.pdf,image/*`. */
  accept?: string;
  /** The largest size a file may have, in bytes. */
  maxSize?: number;
  disabled?: boolean;
  /**
   * What can be added to the prompt besides its text and files, and usually is not: a style, a
   * project. A `PromptInputMenu` lists them behind its + key, a `PromptInputChosen` shows those
   * that are set as chips. What is always set (the model) is a key of its own in the row.
   */
  options?: readonly PromptInputOption[];
  /**
   * What the field is cut as. `field` (the default): a socket in the page, like every text
   * field. `dock`: one raised surface that floats over the page it belongs to, like an
   * `ActionBar`, for a composer docked at the foot of a list or a grid. The page places it
   * (`sticky bottom-0`, a width); a toast is kept off it with `useToasterLift`.
   */
  surface?: "field" | "dock";
  /**
   * For a `dock`: with the caret in it, wear the accent's edge and a field's halo, as a `field`
   * always does. Off by default: the caret alone says that the dock is typed into, and the
   * surface stays as it is. A file hanging over the dock shows the halo either way.
   */
  focusHalo?: boolean;
};

const NO_OPTIONS: readonly PromptInputOption[] = [];

/**
 * The field a prompt to an assistant is written in: one socket that holds the text, the files
 * attached to it, the attach key and the send key, so the halo goes around all of it. Put a
 * `PromptInputAttachments`, a `PromptInputTextarea` and `PromptInputActions` (with a
 * `PromptInputAttach` and a `PromptInputSubmit`) inside.
 *
 * The text stands on top and the keys in a row of their own under it, the paper clip at the
 * left and send at the right, where there is room for more keys (Justin, 2026-11-19).
 * For a prompt with more to set than files, see `PromptInputActions`.
 *
 * Enter sends and Shift+Enter breaks the line; on a screen that is only touched, Enter breaks
 * the line and the key sends. A word being composed (Japanese, Chinese) is never sent. While
 * an answer is written (`running`) the send key is the stop key, in the same place, and the
 * field stays open, so the next prompt can be written; Enter waits.
 *
 * The field grows with its text up to about ten lines and then scrolls; its height follows on
 * `settle`, and the line being typed is readable from its first frame. Files come by the attach
 * key, by a drop on the field (it wears the halo while one hangs over it) and by paste. It
 * sorts them by kind and size and hands them on; it does not upload.
 */
export function PromptInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSubmit,
  running = false,
  onStop,
  onFilesAdded,
  onReject,
  accept,
  maxSize,
  disabled = false,
  options = NO_OPTIONS,
  surface = "field",
  focusHalo = false,
  className,
  children,
  ...props
}: PromptInputProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp ?? own;
  const setValue = (next: string) => {
    setOwn(next);
    onValueChange?.(next);
  };
  const [attachments, setAttachmentCount] = useState(0);
  const removeLastRef = useRef<(() => void) | undefined>(undefined);
  const setAttachments = useCallback((count: number, removeLast: (() => void) | undefined) => {
    setAttachmentCount(count);
    removeLastRef.current = removeLast;
  }, []);
  const [dragging, setDragging] = useState(false);
  const drags = useRef(0);
  // A screen that is only touched (no mouse, no trackpad). False on the server.
  const touchOnly = useMediaQuery(TOUCH_ONLY);
  const textareaId = useId();
  const menuId = useId();
  const canSend = !disabled && (value.trim() !== "" || attachments > 0);

  // The text as it stands now, for a send that fails later; null once the prompt is gone.
  const latest = useRef<string | null>(value);
  useLayoutEffect(() => {
    latest.current = value;
    return () => {
      latest.current = null;
    };
  });

  const focusText = () => document.getElementById(textareaId)?.focus();

  const send = () => {
    if (running || !canSend) return;
    const sent = value;
    setValue("");
    const result = onSubmit?.(sent.trim());
    if (result instanceof Promise) {
      result.catch(() => {
        // Not sent: what was typed comes back, unless something new has been typed since.
        if (latest.current === "") setValue(sent);
      });
    }
  };

  const addFiles = (files: readonly File[]) => {
    if (disabled || files.length === 0) return;
    const { accepted, rejected } = sortFiles(files, { accept, maxSize, multiple: true });
    if (accepted.length > 0) onFilesAdded?.(accepted);
    if (rejected.length > 0) onReject?.(rejected);
  };

  const context: PromptContextValue = {
    value,
    setValue,
    running,
    disabled,
    canSend,
    touchOnly,
    textareaId,
    menuId,
    send,
    stop: () => onStop?.(),
    addFiles,
    accept,
    options,
    setAttachments,
    removeLast: () => {
      if (!removeLastRef.current) return false;
      removeLastRef.current();
      return true;
    },
    focusText,
  };

  const hasFiles = (event: DragEvent) => event.dataTransfer.types.includes("Files");
  // The caller's own handlers are heard first; spread onto the form they would replace these.
  const { onDragEnter, onDragOver, onDragLeave, onDrop, ...rest } = props;

  return (
    <PromptContext value={context}>
      <form
        data-slot="prompt-input"
        data-surface={surface}
        data-running={running ? "" : undefined}
        data-dragging={dragging ? "" : undefined}
        className={cn("@container/prompt w-full min-w-0", className)}
        onSubmit={(event) => {
          // A form in a sheet opened from one of the keys sends itself, not the prompt.
          if (event.target !== event.currentTarget) return;
          event.preventDefault();
          send();
        }}
        // A file let go over the field is taken; the browser must never open it instead. A
        // count of enters and leaves, so moving over the keys inside does not flicker the halo.
        onDragEnter={(event) => {
          onDragEnter?.(event);
          if (!hasFiles(event) || disabled) return;
          event.preventDefault();
          drags.current += 1;
          setDragging(true);
        }}
        onDragOver={(event) => {
          onDragOver?.(event);
          if (!hasFiles(event)) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = disabled ? "none" : "copy";
        }}
        onDragLeave={(event) => {
          onDragLeave?.(event);
          if (!hasFiles(event)) return;
          drags.current = Math.max(0, drags.current - 1);
          if (drags.current === 0) setDragging(false);
        }}
        onDrop={(event) => {
          onDrop?.(event);
          if (!hasFiles(event)) return;
          event.preventDefault();
          drags.current = 0;
          setDragging(false);
          addFiles([...event.dataTransfer.files]);
          focusText();
        }}
        {...rest}
      >
        <Grow
          data-slot="prompt-input-field"
          // The field eases to a new height with its text held at its foot: the line being
          // typed is there from its first frame, and only the top edge moves.
          className={cn(
            surface === "dock" ? fieldShellDock : fieldShellGrowing,
            surface === "dock" && focusHalo && fieldShellDockFocus,
            "flex flex-col justify-end rounded-xl [--field-pad:0.75rem] [--field-radius:var(--radius-xl)]",
            surface === "dock"
              ? "in-data-dragging:depth-dock-focus"
              : "in-data-dragging:depth-field-focus",
          )}
          // A grid (its areas are in assistant.css); as a utility, so it beats Grow's own box.
          contentClassName="grid p-1"
          // A press in a sheet opened from one of the keys reaches here as well, through React's
          // tree: only one on the field itself goes to the text.
          onMouseDown={(event) => {
            if (event.currentTarget.contains(event.target as Node)) focusFieldControl(event);
          }}
        >
          {children}
        </Grow>
      </form>
    </PromptContext>
  );
}

export type PromptInputTextareaProps = Omit<
  ComponentProps<"textarea">,
  "value" | "defaultValue" | "id"
> & {
  /** The name of the field for assistive tech, where no label stands beside it. */
  label?: string;
};

/** The text and its look, the same for the field and for the copy it is measured by. */
const textLook =
  "col-start-1 row-start-1 min-w-0 px-2 py-2 text-control leading-6 break-words whitespace-pre-wrap pointer-coarse:text-base";

/**
 * The text of the prompt. It grows with what is written, measured from a copy of the text laid
 * out beside it, so it grows the same in every browser, up to about ten lines; then it scrolls
 * and fades at its top where more stands above.
 */
export function PromptInputTextarea({
  label,
  className,
  onChange,
  onKeyDown,
  onPaste,
  placeholder,
  ref,
  ...props
}: PromptInputTextareaProps) {
  const { messages } = useLocale();
  const prompt = usePrompt("PromptInputTextarea");
  const area = useRef<HTMLTextAreaElement>(null);
  useScrollEdges(area, "y");

  const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "Backspace" && prompt.value === "" && !event.repeat) {
      if (prompt.removeLast()) event.preventDefault();
      return;
    }
    const outcome = promptKey(event.nativeEvent, {
      touchOnly: prompt.touchOnly,
      running: prompt.running,
    });
    if (outcome === "type") return;
    event.preventDefault();
    if (outcome === "send") prompt.send();
  };

  const paste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    onPaste?.(event);
    if (event.defaultPrevented) return;
    const files = [...event.clipboardData.files];
    // Text is pasted as text; only files are taken from it.
    if (files.length === 0) return;
    event.preventDefault();
    prompt.addFiles(files);
  };

  return (
    <div data-slot="prompt-input-text" className="grid min-w-0 [grid-area:text]">
      <textarea
        ref={mergeRefs(area, ref)}
        id={prompt.textareaId}
        data-slot="prompt-input-textarea"
        data-field-control=""
        data-disabled={prompt.disabled ? "" : undefined}
        data-scroll-fade="y"
        data-fade-edges="start"
        aria-label={label ?? messages.promptInput.label}
        rows={1}
        value={prompt.value}
        disabled={prompt.disabled}
        placeholder={placeholder}
        enterKeyHint={prompt.touchOnly ? "enter" : "send"}
        onChange={(event) => {
          onChange?.(event);
          prompt.setValue(event.target.value);
        }}
        onKeyDown={keyDown}
        onPaste={paste}
        className={cn(
          textLook,
          "h-full resize-none overflow-y-auto bg-transparent text-fg",
          "placeholder:text-fg-muted placeholder:italic focus:outline-hidden",
          "data-disabled:text-on-disabled",
          className,
        )}
        {...props}
      />
      {/*
        The copy the field is measured by: the same text in the same look, unseen. Its height,
        up to the limit, is the field's; a last empty line needs a character to have a height.
        Standing for the placeholder it is in italics as well: those break elsewhere than upright words.
      */}
      <div
        aria-hidden
        data-slot="prompt-input-measure"
        className={cn(
          textLook,
          "invisible max-h-60 overflow-hidden text-fg",
          prompt.value === "" && "italic",
        )}
      >
        {prompt.value || placeholder || " "}
        {"​"}
      </div>
    </div>
  );
}

export type PromptInputActionsProps = ComponentProps<"div"> & {
  /**
   * The nonce of a Content Security Policy that allows inline scripts only with one, for the script
   * that fits the server's row before the first paint. Without it such a page shows the row by a
   * few fixed widths until React is there.
   */
  nonce?: string;
};

/**
 * The keys of the prompt, in one row that never becomes two: what can be added at its start
 * (`PromptInputAttach`, or `PromptInputMenu`), then a `ButtonGroup` with the model and its
 * settings (a `Select`, a `PromptInputSettings`), what has been set (`PromptInputChosen`), and at
 * its end what it costs (`PromptInputNote`) and send.
 *
 * Where it gets tight, things give way by the room there is, in this order: the words of the note,
 * the names on the chips, the keys' chevrons, the picture before the settings, the chips themselves
 * (into the + menu, which counts them), the settings from their last part down to two, the model's
 * name down to a width it can be told by, those two, and last the rest of the name. All of it is
 * still read out. A key or a text of your own counts at its full width, and the parts above give
 * way for it: keep it short, or let a text take what is left (`w-0 min-w-16 flex-1 truncate`).
 */
export function PromptInputActions({
  className,
  children,
  nonce,
  ref,
  ...props
}: PromptInputActionsProps) {
  const row = useRef<FittedRow>(null);
  const [counted, setCounted] = useState(false);
  // The script is part of the server's page alone: React would warn about one it never runs.
  const served = useSyncExternalStore(noChange, inBrowser, onServer);
  useLayoutEffect(() => {
    const element = row.current;
    if (!element) return;
    element.stopFitting?.();
    element.stopFitting = undefined;
    const hear = (gone: string) => setCounted(gone.includes("chips"));
    hear(element.getAttribute("data-gone") ?? "");
    return fitRow(element, hear);
  }, []);
  return (
    <div
      ref={mergeRefs(row, ref)}
      data-slot="prompt-input-actions"
      className={cn("touch-row", rowFitting, className)}
      // `data-gone`, which the server's script writes before React is there.
      suppressHydrationWarning
      {...props}
    >
      <ChipsCounted value={counted}>{children}</ChipsCounted>
      {served ? (
        <script
          nonce={nonce}
          // Its source, which the browser's build may write another way than the server's.
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: fitScript() }}
        />
      ) : null}
    </div>
  );
}

const noChange = () => () => {};
const inBrowser = () => false;
const onServer = () => true;

/**
 * The fittings in the row give way instead of pushing send out: each by its first key alone (the
 * model), whose words are cut to the room there is, down to its picture; the keys after it stay whole. A
 * select in the row is as wide as its words. In a tight row the keys lose their chevrons and some
 * padding. (The first key is asked for as button-group.css does: an open popup puts hidden siblings
 * beside its key, so `:first-child` would change with it. A select's key is asked for by the value
 * in it: a `TooltipTrigger` round the key writes its own `data-slot` over the select's.)
 */
const rowFitting = [
  "*:data-[slot=button-group]:min-w-0 *:data-[slot=button-group]:shrink",
  "**:has-[>[data-slot=select-value]]:min-w-0",
  "[&>[data-slot=button-group]>[data-group-key]:not([data-group-key]~*)]:min-w-[calc(1rem+16px)] [&>[data-slot=button-group]>[data-group-key]:not([data-group-key]~*)]:shrink",
  "**:data-group-key:prompt-tight:px-2 **:data-group-key:prompt-least:px-1",
  "**:data-[slot=select-icon]:prompt-tight:hidden **:data-[slot=prompt-input-chevron]:prompt-tight:hidden",
  "[&>[data-slot=button-group]>[data-group-key]:not([data-group-key]~*)]:prompt-least:min-w-[calc(0.5rem+16px)]",
].join(" ");

/** A quiet key inside the field, cut concentric to its corner. */
const innerKey = "rounded-[calc(var(--field-radius)-4px)]";

export type PromptInputAttachProps = Omit<
  ComponentProps<"button">,
  "children" | "onClick" | "type"
> & {
  label?: string;
};

/**
 * The paper clip: opens the file picker. What is chosen is sorted like a drop and handed to
 * `onFilesAdded`; the same file can be chosen again.
 */
export function PromptInputAttach({
  label: labelProp,
  className,
  disabled,
  ...props
}: PromptInputAttachProps) {
  const { messages } = useLocale();
  const label = labelProp ?? messages.promptInput.attach;
  const prompt = usePrompt("PromptInputAttach");
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              {...props}
              iconOnly
              variant="quiet"
              aria-label={label}
              data-slot="prompt-input-attach"
              disabled={prompt.disabled || disabled}
              onClick={() => input.current?.click()}
              className={cn(innerKey, "text-fg-muted hover:text-fg", className)}
            >
              <Icon icon={Attachment01Icon} size={16} />
            </Button>
          }
        />
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
      <PromptFileInput ref={input} />
    </>
  );
}

export type PromptInputSubmitProps = {
  sendLabel?: string;
  stopLabel?: string;
  className?: string;
};

/**
 * The send key, the committed key of the prompt. With nothing to send it lies flat and stands
 * up with the first word. While an answer is written it is the stop key, in the same place and
 * size: the arrow shrinks away and the square seats. Pressing it keeps the keyboard in the text.
 */
export function PromptInputSubmit({ sendLabel, stopLabel, className }: PromptInputSubmitProps) {
  const { messages } = useLocale();
  const prompt = usePrompt("PromptInputSubmit");
  const label = prompt.running
    ? (stopLabel ?? messages.promptInput.stop)
    : (sendLabel ?? messages.promptInput.send);
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            iconOnly
            variant="primary"
            aria-label={label}
            data-slot="prompt-input-submit"
            type={prompt.running ? "button" : "submit"}
            disabled={!prompt.running && !prompt.canSend}
            focusableWhenDisabled
            // Stop only stops. When `onStop` ends `running` at once, the key is a submit key
            // again by the time the browser acts on this click, and would send what is typed.
            onClick={
              prompt.running
                ? (event) => {
                    event.preventDefault();
                    prompt.stop();
                  }
                : undefined
            }
            // The press does not take the keyboard from the text, so a phone's keyboard stays.
            onMouseDown={(event) => {
              if (document.activeElement?.id === prompt.textareaId) event.preventDefault();
            }}
            className={cn(innerKey, className)}
          >
            <span className="grid place-items-center *:col-start-1 *:row-start-1">
              <Icon icon={ArrowUp02Icon} size={16} data-slot="prompt-input-send-symbol" />
              <StopGlyph width={12} height={12} data-slot="prompt-input-stop-symbol" />
            </span>
          </Button>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export type PromptInputAttachmentsProps = Omit<ComponentProps<"div">, "children"> & {
  /** `Attachment`s, each with a `key`: they are chips here. */
  children?: ReactElement | ReactElement[] | false | null;
  label?: string;
};

/**
 * The files attached to the prompt, as chips above the text (a `ChipGroup`). One that joins
 * takes its place and seats; one taken away fades where it stood while the others glide into its
 * place. Backspace in the empty text takes the last one away. Empty, the row takes no room.
 */
export function PromptInputAttachments({
  label,
  className,
  children,
  ...props
}: PromptInputAttachmentsProps) {
  const { messages } = useLocale();
  const prompt = usePrompt("PromptInputAttachments");
  const items = useMemo(
    () =>
      Children.toArray(children).filter(isValidElement) as ReactElement<{
        onRemove?: () => void;
      }>[],
    [children],
  );
  const last = items.at(-1)?.props.onRemove;
  const { setAttachments } = prompt;
  // Before the browser paints, so the send key stands up with the first file.
  useLayoutEffect(() => setAttachments(items.length, last), [setAttachments, items.length, last]);
  useLayoutEffect(() => () => setAttachments(0, undefined), [setAttachments]);
  return (
    <AttachmentVariantContext value="chip">
      <ChipGroup
        aria-label={label ?? messages.promptInput.attachments}
        data-slot="prompt-input-attachments"
        className={cn("px-1 pt-1 pb-0.5 empty:hidden", className)}
        {...props}
      >
        {items}
      </ChipGroup>
    </AttachmentVariantContext>
  );
}
