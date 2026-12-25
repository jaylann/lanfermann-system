"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";
import { cva } from "class-variance-authority";
import {
  type ComponentProps,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { kindOf, mayBeTransparent } from "@/components/attachment/kinds";
import { chipRemoveKey } from "@/components/chip/chip-variants";
import { FileGridContext } from "@/components/file-grid/file-grid-context";
import {
  FileKindSymbol,
  type FileSymbolKind,
} from "@/components/file-kind-symbol/file-kind-symbol";
import { Icon } from "@/components/icon/icon";
import { MiddleTruncate } from "@/components/middle-truncate/middle-truncate";
import { Progress, ProgressTrack } from "@/components/progress/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/tooltip/tooltip";
import { CloseGlyph, TickGlyph } from "@/internal/glyphs";
import { cn } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

import {
  fileTileMeta,
  fileTileName,
  fileTilePad,
  fileTileText,
  fileTileWell,
  pictureFillsWell,
  previewRatioStyle,
} from "./file-tile-shape";

/** Where a file stands: on its way, arrived, or failed. */
export type FileTileStatus = "uploading" | "done" | "error";

export type FileTileProps = Omit<ComponentProps<"div">, "children"> & {
  /** The file's or folder's name, as it is shown and read out: „Angebot_Kowalski_Herbst.pdf“. */
  name: string;
  /** Its MIME type, which says what kind of file it is. Without it the extension does. */
  type?: string;
  /** What it is, where name and type cannot tell: `folder` for a folder. */
  kind?: FileSymbolKind;
  /**
   * The address of its picture (an image file, or a picture of what the file holds). It loads
   * when the tile comes near the window and fades in; where it cannot be loaded, the symbol of
   * the file's kind stands instead.
   */
  src?: string;
  /** What stands in the picture's place instead of the picture or the symbol. */
  preview?: ReactNode;
  /**
   * The shape of the picture's well, its width over its height, for a grid whose pictures all
   * share one shape: `16 / 9` for the covers of decks or videos, so a cover fills the well edge
   * to edge and every card is as much shorter. Without it four to three, or what the `FileGrid`
   * it stands in says; give every tile of a grid the same, best on the grid, so its rows stay as
   * tall. A `MediaFrame` as `preview` takes the same `ratio`. Leave it out for a folder of mixed
   * files: there each tile keeps its size and a file's own picture (`src`) is its own frame.
   */
  previewRatio?: number;
  /** The facts under the name, in one short line: „84 KB · gestern“. */
  meta?: ReactNode;
  /** Part of the current selection: the tile wears the chosen edge and its mark closes. */
  selected?: boolean;
  /**
   * `false` for a grid nothing is chosen from (a trash, where each tile opens its own menu): no
   * mark, under the pointer or anywhere else, nothing that turns up on hover and does nothing,
   * and `selected` is not drawn. A tile that can be chosen (`useSelection`) keeps the default,
   * `true`, as a `FileThumb` does.
   */
  selectable?: boolean;
  /** Done unless said otherwise. On its way it shows a bar; failed, it says why. */
  status?: FileTileStatus;
  /** How much has arrived, from 0 to 1, while it is `uploading`. Without it the bar runs through. */
  progress?: number;
  /**
   * Why it failed, as a sentence: „Die Verbindung wurde unterbrochen.“ Where it and the key do
   * not fit the well (an 8rem tile), it is read out and shown in a `Tooltip` while the pointer is
   * over the tile or the keyboard is on it or on its key; a touch screen shows no tooltip, so
   * there it is only read out.
   */
  error?: ReactNode;
  /** With it a failed file offers to try once more. */
  onRetry?: () => void;
  /** The words on the key that tries again. */
  retryLabel?: ReactNode;
  /**
   * With it a file on its way offers to stop: a small x at the top right over its picture,
   * which shows under the pointer, with the keyboard on the tile or on the key, and all the
   * while on a touch screen. Stop the upload here; what the tile shows then (failed with its
   * reason, or gone) is yours to say. Where the tile goes away, move the focus yourself (to the
   * tile beside it, or the grid): the key that had it goes with the tile.
   */
  onCancel?: () => void;
  /**
   * The name of the key that stops the upload, for assistive tech: the key carries no words.
   * Without it the key is named „Hochladen von <Name> abbrechen“ (by the nearest
   * `LocaleProvider`), which says whose upload it stops among several in a grid; a name of your
   * own should say that as well.
   */
  cancelLabel?: string;
  /** What each state is called for assistive tech, said before the name. */
  statusLabels?: Partial<Record<FileTileStatus, string>>;
  /**
   * `file` (the default): its picture or symbol above its name. `folder`: a folder, opened
   * rather than looked at, so it is a compact tile with its symbol before its name.
   */
  variant?: "file" | "folder";
  /** The word said before a folder's name to assistive tech, which cannot see its symbol. */
  folderLabel?: string;
  /**
   * Files or items hang over it and it would take them (a folder): it wears the field's halo,
   * as a field does when it has the focus. Set by a drop target.
   */
  dropOver?: boolean;
  /**
   * What stands in the name's place instead of the name cut in its middle: an `EditableName`
   * while the file is renamed. `name` still names the tile.
   */
  nameSlot?: ReactNode;
};

const fileTile = cva(
  [
    "group/tile relative isolate flex min-w-0 rounded-xl text-left select-none",
    // A part that is handled stands on a bevelled card (Fase; Justin, 2026-11-23, over the
    // picture flat on the well). The chosen edge eases in on `settle` and what is given up
    // leaves on `leave`, as on a choice card.
    "bg-surface depth-bevel transition-[box-shadow] spring-leave data-selected:depth-bevel-chosen data-selected:spring-settle",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    // A drop target takes the field's halo on `snap`, laid over the card, so the card's own
    // shadow does not have to change its layers.
    "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-field-focus",
    "after:transition-opacity after:spring-snap data-drop-over:after:opacity-100",
  ],
  {
    variants: {
      shape: {
        /** A file: its picture or symbol above its name. */
        tile: fileTilePad,
        /**
         * A folder: one line in the files' columns (Justin, 2026-11-23, over a folder as large
         * as a file).
         */
        row: "min-h-11 items-center px-3 py-2",
      },
    },
  },
);

/**
 * The mark shows under the pointer, with the keyboard on the tile, while the tile's own menu is
 * open (a `ContextMenuTrigger` around it sets `data-popup-open`), and while anything is chosen.
 */
const markShown =
  "group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100 group-data-popup-open/tile:opacity-100 group-data-selected/tile:opacity-100 group-has-[[data-selected]]/files:opacity-100";
/** What the mark takes the place of gives way while the mark shows. */
const markHides =
  "group-hover/tile:opacity-0 group-focus-visible/tile:opacity-0 group-data-popup-open/tile:opacity-0 group-data-selected/tile:opacity-0 group-has-[[data-selected]]/files:opacity-0";

/**
 * A failure's symbol and reason: one above the other, or in a short well (under 7rem) the symbol
 * at the start of the reason's first line, the lines centred as the key under them is. The
 * reason is never cut: where it and the key do not fit the well (`data-tight`, measured), the
 * symbol and the key stay, and the reason is said to assistive tech and shown in the tile's
 * `Tooltip`.
 */
const failureLine =
  "flex min-w-0 flex-col items-center gap-1 text-sm [@container_(height<=7rem)]:block";
const failureSymbol =
  "shrink-0 text-danger [@container_(height<=7rem)]:mr-1 [@container_(height<=7rem)]:inline [@container_(height<=7rem)]:align-[-0.2em]";
const failureReason =
  "font-semibold text-pretty text-danger in-data-tight:sr-only [@container_(height<=7rem)]:inline";

/**
 * A file's picture that reaches the well's width or height is its own frame (`Picture`): once it
 * has loaded, the well gives up its colour and edge to it and holds it in its middle, both ways,
 * so no band of the well shows beside a tall picture or under a wide one. A picture smaller than
 * the well both ways (`data-small`: a 32px favicon) stands in the middle of the full well, which
 * keeps its colour, corners and hairline, as a symbol does (Justin, 2026-12-15). Until it has
 * loaded (a lazy picture off screen, a slow network) the well stands as the picture's place. A
 * tile without a picture and one whose picture cannot be loaded keep the well.
 *
 * A failure does not take the frame back: it lies over the whole well and wears the well's
 * corners and hairline itself (`failureEdge`), so it looks as it would on the full well, and
 * the picture under it keeps its frame while the failure fades in and out. Switched off with
 * the failure, the well's colour and edge came back at once under a failure that was still
 * half see-through, and went as suddenly when the file was tried again (#290).
 */
const pictureFrames =
  "group/well transition-[background-color] spring-settle has-[[data-slot=file-tile-picture][data-loaded]:not([data-small])]:bg-transparent has-[[data-slot=file-tile-picture][data-loaded]:not([data-small])]:after:hidden";

/**
 * The well's hairline on a failure, only where the well has given its own to the picture: on a
 * well that kept it, a second one over it would darken the edge.
 */
const failureEdge =
  "rounded-[inherit] group-has-[[data-slot=file-tile-picture][data-loaded]:not([data-small])]/well:inset-ring group-has-[[data-slot=file-tile-picture][data-loaded]:not([data-small])]/well:inset-ring-hairline";

/**
 * Where the upload bar, the cancel key and the selection mark stand: 8px in from the corners of
 * the picture's own frame (Justin, 2026-12-15, over the corners of the picture area, where a wide
 * photo's bar lay on the tile's bare surface under it and an upright photo's mark beside it).
 * The picture says how far its frame stands in from the well (`--frame-x`, `--frame-y`, written
 * by `Picture`); without them (no picture, a small one, one still loading) the well is the
 * frame and the marks stand on its corners. The cancel key's middle lies on the mark's middle,
 * across from it.
 *
 * The mark and the key never come closer than their finger targets allow: on a narrow frame (an
 * upright photo in an 8rem tile) both stop where their middles are 44px apart (`--mark-x`), a
 * few pixels nearer the frame's edges than 8px, so a press meant for one never reaches the
 * other. The percentage is the well's width, wherever the property is used.
 */
const markInset =
  "[--mark-x:max(0px,min(var(--frame-x,0px),calc((100%_-_3.75rem_-_var(--check-size))_/_2)))]";
const markPlace =
  "absolute top-[calc(var(--frame-y,0px)+0.5rem)] left-[calc(var(--mark-x)+0.5rem)]";
const cancelPlace =
  "absolute top-[calc(var(--frame-y,0px)+0.5rem+var(--check-size)/2-0.75rem)] right-[calc(var(--mark-x)+0.5rem+var(--check-size)/2-0.75rem)] flex";
const barPlace =
  "absolute inset-x-[calc(var(--frame-x,0px)+0.5rem)] bottom-[calc(var(--frame-y,0px)+0.5rem)]";

/**
 * The key that stops an upload: the remove key of an `Attachment`'s picture, a small plug with
 * an x that reads on any picture. It keeps out of the picture's way until it is wanted and shows
 * on `snap` under the pointer, with the keyboard on the tile, whenever it has the focus itself
 * (also when the focus is handed to it), and all the while on a touch screen, where nothing
 * hovers (as the keys of a `SideNavTree` row do).
 */
const cancelLook = cn(
  chipRemoveKey,
  "size-6 rounded-full bg-raised depth-plug text-fg",
  "opacity-0 transition-opacity spring-snap pointer-coarse:opacity-100",
  "group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100 focus:opacity-100",
);

/**
 * The mark: the checkbox's own socket, which takes the accent plug and its tick when the tile is
 * chosen. It seats on `seat`, as a checkbox does, and appears on `snap`.
 */
const markLook = [
  // On a touch screen a press beside the mark still hits it (`touch-target`).
  "touch-target flex size-(--check-size) shrink-0 items-center justify-center rounded-xs bg-surface text-on-accent depth-socket opacity-0",
  "[transition:opacity_var(--transition-duration-spring-snap)_var(--ease-spring-snap),box-shadow_var(--transition-duration-spring-seat)_var(--ease-spring-seat),background-color_var(--transition-duration-spring-seat)_var(--ease-spring-seat)]",
  markShown,
  "group-data-selected/tile:bg-accent group-data-selected/tile:depth-plug group-data-selected/tile:depth-tone-accent",
].join(" ");

function Mark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      data-slot="file-tile-mark"
      // A press on the mark adds the tile to what is chosen, or takes it away (`useSelection`).
      data-selection-toggle=""
      className={cn(markLook, className)}
    >
      {/* The tick draws in (short leg first), as a checkbox's does. */}
      <TickGlyph className="opacity-0 transition-[stroke-dashoffset,opacity] spring-snap [stroke-dasharray:1] [stroke-dashoffset:1] group-data-selected/tile:opacity-100 group-data-selected/tile:[stroke-dashoffset:0]" />
    </span>
  );
}

