type Keys = Pick<MouseEvent, "altKey" | "ctrlKey" | "metaKey" | "shiftKey">;

/** Whether a key is held with a press: on a link such a press is the browser's (a new tab). */
export const withKey = (event: Keys): boolean =>
  event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/** A press with the main button and no key held: the one a page may answer in a link's place. */
export const plainPress = (event: Keys & Pick<MouseEvent, "button">): boolean =>
  event.button === 0 && !withKey(event);
