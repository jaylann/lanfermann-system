import { createContext } from "react";

/**
 * TEMPORARY (#534): the arrangements of an unknown number that are put side by side. Only the pick
 * stays, and this file goes with the switch in the stories.
 */
export type UnknownLook = {
  /**
   * `line`: the word as large as a figure, over the dotted line of a value that can say more.
   * `near`: in italics, as the words in an empty field; the line comes with the pointer or the
   * focus on the record.
   * `cell`: the word in a cell that is shaded as a whole.
   */
  word: "line" | "near" | "cell";
  /**
   * On a card: `named` after its property's name; `gathered` with the others of the same word in
   * the card's last line; `left` out.
   */
  card: "named" | "gathered" | "left";
};

export const UnknownLookContext = createContext<UnknownLook>({ word: "line", card: "named" });
