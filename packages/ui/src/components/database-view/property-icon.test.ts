import { Loading03Icon, SmartPhone01Icon } from "@hugeicons/core-free-icons";
import { describe, expect, it } from "vitest";

import { ownOrderIcon, propertyIcon, propertyTypeIcons, titleIcon } from "./property-icon";
import type { DatabaseProperty } from "./types";

describe("propertyIcon", () => {
  it("gives every type a symbol of its own, unlike the title's and the own order's", () => {
    const icons = [...Object.values(propertyTypeIcons), titleIcon, ownOrderIcon];
    expect(new Set(icons).size).toBe(icons.length);
  });

  it("marks a status with Notion's dashed circle, not the filled half disc", () => {
    expect(propertyTypeIcons.status).toBe(Loading03Icon);
  });

  it("falls back to the type's symbol", () => {
    const date: DatabaseProperty = { id: "termin", label: "Termin", type: "date" };
    expect(propertyIcon(date)).toBe(propertyTypeIcons.date);
  });

  it("takes the page's own symbol over the type's", () => {
    const device: DatabaseProperty = {
      id: "geraet",
      label: "Gerät",
      type: "text",
      icon: SmartPhone01Icon,
    };
    expect(propertyIcon(device)).toBe(SmartPhone01Icon);
  });
});