/**
 * The kind's symbol before a folder's name, which gives its place to the mark while the mark
 * shows: a folder row has no picture to carry it. Where nothing is chosen it is the symbol alone.
 */
function SymbolOrMark({ kind, selectable }: { kind: FileSymbolKind; selectable: boolean }) {
  return (
    <span className="relative flex size-(--check-size) shrink-0 items-center justify-center">
      <FileKindSymbol
        kind={kind}
        size={16}
        className={cn("text-fg-muted", selectable && ["transition-opacity spring-snap", markHides])}
      />
      {selectable && <Mark className="absolute" />}
    </span>
  );
}

/**
 * A file's picture, which fades in on `settle` once it has loaded. One that was already loaded
 * (from the cache, before the page woke up) is simply there; one that cannot be loaded gives
 * its place to the kind's symbol.
 *
 * Its box is the picture as it is drawn: contained in the well and never larger than its own
 * size, so a 32px favicon stays sharp and is not blown up to the tile. Where that box reaches the
 * well's width or height, it is the frame: the well's colour, corners and edge on the picture
 * itself, in the middle of the well, so the edge runs round the picture with no band of the well
 * beside it. Where it is smaller than the well both ways (`data-small`, measured once the picture
 * has loaded and again whenever the well changes size), it is no frame of its own: it stands in
 * the middle of the full well, as the kind's symbol does. One that may be see-through has the
 * `checker` as that box's background, so the checker lies only behind the picture; it fades in
 * with the picture and goes with it when the symbol takes its place.
 */
