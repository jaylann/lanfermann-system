import { type ReactElement, useEffect, useEffectEvent, useRef } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";

/** The event that lets a page's script run which was told to wait (`asleep`). */
export const WAKE = "wake";

/**
 * A part as a server's page brings it: markup first, which React then takes over. `data-awake` says
 * that it has begun to.
 */
export function FromTheServer({
  children,
  asleep = false,
  onServer,
  onBrowser,
  onError,
}: {
  children: ReactElement;
  /** Whether React waits for `WAKE` on the host, so the markup can be looked at by itself. */
  asleep?: boolean;
  /** Called around the server's rendering and at the browser's; each returns its undo. */
  onServer?: () => () => void;
  onBrowser?: () => () => void;
  /** Told of whatever did not match. */
  onError?: (error: unknown) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const write = useEffectEvent(() => {
    const leave = onServer?.();
    const markup = renderToString(children);
    leave?.();
    return markup;
  });
  const wake = useEffectEvent((element: HTMLElement) => {
    const leave = onBrowser?.();
    const root = hydrateRoot(element, children, { onRecoverableError: onError });
    element.dataset.awake = "";
    return { root, leave };
  });
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    element.innerHTML = write();
    let woken: { root: Root; leave?: () => void } | undefined;
    const onWake = () => {
      woken ??= wake(element);
    };
    element.addEventListener(WAKE, onWake);
    const waking = asleep ? undefined : setTimeout(onWake, 0);
    return () => {
      clearTimeout(waking);
      element.removeEventListener(WAKE, onWake);
      woken?.leave?.();
      // Not while React is still rendering the story that goes.
      queueMicrotask(() => woken?.root.unmount());
    };
  }, [asleep]);
  return <div ref={host} />;
}
