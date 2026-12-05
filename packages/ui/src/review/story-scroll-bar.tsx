import "./story-scroll-bar.css";

import { ScrollFade } from "@/components/scroll-fade/scroll-fade";
import { SideNav, SideNavGroup, SideNavLink } from "@/components/side-nav/side-nav";

import {
  DecisionBoard,
  type DecisionCell,
  type DecisionOption,
  type OptionLetter,
} from "./story-decision-board";

/**
 * PR #188 (hub#1027): the scroll bar of a `ScrollFade`, which already fades where more waits.
 * Each cell holds the hub's folder rail as the PR's `QuietBar` story draws it, in a box of the
 * same height, with the option's bar drawn by `story-scroll-bar.css`:
 *
 * - A, the PR: thin, the thumb clear at rest and in the line colour while the pointer is over
 *   the box, the keyboard's focus is in it, or it scrolls. Stage's `useScrollEdges` does not set
 *   `data-scrolling`, so the last of the three comes with the PR and is not drawn here.
 * - B: thin, the thumb always in the line colour: a code block's bar (`code.css`).
 * - C: the system's bar, as on stage.
 * - D: no bar at all.
 *
 * A headless capture never draws a scroll bar, and a Mac draws one only with a mouse connected
 * or with "Show scroll bars: Always". So under each list the bar is drawn once more as a
 * picture, at rest and under the pointer (`BarPicture`), captioned as one.
 */
const options: DecisionOption[] = [
  {
    letter: "A",
    name: "Leise, bei Bedarf",
    note: "Wie gebaut (PR #188): schmal, der Griff in Ruhe unsichtbar; in der Linienfarbe unter dem Zeiger, mit dem Fokus der Tastatur und beim Scrollen. So zeigt auch ein Mac ohne Maus seine Balken.",
    recommended: true,
  },
  {
    letter: "B",
    name: "Schmal, immer da",
    note: "Schmal, der Griff immer in der Linienfarbe, wie der Balken eines Codeblocks. Der Zeiger findet ihn ohne Suchen, dafür steht er neben dem Verblassen, das schon sagt, dass mehr folgt.",
  },
  {
    letter: "C",
    name: "Balken des Systems",
    note: "Wie heute: der Balken, den Browser und System zeichnen, in voller Breite.",
  },
  {
    letter: "D",
    name: "Kein Balken",
    note: "Nur das Verblassen am Rand sagt, dass mehr folgt; der Zeiger hat keinen Griff.",
  },
];

const FOLDERS = [
  { id: "hochzeit-kornprobst", name: "Hochzeit Kornprobst", pictures: 412 },
  { id: "hoffest-giesinger", name: "Hoffest Giesinger", pictures: 186 },
  { id: "richtfest-lechner", name: "Richtfest Lechner", pictures: 94 },
  { id: "portraets-haarscharf", name: "Porträts Haarscharf", pictures: 58 },
  { id: "produktfotos-seidl", name: "Produktfotos Seidl", pictures: 120 },
  { id: "taufe-obermaier", name: "Taufe Obermaier", pictures: 73 },
  { id: "kita-sonnenschein", name: "Kita Sonnenschein", pictures: 231 },
  { id: "hotel-alpenblick", name: "Hotel Alpenblick", pictures: 145 },
  { id: "messe-sonnleitner", name: "Messe Sonnleitner", pictures: 66 },
  { id: "abiball-prien", name: "Abiball Prien", pictures: 508 },
  { id: "bewerbungsfotos", name: "Bewerbungsfotos", pictures: 39 },
  { id: "christkindlmarkt", name: "Christkindlmarkt", pictures: 167 },
  { id: "hofladen-weiss", name: "Hofladen Weiß", pictures: 82 },
  { id: "familie-berger", name: "Familie Berger", pictures: 104 },
];

/**
 * The folders of a gallery, more than the rail has room for: PR #188's `FolderRail`. The
 * padding, taken back by the margin, is the room a row's focus outline needs at the sides of
 * the box.
 */
