/**
 * Takes the click that follows a release: it is the end of a carry or of a hold, not a press on
 * what lies under it, so it neither chooses nor opens anything, nor follows a link. Called as the
 * pointer goes up; where no click comes, nothing is taken after a moment.
 */
export function swallowClick(): void {
  const swallow = (click: MouseEvent) => {
    click.preventDefault();
    click.stopPropagation();
  };
  window.addEventListener("click", swallow, { capture: true, once: true });
  window.setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 120);
}

/**
 * Takes the click of a release that is still to come: a key gave the carry up while the pointer
 * is down. A pointer that is taken away, or pressed anew, leaves none to take.
 */
export function swallowClickOf(pointerId: number): void {
  const ends = ["pointerup", "pointercancel", "pointerdown"] as const;
  const end = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    for (const type of ends) window.removeEventListener(type, end, { capture: true });
    if (event.type === "pointerup") swallowClick();
  };
  for (const type of ends) window.addEventListener(type, end, { capture: true });
}

/**
 * Holds back the click of the finger whose long press opens the menu of `trigger`: the menu may
 * stand under it by the time it lifts, and the click would choose a row or press what lies there.
 * Called as the finger (its touch's `identifier`) comes down on `target`; a tap, which opens
 * nothing, keeps its click.
 *
 * It is the touch's own end that is held back, so the next tap is a click however soon it comes,
 * and nothing is left waiting where a browser sends none. Heard on what was pressed, which gets
 * the end of its touch even if the page has taken it out meanwhile.
 *
 * Returns what gives it up, for a touch whose end was never told.
 */
export function swallowClickOfOpening(trigger: Element, target: EventTarget, finger: number) {
  let opened = false;
  // Noted as it opens: it may have closed again by the time the finger lifts.
  const watch = new MutationObserver(() => {
    opened ||= trigger.hasAttribute("data-popup-open");
  });
  watch.observe(trigger, { attributeFilter: ["data-popup-open"] });

  const ends = ["touchend", "touchcancel"] as const;
  const giveUp = () => {
    watch.disconnect();
    for (const type of ends) target.removeEventListener(type, end);
  };
  const end = (event: Event) => {
    const { changedTouches } = event as TouchEvent;
    // Another finger's, on the same thing.
    if (![...changedTouches].some(({ identifier }) => identifier === finger)) return;
    if (opened && event.type === "touchend" && event.cancelable) event.preventDefault();
    giveUp();
  };
  for (const type of ends) target.addEventListener(type, end);
  return giveUp;
}
