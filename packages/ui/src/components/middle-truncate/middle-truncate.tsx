"use client";

import {
  type ComponentProps,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { cn } from "@/lib/cn";
import { mergeRefs } from "@/lib/merge-refs";

import { fitWaiting, keepFitted } from "./fit-together";
import { splitText } from "./split-text";

export type MiddleTruncateProps = Omit<ComponentProps<"span">, "children"> & {
  /** The whole text, as it is read out: „Angebot_Kowalski_Herbst.pdf“. */
  text: string;
  /**
   * How many letters before the extension stay after the ellipsis. Raise it where texts differ only
   * near their very end, as numbered files do („Preisliste_Herbst_Gruppe_B_2026.pdf“). Leave it
   * where many end alike, as the pages of one site do: the end then says nothing, and each letter
   * kept there is one less at the front, which tells them apart.
   */
  keep?: number;
};

const never = () => () => {};
const inBrowser = () => false;
const onServer = () => true;

/**
 * The text cut by the style sheet alone, for as long as no script has measured it: in the server's
 * HTML, and in the browser's first render over it, which has to say the same.
 *
 * The whole text and the cut one share a box one line high that wraps. Where the whole text fits,
 * it stands on the first line and leaves the cut one no width. Where it does not, it falls to the
 * second line, which is clipped, and the cut one has the first to itself. So a text that fits is
 * drawn in one piece, with no seam. Half a pixel of it may run over, as when it is measured, where
 * widths are read rounded.
 *
 * The texts are drawn from attributes, which are no text of the page: what is copied or searched
 * for is the one copy that is read out. They stand in pseudo-elements and not in elements of their
 * own: every box counts in the first layout of a page with 2,000 names.
 */
function CutByStyle({ text, keep }: { text: string; keep: number }) {
  const { start, end, way, startWay } = splitText(text, keep);
  return (
    <span
      aria-hidden
      data-text={text}
      className="col-start-1 row-start-1 flex h-[1lh] flex-wrap content-start overflow-hidden whitespace-nowrap contain-inline-size after:-me-[0.5px] after:flex-[9999_0_auto] after:content-[attr(data-text)]"
    >
      <span
        dir={way}
        data-start={start}
        data-end={end}
        className={cn(
          "flex min-w-0 flex-[1_1_0] overflow-hidden whitespace-pre",
          // Gives way first, down to its ellipsis; only then does the end, from its front.
          "before:min-w-[1em] before:shrink-[9999] before:overflow-hidden before:text-ellipsis before:content-[attr(data-start)]",
          "after:flex after:min-w-0 after:justify-end after:overflow-hidden after:content-[attr(data-end)]",
          startWay === "ltr" && "before:[direction:ltr]",
          startWay === "rtl" && "before:[direction:rtl]",
        )}
      />
    </span>
  );
}

/**
 * A name too long for its place, cut in its middle with an ellipsis as a file manager cuts it:
 * the extension and the last letters before it stay, „Angebot_Ko…bst.pdf“. Chosen by Justin
 * (2026-11-20) over a cut at the end and over a fade before the extension, which "looks odd".
 * For file names and other names whose end tells them apart; running text ends in a plain
 * ellipsis.
 *
 * It is as wide as the whole text where that fits, and narrower where its place runs out: the
 * cut is measured in the text's own font and worked out again when the place changes. In the
 * server's HTML it is cut as well, by the style sheet: the same end stays, and up to a letter's
 * room is left before it until the script has measured. Of a text of both ways (Hebrew and Latin)
 * only the extension stays there, or no end at all. Assistive tech hears the whole text, never the
 * ellipsis, and marked and copied it is the whole text, once.
 *
 * It asks for no width of its own, so that it can give way: in a column of a table whose widths the
 * browser sets by the content (no `table-fixed`), it shrinks to its ellipsis beside a wider column.
 * There it needs a width: `className="w-max max-w-64"` is as wide as the text, up to 16rem.
 */
export function MiddleTruncate({ text, keep = 3, className, ref, ...props }: MiddleTruncateProps) {
  const room = useRef<HTMLSpanElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  // Only over the server's HTML: a name that comes later is measured before it is painted.
  const fromServer = useSyncExternalStore(never, inBrowser, onServer);
  /** The cut that was measured; `undefined` until there is one. */
  const [shown, setShown] = useState(fromServer && text.trim() ? undefined : text);
  const [round, wake] = useReducer((count: number) => count + 1, 0);
  const fittedRound = useRef(0);
  // Measured on the page by an unseen copy in the text's own font: measured on a canvas, the cuts
  // left gaps of up to two letters. Layout pixels, so a part that is still growing in measures at
  // its real size. All names of a commit are measured together (`fit-together.ts`).
  useLayoutEffect(() => {
    if (!room.current || !probe.current) return;
    return keepFitted({
      text,
      keep,
      room: room.current,
      probe: probe.current,
      show: setShown,
      wake,
    });
  }, [text, keep]);
  // Once per wake, and not when the effects run anew without one (a hidden `Activity` that shows
  // again): there each name would be fitted before the next has come.
  useLayoutEffect(() => {
    if (fittedRound.current === round) return;
    fittedRound.current = round;
    fitWaiting();
  }, [round]);
  return (
    <span
      ref={mergeRefs(room, ref)}
      data-slot="middle-truncate"
      className={cn("grid min-w-0 grid-cols-[minmax(0,max-content)]", className)}
      {...props}
    >
      {/* The measured cut stands in an element of its own, not in the other's: that one would have
          to change from a flex box to a line, which a browser may count as a move. */}
      {shown === undefined ? (
        <CutByStyle text={text} keep={keep} />
      ) : (
        <span aria-hidden className="col-start-1 row-start-1 overflow-hidden whitespace-nowrap">
          {shown}
        </span>
      )}
      {/* Unseen: where a cut is measured, as wide as its text. The box around it has no size and
          clips it, so the text takes no room and nothing around the name can be scrolled to it.
          The box stands in the grid: placed `absolute` it would hang off whatever is positioned
          further out, past a scrolling box between the two. */}
      <span
        aria-hidden
        className="invisible col-start-1 row-start-1 block size-0 overflow-hidden whitespace-nowrap select-none"
      >
        <span ref={probe} className="block w-max">
          {text}
        </span>
      </span>
      {/* Unseen, the whole text: it gives the room its width. */}
      <span
        aria-hidden
        className="invisible col-start-1 row-start-1 h-0 overflow-hidden whitespace-nowrap select-none"
      >
        {text}
      </span>
      {/* Read out whole: the cut text would be heard with its ellipsis. In the grid as well, and
          not `absolute` as `sr-only` has it, for the same reason; the margins take its one pixel
          out of the name's size. What is marked and copied is what is seen, once it is measured
          (`copy-whole.ts`): only until then is it this. */}
      <span
        className={cn(
          "sr-only static col-start-1 row-start-1 m-0 -me-px -mb-px",
          shown !== undefined && "select-none",
        )}
      >
        {text}
      </span>
    </span>
  );
}