function Picture({
  src,
  kind,
  seeThrough,
}: {
  src: string;
  kind: FileSymbolKind;
  seeThrough: boolean;
}) {
  const picture = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<"loading" | "loaded" | "failed">("loading");
  // Smaller than its well both ways, at its own size: then the well is the frame, not the
  // picture.
  const [small, setSmall] = useState(false);
  // A new address starts over. Compared while rendering, as React asks for state that follows
  // a prop.
  const [address, setAddress] = useState(src);
  if (address !== src) {
    setAddress(src);
    setState("loading");
  }
  // The load may have happened before React was listening: the server's page loads pictures
  // before it wakes up.
  useLayoutEffect(() => {
    const element = picture.current;
    if (element?.complete && element.currentSrc) {
      if (element.naturalWidth > 0) setSmall(smallInWell(element));
      setState(element.naturalWidth > 0 ? "loaded" : "failed");
    }
  }, [src]);
  // A grid that is narrowed or widened can make a picture fill its well, or no longer, and
  // moves the picture's frame in its well. Where the frame stands is written on the well as two
  // custom properties, which the marks are placed by (`markPlace`): straight to the element, so
  // a grid that is resized lays its marks out again and renders nothing.
  const loaded = state === "loaded";
  useLayoutEffect(() => {
    const element = picture.current;
    const well = element?.parentElement;
    if (!loaded || !element || !well) return;
    const measure = () => {
      const inFullWell = smallInWell(element);
      setSmall(inFullWell);
      writeFrame(well, inFullWell ? null : element);
    };
    // Before the loaded picture is first painted, so the marks are on its frame in the frame it
    // starts to fade in; the observer answers only after that paint.
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(well);
    return () => {
      observer.disconnect();
      // Loading again, failed or gone: the well is the frame once more.
      writeFrame(well, null);
    };
  }, [loaded]);
  if (state === "failed") return <PreviewSymbol kind={kind} />;
  return (
    <img
      ref={picture}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      // Dragging the tile moves the file, not its picture.
      draggable={false}
      data-slot="file-tile-picture"
      data-loaded={loaded ? "" : undefined}
      data-small={loaded && small ? "" : undefined}
      onLoad={(event) => {
        setSmall(smallInWell(event.currentTarget));
        setState("loaded");
      }}
      onError={() => setState("failed")}
      className={cn(
        // Sized by the picture (the well holds it in its middle, and its aspect
        // ratio gives `max-h-full` a height to resolve against), not stretched to the well.
        "h-auto max-h-full w-auto max-w-full opacity-0 transition-opacity spring-settle data-loaded:opacity-100",
        // The frame: the well's colour and corners, and its hairline drawn over the picture.
        // A picture smaller than the well leaves all three to the well.
        "not-data-small:rounded-md not-data-small:bg-well not-data-small:outline-1 not-data-small:-outline-offset-1 not-data-small:outline-hairline",
        seeThrough && "checker",
      )}
    />
  );
}

