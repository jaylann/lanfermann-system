"use client";

import {
  Children,
  type ComponentProps,
  isValidElement,
  type ReactElement,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Glide,
  GlideFrame,
  glideRow,
  onFaded,
  placeInRow,
  placesChange,
  useLeaveWhenFaded,
} from "@/internal/glide";
import { placeProps, useLive, usePresence } from "@/internal/presence";
import { cn } from "@/lib/cn";

const keyOf = (element: ReactElement) => element.key ?? "";

export type ChipGroupProps = ComponentProps<"div">;

/**
 * A row of chips that belong together: the filters on a list, the values chosen in a field. It
 * wraps onto further lines when the row is full. Name it (`aria-label`) with what the chips
 * are ("Filter").
 *
 * The chips move, the row does not. A chip that is taken away fades where it stood while its
 * place is gone at once: the chips after it glide into it, the first of a line up into the
 * line above. One that joins takes its place at once and seats in, while those after it glide
 * aside. So the owner's list can lose a chip at once: the row keeps it on screen, and keeps its
 * own height, until it has left. The chips that are there when the row first shows do not move.
 *
 * Only the chips glide: what stands after the row in the same line (a key that adds a filter)
 * would jump. Put such a key before the row, or on a line of its own, and let a row beside it
 * take the rest of the line (`flex-1`), so it wraps its chips instead of dropping under the key.
 *
 * Give each chip a `key` that stays its own.
 */
export function ChipGroup({ className, children, ref, ...props }: ChipGroupProps) {
  // Page load does not animate: only a chip that mounts after the row stands comes in.
  const live = useLive();
  const box = useRef<HTMLDivElement>(null);
  // The caller's ref is filled beside the row's own, which the glide reads while React writes.
  useImperativeHandle(ref, () => box.current!, []);
  const [glide] = useState(() => new Glide(box, { leaving: "free", wraps: true }));
  // One array for as long as the children are the same (`usePresence`).
  const chips = useMemo(() => Children.toArray(children).filter(isValidElement), [children]);
  const { places, left } = usePresence(chips, keyOf, box);
  // Gone once its fade looks finished: the row keeps its height until then.
  useLeaveWhenFaded(places, left);
  return (
    <div
      ref={box}
      role="list"
      data-slot="chip-group"
      data-glide-box=""
      data-live={live ? "" : undefined}
      className={cn("flex flex-wrap items-center gap-1.5", glideRow, className)}
      {...props}
    >
      {places.map((place) => {
        const own = placeProps(place, left);
        return (
          <span
            key={place.key}
            role="listitem"
            data-slot="chip-place"
            data-glide={place.key}
            {...own}
            onTransitionEnd={onFaded(own.onTransitionEnd)}
            onTransitionCancel={onFaded(own.onTransitionCancel)}
            className={placeInRow}
          >
            {place.item}
          </span>
        );
      })}
      <GlideFrame glide={glide} change={placesChange(places, { leaving: true })} />
    </div>
  );
}
