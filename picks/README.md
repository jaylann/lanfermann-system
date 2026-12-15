# 312-picks: DV-9b, DV-13, DV-14

Playwright's Chromium against the built Storybook of branch `ob/312-picks`. Wide = the story's 1290px viewport, 390 = `--viewport 390x844`.

## DV-9b: a card's unread dot in its title line (`Components/DatabaseViewInbox/BoardTwoLines`)
- `dv9b-board-unread-wide-paper.png`, `-dark.png`: the "E-Mail" column has an unread one-line card, a read two-line card and an unread two-line card. The dot sits on the first line's middle, an unread title starts 6px after it, a read title starts at the card's edge.
- `dv9b-board-unread-390-paper.png`, `-dark.png`: the same at a phone's width.
- `dv9b-board-unread-wide-forced-colors.png`: in forced colours the dot is CanvasText.

## DV-13: a kept search said in the dock's pill by default (`Components/DatabaseViewSearchDock`)
- `dv13-pill-default-wide-paper.png`, `-dark.png` (`Closed`): the kept search shows in the pill („„tisch“ · 7 Treffer“) and there is no chip under the toolbar.
- `dv13-pill-default-390-paper.png`, `-dark.png`: the same on a phone.
- `dv13-chip-option-wide-paper.png`, `-dark.png` (`ClosedChip`, `keptSearch="chip"`): the chip „Suche: tisch“ under the toolbar and no pill.
- `dv13-chip-option-390-paper.png`, `-dark.png`: the same on a phone.
- `dv13-pill-states-rest-hover-focus-pressed-{paper,dark}.png`: the pill at rest, under hover, with keyboard focus and pressed, from top to bottom. These are crops of the `states` capture.
- `dv13-chip-states-rest-hover-focus-pressed-{paper,dark}.png`: the same four states for the chip.
- `dv13-dock-closing-into-pill-frames-{paper,dark}.png`: 8 frames, top to bottom, of the `Dock` story closing into the pill after a match is taken. The pill takes the focus at the end. These are crops of the motion strip. The slow drift to the left across frames comes from the crop (the strip's frames are not exactly a quarter wide); it is not motion on the page.
- `dv13-pill-raising-dock-frames-{paper,dark}.png`: 8 frames of a press on the pill growing the dock back.

## DV-14: a status property marked with the dashed circle (`Loading03Icon`)
- `dv14-sort-menu-status-symbol-wide-{paper,dark}.png` (`Components/DatabaseView/SortOpen`): „Status“ with the dashed circle in the Sort menu.
- `dv14-filter-menu-status-symbol-wide-{paper,dark}.png` (`FilterOpen`), `dv14-view-options-status-symbol-wide-{paper,dark}.png` (`OptionsOpen`): the same symbol in the Filter menu and in the View options.
- `dv14-sort-menu-status-symbol-390-{paper,dark}.png`: the Sort menu on a phone.
