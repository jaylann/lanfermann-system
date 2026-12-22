import { type PointerEvent, useCallback, useRef } from "react";

type Piece = Pick<DOMRect, "top" | "bottom">;

/**
 * Which piece of a callout over several lines is at the height `y`: the one that holds it, else
 * the nearest; the first where no pointer is near.
 */
export function pieceAt(pieces: readonly Piece[], y: number | undefined): number {
  if (y === undefined) return 0;
  const away = pieces.map(({ top, bottom }) => Math.max(top - y, y - bottom, 0));
  return Math.max(0, away.indexOf(Math.min(...away)));
}

/**
 * Where the detail of a callout that runs over several lines hangs: above all of them, so it
 * covers none of the callout's words, and over the middle of the piece the pointer or the
 * finger is on. The box around all lines says nothing about that: its middle may be a column
 * away. Opened by the keyboard, it hangs over the first piece. It is settled when the detail
 * opens, so the sheet stands still while the pointer moves on.
 */
export function useSheetPlace() {
  const callout = useRef<HTMLElement>(null);
  const pointer = useRef<number>(undefined);
  const piece = useRef(0);
  const shown = useRef(false);

  const ref = useCallback((element: HTMLElement | null) => {
    callout.current = element;
  }, []);
  const anchor = useCallback(() => {
    const element = callout.current;
    if (element === null) return null;
    return {
      contextElement: element,
      getBoundingClientRect: () => {
        const whole = element.getBoundingClientRect();
        const pieces = element.getClientRects();
        const { x, width } = pieces[piece.current] ?? pieces[0] ?? whole;
        return new DOMRect(x, whole.y, width, whole.height);
      },
    };
  }, []);

  const follow = (event: PointerEvent) => {
    pointer.current = event.clientY;
  };

  return {
    anchor,
    onOpenChange: (open: boolean) => {
      if (open && !shown.current) {
        piece.current = pieceAt([...(callout.current?.getClientRects() ?? [])], pointer.current);
      }
      if (!open) pointer.current = undefined;
      shown.current = open;
    },
    trigger: {
      ref,
      onPointerEnter: follow,
      onPointerMove: follow,
      onPointerDown: follow,
      // A finger or a pen leaves before its tap opens the detail.
      onPointerLeave: (event: PointerEvent) => {
        if (event.pointerType === "mouse") pointer.current = undefined;
      },
    },
  };
}
