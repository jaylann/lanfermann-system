# PR #231 pictures (Chromium, static Storybook build of the branch)

- paper-desktop-searchdock-thumbnails-open.png: SearchDock / Thumbnails, open, 900px: 24px pictures in the symbol column under a recent search with an icon.
- dark-desktop-searchdock-thumbnails-open.png: the same in dark mode.
- paper-phone-searchdock-thumbnails-open.png: the same at 390px with a coarse pointer (--touch).
- dark-phone-searchdock-thumbnails-open.png: the same, phone, dark.
- paper-desktop-filetile-selectable-off-trash.png: FileTile / NotSelectable, a trash grid with selectable={false}: no mark on folders or files.
- dark-desktop-filetile-selectable-off-trash.png: the same in dark mode.
- paper-phone-filetile-selectable-off-trash.png: the same at phone width.
- dark-phone-filetile-selectable-off-trash.png: the same, phone, dark.
- paper-desktop-filetile-selectable-off-states.png: the trash grid at rest, hover, keyboard focus, pressed on the first file: no mark appears.
- dark-desktop-filetile-selectable-off-states.png: the same in dark mode.
- paper-dark-desktop-filetile-selectable-on-chosen.png: for comparison, FileTile / Chosen (selectable, the default): mark and chosen edge.
- paper-dark-desktop-filethumb-sizes-md-sm.png: FileThumb / Sizes (new story): md 32px and sm 24px, photo, see-through, PDF, video, skeleton.
- paper-dark-phone-filethumb-sizes-md-sm.png: the same at phone width.

## Forced colours (Chromium, Windows contrast themes)

- forced-light-desktop-searchdock-thumbnails.png: SearchDock / Thumbnails, forced colours, light palette (paper and dark grounds).
- forced-dark-desktop-searchdock-thumbnails.png: the same with the dark palette. The black see-through gbar-zeichen.svg vanishes on black: FileThumb's own drawing (no checker in forced colours), unchanged by this PR.
- forced-light-desktop-filetile-selectable-off-trash.png: FileTile / NotSelectable, forced colours, light palette.
- forced-light-searchdock-pdf-highlighted-before-fix.png: the PDF row highlighted before d0d51c0: its symbol is white on the light well, unseen.
- forced-light-searchdock-pdf-highlighted-after-fix.png: after d0d51c0: the symbol stands in HighlightText on Highlight.
- forced-light-searchdock-broken-picture-highlighted-after-fix.png: the broken-picture row highlighted, after the fix.
- forced-dark-searchdock-broken-picture-highlighted-before-fix.png: dark palette, broken-picture row highlighted, before: a white square.
- forced-dark-searchdock-broken-picture-highlighted-after-fix.png: the same after the fix.
(The highlighted shots come from ~/lead/progress/231-scripts/forced.mjs: hover a row with forcedColors active. The blank enter key beside „Öffnen“ in the light palette comes from stage's key hint, not from this PR.)
