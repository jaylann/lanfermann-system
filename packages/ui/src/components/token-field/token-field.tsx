"use client";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { Alert02Icon } from "@hugeicons/core-free-icons";
import {
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
  useEffect,
  useEffectEvent,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal, flushSync } from "react-dom";

import { chipFace, type ChipVariant } from "@/components/chip/chip-variants";
import { useGround, useGroundMode } from "@/components/ground/ground";
import { Icon, type IconSvgElement } from "@/components/icon/icon";
import {
  listGroupLabel,
  listItem,
  listItemDetail,
  listItemIcon,
  listScroll,
  listSheet,
  popupMotion,
} from "@/internal/popup";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import {
  ANCHOR,
  chipRanges,
  filterOptions,
  fitSegments,
  isPlainContent,
  joinSegments,
  missingAnchors,
  offsetOf,
  oneLine,
  opensList,
  plainBreaks,
  pointAt,
  readValue,
  splitTokens,
  TOKEN_ATTRIBUTE,
  tokenRanges,
  type TokenSegment,
  triggerQuery,
} from "./token-text";

/** One value the trigger's list offers. */
export type TokenFieldOption = {
  /** The token's text as it goes into the value: „{{trigger.stars}}“. */
  value: string;
  /** Its words in the list: „Sterne“. */
  label: string;
  /** The group it is listed under: „Neue Bewertung“. */
  group?: string;
  /** A 16px symbol before the words. Give every option one or none. */
  icon?: IconSvgElement;
  /** Quiet words at the row's end: a type, „Zahl“. */
  hint?: string;
  /** More words it is found by. */
  keywords?: readonly string[];
};

/** How a token found in the text is drawn: as one chip in the line. */
export type TokenFieldToken = {
  /** Its words: „Neue Bewertung › Sterne“. Plain text, or words with marks of their own. */
  label: ReactNode;
  /** What assistive tech reads for it, where `label` is not plain text. */
  text?: string;
  /** A 12px symbol before the words. */
  icon?: IconSvgElement;
  /**
   * `warning` for a token that reads nothing (a step that is gone): drawn in the warning's
   * colours, with the warning's symbol where it has none of its own.
   */
  tone?: "neutral" | "warning";
  /** Shown on hover: what the token is, in a sentence. */
  title?: string;
};

/** What a `TokenField`'s `ref` can do. */
export type TokenFieldHandle = {
  /** Puts the focus in the field, the caret where it last stood. */
  focus(): void;
  /**
   * Inserts text as if it were pasted (its tokens become chips), where the caret last stood,
   * or at the end before the field ever had the focus, and leaves the caret after it. One step
   * of undo. All of it or nothing: where it would not fit under `maxLength` (or the field is
   * disabled or read only) nothing goes in and it returns `false`; `true` once it went in.
   */
  insert(text: string): boolean;
};

export type TokenFieldProps = {
  /**
   * The text, tokens as their raw text, line breaks as `\n`. A zero-width space (U+200B) is
   * dropped: the field uses it to hold the caret beside chips, and reads it as nothing. With
   * `multiline={false}` a line break in it is drawn as a space, and goes back as one once the
   * text is changed.
   *
   * A new value from outside redraws the text, keeping the caret at its place in the text. That
   * redraw is not in the browser's undo history, so undo right after it misbehaves: to put text
   * into a field that has the focus, use `insert()` on the `ref`.
   */
  value: string;
  /**
   * Called with the new text whenever it changes, and only then. The field is controlled: if the
   * next render brings another value (the change refused, or rewritten), the field shows that.
   */
  onValueChange: (next: string) => void;
  /**
   * Finds the tokens in the text, e.g. `/\{\{[^{}\n]*\}\}/g`. Every match that `renderToken`
   * draws is one chip.
   */
  pattern: RegExp;
  /**
   * How a token found in the text is drawn; `null` leaves it as text. Keep it stable (a
   * function outside the component, or `useCallback`): the chips are drawn from it on every
   * render, and a token it starts or stops drawing is only seen once the text changes.
   */
  renderToken: (raw: string) => TokenFieldToken | null;
  /** What the trigger offers. Without options there is no list. */
  options?: readonly TokenFieldOption[];
  /** What opens the list at a word's start. Default „/“. */
  trigger?: string;
  /**
   * Many lines (the default): Enter breaks the line. `false`: one line; Enter adds nothing and
   * pasted line breaks become spaces.
   */
  multiline?: boolean;
  /** An example in italics while the field is empty, never a label. */
  placeholder?: string;
  disabled?: boolean;
  /** It can be read, selected and copied, not changed. */
  readOnly?: boolean;
  /**
   * The most characters the text may hold, tokens counted by their raw text. What would go
   * beyond is refused; a paste is cut to fit, before a token that does not fit whole. Text from
   * an input method is cut back when its composition ends.
   */
  maxLength?: number;
  /**
   * `flat` (the default): the chips are drawn like a `Badge`, quiet in the text. `plug`: raised,
   * like a `Chip` on its own.
   */
  chipVariant?: ChipVariant;
  /** Said in the list when nothing matches. Name what was looked for, not the mechanism. */
  empty?: ReactNode;
  /** The name of the list, for assistive tech. */
  listLabel?: string;
  /** Classes for the field as a whole: its width, or more room to start with (`min-h-24`). */
  className?: string;
  id?: string;
  /** Submits the text with a form, under this name. */
  name?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  ref?: Ref<TokenFieldHandle>;
};

/** The box a chip stands in: one line tall, set at the line's top, so a chip never moves the line. */
const HOST_CLASS = "inline-flex h-[1lh] max-w-full items-center align-top";