/** Whether a loaded picture, at its own size, is smaller than the well it stands in both ways. */
function smallInWell(element: HTMLImageElement): boolean {
  const well = element.parentElement;
  if (!well) return false;
  return !pictureFillsWell(
    { width: element.naturalWidth, height: element.naturalHeight },
    { width: well.clientWidth, height: well.clientHeight },
  );
}

/**
 * Writes on the well how far a picture's frame stands in from its left and top edges, in whole
 * CSS pixels, or takes that away where the well itself is the frame (`null`). The picture
 * stands in the well's middle, so its frame is as far in at the other two edges. Only a changed
 * value is written, so a resize that moves nothing touches no style.
 */
function writeFrame(well: HTMLElement, picture: HTMLImageElement | null): void {
  const next = picture ? { x: `${picture.offsetLeft}px`, y: `${picture.offsetTop}px` } : null;
  for (const [name, value] of [
    ["--frame-x", next?.x ?? ""],
    ["--frame-y", next?.y ?? ""],
  ] as const) {
    if (well.style.getPropertyValue(name) === value) continue;
    if (value === "") well.style.removeProperty(name);
    else well.style.setProperty(name, value);
  }
}

/** The kind's symbol, large, where there is no picture. */
function PreviewSymbol({ kind }: { kind: FileSymbolKind }) {
  return (
    <FileKindSymbol data-slot="file-tile-symbol" kind={kind} size={32} className="text-fg-muted" />
  );
}