function FolderRail({ cell }: { cell: DecisionCell }) {
  return (
    <ScrollFade className="-mx-1 max-h-64 px-1">
      <SideNav aria-label={`Galerie, ${cell.label}`}>
        <SideNavGroup title="Ordner">
          {FOLDERS.map((folder, index) => (
            <SideNavLink
              key={folder.id}
              href={`#${folder.id}`}
              current={index === 0}
              className="gap-3"
            >
              <span className="min-w-0 flex-1 truncate">{folder.name}</span>
              <span className="text-sm text-fg-muted tabular-nums">
                {folder.pictures}
                <span className="sr-only"> Bilder</span>
              </span>
            </SideNavLink>
          ))}
        </SideNavGroup>
      </SideNav>
    </ScrollFade>
  );
}

/**
 * How a bar is drawn in a picture: `thin` (the thumb in the line colour), `clear` (a thin bar
 * whose thumb is see-through: its room stays, nothing shows), `system` (the system's track and
 * thumb) and `system-hover` (its thumb darker under the pointer), or `none`.
 */
type BarLook = "thin" | "clear" | "system" | "system-hover" | "none";

const looks: Record<OptionLetter, { rest: BarLook; pointer: BarLook }> = {
  A: { rest: "clear", pointer: "thin" },
  B: { rest: "thin", pointer: "thin" },
  C: { rest: "system", pointer: "system-hover" },
  D: { rest: "none", pointer: "none" },
};

/**
 * The top right of the rail with its bar, drawn: rows, the fade at its foot, a track and a
 * thumb as Chrome draws a bar that is always shown. A picture, not the real bar: it is hidden
 * from assistive tech and says so in its caption.
 */
function BarPicture({ look, caption }: { look: BarLook; caption: string }) {
  return (
    <figure className="m-0 flex flex-col gap-1">
      <div aria-hidden data-review-bar-picture={look} className="bg-ground text-control">
        <ul data-review-bar-rows="">
          {FOLDERS.slice(0, 4).map((folder, index) => (
            <li key={folder.id} data-current={index === 0 ? "" : undefined}>
              <span className="min-w-0 flex-1 truncate">{folder.name}</span>
              <span className="text-sm text-fg-muted tabular-nums">{folder.pictures}</span>
            </li>
          ))}
        </ul>
        <span data-review-bar-track="">
          <span data-review-bar-thumb="" />
        </span>
      </div>
      <figcaption className="text-sm text-fg-muted">{caption}</figcaption>
    </figure>
  );
}

function Cell({ cell }: { cell: DecisionCell }) {
  const look = looks[cell.option.letter];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <p className="text-sm text-fg-muted">Die Liste, wie dieser Browser sie zeichnet</p>
        <FolderRail cell={cell} />
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="text-sm text-fg-muted">Bild des Balkens, nachgezeichnet</p>
        <div className="flex gap-3">
          <BarPicture look={look.rest} caption="In Ruhe" />
          <BarPicture look={look.pointer} caption="Unter dem Zeiger" />
        </div>
      </div>
    </div>
  );
}

export function ScrollBarBoard() {
  return (
    <DecisionBoard
      decision="scroll-bar"
      source="PR #188, hub#1027"
      question="Wie zeigt eine ScrollFade ihren Scrollbalken?"
      hint="Aufnahmen ohne Bildschirm blenden Scrollbalken aus, und ein Mac zeigt sie nur mit angeschlossener Maus oder mit „Rollbalken einblenden: Immer“; darum steht unter jeder Liste ein Bild des Balkens, in Ruhe und unter dem Zeiger. A zeigt den Balken hier unter dem Zeiger und mit dem Fokus der Tastatur; „beim Scrollen“ kommt erst mit dem PR."
      options={options}
      cellClassName="p-4"
    >
      {(cell) => <Cell cell={cell} />}
    </DecisionBoard>
  );
}

export const scrollBarParameters = {
  layout: "padded",
  visual: { viewport: { width: 1290, height: 1360 }, grounds: ["paper"] },
};