/** The props Base UI's field hands the control it renders. */
type ControlRender = Extract<
  NonNullable<FieldPrimitive.Control.Props["render"]>,
  (...args: never[]) => unknown
>;
// What the field also hands over at runtime for its `<input>`, beyond the HTML attributes it types.
type ControlProps = Parameters<ControlRender>[0] & {
  value?: unknown;
  disabled?: unknown;
  name?: string;
};

/**
 * A text field in which values are inserted as chips: a template for a message („Sterne:
 * {{trigger.stars}} von 5“), a prompt that names what it reads. The value is a plain string;
 * every match of `pattern` that `renderToken` draws is shown as one chip in the line, and is
 * deleted and stepped over as one. Typing the `trigger` („/“) at a word's start opens a list at
 * the caret: type to filter, the arrows to move, Enter or Tab to insert the highlighted value,
 * Escape to close the list (and only the list).
 *
 * It looks and behaves like a `Textarea` that grows with its text up to about twelve lines.
 * Inside a `Field` it picks up the label, description and validity. Its control is not a native
 * input, so give it a `FieldLabel nativeLabel={false} render={<div />}`, as for a `Select`;
 * outside a `Field`, an `aria-label`.
 *
 * Undo and redo are the browser's own, for typing, pasting, deleting and inserting alike.
 *
 * Known limits: Safari, undoing the deletion of a chip that was inserted in the same session,
 * also takes back the insertion. A key that an input method sends while it composes (key code
 * 229) never moves the list, as Safari's Enter that confirms a word must not insert a value; a
 * phone keyboard that sends every key so cannot walk the list by keys (a tap on a row works).
 */
export function TokenField({ value, disabled = false, id, name, ...props }: TokenFieldProps) {
  return (
    <FieldPrimitive.Control
      value={value}
      disabled={disabled}
      id={id}
      name={name}
      render={(control, state) => (
        <TokenFieldEditor {...props} value={value} control={control} disabled={state.disabled} />
      )}
    />
  );
}

type EditorProps = Omit<TokenFieldProps, "disabled" | "id" | "name"> & {
  control: ControlProps;
  disabled: boolean;
};

/** The token elements in the field and the key each chip is drawn under, for React. */
class Hosts {
  private list: ReadonlyArray<{ element: HTMLElement; key: number }> = [];
  private readonly keys = new WeakMap<HTMLElement, number>();
  private next = 0;
  private readonly listeners = new Set<() => void>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  get = () => this.list;

  private members = new Set<HTMLElement>();

  has(element: HTMLElement): boolean {
    return this.members.has(element);
  }

  set(elements: readonly HTMLElement[]): void {
    const same =
      elements.length === this.list.length &&
      elements.every((element, index) => this.list[index]?.element === element);
    if (same) return;
    this.list = elements.map((element) => {
      let key = this.keys.get(element);
      if (key === undefined) {
        key = this.next++;
        this.keys.set(element, key);
      }
      return { element, key };
    });
    this.members = new Set(elements);
    for (const listener of this.listeners) listener();
  }
}

const NO_HOSTS: ReadonlyArray<{ element: HTMLElement; key: number }> = [];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * A token element as HTML, for `insertHTML`. Its chip is drawn into it, and it is made
 * uneditable, once it is in place (`syncChips`). Not before: Safari drops `contenteditable` from
 * inserted markup and puts it back on undo, before it takes the insertion back, and then cannot
 * take back an element that cannot be edited: undoing a paste would leave its chips behind.
 */
function tokenHtml(raw: string): string {
  // The zero-width space keeps the browser from dropping an element with nothing in it.
  return `<span ${TOKEN_ATTRIBUTE}="${escapeHtml(raw)}" data-slot="token-field-token" class="${HOST_CLASS}">\u200b</span>`;
}

/** Segments as HTML: text escaped, line breaks as `<br>`, tokens as their elements. */
function segmentsHtml(segments: readonly TokenSegment[], closeLine: boolean): string {
  let html = segments
    .map((segment) =>
      segment.kind === "token"
        ? tokenHtml(segment.raw)
        : segment.text.split("\n").map(escapeHtml).join("<br>"),
    )
    .join("");
  // A break that ends the content draws no line: one more makes the new last line show.
  if (closeLine && html.endsWith("<br>")) html += "<br>";
  return html;
}

/**
 * The place in the text under a point of the window, for a drop: the standard call where the
 * browser has it, WebKit's older one where not (Chrome before 128).
 */
function pointFromXY(x: number, y: number): { node: Node; offset: number } | null {
  // Typed as always there; at runtime either may be missing.
  const standard: unknown = Reflect.get(document, "caretPositionFromPoint");
  if (typeof standard === "function") {
    const position = document.caretPositionFromPoint(x, y);
    return position ? { node: position.offsetNode, offset: position.offset } : null;
  }
  const older: unknown = Reflect.get(document, "caretRangeFromPoint");
  if (typeof older === "function") {
    const range = document.caretRangeFromPoint(x, y);
    return range ? { node: range.startContainer, offset: range.startOffset } : null;
  }
  return null;
}

/** A token element, as the field draws one from its value. */
function tokenElement(raw: string): HTMLSpanElement {
  const span = document.createElement("span");
  span.contentEditable = "false";
  span.setAttribute(TOKEN_ATTRIBUTE, raw);
  span.dataset.slot = "token-field-token";
  span.className = HOST_CLASS;
  return span;
}

