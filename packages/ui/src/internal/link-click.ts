type Keys = Pick<MouseEvent, "altKey" | "ctrlKey" | "metaKey" | "shiftKey">;

/** Whether a key is held with a press: on a link such a press is the browser's (a new tab). */
export const withKey = (event: Keys): boolean =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/** A press with the main button and no key held: the one a page may answer in a link's place. */
export const plainPress = (event: Keys & Pick<MouseEvent, "button">): boolean =>
  event.button === 0 && !withKey(event);

/**
 * Clicks a link for a press beside it that means it, with the keys that were held: a new tab stays a
 * new tab, and a router's link answers as to any click.
 */
export function clickWithKeys(link: Element, event: Keys): void {
  const { altKey, ctrlKey, metaKey, shiftKey } = event;
  link.dispatchEvent(
    new window.MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      altKey,
      ctrlKey,
      metaKey,
      shiftKey,
    }),
  );
}
