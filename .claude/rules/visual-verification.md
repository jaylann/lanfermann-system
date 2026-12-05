# Visual verification

Every visual change to `packages/ui` is judged in pictures before it is reported or committed.
Design intent and decisions: `packages/ui/DESIGN.md`.

## The loop

```bash
cd packages/ui
bun run build-storybook                      # static build, about 20 s
VISUAL_BROWSER=chrome node scripts/visual/capture.ts shots --static storybook-static --only <name>
```

Then Read the PNGs it lists (`.visual/sheets/*.png`, or one shot under `.visual/shots/<story-id>/`).

- Modes: `shots` (default), `states` (rest, hover, keyboard focus, pressed), `motion` (frame
  strips of what a story declares in `parameters.visual.motion`), `all`.
- `--grounds paper,dark` is the default (`dark` is Paper in dark mode); `<ground>-dark` gives
  another ground in dark mode, and `--grounds all` every ground in both modes.
- `--viewport 1290x1100` overrides the story's viewport. **Check every board at a normal window
  width before showing it to anyone**: a layout that only works at 1500px is broken.
- `--scale 3` for edge and shadow detail, `--smoke` to render everything and fail on errors,
  `--verbose` to see where a run hangs, `--url http://127.0.0.1:6006` to shoot the dev server.
- Stories steer the capture with `parameters.visual` (`viewport`, `clip`, `target`, `motion`,
  and `grounds` to be drawn only in some entries of `--grounds`: a slide brings its own ground
  and is taken once).

## Beyond one browser at one size

- Engines: `VISUAL_BROWSER=chrome,webkit,firefox` puts the three side by side on one sheet.
  Judge by eye: text is drawn differently in each, so a pixel diff says nothing across them.
- Phone: `--touch` (390x844 with a coarse pointer) or `--device "iPhone 14"` with WebKit.
  Nothing may scroll sideways.
- A real phone: `bun run storybook:phone` serves `storybook-static` on the local network, with a
  plain list of stories at `/stories` and, with `--report`, the phone's errors in the terminal.
  The dev server is too slow for a phone. Anything that follows a finger is judged there.
- Forced colours and less motion: `--forced-colors` draws as Windows' contrast themes do (what
  is told apart by a fill alone is gone; a state needs an edge, a glyph or a system colour), in
  Chromium only; add `--color-scheme dark` for the dark palette (light text on black).
  `motion --reduced-motion` takes the strips as someone who asked for less motion sees them; a
  part that then stands still gives one frame.
- English: `--set locale=en` puts every story under an English `LocaleProvider`, as the
  toolbar's language switch does (`SB_LOCALE=en` for `test:stories`, which leaves out the `play`
  functions: many read German words). A story's own copy stays German; what changes is every
  word a part says by itself.
- Regression: `bun run visual:check` draws every story in the pinned container and compares it
  with `visual-baseline/`; `bun run visual:baseline` accepts a meant change. Both need Docker.
- `scripts/visual/compare.ts --baseline <dir> --current <dir>` diffs any two capture folders.

## Measuring motion

A frame strip shows how a motion looks; `scripts/visual/motion.ts` (`bun run motion`) says how it
ran. It plays every `parameters.visual.motion` spec of a static build in real time in Chromium
and lists, per motion, the frames over 50ms, long animation frames, layout shift, every animation
with its property, duration and spring, and flags: a layout property transitioned, a curve or
duration off the spring table, a keyframe animation, a part that snaps or jumps.

```bash
cd packages/ui
bun run build-storybook
node scripts/visual/motion.ts --only tabs              # .visual/motion-audit/light.json and .txt
node scripts/visual/motion.ts --only tabs --reduce     # what still moves under reduced motion
node scripts/visual/motion.ts --only tabs --interrupt  # turned round 90ms in
```

- `--specs file.json` measures a motion no story declares (`{ "<story-id>": [spec, …] }`).
- `--repeat 3` keeps the worst of three runs. Measure on a quiet machine: a busy one adds long
  frames that are not the component's.
- Put the numbers before and after a change in its pull request.

## Environment facts (macOS sandbox)

- The capture script and `bun run build` (next/font downloads) must run **outside the sandbox**:
  Chrome cannot launch inside it and Next's font fetcher ignores the sandbox proxy. Use system
  Chrome (`VISUAL_BROWSER=chrome`); the cached Playwright browser is the wrong revision.
- `bun add` / `bun install` and git hooks inside the sandbox need
  `BUN_TMPDIR="$TMPDIR" BUN_INSTALL_CACHE_DIR="$TMPDIR/bun-cache"`.
- A Storybook dev server started inside the sandbox (`bun run storybook`, background) serves fine
  on `http://127.0.0.1:6006` but **does not watch files**. Restart it after changes; what
  to do before asking Justin to look is in `AGENTS.md` (Rules).
- Run heavy commands one at a time (builds, captures): the machine runs out of memory otherwise.

## Rules of thumb

- Options offered for a taste decision must differ visibly at 1x; magnify detail boards.
- Tailwind v4: `outline-none` also hides a later `focus-visible:outline-*`. Do not put it on
  focusable parts.
- A travelling part (thumb, highlight) is placed from measured `offsetLeft` / `offsetWidth` and
  moved with a CSS spring. Scale-based layout animation distorts shadows and breaks under `zoom`.
- Popups portal to `<body>`: stories and apps set `data-theme` on `<html>`, not on a wrapper.
