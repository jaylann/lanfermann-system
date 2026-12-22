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
