"use client";

import { useEffect, useState } from "react";

/**
 * What stood before `now`, for as long as it takes to go out: when the reader goes on, the old light
 * fades where it stood while the next one comes up. Two with the same `key` are one.
 */
export function useLeaving<Shown extends { key: string }>(now: Shown | null): Shown | null {
  const [shown, setShown] = useState<{ now: Shown | null; gone: Shown | null }>({
    now,
    gone: null,
  });
  // Compared while rendering, as React asks for state that follows a prop.
  if (now?.key !== shown.now?.key) setShown({ now, gone: shown.now });
  const { gone } = shown;
  useEffect(() => {
    if (!gone) return;
    const timer = window.setTimeout(
      () => setShown((old) => (old.gone === gone ? { ...old, gone: null } : old)),
      400,
    );
    return () => window.clearTimeout(timer);
  }, [gone]);
  return gone;
}
