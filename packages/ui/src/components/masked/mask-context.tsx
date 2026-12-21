"use client";

import { createContext, type ReactNode, useContext } from "react";

const MaskContext = createContext(false);

export type MaskProviderProps = {
  /** Whether every part below that can be masked hides what it shows. */
  masked: boolean;
  children: ReactNode;
};

/**
 * Switches every part below that can be masked at once: a product's privacy mode, for a screen
 * someone else watches or a call that is recorded. The figures of a `RollingNumber`, what a
 * `Masked` holds, and the numbers of the charts give way to glyphs, and come back when it is
 * turned off. A part's own `masked` wins over it, so `masked={false}` keeps one figure open.
 *
 * It decides what is drawn, not what is sent: a value the server rendered into the page's
 * payload is still in it. Where a value must not leave the server, do not render it there.
 */
export function MaskProvider({ masked, children }: MaskProviderProps) {
  return <MaskContext value={masked}>{children}</MaskContext>;
}

/**
 * Whether a part is masked: its own `masked` where it has one, the nearest `MaskProvider`'s
 * otherwise, and not without either.
 */
export function useMasked(own?: boolean): boolean {
  const provided = useContext(MaskContext);
  return own ?? provided;
}
