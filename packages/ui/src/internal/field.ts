/**
 * The look of a text field, for the two ways a field is built.
 *
 * A plain `Input` wears the field itself: the edge, the halo and the states sit on the `<input>`.
 * As soon as something stands beside the text (an icon, a unit, a button, steppers), a wrapper
 * has to wear the field instead and the control inside it goes bare. Then the wrapper reads the
 * control's state: `fieldShell` + `fieldShellSize` on the wrapper, `bareControl` and the
 * `data-field-control` attribute on the control.
 *
 * No `"use client"`: these are class names and one event handler, usable from any module.
 */
import type { MouseEvent } from "react";

/** What every field shares, however it is built: the white socket and how its shadow moves. */
export const fieldFace = [
  "bg-surface text-control text-fg depth-field",
  "transition-[box-shadow,background-color] spring-snap",
].join(" ");

/** How typed text and its placeholder are set. 16px on touch devices, so iOS never zooms. */
export const fieldText = [
  "pointer-coarse:text-base",
  "placeholder:text-fg-muted placeholder:italic",
].join(" ");

/**
 * The wrapper that wears the field. The halo follows the control only: a button inside the shell
 * shows its own focus outline, and the field stays quiet. Invalid beats focus, as on `Input`: the
 * danger edge at rest, and the danger halo in place of the accent's with the control's focus.
 */
const fieldShellStates = [
  "has-[[data-field-control]:focus]:depth-field-focus",
  "has-[[data-field-control][data-invalid]]:depth-field-invalid has-[[data-field-control][data-invalid]:focus]:depth-field-invalid-focus",
  "has-[[data-field-control][data-disabled]]:cursor-default has-[[data-field-control][data-disabled]]:bg-disabled has-[[data-field-control][data-disabled]]:depth-flat has-[[data-field-control][data-disabled]]:text-on-disabled",
].join(" ");

export const fieldShell = [
  "group/field relative flex w-full min-w-0 cursor-text items-center pointer-coarse:text-base",
  fieldFace,
  fieldShellStates,
].join(" ");

/**
 * The shell of a field that is one segment of a fitting (an `InputGroup` between the keys of a
 * `ButtonGroup`): the layout and the text of a field, and no face. The fitting's raised face
 * shows through, and the fitting wears the focus and the invalid edge around all of it
 * (`buttonGroupFieldStates`), so the three parts read as one control (Justin, 2026-12-15, #303).
 */
export const fieldShellJoined = [
  "group/field relative flex w-full min-w-0 cursor-text items-center text-control text-fg pointer-coarse:text-base",
  "has-[[data-field-control][data-disabled]]:cursor-default has-[[data-field-control][data-disabled]]:text-on-disabled",
].join(" ");

/**
 * The shell of a field that grows by a line (a multi-select whose chips wrap), for the box of a
 * `Grow`: the face and the states, no height and no layout. What the field holds is laid out on
 * the `Grow`'s inner box, which is the one that is measured. The halo keeps its own transition
 * beside the height's (`--grow-also`).
 */
export const fieldShellGrowing = [
  "group/field relative block w-full min-w-0 cursor-text bg-surface text-control text-fg depth-field pointer-coarse:text-base",
  "[--grow-also:box-shadow_var(--transition-duration-spring-snap)_var(--ease-spring-snap),background-color_var(--transition-duration-spring-snap)_var(--ease-spring-snap)]",
  fieldShellStates,
].join(" ");

/**
 * The same shell cut as a dock: a field that floats over the page it belongs to (a composer at
 * the foot of a grid), with the raised face, light and long float of an `ActionBar` in place of
 * a socket's edge. The caret alone says that it is typed into: the surface does not change
 * (Justin, 2026-11-28). `fieldShellDockFocus` adds the accent's edge and the field's halo over
 * that float. Invalid it takes the danger edge, focused or not; the danger halo only comes with
 * `fieldShellDockFocus`, as the accent's does. Disabled it keeps its float, since the page still
 * runs under it, and loses its gloss.
 */
