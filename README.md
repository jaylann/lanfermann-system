# #283 / PR #287 pictures after Justin's review of 2026-12-15 (Chromium, static Storybook build)

Current pictures (prefixes `case1-`, `case2-`, `filling-`, `failed-`):

Case 2: a grid of mixed files, no `previewRatio`, every tile the same size. A picture is its own
frame (the well's colour, corners and hairline on the picture as drawn), at the top and centred
across; the rest is the tile's surface. Files without a picture and the failure keep the whole well.

- case2-paper-desktop-mixed-files.png, case2-dark-desktop-mixed-files.png: FileGrid / MixedFiles at
  960px: 16:9 photo, 4:3 picture, square badge, upright photo, 32px favicon, mp3, txt, failed upload.
- case2-paper-phone-mixed-files.png, case2-dark-phone-mixed-files.png: FileGrid / MixedFilesPhone at
  390px with a coarse pointer.

Case 1: a grid whose pictures share one shape: `previewRatio={16 / 9}` on the grid, the whole well is
16:9, every card shorter, no band.

- case1-paper-desktop-deck-gallery-16x9.png, case1-dark-desktop-deck-gallery-16x9.png: FileGrid /
  DeckGallery (one deck chosen, so every tile shows its mark).
- case1-paper-phone-deck-gallery-16x9.png, case1-dark-phone-deck-gallery-16x9.png: FileGrid /
  DeckGalleryPhone.

A picture that fills the area looks as today:

- filling-paper-desktop-picture-fills-area-as-today.png, filling-dark-desktop-…: FileTile / Chosen:
  thumbnail.webp (4:3) fills the 4:3 area as before, chosen; beside it a 16:9 photo (frame at the
  top) and a square badge (frame centred across).

Failure, never cut mid-sentence:

- failed-paper-desktop-4x3-and-16x9-narrow-tiles.png, failed-dark-desktop-…: FileTile /
  FailedInShapes: the 10rem tiles show the whole reason (4:3 stacked, 16:9 with the symbol inline);
  the 8rem tiles keep the symbol and the key, and the reason goes to the tooltip and assistive tech.

Superseded (the first version of the PR, before Justin's review; delete them): every file without
one of the prefixes above, `*-filetile-4x3-vs-16x9.png`, `*-filetile-failed-4x3-vs-16x9.png`,
`*-filegrid-deck-gallery*.png` and `paper-dark-desktop-mediaframe-in-file-tile-unchanged.png`.
