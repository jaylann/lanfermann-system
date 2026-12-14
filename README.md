# #255 pictures (Components/DatabaseViewSearchDock)

Redrawn 2026-12-14 on 873c821 (stage 9e97ba1 merged: filled option chips, and #231's `SearchDockItem.thumb`). Desktop is 1290 px wide (the story's viewport); phone is `--touch` (390 px, coarse pointer: the toolbar key hides its Kbd; with the toolbar key present the dock shows no round key).

- `{paper,dark}-desktop-dock.png`: the dock open over the long list with „tisch“: 7 rows, „7 Treffer“, the first five matches in the list's order, each with its status chip.
- `{paper,dark}-phone-dock.png`: the same at phone width.
- `{paper,dark}-desktop-closed.png`: closed with the search kept: „Suche: tisch ×“ under the toolbar, nothing at the foot (no pill).
- `{paper,dark}-phone-closed.png`: the same on a phone: the chip under the toolbar, nothing at the foot (the toolbar's magnifier opens the dock).
- `{paper,dark}-desktop-nothing-found.png` / `-phone-`: „Wintergarten“: the list's „Nichts gefunden …“ and „0 Treffer“ in the dock.
- `{paper,dark}-desktop-resting.png` / `-phone-`: nothing searched: the toolbar's quiet key (magnifier + F).
- `{paper,dark}-desktop-pictures.png` / `-phone-`: the `Pictures` story: `thumb` maps two jobs to a picture (the bar's photo, the dining table's quote PDF as its symbol); the other matches keep the empty place, and every label starts on one line.
- `{paper,dark}-desktop-with-selection.png` / `-phone-`: two jobs chosen: the open dock over the selection bar in one `DockStack`.
- `{paper,dark}-desktop-narrow.png` / `-phone-`: the `Narrow` story (390x844).
- `{paper,dark}-states-search-chip.png`, `{paper,dark}-states-search-key.png`: rest, hover, keyboard focus, pressed (cropped from the 4-tile states strip). Note: the strip's "rest" tile already shows the hover fill on the key; the untargeted key in the Closed strip and the shots have none, so this looks like the capture's pointer, not the key.
