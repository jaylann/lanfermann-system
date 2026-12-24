import type { Member } from "./fit-together";
import { cutParts } from "./split-text";

/**
 * Puts the letters a cut leaves out in the place of its ellipsis, in every marked name, for as long
 * as the browser copies: called as a `copy` event begins, it changes the text before the browser
 * reads what is marked, and changes it back before the next frame is painted, so nobody sees it.
 *
 * So the clipboard gets the text as it is, once, in both its forms (plain and as HTML), of one name,
 * of a part of it or of a column full of them. In the page the cut stays one run of text, as it was
 * measured: with the left-out letters in a box of their own the letters around it lost their
 * kerning, and pasted as HTML that box still hid them.
 *
 * `replaceData` and not a new text: what is marked stays marked, on both sides of the ellipsis.
 */
export function copyWhole(names: Iterable<Pick<Member, "room" | "text" | "cut">>): void {
  const selection = document.getSelection();
  if (!selection || selection.isCollapsed) return;
  const filled: { node: Text; at: number; left: string; whole: string }[] = [];
  for (const { room, text, cut } of names) {
    const parts = cut === undefined ? null : cutParts(text, cut);
    if (!parts || !selection.containsNode(room, true)) continue;
    const node = room.firstElementChild?.firstChild;
    // Another text stands there: a browser that translates the page has put its own.
    if (!(node instanceof Text) || node.data !== cut) continue;
    const at = parts.start.length;
    node.replaceData(at, 1, parts.left);
    filled.push({ node, at, left: parts.left, whole: node.data });
  }
  if (filled.length === 0) return;
  requestAnimationFrame(() => {
    for (const { node, at, left, whole } of filled) {
      // Rendered anew meanwhile, with a cut of its own.
      if (node.data === whole) node.replaceData(at, left.length, "…");
    }
  });
}
