# #282 pictures

All at 3x (deviceScaleFactor 3), Playwright Chromium, from the static Storybook build of `ob/282-date-range-steps`.
Script: `~/lead/progress/282-scripts/hover.mjs` (rest, then for each part: pointer on it = hoverN, held down = pressN, let go off the part so nothing is clicked).

## hover-fix/
- `cause-hub-picker-*`: the hub's PeriodPicker (hub#1357, Costs) rebuilt in a lab story: a quiet `Button` laid over a whole `InputGroup`. Hover greys the white socket; press shrinks the face inside the field's edge (white ring). This is the pressed look Justin saw.
- `before-field-in-group-*` / `after-field-in-group-*`: a DateRangeField inside a ButtonGroup, hover and press on the field's calendar key (`key-hover1`, `key-press1`). Before: the key was a group key (fitting lifts, press takes the inner shade). After: a quiet wash only.
- `states-after/`: `capture.ts states --scale 3` (rest, hover, focus, pressed; paper and dark) of DateRangeField (presets, months, presets-only), DateField, TimeField, ColorField, Select. Byte-identical to the strips before the fix: no kit field changes under the pointer (a field shows no hover; Select's raised trigger lifts).

## steps/
`<story>-w<width>-<light|dark>-<state>.png`, stories steps, steps-months, steps-presets-only, steps-at-bound; width 520 (desktop) and 390 (phone).
States: `rest`; `hover0`/`press0` previous arrow; `hover1`/`press1` the field (its text); `hover2`/`press2` next arrow.
In `steps-at-bound` the next arrow is disabled (flat, muted chevron) and does not react.

## steps-states/
`capture.ts states --scale 3` of the four steps stories (rest, hover, keyboard focus, pressed on the arrow named by `parameters.visual.target`), paper and dark, after the simplify pass: the focus ring of an arrow stands over the field.
