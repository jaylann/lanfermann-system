import { type ComponentProps, Fragment } from "react";

import { cn } from "@/lib/cn";

/** The places the presets let a line break. */
const presets = {
  /** After each slash, but not between the two of `https://`. */
  url: /(?<=\/)(?!\/)/,
  /** After each dot and each underscore. */
  id: /(?<=[._])/,
} as const;

export type BreakAtProps = Omit<ComponentProps<"span">, "children"> & {
  /** The text: an address, an id, a path. It is read out and copied whole. */
  text: string;
  /**
   * Where a line may break. `url`: after each slash, but not between the two of `https://`.
   * `id`: after each dot and each underscore (`cdn.`, `purge_`, `followup`). Or a pattern of
   * your own: a line may break before what it matches, so a lookbehind (`/(?<=:)/`) puts the
   * break after a character.
   */
  at: "url" | "id" | RegExp;
};

/**
 * `text` in the pieces between which a line may break: before each place `at` matches, never at
 * the very start or end. Put together, the pieces are `text` again, whatever the pattern
 * matches: one that is not zero-width moves a break, it never loses a character.
 */
export function breakPieces(text: string, at: BreakAtProps["at"]): string[] {
  if (text === "") return [];
  const pattern = typeof at === "string" ? presets[at] : at;
  // A global copy without `y`: every match is found, wherever it stands, and the caller's
  // pattern keeps its own `lastIndex`.
  const every = new RegExp(pattern.source, `${pattern.flags.replace(/[gy]/g, "")}g`);
  const pieces: string[] = [];
  let from = 0;
  for (const { index } of text.matchAll(every)) {
    if (index <= from || index >= text.length) continue;
    pieces.push(text.slice(from, index));
    from = index;
  }
  pieces.push(text.slice(from));
  return pieces;
}

/**
 * Text without spaces that may wrap only where it reads well: an address after its slashes, an
 * id after its dots. On a phone „go.lanfermann.dev/“ and „kornprobst“ then stand on two lines,
 * not „go.lanferm“ and „ann.dev/kornprobst“. Put it inside the element that sets the type
 * (`Code`, `Text mono`); it is read out and copied as the whole text.
 *
 * It never hyphenates, since a hyphen in an address makes another address. A piece that is
 * longer than a whole line still breaks inside, so nothing runs out of its box sideways.
 */
export function BreakAt({ text, at, className, ...props }: BreakAtProps) {
  return (
    <span data-slot="break-at" className={cn("break-words hyphens-none", className)} {...props}>
      {breakPieces(text, at).map((piece, index) => (
        <Fragment key={index}>
          {index > 0 && <wbr />}
          {piece}
        </Fragment>
      ))}
    </span>
  );
}
