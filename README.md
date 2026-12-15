# #258 pictures: views in the browser and a corner view switch

Stories `Components/DatabaseViewViews` (NeatPass bug reports sample). Desktop is 1280x900 at 2x,
phone is `--touch` (390x844, coarse pointer). Paper and dark (Paper in dark mode).

For each ground `{paper,dark}` and size `{desktop,phone}`:

- `<ground>-<size>-default.png`: segmented switch with „+“ at its end, beside the toolbar.
- `<ground>-<size>-new-view-open.png`: „+“ form, with name „Neue Ansicht“ selected, Darstellung
  Liste / Board / Tabelle, and „Anlegen“.
- `<ground>-<size>-new-board-open.png`: the same form on a board, with „Gruppieren nach“ preselected (Status).
- `<ground>-<size>-view-menu-open.png`: a view's menu: Umbenennen, Duplizieren, Darstellung,
  then a rule and Löschen.
- `<ground>-<size>-options-open.png`: „Ansicht“ (Options): Darstellung at the top, then at the foot the view
  section „Ansicht „Alle Berichte““ with Umbenennen, Duplizieren and Löschen.
- `<ground>-<size>-corner.png`: `variant="corner"`, a SectionSelect in the CardBar.
- `<ground>-<size>-corner-open.png`: corner list open, with „Neue Ansicht“ at its foot.

Desktop only, taken with real mouse moves (Playwright):

- `{paper,dark}-desktop-menu-key-hover.png`: the ⋯ key in place of the view's symbol while hovered.
- `{paper,dark}-desktop-menu-from-key.png`: the menu opened by a click on ⋯ (on „Nach Status“).
- `{paper,dark}-desktop-rename.png`: the rename popover hung from the segment, with its name selected.
