import { describe, expect, it, vi } from "vitest";

import { activeDatabase, databaseOf, type DatabaseViewDatabase } from "./databases";
import type { DatabaseChange, DatabaseViewConfig } from "./types";

const LIST: DatabaseViewConfig = { id: "alle", label: "Alle", type: "list" };

const runs: DatabaseViewDatabase = {
  id: "laeufe",
  name: "Läufe",
  properties: [],
  views: [LIST],
  newLabel: "Neuer Lauf",
  titleLabel: "Auftrag",
  can: { delete: false },
};
const profiles: DatabaseViewDatabase = {
  id: "profile",
  name: "Profile",
  properties: [],
  views: [LIST],
};
const DATABASES = [runs, profiles];

describe("databaseOf", () => {
  it("shows the database the address asks for", () => {
    expect(databaseOf("profile", DATABASES, "")).toBe("profile");
  });

  it("falls back to the first where the asked one is gone or none is asked", () => {
    expect(databaseOf("archiv", DATABASES, "")).toBe("laeufe");
    expect(databaseOf(undefined, DATABASES, "")).toBe("laeufe");
  });

  it("takes the fallback while there is no database", () => {
    expect(databaseOf("profile", [], "keine")).toBe("keine");
  });
});

describe("activeDatabase", () => {
  const change: DatabaseChange = { type: "delete", ids: ["r1"] };

  it("reads the database's own name, columns, views, abilities and words", () => {
    const active = activeDatabase(DATABASES, "laeufe", {
      newLabel: "Neu",
      titleLabel: "Name",
      can: { create: false },
    });
    expect(active?.key).toBe("laeufe");
    expect(active?.label).toBe("Läufe");
    expect(active?.views).toBe(runs.views);
    expect(active?.newLabel).toBe("Neuer Lauf");
    expect(active?.titleLabel).toBe("Auftrag");
    expect(active?.can).toEqual({ delete: false });
  });

  it("asks the database's own note before the view's", () => {
    const [own, shared] = [vi.fn(), vi.fn()];
    const databases = [{ ...runs, renderNote: own }, profiles];
    expect(activeDatabase(databases, "laeufe", { renderNote: shared })?.renderNote).toBe(own);
    expect(activeDatabase(databases, "profile", { renderNote: shared })?.renderNote).toBe(shared);
  });

  it("takes what a database leaves out from the view", () => {
    const can = { create: false };
    const active = activeDatabase(DATABASES, "profile", {
      newLabel: "Neu",
      titleLabel: "Name",
      untitledLabel: "Ohne Namen",
      can,
    });
    expect(active?.newLabel).toBe("Neu");
    expect(active?.titleLabel).toBe("Name");
    expect(active?.untitledLabel).toBe("Ohne Namen");
    expect(active?.can).toBe(can);
  });

  it("tells the view's callbacks which database they are about", () => {
    const onItemsChange = vi.fn();
    const onViewsChange = vi.fn();
    const active = activeDatabase(DATABASES, "profile", { onItemsChange, onViewsChange });
    void active?.onItemsChange?.([], change);
    active?.onViewsChange?.([LIST]);
    expect(onItemsChange).toHaveBeenCalledWith([], change, "profile");
    expect(onViewsChange).toHaveBeenCalledWith([LIST], "profile");
  });

  it("calls a database's own callbacks alone", () => {
    const own = vi.fn();
    const view = vi.fn();
    const active = activeDatabase(
      [{ ...profiles, onItemsChange: own, onViewsChange: own }],
      "profile",
      {
        onItemsChange: view,
        onViewsChange: view,
      },
    );
    void active?.onItemsChange?.([], change);
    active?.onViewsChange?.([LIST]);
    expect(own).toHaveBeenCalledTimes(2);
    expect(view).not.toHaveBeenCalled();
  });

  it("finds nothing for a key no database has", () => {
    expect(activeDatabase(DATABASES, "archiv", {})).toBeNull();
  });
});