/**
 * One file or folder in a `FileGrid`: what it shows (its picture, or the symbol of its kind),
 * its name cut in the middle so its end stays readable („Angebot_Ko…bst.pdf“), and a short line
 * of facts („84 KB · gestern“). It is a part that is handled (chosen, opened, dragged), so it
 * stands on a bevelled card; chosen, it wears the accent edge and its mark closes. The mark
 * shows under the pointer and while anything in the grid is chosen. A picture is contained in
 * the well and never drawn larger than its own size. One that reaches the well's width or height
 * is its own frame: the well's colour, corners and edge lie on the picture, in the middle of the
 * well, and the rest of the well is the tile's surface, so every tile keeps its size. One smaller
 * than the well both ways (a 32px favicon) stands in the middle of the full well, which keeps its
 * colour, corners and edge, as a symbol does. One that may be see-through (a PNG, WebP,
 * SVG, GIF, AVIF or icon, by `type` or else by the name's extension) lies on the quiet
 * `checker`, behind the picture only, so a black logo shows in the dark and a white one in the
 * light; a JPEG and the symbol keep the plain well.
 *
 * A file on its way shows its own picture with a bar across its foot, and with `onCancel` a small
 * x at the top right that stops it, which shows under the pointer, with the keyboard and on a
 * touch screen; once it has arrived the bar is seen full for a moment and fades. A file that
 * failed says why over its picture, with a key that tries again (on a tile too small for both,
 * the reason is said to assistive tech and shown in a `Tooltip` while the pointer is anywhere over
 * the tile or the keyboard is on it or on its key; a touch screen shows no tooltip, so there the
 * reason is only read out). The two keys fade where they
 * stand as the state changes, and a key pressed while it has the focus (from the keyboard, and
 * with a click where the browser focuses a button on a click) hands the focus to the other one
 * when it comes. Nothing changes the tile's size, so the grid never moves under a change of
 * state. A folder (`variant="folder"`) is a compact tile, its symbol before its name.
 *
 * Choosing, opening and the keyboard are the caller's: spread `useSelection`'s item props on it.
 * Its menu is a `ContextMenu` whose trigger renders the tile (`render={<FileTile … />}`): the
 * tile takes the trigger's ref and handlers on its own element, and shows its mark while the
 * menu is open. Choose the tile when its menu opens, as a file manager does. In a grid nothing is
 * chosen from (`selectable={false}`, a trash) the tile has no mark, and a right-click or a long
 * press opens its menu (`ContextMenu`, as above). Give it `tabIndex={0}` there, so the keyboard
 * reaches it and opens the menu with the context-menu key or Shift+F10. Not a `Menu`: its
 * trigger makes the tile a button, which is no row of the grid.
 * Word the facts as a file manager would: the size, then when it changed, „84 KB · gestern“.
 *
 * Beside `base.css` its styles are in `app.css`.
 */
