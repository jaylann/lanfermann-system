# #336 MO-15: tiles beside an opening DetailPane

Branch `ob/336-pane-grid-glide`. Story `Components/DetailPane/Many files` (3 folders, 12 files,
6 columns closed, 4 open) and `Many files open` (closing). Numbers: `~/lead/progress/336-numbers.md`.

## Real time (CDP screencast, every composited frame, Playwright Chromium on this VM)

`realtime-{open,close,interrupt}-{stage,board,shipped}.png`: one strip per way, the label under
each frame is ms after the click (swap time, 2–4 frames behind rAF).

- **stage** (`origin/stage`): the grid reflows at each width where a column drops (6, 5, 4): whole
  rows change in one frame (72ms and 306ms in the open strip), the card's foot jumps a row, and
  the tiles resize on every frame the column moves.
- **board** (the board's way, a glide started at each column change, removed from the code):
  tiles glide, but each column change starts a new glide while the width still eases; after
  ~355ms its frames are not coherent, the compositor running translates ahead of a main thread
  this VM stalls (see the numbers file for what the rect logs say).
- **shipped**: one movement. The tracks take the final count from the first frame, every tile
  travels its straight line with the pane's edge, the card's foot moves with them, and the
  layout is at rest by ~300ms (open). The turn (interrupt) goes out and back on the same line.
  In a few frames (open, 151–168ms) the last row seems to touch the card's foot: the composite
  shows a translate the compositor ran a frame ahead of the main thread's layout of the foot;
  the rect logs, read on the main thread, have no tile outside the grid in any frame.

## Charts

`chart-{open,close,interrupt}.png` (+ `.svg`): the tile `Preise_Getraenke_2027.xlsx` in Many
files, run 1 of each way. Top: its path through the grid, one dot per drawn frame (a gap is a
leap, a bend a turn), dashed outline where it starts, solid where it ends. Bottom: px per vsync
over ms since the click, one shared axis (0–160); a frame above it is drawn at the top with its
number.

- open: stage 885px in one vsync, past its goal and back; board starts at ~270ms and arrives
  after the pane; shipped one hump (peak 94px) on a straight line, done by ~300ms.
- close: stage first slides sideways as the tiles widen (peak 65px), then leaps 443px at ~380ms;
  board a detour and a late second glide; shipped one hump (peak 125px), done by ~250ms.
- interrupt: stage leaps out and leaps back (885, 443px); shipped goes out, stops at the turn
  (a CSS transition restarts from rest when it reverses, as the pane's column does) and comes
  back on the same line.

## Captures of the new stories (branch build)

- `shot-many-files-{paper,dark}.png`, `shot-many-files-open-{paper,dark}.png`: desktop, 1100px
  (`Many files open` at 1100x800 with `clip: "viewport"`, so the closing strip keeps its rows).
- `shot-many-files-*-touch.png`: `--touch` (390px). `Many files` is one column; `Many files open`
  squeezes the grid to a sliver beside the 20rem pane, as the existing `Open` story does at that
  width: the layout is for a wide window only (a `Drawer` on a narrow one, per its doc comment).
- `motion-open-{paper,dark}.png`, `motion-close-{paper,dark}.png`,
  `motion-open-then-back-{paper,dark}.png`: capture.ts motion strips (animations held and
  scrubbed, 10–12 frames). Straight paths, tiles inside the card, the foot moving with them;
  the turn starts again from where the tiles stand.
