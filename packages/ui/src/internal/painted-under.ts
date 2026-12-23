/**
 * The colour of the nearest surface painted under an element, as the browser worked it out. For the
 * stories that test what stands on a surface (`--surface-below`, `styles/surfaces.css`).
 */
export function paintedUnder(element: Element): string {
  const clear = "rgba(0, 0, 0, 0)";
  let painted = clear;
  for (let under = element.parentElement; under && painted === clear; under = under.parentElement) {
    painted = getComputedStyle(under).backgroundColor;
  }
  return painted;
}