export function FileTile({
  name,
  type,
  kind: kindProp,
  src,
  preview,
  previewRatio,
  meta,
  selected: selectedProp,
  selectable = true,
  status = "done",
  progress,
  error,
  onRetry,
  retryLabel,
  onCancel,
  cancelLabel,
  statusLabels,
  variant = "file",
  folderLabel,
  dropOver = false,
  nameSlot,
  className,
  ...props
}: FileTileProps) {
  const { messages } = useLocale();
  const { inGrid, previewRatio: gridRatio } = useContext(FileGridContext);
  // The tile's own shape wins over its grid's, unless it is no shape at all.
  const ratioStyle = previewRatioStyle(previewRatio) ?? previewRatioStyle(gridRatio);
  const kind = kindProp ?? (variant === "folder" ? "folder" : kindOf({ name, type }));
  const shape = variant === "folder" ? "row" : "tile";
  // A tile nothing is chosen from is never drawn or announced as chosen.
  const selected = selectable && selectedProp === true;

  // The bar is there once the file has been on its way, so it can be seen full and fade when
  // the file arrives; a file that was there all along never had one. State that follows a
  // prop, compared while rendering.
  const [carried, setCarried] = useState(status === "uploading");
  if (status === "uploading" && !carried) setCarried(true);
  // What a failure said, kept while it fades after the file is tried again.
  const [said, setSaid] = useState({ error, retry: onRetry !== undefined });
  if (status === "error" && (said.error !== error || said.retry !== (onRetry !== undefined))) {
    setSaid({ error, retry: onRetry !== undefined });
  }
  // Whether an upload offers to stop, kept while its key fades after the upload has ended.
  const [cancels, setCancels] = useState(onCancel !== undefined);
  if (status === "uploading" && cancels !== (onCancel !== undefined)) {
    setCancels(onCancel !== undefined);
  }
  const failed = status === "error";
  const uploading = status === "uploading";

  // A key pressed while it has the focus ends the state it belongs to: once the state has moved
  // on, the key that comes in its place takes the focus (stopped and failed: the retry key;
  // tried again: the cancel key), so it is not left on a key that has gone. The focus leaving
  // the key first gives that up, so a state that changes much later does not pull the focus
  // back; leaving because the key turned inert keeps it.
  const cancelKey = useRef<HTMLButtonElement>(null);
  const retryKey = useRef<HTMLButtonElement>(null);
  const handOff = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const from = handOff.current;
    if (!from) return;
    handOff.current = null;
    const to = uploading ? cancelKey.current : failed ? retryKey.current : null;
    const focus = document.activeElement;
    // Unless the focus went somewhere else meanwhile.
    if (to && (focus === from || focus === document.body || focus === null)) {
      to.focus();
    }
  }, [uploading, failed]);
  const pressed = (key: HTMLButtonElement) => {
    if (key === document.activeElement) handOff.current = key;
  };
  const blurred = (key: HTMLButtonElement) => {
    // The retry key turns inert with the failure it stands in.
    if (handOff.current === key && !key.closest("[inert]")) handOff.current = null;
  };

  // Whether the failure's reason and key fit its well, measured before the browser paints and
  // again whenever the well changes size: where they do not, the reason gives its place to the
  // key (`data-tight`, written on the element itself, as the measure needs it at once) and is
  // shown in the tile's tooltip instead, which renders the tile only when the answer changes.
  const failure = useRef<HTMLDivElement>(null);
  const [tight, setTight] = useState(false);
  const reasonShown = said.error !== undefined || said.retry;
  useLayoutEffect(() => {
    const box = failure.current;
    const content = box?.firstElementChild;
    if (!box || !(content instanceof HTMLElement)) return;
    const fit = () => {
      delete box.dataset.tight;
      const tight = content.offsetHeight > box.clientHeight;
      if (tight) box.dataset.tight = "";
      setTight(tight);
    };
    fit();
    // Text set before the font has loaded is wider; measure again once it has.
    let live = true;
    void document.fonts?.ready.then(() => {
      if (live) fit();
    });
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [reasonShown, said.error, said.retry, messages, statusLabels?.error, retryLabel]);

  const fraction = Math.min(1, Math.max(0, progress ?? 0));
  const words = { ...messages.fileTile.status, ...statusLabels };

  // Said before the name: a folder is named as one, a file that is not there yet by its state.
  const spoken = (
    <span className="sr-only">
      {variant === "folder"
        ? `${folderLabel ?? messages.fileTile.folder}: `
        : status === "done"
          ? ""
          : `${words[status]}: `}
    </span>
  );

  const title = (
    <span
      data-slot="file-tile-name"
      className={cn("flex min-w-0 items-center gap-1.5 text-fg", fileTileName)}
    >
      {shape === "row" && <SymbolOrMark kind={kind} selectable={selectable} />}
      {spoken}
      {nameSlot ?? <MiddleTruncate text={name} />}
    </span>
  );

  const metaLine = (
    <span
      data-slot="file-tile-meta"
      // A line is kept even without facts, so every tile in a row of the grid is as tall.
      className={cn("truncate text-fg-muted tabular-nums", fileTileMeta)}
    >
      {meta}
    </span>
  );

  const body =
    shape === "row" ? (
      <>
        <span className="min-w-0 flex-1">{title}</span>
        {meta !== undefined && (
          <span
            data-slot="file-tile-meta"
            // The name comes first: in a row narrower than 16rem the facts are only read out,
            // or „archiv 2025“ would be cut down to „ar…025“ beside them.
            className="sr-only shrink-0 text-sm whitespace-nowrap text-fg-muted tabular-nums @3xs:not-sr-only"
          >
            {meta}
          </span>
        )}
      </>
    ) : (
      <>
        <div
          data-slot="file-tile-preview"
          // `Picture` writes `--frame-x` and `--frame-y` here itself; this style never names them,
          // so React leaves them alone.
          style={ratioStyle}
          className={cn(
            "relative flex items-center justify-center overflow-hidden bg-well",
            fileTileWell,
            // Its edge: a hairline drawn inside it, over what it holds.
            "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring after:inset-ring-hairline",
            pictureFrames,
            markInset,
          )}
        >
          {preview ??
            (src !== undefined ? (
              <Picture src={src} kind={kind} seeThrough={mayBeTransparent({ name, type })} />
            ) : (
              <PreviewSymbol kind={kind} />
            ))}
          {/* Before the mark: should the finger targets of the two ever meet on a touch
              screen, the mark, which is drawn later, takes the press. */}
          {carried && cancels && (
            <span
              className={cn(
                // Across from the mark, its middle on the mark's middle, clear of the symbol in
                // the middle of the well and of the bar.
                cancelPlace,
                // It comes and goes as the failure does: in on `settle`, out on `leave`. The key
                // inside shows and hides under the pointer on its own.
                "transition-opacity spring-settle",
                uploading ? "in-data-live:starting:opacity-0" : "opacity-0 spring-leave",
              )}
            >
              <button
                ref={cancelKey}
                type="button"
                data-slot="file-tile-cancel"
                aria-label={cancelLabel ?? messages.fileTile.cancelName(name)}
                aria-hidden={uploading ? undefined : true}
                inert={!uploading}
                onClick={(event) => {
                  pressed(event.currentTarget);
                  onCancel?.();
                }}
                onBlur={(event) => blurred(event.currentTarget)}
                className={cancelLook}
              >
                <CloseGlyph width={8} height={8} />
              </button>
            </span>
          )}
          {/* At the top left over the picture (Justin, 2026-11-23, over before the name). */}
          {selectable && <Mark className={markPlace} />}
          {carried && (
            <div
              data-slot="file-tile-progress"
              aria-hidden={status === "uploading" ? undefined : true}
              className={cn(
                barPlace,
                status === "uploading"
                  ? "transition-opacity spring-settle"
                  : // Arrived: seen full for a moment (its fill glides there), then gone.
                    "opacity-0 transition-opacity delay-200 spring-leave",
              )}
            >
              <Progress
                aria-label={name}
                value={
                  status === "uploading"
                    ? progress === undefined
                      ? null
                      : fraction * 100
                    : status === "done"
                      ? 100
                      : fraction * 100
                }
              >
                <ProgressTrack className="h-1" />
              </Progress>
            </div>
          )}
          {(said.error !== undefined || said.retry) && (
            <div
              ref={failure}
              data-slot="file-tile-error"
              aria-hidden={failed ? undefined : true}
              inert={!failed}
              className={cn(
                "absolute inset-0 flex flex-col items-center justify-center bg-surface px-3 text-center",
                failureEdge,
                // Its height is the well's, whatever it holds, so what it holds can ask for it: a
                // short well (a 16:9 one, or a small grid's) says the same in less room.
                "[container-type:size]",
                "transition-opacity spring-settle",
                // A failure that is there on load stands still; one that happens later fades in.
                failed ? "in-data-live:starting:opacity-0" : "opacity-0 spring-leave",
              )}
            >
              <div className="flex shrink-0 flex-col items-center gap-1">
                <span className={failureLine}>
                  <Icon icon={Alert02Icon} size={18} className={failureSymbol} />
                  <span data-slot="file-tile-reason" className={failureReason}>
                    {said.error ?? words.error}
                  </span>
                </span>
                {said.retry && (
                  <button
                    ref={retryKey}
                    type="button"
                    data-slot="file-tile-retry"
                    onClick={(event) => {
                      pressed(event.currentTarget);
                      onRetry?.();
                    }}
                    onBlur={(event) => blurred(event.currentTarget)}
                    className="touch-target relative rounded-xs text-sm font-medium text-fg underline decoration-1 underline-offset-[0.25em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {retryLabel === undefined ? messages.fileTile.retry : retryLabel}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
        <div className={fileTileText}>
          {title}
          {metaLine}
        </div>
      </>
    );

  const tile = (
    <div
      data-slot="file-tile"
      data-variant={variant}
      data-status={status}
      data-selected={selected ? "" : undefined}
      data-drop-over={dropOver ? "" : undefined}
      // In a grid a tile is one of its rows, which can be chosen unless nothing is chosen there;
      // alone it is a plain block.
      role={inGrid ? "row" : undefined}
      aria-selected={inGrid && selectable ? selectedProp : undefined}
      // `data-popup-open` says the tile's own menu is open (its `ContextMenuTrigger` passes it in
      // `props`, below), which shows the mark. The tooltip's trigger sets the same attribute
      // while the reason shows; named here, even as nothing, it is the tile's own and wins over
      // the trigger's, so the tooltip never turns the mark on.
      data-popup-open={undefined}
      className={cn(fileTile({ shape }), className)}
      {...props}
    >
      <div
        role={inGrid ? "gridcell" : undefined}
        className={cn(
          "flex min-w-0 flex-1",
          shape === "row" ? "@container items-center gap-3" : "flex-col",
        )}
      >
        {body}
      </div>
    </div>
  );
  if (shape === "row") return tile;
  // A reason that does not fit its well is shown over the whole tile: the tile is the tooltip's
  // trigger, so it opens under the pointer anywhere on the tile (picture, name and facts), with
  // the keyboard on the tile, and with the keyboard on the retry key inside it, whose focus
  // reaches the tile. It adds no stop for Tab. The tooltip is always there, only disabled while
  // nothing is to be shown, so a failure does not rebuild the tile (and lose its focus).
  return (
    <Tooltip disabled={!failed || !tight}>
      <TooltipTrigger render={tile} />
      <TooltipContent data-slot="file-tile-tooltip">{said.error ?? words.error}</TooltipContent>
    </Tooltip>
  );
}
