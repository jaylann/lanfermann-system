/*
 * What gives way in a prompt's row, by the room there is. CSS alone cannot say it: the + key stands
 * before the model and would have to know whether the chips behind it still fit, and a container
 * query only looks from a box to what is inside it, never to what stands beside it. A line that
 * wraps (as the price's words did) drops what does not fit, but its box stays as wide as the room,
 * which in a key is a hole beside its words. So the row is measured with one thing after the other
 * gone, until it fits, and what was measured holds until its words change.
 *
 * It is right in the first frame: the browser measures before it paints, and in the server's page
 * the same function runs from an inline script right behind the row (`fitScript`).
 */

/** The most parts of a summary that go one by one; any further ones go with the last of these. */
export const MOST_PARTS = 6;

/**
 * Keeps a prompt's row to its width: writes into `data-gone` what has given way, for the styles of
 * the row to read (the `prompt-…` variants in assistant.css). As little goes as it takes, in this
 * order: `label` the words of the price, `names` the names on the chips, `tight` the keys' chevrons
 * and some padding, `chips` all of them into the + key, `picture` the outline before the settings,
 * `part-…` the parts of their summary from the last to the first (the outline then stands for them
 * again), `cut` the model's name down to a few letters, `name` all of it where it has a picture,
 * and `least` what padding is left. A wider row never shows less than a narrower one.
 *
 * `onGone` hears of every change. Returns how to stop.
 *
 * It must stand on its own, without anything from this module or another one: `fitScript` writes
 * its source into the server's page.
 */
export function fitRow(row: HTMLElement, onGone?: (gone: string) => void): () => void {
  let steps: string[] = [];
  /** How many of the steps are taken. */
  let taken = 0;
  /**
   * How wide the row has to be with so many steps taken, and how much of that are words that ease
   * their key to its width (`EaseWidth`). Measured when first asked for, until the words change.
   */
  let needs: { row: number; words: number }[] = [];
  /** The height of the row and the width of its figure when it was measured. */
  let height = -1;
  let figure = -1;

  const widthOf = (element: Element | null) =>
    element ? parseFloat(getComputedStyle(element).width) || 0 : 0;
  const figureNow = () => row.querySelector('[data-slot="prompt-input-note-figure"]');
  const eased = () => row.querySelectorAll<HTMLElement>('[data-slot="ease-width"]');
  const easedWidth = () => {
    let sum = 0;
    eased().forEach((box) => (sum += widthOf(box)));
    return sum;
  };
  const goneAfter = (count: number) => steps.slice(0, count).join(" ");

  const list = () => {
    const parts = row.querySelectorAll("[data-part]");
    const last = parts[parts.length - 1];
    steps = ["label", "names", "tight", "chips", "picture"];
    for (let part = last ? Number(last.getAttribute("data-part")) : 0; part > 0; part--) {
      steps.push("part-" + part);
    }
    steps.push("cut");
    if (row.querySelector('[data-slot="select-value-pictures"]')) steps.push("name");
    steps.push("least");
  };

  const need = (count: number) => {
    const known = needs[count];
    if (known) return known;
    // As wide as what is in it (assistant.css); `place` puts both attributes right again.
    row.setAttribute("data-fitting", "");
    row.setAttribute("data-gone", goneAfter(count));
    // A key whose words have just changed is still on its way to its new width: it counts as wide
    // as it will be.
    let words = 0;
    eased().forEach((box) => {
      const style = getComputedStyle(box);
      words += parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      words += widthOf(box.firstElementChild);
    });
    const measured = { row: widthOf(row) - easedWidth() + words, words };
    needs[count] = measured;
    return measured;
  };

  /** Takes as many steps as the width asks for. `ease` when it is the words that have changed. */
  const place = (ease: boolean) => {
    const width = widthOf(row);
    if (width === 0) return;
    const before = row.getAttribute("data-gone");
    const drawn = easedWidth();
    const focused = document.activeElement;
    const fits = (count: number) => need(count).row <= width + 0.01;
    // From where it stands, so that a change that moves nothing costs two measurements.
    taken = Math.min(taken, steps.length);
    while (taken < steps.length && !fits(taken)) taken++;
    while (taken > 0 && fits(taken - 1)) taken--;
    const { row: least, words } = need(taken);
    const gone = goneAfter(taken);
    row.removeAttribute("data-fitting");
    if (row.getAttribute("data-gone") !== gone) row.setAttribute("data-gone", gone);

    // A key eases to its new width where its words have changed, and only where the row has room
    // for the old one meanwhile: else the model's name would be cut for a moment. What goes or
    // comes back with the room does so at once, or it would slide about under a window's edge.
    const wordless = (before + " " + gone).includes("part-1");
    const atOnce = before !== gone && (!ease || wordless);
    if (atOnce || least - words + drawn > width + 0.01) {
      eased().forEach((box) => box.style.removeProperty("--ease-width"));
    }
    if (before === gone) return;

    // The keyboard does not go with a key that has just gone.
    const chips = row.querySelector('[data-slot="prompt-input-chosen"]');
    if (focused && chips && chips.contains(focused)) {
      const counted = gone.includes("chips");
      const cross = focused.getAttribute("data-slot") === "prompt-input-option-remove";
      const next = counted
        ? row.querySelector<HTMLElement>('[data-slot="prompt-input-menu"]')
        : cross && gone.includes("names")
          ? focused.parentElement!.querySelector("button")
          : null;
      if (next) next.focus();
    }
    if (onGone) onGone(gone);
  };

  const again = (ease: boolean) => {
    height = row.offsetHeight;
    figure = widthOf(figureNow());
    needs = [];
    list();
    place(ease);
  };

  const sizes = new ResizeObserver(() => {
    // Another height is another size of text or keys (a row out of the page has none), and a price
    // that gains a digit opens its place over some frames.
    if (row.offsetHeight === height && widthOf(figureNow()) === figure) place(false);
    else again(false);
  });
  const watched = () => {
    sizes.observe(row);
    const price = figureNow();
    if (price) sizes.observe(price);
  };
  const changes = new MutationObserver((records) => {
    const own = (change: MutationRecord) => {
      const target = change.target;
      const element = target instanceof Element ? target : target.parentElement;
      // The words that leave a key are drawn over it and take no room.
      return !(element && element.closest('[data-slot="ease-width-leaving"]'));
    };
    if (!records.some(own)) return;
    again(true);
    watched();
  });
  const loaded = () => again(false);

  again(false);
  watched();
  changes.observe(row, { childList: true, characterData: true, subtree: true });
  document.fonts.addEventListener("loadingdone", loaded);
  return () => {
    sizes.disconnect();
    changes.disconnect();
    document.fonts.removeEventListener("loadingdone", loaded);
  };
}

/** A row the server's script keeps, until React does. */
export type FittedRow = HTMLElement & { stopFitting?: () => void };

/** The inline script behind the server's row, its last child: `fitRow` before the first paint. */
export function fitScript(): string {
  return `(function(r){r.stopFitting=(${fitRow.toString()})(r)})(document.currentScript.parentElement)`;
}
