import { describe, expect, it } from "vitest";

import { popupMotion, sheetGround } from "./popup";

describe("the ground behind a sheet that goes on", () => {
  it("enters and leaves by the popup's states, class for class", () => {
    const behind = sheetGround.split(" ");
    const states: Record<string, string> = {
      "data-starting-style": "peer-data-starting-style/sheet",
      "data-ending-style": "peer-data-ending-style/sheet",
      "data-instant:not-data-[instant=dismiss]":
        "peer-data-instant/sheet:peer-not-data-[instant=dismiss]/sheet",
    };
    for (const name of popupMotion.split(" ")) {
      const state = Object.keys(states).find((each) => name.startsWith(`${each}:`));
      expect(behind).toContain(state ? name.replace(state, states[state]!) : name);
    }
  });
});
