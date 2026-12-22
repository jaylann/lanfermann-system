import { itemOfPlace } from "./database-view-context";

const RECORD = "[data-selection-item]:not([data-leaving])";

/** The record a card or a row stands for. */
const recordOf = (place: HTMLElement) => itemOfPlace(place.dataset.selectionItem ?? "");

/**
 * Where the focus goes as what a value's key has opened closes: back to the key, or, where the key
 * has gone with the value (a card draws none for an empty one) or stands elsewhere now (its record
 * changed columns), to the key the record has for this property, else to the record itself.
 *
 * Base UI returns the focus to its trigger. Where that is no longer on the page it takes the last
 * trigger that is, which is a value of another record: Enter and what is typed would change that.
 *
 * One for each value: `key` is the trigger's ref, `popup` goes on the popup.
 */
export function focusHome() {
  let key: HTMLElement | null = null;
  let place: HTMLElement | null = null;
  let view: HTMLElement | null = null;
  let popup: HTMLElement | null = null;

  const toRecord = () => {
    if (!key || !place) return;
    // The key still stands: whether the focus goes back to it was Base UI's to decide.
    if (key.isConnected && !key.closest("[data-leaving]")) return;
    // Someone has taken it meanwhile: the board follows a card it moves.
    const active = document.activeElement;
    if (active !== document.body && active !== key) return;
    const record = recordOf(place);
    const places = [...(view?.querySelectorAll<HTMLElement>(RECORD) ?? [])].filter(
      (each) => recordOf(each) === record,
    );
    // A record can stand in several columns: the one it was changed in first.
    const at = places.find((each) => each === place) ?? places[0];
    const own = `[data-property="${CSS.escape(key.dataset.property ?? "")}"]`;
    (at?.querySelector<HTMLElement>(own) ?? at)?.focus({ preventScroll: true });
  };

  return {
    // Kept once they are gone: that is when they are asked for.
    key: (element: HTMLElement | null) => {
      if (!element) return;
      key = element;
      place = element.closest<HTMLElement>(RECORD);
      view = element.closest<HTMLElement>('[data-slot="database-view"]');
    },
    popup: {
      ref: (element: HTMLElement | null) => {
        if (element) popup = element;
      },
      finalFocus: () => {
        const active = document.activeElement;
        // The reader has gone on to something else.
        if (active && active !== document.body && !popup?.contains(active)) return false;
        // What the change draws anew is on the page only after this commit, and a card on its way out
        // of a column says so then. Twice, to come after Base UI's own return to the key.
        queueMicrotask(() => queueMicrotask(toRecord));
        return !place || key?.isConnected === true;
      },
    },
  };
}

export type FocusHome = ReturnType<typeof focusHome>;
