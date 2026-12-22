"use client";

import { useSyncExternalStore } from "react";

/** The zone a page is written in on the server, where the reader's is not known yet. */
export const SERVER_ZONE = "Europe/Berlin";

const never = () => () => {};
const inBrowser = () => true;
const onServer = () => false;

/**
 * The time zone a part reads and writes its moments in: the one given, else the reader's, which
 * is `undefined` (the one the code runs in). A server does not know the reader's, and its own is
 * nobody's: there, and in the browser's first render, which has to say the same, it is Berlin's.
 */
export function useZone(timeZone?: string): string | undefined {
  // A zone that is given stays, so nothing is drawn again once the page has started.
  const browser = useSyncExternalStore(
    never,
    timeZone === undefined ? inBrowser : onServer,
    onServer,
  );
  return timeZone ?? (browser ? undefined : SERVER_ZONE);
}
