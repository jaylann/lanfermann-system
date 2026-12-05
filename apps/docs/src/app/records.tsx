"use client";

import {
  Button,
  type DatabaseItem,
  type DatabaseProperty,
  DatabaseView,
  type DatabaseViewConfig,
  DatabaseViewContent,
  DatabaseViewNew,
  DatabaseViewSearch,
  DatabaseViewSelectionBar,
  DatabaseViewSwitch,
  DatabaseViewToolbar,
  DatabaseViewToolbarSpacer,
  SideNav,
  SideNavGroup,
  SideNavLink,
  StickyRail,
} from "@lanfermann/ui";
import { useState } from "react";

const PROPERTIES: DatabaseProperty[] = [
  {
    id: "status",
    label: "Status",
    type: "status",
    options: [
      { id: "angebot", label: "Angebot", color: "blue", phase: "todo" },
      { id: "arbeit", label: "In Arbeit", color: "orange", phase: "doing" },
      { id: "fertig", label: "Abgeschlossen", color: "green", phase: "done" },
    ],
  },
  { id: "kunde", label: "Kunde", type: "text" },
  { id: "termin", label: "Termin", type: "date" },
  { id: "betrag", label: "Betrag", type: "number", format: "money" },
];

const JOBS: DatabaseItem[] = [
  {
    id: "a1",
    title: "Esstisch abschleifen",
    values: { status: "arbeit", kunde: "Familie Brandl", termin: "2026-12-11", betrag: 640 },
  },
  {
    id: "a2",
    title: "Ladentheke mit Glasaufsatz",
    values: { status: "angebot", kunde: "Bäckerei Huber", termin: "2026-12-18", betrag: 4280 },
  },
  {
    id: "a3",
    title: "Sitzbank am Fenster",
    values: { status: "angebot", kunde: "Café Mimi", termin: "2027-01-15", betrag: 2150 },
  },
  {
    id: "a4",
    title: "Garderobe im Flur",
    values: { status: "fertig", kunde: "Familie Roth", termin: "2026-11-27", betrag: 1680 },
  },
];

const VIEWS: DatabaseViewConfig[] = [
  {
    id: "liste",
    label: "Liste",
    type: "list",
    groupBy: "status",
    shown: ["kunde", "termin", "betrag"],
  },
  { id: "board", label: "Board", type: "board", groupBy: "status", shown: ["kunde", "termin"] },
];

/**
 * The records of an app, from the built library: a `DatabaseView` of a joinery's jobs as a list
 * and a board, composed from its parts, beside a `StickyRail` of folders that a key shows and
 * hides. A client component: the page keeps the records (it sets what the view hands it), and
 * the rail's key holds state.
 *
 * A rail is for a wide window only: under `md` neither it nor its key is there, and the view
 * has the whole width. An app would put the folders in a `Drawer` there.
 *
 * The view's bar of what is chosen is `sticky` at the view's foot and there only while records
 * are chosen. Its search takes no key of the page, since the page draws every ground.
 */
export function Records({ ground }: { ground: string }) {
  const [jobs, setJobs] = useState(JOBS);
  const [folders, setFolders] = useState(true);
  const rail = `ordner-${ground}`;
  return (
    <div className="flex flex-col gap-4">
      <Button
        size="sm"
        className="self-start max-md:hidden"
        aria-expanded={folders}
        aria-controls={rail}
        onClick={() => setFolders(!folders)}
      >
        {folders ? "Ordner ausblenden" : "Ordner einblenden"}
      </Button>
      <div className="flex">
        <StickyRail id={rail} shown={folders} className="max-md:hidden">
          <SideNav aria-label={`Ordner (${ground})`}>
            <SideNavGroup title="Ordner">
              <SideNavLink href="#alle-auftraege" current>
                Alle Aufträge
              </SideNavLink>
              <SideNavLink href="#moebel">Möbel</SideNavLink>
              <SideNavLink href="#ladenbau">Ladenbau</SideNavLink>
            </SideNavGroup>
          </SideNav>
        </StickyRail>
        <DatabaseView
          aria-label={`Aufträge (${ground})`}
          className="flex-1"
          properties={PROPERTIES}
          items={jobs}
          onItemsChange={(next) => setJobs(next)}
          views={VIEWS}
        >
          <DatabaseViewToolbar>
            <DatabaseViewSwitch />
            <DatabaseViewToolbarSpacer />
            <DatabaseViewSearch />
            <DatabaseViewNew />
          </DatabaseViewToolbar>
          <DatabaseViewContent />
          <DatabaseViewSelectionBar />
        </DatabaseView>
      </div>
    </div>
  );
}