export const fieldShellDock = [
  "group/field relative block w-full min-w-0 cursor-text bg-raised text-control text-fg depth-dock pointer-coarse:text-base",
  "[--grow-also:box-shadow_var(--transition-duration-spring-snap)_var(--ease-spring-snap),background-color_var(--transition-duration-spring-snap)_var(--ease-spring-snap)]",
  "has-[[data-field-control][data-invalid]]:depth-dock-invalid",
  "has-[[data-field-control][data-disabled]]:cursor-default has-[[data-field-control][data-disabled]]:bg-disabled has-[[data-field-control][data-disabled]]:bg-none has-[[data-field-control][data-disabled]]:text-on-disabled",
].join(" ");

/**
 * A dock that wears a field's focus: with the caret in it, the accent's edge and the field's
 * halo stand over its float. An invalid dock wears them in danger: its `[data-invalid]:focus`
 * selector is more specific than both the plain focus and `fieldShellDock`'s invalid state.
 */
export const fieldShellDockFocus = [
  "has-[[data-field-control]:focus]:depth-dock-focus",
  "has-[[data-field-control][data-invalid]:focus]:depth-dock-invalid-focus",
].join(" ");

/** Corner and the field's variables by size, without the fixed height of `fieldShellSize`. */
export const fieldShellGrowingSize = {
  sm: "rounded-sm [--field-height:var(--control-sm)] [--field-pad:var(--field-pad-sm)] [--field-radius:var(--radius-sm)]",
  md: "rounded-md [--field-height:var(--control-md)] [--field-pad:var(--field-pad-md)] [--field-radius:var(--radius-md)]",
  lg: "rounded-lg [--field-height:var(--control-lg)] [--field-pad:var(--field-pad-lg)] [--field-radius:var(--radius-lg)]",
} as const;

/**
 * Height, corner and inline padding by size, handed to the parts inside as variables:
 * `--field-pad` (where text starts), `--field-height` and `--field-radius` (for a button that
 * has to fit concentrically).
 */
export const fieldShellSize = {
  sm: "h-(--control-sm) rounded-sm [--field-height:var(--control-sm)] [--field-pad:var(--field-pad-sm)] [--field-radius:var(--radius-sm)]",
  md: "h-(--control-md) rounded-md [--field-height:var(--control-md)] [--field-pad:var(--field-pad-md)] [--field-radius:var(--radius-md)]",
  lg: "h-(--control-lg) rounded-lg [--field-height:var(--control-lg)] [--field-pad:var(--field-pad-lg)] [--field-radius:var(--radius-lg)]",
} as const;

export type FieldSize = keyof typeof fieldShellSize;

/**
 * The control inside a shell: no face of its own, as tall as the shell, taking the room that is
 * left. Where an adornment stands beside it, 8px separate the two instead of the field padding.
 * `outline-hidden` keeps a real outline for forced colours, where the halo is gone.
 *
 * `w-full` changes nothing where the shell has room (`flex-1` sizes it), but a percentage width
 * lets the browser count the input as 0 wide when it works out how narrow the shell may get, as
 * it does for a plain `Input`. Without it the input's default width (about 190px) would be the
 * least the field takes, and two fields side by side would hold a phone's row open.
 */
export const bareControl = [
  "h-full w-full min-w-0 flex-1 bg-transparent px-(--field-pad) text-control text-fg not-first:pl-2 not-last:pr-2",
  fieldText,
  "focus:outline-hidden",
  "data-disabled:text-on-disabled",
].join(" ");

/**
 * A click on the shell's own surface, or on an icon or a unit, goes to the control: the whole
 * field is the target, as it is for a plain input. Buttons and links inside keep their click.
 */
export function focusFieldControl(event: MouseEvent<HTMLElement>) {
  const target = event.target as HTMLElement;
  if (target.closest("button, a, input, textarea, select, [role='button']")) return;
  const control = event.currentTarget.querySelector<HTMLElement>("[data-field-control]");
  if (!control || control.matches(":disabled, [data-disabled]")) return;
  // Without this the press would blur the control again right after it was focused.
  event.preventDefault();
  control.focus();
}
