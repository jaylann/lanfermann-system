# Motion

The spring table is `packages/ui/src/motion/springs.ts`. `bun run gen:motion` writes
`src/styles/motion.generated.css` (`spring-<name>` utilities) from it; a test fails when the two
drift. Never edit the generated file. The table and its uses: `packages/ui/DESIGN.md`.

- State changes and popups are **CSS transitions** with a `spring-*` utility:
  `transition-[translate] spring-glide`. They can be reversed mid-flight; keyframe animations
  cannot. The only keyframes are for what runs by itself: the spinner, the indeterminate
  progress fill and its breathing under reduced motion (`motion.css`). A chart's draw-in runs by
  itself as well, and with it the marks over a time chart, which drop onto their place as the line is
  drawn past them (`chart-mark-drop`, `chart.css`). One more is driven by
  the page's scroll and not by time: the header of a table that scrolls sideways
  (`table-head.css`), which keeps its place on the screen and so is no motion.
- **Animate `translate`, `scale` and `opacity`, not `width`, `height`, insets or padding.** A
  layout property is laid out on every frame and stutters on a 120Hz phone. A fill is a bar
  pushed out of its trough (`troughFill`), a thumb a box moved by `translate` (`slider.css`).
  Height is the exception where content below has to be pushed (a panel, an error, a line that
  joins a `CodeBlockLive`, which opens its row with `grid-template-rows` from `0fr`). Part way,
  a row of `f fr` is only f² of its content's height while its container is f: clip on the
  container and let the content overflow the row.
  Width is the same exception for a side column that pushes the content beside it (`Sidebar`,
  `DetailPaneLayout`, `StickyRail`): what the column holds is laid out at its full width and
  uncovered by the column's edge, so only the content beside it reflows.
  Also kept as built (Justin, 2026-12-15, from the motion audit #211), each because a
  transform cannot do it. Not kept: a chip's place closing (`chip-place`), which is to move by
  transform (#328). A `Readout`'s swap was decided before ("Readout swap", DESIGN.md).
  - The tab highlight's width (`tabs-indicator`, `code-tabs-indicator`): it travels between
    tabs of different widths and arrives as wide as the next one; scaling would stretch its
    rounded corners (and its outline in forced colours).
  - The press stretch of `Switch` and `Slider` (the knob, a slider's face and caps, a few px
    wider while held): a small box that stands alone, so nothing around it is laid out again,
    and scaling would flatten its round ends. Under reduced motion it is to stand still (#326).
  - `CopyPill` opening (the marks' width, the preview's columns, the key's padding): its
    neighbour is pushed aside, which only a box that grows can do.
  - `StoredSecretField`'s save key making room (`stored-secret-field-save`: its column opens
    with `grid-template-columns` from `0fr`, and its end margin): the field beside it has to
    give up the room.
  - `EaseWidth` (`ease-width`): a button whose word changes eases its width, so the row around
    it does not jump; once, never under a finger, without a bounce (a morph of the word: #331).
  - `SearchDock`'s shell (width, height) growing into its sheet: scaling would stretch its
    corners and its edge; the shell is empty and stands alone, and its blurred float only moves,
    scales and fades (DESIGN.md, "What moves is a
    transform").
  - A `DetailPaneLayout`'s column while its reader resizes the pane (`resize`): written on
    every move of the grip with no transition (`data-resizing`), as anything held is; the
    column's glide is for opening and closing only.
  - `ReflowGrid`'s height after a tile goes: what stands below glides up with it; the tiles
    themselves move by `translate`.
  - `NavigationMenu`'s popup size and place (the popup's width and height from Base UI's
    `--popup-width`, `--popup-height`; the positioner's insets): it takes the size of the next panel as the pointer moves along the
    bar, and each panel is laid out at its own size.
- An outline that changes is `clip-path` between two `shape()`s (or polygons) of the same commands:
  CSS moves it, also in Safari, where the path of an SVG jumps, and lays nothing out
  (`river-shape.ts`, the water of a `FunnelRiver`). Percent and px mix, so an edge stays a pixel wide
  while its box is as high as its row. Give a browser without `shape()` a straight polygon
  (`@supports not`), or it shows the whole box.
- What follows a finger eases on a bezier that stays within 0 and 1 (`--slider-chase`), not on
  a `linear()` spring: Safari runs only such a curve off its main thread.
- On an iPhone, a transition that is retargeted on every touch move can stall: each move
  restarts it from where the move before had started it. Measured on the segmented thumb, it
  stood still while the finger moved and lurched after it. A part held by a finger is
  therefore written on every move with no transition (`follow` in `segmented-control.tsx`).
  Its stretch and release still spring. Desktop WebKit does not show this; check on the phone.
- The resting class carries the release spring; hover and press bring a faster one:
  `spring-seat hover:spring-snap active:spring-snap`.
- Enter and exit of Base UI parts: `data-starting-style:` for the first frame,
  `data-ending-style:` while closing, `data-instant:transition-none`. Exits use `spring-leave`
  and only fade; they do not travel or scale back.
- A part that travels inside a container (segment thumb, tab highlight) uses `spring-glide`,
  which has no bounce. Bounce (`seat`) is for small parts settling in place. The one exception:
  a segment thumb with weight sets off on `settle`, also without bounce, and its tail arrives
  when a glide would have. (Justin, 2026-11-15: no difference he could see.)
- Place a travelling part from measured `offsetLeft` / `offsetWidth` (or the CSS variables Base
  UI provides, e.g. `--active-tab-left`) and move it with `translate`. No scale-based layout
  animation: it distorts shadows and breaks under CSS `zoom`.
- Import Motion only through `src/motion/motion.tsx`, and only for gestures (drag, swipe with
  velocity) or content swaps. So far nothing needs it.
- A spring stepped by hand (`src/motion/spring-step.ts`) is for the two cases CSS cannot run: a
  shape that is rebuilt from numbers every frame (the calendar's selection), and a mark whose
  goal moves while it travels (the tint of a `Sidebar`, whose entries slide while subpages fold:
  `src/internal/travelling-mark.ts`). Write only custom properties from it, never layout, and
  never render React per frame.
- Inertia on a dragged part: `src/motion/inertia.ts` decides the stretch once per move, CSS
  draws it and brings it back on `spring-rebound`.
- A part carried freely (a board's card, `database-view/board/use-board-drag.tsx`) is a copy in
  a layer on `body`, written per move as `--carry-x/y` with no transition; the original keeps
  its place unseen. Its lean (`tiltFor`) and its landing with the release speed are stepped by
  hand (`stepSpring`), since their goals move. What makes room for it moves by `--room` on
  `glide`, retargeted only when the place it would land in changes. Pointer events, never HTML
  drag and drop (a picture the browser draws) and never Motion's `Reorder` (one list, and scale
  projection). A finger lifts it after a long press; a `touchmove` listener registered before
  any touch blocks the page's scroll only while a card is held.
- Reduced motion: scale and travel go to zero through `--motion-enter-scale`,
  `--motion-enter-offset`, `--motion-press-scale` and `--motion-lift-scale` (`motion.css`);
  opacity may still change.
- Every animated component declares its transitions in `parameters.visual.motion`, and the frame
  strip is looked at: the midpoint must look intentional, and nothing may leave its container.
  `bun run motion` measures them (`visual-verification.md`): run it with `--reduce` and
  `--interrupt` too before calling a motion done.