/** The content of a value: text, a `<br>` per break, token elements, and the unseen last `<br>`. */
function contentOf(segments: readonly TokenSegment[]): Node[] {
  const nodes: Node[] = [];
  for (const segment of segments) {
    if (segment.kind === "token") {
      nodes.push(tokenElement(segment.raw));
      continue;
    }
    segment.text.split("\n").forEach((line, index) => {
      if (index > 0) nodes.push(document.createElement("br"));
      if (line !== "") nodes.push(document.createTextNode(line));
    });
  }
  // A break that ends its block draws no line; this one lets the last line show when the value
  // ends in a break, and gives the caret a place after a token at the very end.
  nodes.push(document.createElement("br"));
  return nodes;
}

function TokenFieldEditor({
  value,
  onValueChange,
  pattern,
  renderToken,
  options,
  trigger = "/",
  multiline = true,
  placeholder,
  disabled,
  readOnly = false,
  maxLength,
  chipVariant = "flat",
  empty,
  listLabel,
  className,
  control,
  ref,
  ...aria
}: EditorProps) {
  const {
    ref: controlRef,
    value: _value,
    defaultValue: _defaultValue,
    onChange: _onChange,
    onKeyDown: _onKeyDown,
    disabled: _disabled,
    name,
    autoFocus: _autoFocus,
    onFocus: controlFocus,
    onBlur: controlBlur,
    className: _className,
    "aria-describedby": describedBy,
    ...controlProps
  } = control;
  const { messages } = useLocale();
  const ground = useGround();
  const groundMode = useGroundMode();
  const rootRef = useRef<HTMLDivElement>(null);
  // The text the content says, as last told to the caller (or as last drawn from `value`).
  const emitted = useRef<string | null>(null);
  // A change the field makes itself through the browser's editing commands is in progress.
  const applying = useRef(false);
  const composing = useRef(false);
  // The value is being drawn from inside React's effect, where chips cannot be drawn at once.
  const drawing = useRef(false);
  // Where the caret stood when the field last had it: for `insert`, and to put it back when the
  // focus comes back other than by a press.
  const lastRange = useRef<[number, number] | null>(null);
  // A press in the field is under way: the focus it brings puts the caret where it pressed.
  const pressing = useRef(false);
  // Where the open list's trigger stands, for the anchor the list hangs from.
  const listTrigger = useRef<[number, number]>([0, 0]);
  const [hosts] = useState(() => new Hosts());
  const chips = useSyncExternalStore(hosts.subscribe, hosts.get, () => NO_HOSTS);
  const [list, setList] = useState<{ start: number; query: string } | null>(null);
  const [highlight, setHighlight] = useState(0);
  // Bumped after the field tells its caller a change: the render that follows compares the
  // caller's value with what the field said, even where the caller did not render at all.
  const [, setTold] = useState(0);
  // The text the server draws, and the first render on the client, before the chips come: the
  // value as plain text. Kept as it was, so React never touches the content again.
  const [serverText] = useState(() => (multiline ? value : oneLine(value)));
  const listId = useId();
  const hintId = useId();
  const editable = !disabled && !readOnly;
  const offered = options !== undefined && options.length > 0 && editable;
  const groups = useMemo(
    () => (list === null || options === undefined ? [] : filterOptions(options, list.query)),
    [list, options],
  );
  const flat = groups.flatMap((group) => group.options);
  const indexOf = new Map(flat.map((option, index) => [option, index]));
  const open = list !== null && offered;
  const active = open ? flat[Math.min(highlight, flat.length - 1)] : undefined;
  const optionId = (index: number) => `${listId}-option-${index}`;
  const listboxId = `${listId}-listbox`;

  const [anchor] = useState(() => ({
    getBoundingClientRect: (): DOMRect => {
      const root = rootRef.current;
      if (!root) return new DOMRect();
      const from = pointAt(root, listTrigger.current[0]);
      const to = pointAt(root, listTrigger.current[1]);
      if (from.container instanceof Node && to.container instanceof Node) {
        const range = document.createRange();
        range.setStart(from.container, from.offset);
        range.setEnd(to.container, to.offset);
        const rect = range.getBoundingClientRect();
        if (rect.width > 0 || rect.height > 0) return rect;
      }
      return root.getBoundingClientRect();
    },
    get contextElement() {
      return rootRef.current ?? undefined;
    },
  }));

  const isToken = (raw: string) => renderToken(raw) !== null;

  /** The selection as value offsets, if it is in the field. */
  const selectionOffsets = (): [number, number] | null => {
    const root = rootRef.current;
    const selection = document.getSelection();
    if (!root || !selection || selection.rangeCount === 0) return null;
    const range = selection.getRangeAt(0);
    if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return null;
    return [
      offsetOf(root, { container: range.startContainer, offset: range.startOffset }),
      offsetOf(root, { container: range.endContainer, offset: range.endOffset }),
    ];
  };

  /** Selects value offsets in the field (a caret where `end` is left out). */
  const select = (start: number, end = start) => {
    const root = rootRef.current;
    const selection = document.getSelection();
    if (!root || !selection) return;
    const from = pointAt(root, start);
    const to = pointAt(root, end);
    if (!(from.container instanceof Node) || !(to.container instanceof Node)) return;
    const range = document.createRange();
    range.setStart(from.container, from.offset);
    range.setEnd(to.container, to.offset);
    selection.removeAllRanges();
    selection.addRange(range);
  };

  /**
   * Runs one of the browser's editing commands. `execCommand` is deprecated, but it is the only
   * way to change editable content that the browser keeps in its undo history: a change written
   * to the DOM directly could not be undone with ⌘Z, and would confuse the history after it.
   */
  const run = (command: string, argument?: string): boolean => {
    applying.current = true;
    try {
      return document.execCommand(command, false, argument);
    } finally {
      applying.current = false;
    }
  };

  /**
   * Draws the content of `text` anew (on one line, its breaks as spaces), keeping the caret
   * where it stood in the text, or putting it at `caret`. Outside the undo history. It leaves
   * `emitted` alone: whoever calls it says whether the caller already knows the text.
   */
  const fill = (text: string, caret?: number) => {
    const root = rootRef.current;
    if (!root) return;
    const drawn = multiline ? text : oneLine(text);
    const kept = document.activeElement === root ? selectionOffsets() : null;
    root.replaceChildren(...contentOf(splitTokens(drawn, pattern, isToken)));
    syncChips();
    if (caret !== undefined) select(Math.min(caret, drawn.length));
    else if (kept) select(Math.min(kept[0], drawn.length), Math.min(kept[1], drawn.length));
  };

  /**
   * Keeps a chip drawn in every token element the content holds: after typing, deleting, undo
   * and redo, which take token elements away and bring them back.
   */
  const syncChips = () => {
    const root = rootRef.current;
    if (!root) return;
    const elements = Array.from(root.querySelectorAll<HTMLElement>(`[${TOKEN_ATTRIBUTE}]`));
    let restyled = false;
    for (const element of elements) {
      // Safari drops `contenteditable` from inserted markup.
      if (element.getAttribute("contenteditable") !== "false") {
        element.contentEditable = "false";
        restyled = true;
      }
      if (element.className !== HOST_CLASS) element.className = HOST_CLASS;
      // New here (inserted, or brought back by undo): what it holds is not React's chip.
      if (!hosts.has(element)) element.replaceChildren();
    }
    // An anchor beside every token with no text there (see `ANCHOR`). Written directly, outside
    // the undo history: an anchor reads as nothing, so one that undo leaves behind changes no
    // value.
    for (const { token, side } of missingAnchors(root)) {
      if (!(token instanceof Node)) continue;
      const anchor = document.createTextNode(ANCHOR);
      root.insertBefore(anchor, side === "before" ? token : token.nextSibling);
    }
    // Safari reads what can be edited from the styles, which it brings up to date only when
    // asked: until then a token just made uneditable would still take the caret (and what is
    // typed next would go into it, taking the space before it with it).
    if (restyled) void root.offsetHeight;
    if (drawing.current) {
      hosts.set(elements);
      return;
    }
    // The chips are drawn now, before the caret is placed beside them: Safari would keep a caret
    // placed first but type nowhere (or over the space before the chip) once a chip was drawn
    // next to it.
    flushSync(() => hosts.set(elements));
  };

  /** Tells the caller the text, if it changed. */
  const emit = () => {
    const root = rootRef.current;
    if (!root) return;
    const next = readValue(root);
    if (next === emitted.current) return;
    emitted.current = next;
    onValueChange(next);
    setTold((count) => count + 1);
  };

  /** Room left under `maxLength` once the selection is replaced. */
  const room = (): number => {
    const root = rootRef.current;
    if (maxLength === undefined || !root) return Number.POSITIVE_INFINITY;
    const length = readValue(root).length;
    const selection = selectionOffsets() ?? [length, length];
    return maxLength - (length - (selection[1] - selection[0]));
  };

  /**
   * Inserts plain text over the selection as one step of undo: line breaks as breaks (spaces on
   * one line), tokens as chips, cut to the room `maxLength` leaves.
   */
  const insertPlain = (raw: string, whole = false): boolean => {
    const root = rootRef.current;
    if (!root) return false;
    let text = plainBreaks(raw);
    if (!multiline) text = oneLine(text);
    const segments = fitSegments(splitTokens(text, pattern, isToken), room());
    const fitted = joinSegments(segments);
    // All or nothing where asked (`insert`, a choice from the list): a value cut short would be
    // another value, a token cut short no token at all.
    if (whole && fitted !== text) return false;
    text = fitted;
    if (text === "") return false;
    const before = readValue(root);
    const [start, end] = selectionOffsets() ?? [before.length, before.length];
    const expected = before.slice(0, start) + text + before.slice(end);
    const done =
      segments.every((segment) => segment.kind === "text") && !text.includes("\n")
        ? run("insertText", text)
        : run("insertHTML", segmentsHtml(segments, end === before.length));
    syncChips();
    if (!done || readValue(root) !== expected) {
      // The browser refused, or left the text other than asked (an engine keeps a break more at
      // the end, say): draw what was asked. That step is lost to undo; the text is not.
      fill(expected, start + text.length);
      return true;
    }
    // After inserted markup a browser may leave the caret inside the last token element: put it
    // after what went in.
    select(start + text.length);
    return true;
  };

  /** Deletes the selection as one step of undo, or, where the browser refuses, directly. */
  const deleteSelection = () => {
    const root = rootRef.current;
    const selection = selectionOffsets();
    if (!root || !selection) return;
    const before = readValue(root);
    const expected = before.slice(0, selection[0]) + before.slice(selection[1]);
    const done = run("delete");
    syncChips();
    if (!done || readValue(root) !== expected) fill(expected, selection[0]);
  };

  /**
   * Cuts back what an input method composed beyond `maxLength`: a composition cannot be refused
   * while it is under way. What is over comes off its end, just before the caret.
   */
  const trimComposed = () => {
    const root = rootRef.current;
    if (!root || maxLength === undefined) return;
    const over = readValue(root).length - maxLength;
    const selection = selectionOffsets();
    if (over <= 0 || !selection || selection[0] !== selection[1]) return;
    select(Math.max(0, selection[0] - over), selection[0]);
    deleteSelection();
  };

  /** Turns a token just completed by typing into its chip. */
  const chipTyped = () => {
    const root = rootRef.current;
    const selection = selectionOffsets();
    if (!root || !selection || selection[0] !== selection[1]) return;
    const caret = selection[0];
    const text = readValue(root);
    const drawn = chipRanges(root);
    const completed = tokenRanges(splitTokens(text, pattern, isToken)).find(
      ([from, to]) =>
        from <= caret - 1 &&
        caret - 1 < to &&
        !drawn.some(([start, end]) => start === from && end === to),
    );
    if (!completed) return;
    const [from, to] = completed;
    select(from, to);
    // Refused, the token stays text: the value is the same either way.
    run("insertHTML", tokenHtml(text.slice(from, to)));
    syncChips();
    if (readValue(root) !== text) fill(text, caret);
    else select(caret);
  };

  /** Opens the list for a trigger just typed, or follows the caret and the query in it. */
  const followList = (typed: string | null) => {
    const root = rootRef.current;
    if (!root || !offered) return;
    const selection = selectionOffsets();
    if (!selection || selection[0] !== selection[1]) {
      if (list !== null) setList(null);
      return;
    }
    const caret = selection[0];
    const text = readValue(root);
    if (typed !== null && typed !== "" && opensList(text, caret, trigger)) {
      listTrigger.current = [caret - trigger.length, caret];
      setList({ start: caret - trigger.length, query: "" });
      setHighlight(0);
      return;
    }
    if (list === null) return;
    const query = triggerQuery(text, list.start, caret, trigger, chipRanges(root));
    if (query === null) {
      setList(null);
    } else if (query !== list.query) {
      setList({ start: list.start, query });
      setHighlight(0);
    }
  };

  /** Everything that follows a change to the content. */
  const afterChange = (inputType: string, typed: string | null) => {
    const root = rootRef.current;
    if (!root) return;
    // Something the field never makes got in (a block, a styled element): draw the text anew.
    if (!isPlainContent(root)) fill(readValue(root));
    if (
      inputType === "insertText" ||
      inputType === "insertReplacementText" ||
      inputType === "insertCompositionText"
    ) {
      chipTyped();
    }
    syncChips();
    emit();
    followList(inputType === "insertText" ? typed : null);
  };

  const choose = (option: TokenFieldOption) => {
    const root = rootRef.current;
    if (!root || list === null) return;
    const selection = selectionOffsets();
    const caret = selection?.[1] ?? list.start + trigger.length + list.query.length;
    select(list.start, caret);
    if (room() < option.value.length) {
      select(caret);
      setList(null);
      return;
    }
    insertPlain(option.value, true);
    afterChange("insertFromChoice", null);
    // Last: `afterChange` follows the list still open in this render, and a value that starts
    // with the trigger would read as its query.
    setList(null);
  };

  // Draws the value as content: at first, and whenever it differs from what the field last said
  // (a value from outside, or the caller refused or rewrote a change). Typing does not redraw:
  // the content is the browser's then. Nor does an input method's composition, which a redraw
  // would break off.
  const drawValue = useEffectEvent(() => {
    if (value === emitted.current || composing.current) return;
    emitted.current = value;
    // React cannot draw the chips synchronously from inside its own effect; it draws them right
    // after it, before the browser paints.
    drawing.current = true;
    try {
      fill(value);
    } finally {
      drawing.current = false;
    }
  });
  // After every render, not only when `value` changes: a caller that refuses a change keeps
  // `value` as it was, and the field must show it again (`emit` makes that render happen).
  useLayoutEffect(() => {
    drawValue();
  });

  const onBeforeInput = useEffectEvent((event: InputEvent) => {
    // Safari announces the field's own editing commands too.
    if (applying.current) return;
    if (!editable) {
      event.preventDefault();
      return;
    }
    const type = event.inputType;
    if (type.startsWith("format")) {
      // Bold, italic and the like: the value is plain text.
      event.preventDefault();
      return;
    }
    if (type === "insertParagraph" || type === "insertLineBreak") {
      event.preventDefault();
      if (multiline && room() >= 1) {
        if (!run("insertLineBreak")) insertPlain("\n");
        afterChange("insertLineBreak", null);
      }
      return;
    }
    if (type === "insertText" || type === "insertReplacementText") {
      const data = event.data ?? event.dataTransfer?.getData("text/plain") ?? "";
      if (data.length > room()) event.preventDefault();
    }
  });

  const onSelectionChange = useEffectEvent(() => {
    const root = rootRef.current;
    if (!root || document.activeElement !== root) return;
    const selection = document.getSelection();
    const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    // A caret inside a chip (Chrome's End key puts it there) goes after the chip: nothing can be
    // typed in it.
    if (selection && range?.collapsed) {
      const node = range.startContainer;
      const host = (node instanceof Element ? node : node.parentElement)?.closest(
        `[${TOKEN_ATTRIBUTE}]`,
      );
      if (host && host.parentNode && root.contains(host)) {
        selection.collapse(
          host.parentNode,
          Array.from(host.parentNode.childNodes).indexOf(host) + 1,
        );
        return;
      }
    }
    lastRange.current = selectionOffsets();
    // A chip inside the selection shows it: the browser paints no selection over it.
    for (const { element } of hosts.get()) {
      const inside = range !== null && !range.collapsed && range.intersectsNode(element);
      element.toggleAttribute("data-selected", inside);
    }
    followList(null);
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const before = (event: InputEvent) => onBeforeInput(event);
    const selection = () => onSelectionChange();
    root.addEventListener("beforeinput", before);
    document.addEventListener("selectionchange", selection);
    return () => {
      root.removeEventListener("beforeinput", before);
      document.removeEventListener("selectionchange", selection);
    };
  }, []);

  // Safari keeps a caret beside a token element where it stood, but no longer lets it type once
  // the chip was drawn into that element: the same caret, set again, types.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const selection = document.getSelection();
    if (!root || !selection || selection.rangeCount === 0 || document.activeElement !== root) {
      return;
    }
    const range = selection.getRangeAt(0);
    if (!root.contains(range.startContainer)) return;
    selection.setBaseAndExtent(
      range.startContainer,
      range.startOffset,
      range.endContainer,
      range.endOffset,
    );
  }, [chips]);

  // The highlighted row stays in view as the arrows walk the list.
  useEffect(() => {
    if (!open) return;
    document.getElementById(`${listId}-option-${highlight}`)?.scrollIntoView({ block: "nearest" });
  }, [open, highlight, listId]);

  useImperativeHandle(ref, () => ({
    focus: () => rootRef.current?.focus(),
    insert: (text: string) => {
      const root = rootRef.current;
      if (!root || !editable) return false;
      root.focus();
      const length = readValue(root).length;
      const [start, end] = lastRange.current ?? [length, length];
      select(Math.min(start, length), Math.min(end, length));
      if (!insertPlain(text, true)) return false;
      afterChange("insertFromInsert", null);
      return true;
    },
  }));

  const handleInput = (event: FormEvent<HTMLDivElement>) => {
    if (applying.current || composing.current) return;
    const native = event.nativeEvent;
    if (native instanceof InputEvent) {
      if (native.isComposing) return;
      afterChange(native.inputType, native.data);
    } else {
      afterChange("", null);
    }
  };

  /**
   * Where the next or the last step from the caret lands in the value: over a whole token, or
   * one character. `null` at the value's edge.
   */
  const stepFrom = (caret: number, direction: 1 | -1): number | null => {
    const root = rootRef.current;
    if (!root) return null;
    const length = readValue(root).length;
    const token = chipRanges(root).find(([from, to]) =>
      direction === 1 ? from === caret : to === caret,
    );
    if (token) return direction === 1 ? token[1] : token[0];
    const next = caret + direction;
    return next < 0 || next > length ? null : next;
  };

  /**
   * The arrows and the deleting keys beside an anchor, which the browser would treat as a
   * character: a press there would seem to do nothing. Returns whether it took the key.
   */
  const keyBesideAnchor = (event: KeyboardEvent<HTMLDivElement>): boolean => {
    const root = rootRef.current;
    const selection = document.getSelection();
    if (!root || !selection || selection.rangeCount === 0 || !editable) return false;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return false;
    const range = selection.getRangeAt(0);
    const node = range.startContainer;
    if (!range.collapsed || !(node instanceof Text)) return false;
    const afterAnchor = node.data.slice(0, range.startOffset).endsWith(ANCHOR);
    const beforeAnchor = node.data.slice(range.startOffset).startsWith(ANCHOR);
    const caret = offsetOf(root, { container: node, offset: range.startOffset });
    const backward = event.key === "ArrowLeft" || event.key === "Backspace";
    const forward = event.key === "ArrowRight" || event.key === "Delete";
    if (!((backward && afterAnchor) || (forward && beforeAnchor))) return false;
    const target = stepFrom(caret, backward ? -1 : 1);
    const arrow = event.key === "ArrowLeft" || event.key === "ArrowRight";
    const beside = backward ? node.previousSibling : node.nextSibling;
    const host = beside instanceof Element && beside.hasAttribute(TOKEN_ATTRIBUTE) ? beside : null;
    if (!arrow && host?.parentNode) {
      // A token beside the anchor: the caret goes right beside the token element and the
      // browser deletes it, as it deletes one anywhere else. Safari can undo only its own
      // deletion of an element that cannot be edited, not one of a range around it.
      const index = Array.from(host.parentNode.childNodes).indexOf(host);
      selection.collapse(host.parentNode, backward ? index + 1 : index);
      return false;
    }
    event.preventDefault();
    if (target === null) return true;
    if (arrow) {
      select(target);
      return true;
    }
    // Deleting takes the anchor with the character or the token beside it, in one step.
    const edge = pointAt(root, target);
    if (!(edge.container instanceof Node)) return true;
    const doomed = document.createRange();
    if (backward) {
      doomed.setStart(edge.container, edge.offset);
      doomed.setEnd(node, range.startOffset);
    } else {
      doomed.setStart(node, range.startOffset);
      doomed.setEnd(edge.container, edge.offset);
    }
    selection.removeAllRanges();
    selection.addRange(doomed);
    deleteSelection();
    afterChange(backward ? "deleteContentBackward" : "deleteContentForward", null);
    return true;
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // A key pressed while a word is composed picks the word (Safari sends 229 after it ended).
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (!open) {
      keyBesideAnchor(event);
      return;
    }
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        if (flat.length === 0) return;
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setHighlight((at) => (Math.min(at, flat.length - 1) + step + flat.length) % flat.length);
        return;
      }
      case "Enter":
      case "Tab":
        if (event.shiftKey) {
          setList(null);
          return;
        }
        if (active === undefined) {
          setList(null);
          return;
        }
        event.preventDefault();
        choose(active);
        return;
      case "Escape":
        // Closes the list, and only the list: not the dialog or drawer around the field.
        event.preventDefault();
        event.stopPropagation();
        setList(null);
        return;
      default:
        keyBesideAnchor(event);
        return;
    }
  };

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    pressing.current = true;
    const root = rootRef.current;
    const target = event.target;
    if (!root || !(target instanceof Element)) return;
    const host = target.closest(`[${TOKEN_ATTRIBUTE}]`);
    if (!host || !root.contains(host) || disabled) return;
    // A press on a chip selects it whole: Backspace then takes it, typing replaces it.
    event.preventDefault();
    root.focus({ preventScroll: true });
    const range = document.createRange();
    range.selectNode(host);
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  };

  const copySelection = (event: ClipboardEvent<HTMLDivElement>): boolean => {
    const root = rootRef.current;
    const selection = selectionOffsets();
    if (!root || !selection || selection[0] === selection[1]) return false;
    // The text as the value holds it, tokens as their raw text, never the chips' words.
    event.preventDefault();
    event.clipboardData.setData("text/plain", readValue(root).slice(selection[0], selection[1]));
    return true;
  };

  const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
    // Plain text only: no markup from another page.
    event.preventDefault();
    if (!editable) return;
    if (insertPlain(event.clipboardData.getData("text/plain"))) {
      afterChange("insertFromPaste", null);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const root = rootRef.current;
    if (!root || !editable) return;
    // Typed as always there; a drop made by script may come without it.
    const transfer: DataTransfer | null = event.dataTransfer;
    const text = transfer ? transfer.getData("text/plain") : "";
    const point = pointFromXY(event.clientX, event.clientY);
    root.focus({ preventScroll: true });
    const selection = document.getSelection();
    if (point && root.contains(point.node)) {
      selection?.collapse(point.node, point.offset);
    } else {
      // No place under the pointer to be had: the text goes in at the end.
      select(readValue(root).length);
    }
    if (insertPlain(text)) afterChange("insertFromDrop", null);
  };

  const describedByAll = [describedBy, offered ? hintId : undefined].filter(Boolean).join(" ");

  return (
    <div data-slot="token-field" className={cn("relative grid w-full min-w-0", className)}>
      <div
        {...controlProps}
        {...aria}
        ref={rootRef}
        role="textbox"
        aria-multiline={multiline}
        aria-readonly={readOnly || undefined}
        aria-disabled={disabled || undefined}
        aria-placeholder={placeholder}
        aria-describedby={describedByAll === "" ? undefined : describedByAll}
        aria-haspopup={offered ? "listbox" : undefined}
        aria-autocomplete={offered ? "list" : undefined}
        aria-controls={open && flat.length > 0 ? listboxId : undefined}
        aria-activedescendant={
          active === undefined ? undefined : optionId(indexOf.get(active) ?? 0)
        }
        data-slot="token-field-control"
        data-multiline={multiline ? "" : undefined}
        contentEditable={editable}
        suppressContentEditableWarning
        // The value as plain text from the server on, so a form drawn there is not empty; the
        // first effect draws it with chips. The string never changes, so React never touches
        // the content again.
        children={serverText}
        tabIndex={disabled ? undefined : 0}
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        onMouseDown={handleMouseDown}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={() => {
          composing.current = false;
          trimComposed();
          afterChange("insertCompositionText", null);
        }}
        onCopy={(event) => {
          copySelection(event);
        }}
        onCut={(event) => {
          if (copySelection(event) && editable) {
            deleteSelection();
            afterChange("deleteByCut", null);
          }
        }}
        onPaste={handlePaste}
        onDrop={handleDrop}
        onDragStart={(event) => {
          // Text is not dragged within the field: a drop inserts a copy, plain.
          event.preventDefault();
        }}
        onFocus={(event) => {
          // Focused by a key or by script (`ref.focus()`, a dialog handing the focus back), the
          // caret goes back where it last stood, as it does in an input; a press puts it where
          // it pressed.
          const last = lastRange.current;
          if (!pressing.current && last && event.target === event.currentTarget) {
            const length = readValue(event.currentTarget).length;
            select(Math.min(last[0], length), Math.min(last[1], length));
          }
          controlFocus?.(event);
        }}
        onMouseUp={() => {
          pressing.current = false;
        }}
        onBlur={(event) => {
          pressing.current = false;
          setList(null);
          controlBlur?.(event);
        }}
        className={cn(
          "col-start-1 row-start-1 block w-full min-w-0 cursor-text overflow-y-auto rounded-md bg-surface text-control leading-normal text-fg depth-field pointer-coarse:text-base",
          // Text keeps its spaces and breaks as typed, and long words wrap.
          "wrap-break-word whitespace-pre-wrap",
          // One line is as tall as an `Input`: the padding centres the line in the control's
          // height. More lines grow the field, up to about twelve, then it scrolls.
          "max-h-80 min-h-(--control-md) px-(--field-pad-md) py-[calc((var(--control-md)-1lh)/2)]",
          "transition-[box-shadow,background-color] spring-snap",
          "focus:depth-field-focus focus:outline-hidden",
          "data-invalid:depth-field-invalid data-invalid:focus:depth-field-invalid-focus data-invalid:focus:outline-hidden",
          "data-disabled:cursor-default data-disabled:bg-disabled data-disabled:depth-flat data-disabled:text-on-disabled",
        )}
      />
      <input type="hidden" ref={controlRef} name={name} value={value} readOnly />
      {value === "" && placeholder !== undefined && (
        <span
          aria-hidden
          data-slot="token-field-placeholder"
          className="pointer-events-none col-start-1 row-start-1 self-start truncate px-(--field-pad-md) py-[calc((var(--control-md)-1lh)/2)] text-control leading-normal text-fg-muted italic pointer-coarse:text-base"
        >
          {placeholder}
        </span>
      )}
      {offered && (
        <span id={hintId} hidden>
          {messages.tokenField.hint(trigger)}
        </span>
      )}
      {/* Always there, so a screen reader hears what comes into it: that nothing matches. */}
      <span role="status" data-slot="token-field-status" className="sr-only">
        {open && flat.length === 0 ? (empty ?? messages.tokenField.empty) : null}
      </span>
      {chips.map(({ element, key }) =>
        createPortal(
          <TokenChip
            raw={element.getAttribute(TOKEN_ATTRIBUTE) ?? ""}
            renderToken={renderToken}
            variant={chipVariant}
            disabled={disabled}
          />,
          element,
          String(key),
        ),
      )}
      <PopoverPrimitive.Root
        open={open}
        onOpenChange={(next) => {
          if (!next) setList(null);
        }}
        modal={false}
      >
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Positioner
            data-slot="token-field-positioner"
            anchor={anchor}
            side="bottom"
            align="start"
            sideOffset={6}
            className="z-50 outline-none"
          >
            <PopoverPrimitive.Popup
              data-slot="token-field-list"
              data-theme={ground}
              data-mode={groundMode}
              // The focus stays in the field the whole time the list is open.
              initialFocus={false}
              finalFocus={false}
              role={undefined}
              // A press in the list keeps the caret where it is.
              onMouseDown={(event) => event.preventDefault()}
              className={cn(listSheet, popupMotion, "w-72 max-w-(--available-width)")}
            >
              <div>
                {flat.length === 0 ? (
                  // Seen here, heard through the status line beside the field.
                  <div
                    aria-hidden
                    data-slot="token-field-empty"
                    className="px-2.5 py-1.5 text-control text-fg-muted"
                  >
                    {empty ?? messages.tokenField.empty}
                  </div>
                ) : (
                  <div
                    id={listboxId}
                    role="listbox"
                    aria-label={listLabel ?? messages.tokenField.list}
                    className={listScroll}
                  >
                    {groups.map((group, groupIndex) => {
                      const rows = group.options.map((option) => {
                        const index = indexOf.get(option) ?? 0;
                        const highlighted = option === active;
                        return (
                          <div
                            key={`${option.value}-${index}`}
                            id={optionId(index)}
                            role="option"
                            aria-selected={highlighted}
                            // Focusable by script only, as the rows of a `Combobox` are, so a
                            // long list that scrolls is open to the keyboard. The focus never
                            // comes here: the arrows walk the rows from the field, and a press
                            // keeps it in the field.
                            tabIndex={-1}
                            data-slot="token-field-option"
                            data-highlighted={highlighted ? "" : undefined}
                            onMouseMove={() => {
                              if (!highlighted) setHighlight(index);
                            }}
                            onClick={() => choose(option)}
                            className={cn("group", listItem)}
                          >
                            {option.icon && <Icon icon={option.icon} className={listItemIcon} />}
                            <span className="min-w-0 truncate">{option.label}</span>
                            {option.hint !== undefined && (
                              <span className={listItemDetail}>{option.hint}</span>
                            )}
                          </div>
                        );
                      });
                      if (group.group === undefined) return rows;
                      const labelId = `${listId}-group-${groupIndex}`;
                      return (
                        <div key={labelId} role="group" aria-labelledby={labelId}>
                          <div
                            id={labelId}
                            data-slot="token-field-group-label"
                            className={listGroupLabel}
                          >
                            {group.group}
                          </div>
                          {rows}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </PopoverPrimitive.Popup>
          </PopoverPrimitive.Positioner>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </div>
  );
}

/** The face of a token in the line: a chip a little shorter than the line it stands in. */
const chipInLine =
  "inline-flex h-5 max-w-full min-w-0 items-center gap-1 rounded-sm px-1.5 text-sm leading-none font-medium whitespace-nowrap";

const toneFace = {
  warning: "bg-warning-soft text-warning inset-ring inset-ring-current/15 forced-colors:outline",
} as const;

/** One token's chip, drawn into its element in the field. */
function TokenChip({
  raw,
  renderToken,
  variant,
  disabled,
}: {
  raw: string;
  renderToken: (raw: string) => TokenFieldToken | null;
  variant: ChipVariant;
  disabled: boolean;
}) {
  const token = renderToken(raw);
  if (token === null) return raw;
  const warning = token.tone === "warning";
  const icon = token.icon ?? (warning ? Alert02Icon : undefined);
  const plain = typeof token.label === "string" || typeof token.label === "number";
  return (
    <span
      data-slot="token-field-chip"
      data-tone={warning ? "warning" : undefined}
      title={token.title}
      className={cn(
        chipInLine,
        warning ? toneFace.warning : chipFace[variant],
        disabled && "bg-disabled depth-flat text-on-disabled",
        "in-data-selected:outline-2 in-data-selected:outline-offset-1 in-data-selected:outline-accent",
      )}
    >
      {icon && (
        <Icon icon={icon} size={12} className={cn("-ml-0.5", !warning && "text-fg-muted")} />
      )}
      {plain || token.text === undefined ? (
        <span className="truncate">{token.label}</span>
      ) : (
        <>
          <span aria-hidden className="truncate">
            {token.label}
          </span>
          <span className="sr-only">{token.text}</span>
        </>
      )}
    </span>
  );
}
