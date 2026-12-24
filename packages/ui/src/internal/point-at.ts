/**
 * Marks a row of a Base UI list as a pointer that moves onto it does. Base UI has no prop that
 * sets the mark.
 */
export function pointAt(row: HTMLElement) {
  // WebKit takes a pointer to have moved only if the event says by how much.
  row.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, movementX: 1 }));
}
