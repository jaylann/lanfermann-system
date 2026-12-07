"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";

import { Button, type ButtonProps } from "@/components/button/button";
import { useButtonGroup } from "@/components/button-group/button-group-context";
import { useInToolbar } from "@/components/toolbar/toolbar-context";
import { KeyTip } from "@/internal/key-tip";
import { cn } from "@/lib/cn";

/**
 * How a key shows that it is on. A key of a group keeps the pressed colour and the inner shade of
 * a press, without its scale. A raised key on its own stays down: the pressed recipe without
 * the scale, since it has come to rest. A quiet key keeps the wash it has under the pointer and
 * its symbol stays dark; off, the symbol is muted and only darkens under the pointer.
 */
const pressedLook = {
  key: "data-pressed:bg-(--key-pressed) data-pressed:inset-shadow-pressed",
  secondary: [
    "data-pressed:bg-raised-pressed data-pressed:depth-pressed data-pressed:hover:depth-pressed",
    // Disabled and down: flat like every disabled key, and the inner shade still says "on".
    "data-disabled:data-pressed:bg-disabled data-disabled:data-pressed:depth-flat data-disabled:data-pressed:inset-shadow-pressed",
  ].join(" "),
  quiet: "text-fg-muted hover:text-fg data-pressed:bg-hover data-pressed:text-fg",
} as const;

/**
 * Forced colours drop the pressed colour, the wash and the shade, which are all a key has to
 * say that it is on. There a key that is on is filled with the system's selection colours, as
 * a `Switch` is; one that is on and disabled is filled with the disabled text colour, its label
 * in the canvas colour. The selectors name both states of `data-disabled`, so they outweigh
 * every wash a key or a caller lays on a pressed key.
 *
 * A pressed key takes its colours itself (`forced-color-adjust: none`, as a highlighted list row
 * and the calendar's focused day do): Chromium otherwise lays a Canvas plate behind forced text,
 * and the label stood in a black box on the fill. With the adjustment off the key's own gloss and
 * shade would come back, so they go. Its focus ring is the whole outline, in the text colour: the
 * pressed key's forced edge (`depth-pressed`, a 1px outline) comes later in the sheet than the
 * focus ring and took its place, so a pressed key showed no focus there.
 */
const pressedForced = [
  "forced-colors:not-data-disabled:data-pressed:bg-[color:Highlight] forced-colors:not-data-disabled:data-pressed:text-[color:HighlightText]",
  "forced-colors:data-disabled:data-pressed:bg-[color:GrayText] forced-colors:data-disabled:data-pressed:text-[color:Canvas]",
  "forced-colors:data-pressed:[forced-color-adjust:none] forced-colors:data-pressed:**:text-inherit!",
  "forced-colors:data-pressed:bg-none! forced-colors:data-pressed:[box-shadow:none]!",
  "forced-colors:data-pressed:focus-visible:[outline:2px_solid_CanvasText]! forced-colors:data-pressed:focus-visible:outline-offset-2!",
].join(" ");

export type ToggleProps<Value extends string = string> = Omit<
  TogglePrimitive.Props<Value>,
  "className" | "render"
> &
  Pick<ButtonProps, "size"> & {
    /** `secondary` (the default): a raised key. `quiet`: no face, for a toolbar. */
    variant?: "secondary" | "quiet";
    className?: string;
    /** Its keyboard shortcut (`mod+b`), said after its name in a toolbar's tooltip. */
    shortcut?: string;
  } & (
    | {
        /** A square key for a single symbol. It has no visible label, so it needs a name. */
        iconOnly: true;
        "aria-label": string;
      }
    | { iconOnly?: false }
  );

/**
 * A key that stays down: bold, a pinned row, a filter that is on. It is a button with two
 * states and says which one it is in (`aria-pressed`). Pressed, it stays down; pressed again,
 * it seats back.
 *
 * Its name does not change with its state: "Fett", not "Fett ausschalten". For a setting with
 * a label beside it, a `Switch` reads better; for one choice out of a few views, a
 * `SegmentedControl`. Several toggles that belong together go into a `ToggleGroup`, where each
 * needs a `value`. In a `Toolbar` it joins the bar's one tab stop by itself, and a toggle with
 * only a symbol says its name (and its `shortcut`) in a tooltip there.
 */
export function Toggle<Value extends string = string>({
  variant = "secondary",
  size,
  iconOnly,
  className,
  shortcut,
  children,
  ...props
}: ToggleProps<Value>) {
  const group = useButtonGroup();
  const inToolbar = useInToolbar();
  const look = cn(group ? pressedLook.key : pressedLook[variant], pressedForced, className);
  // The name of a square key is checked on this component's own props, and reaches the button
  // with the rest of them.
  const key = iconOnly ? (
    <Button
      iconOnly
      aria-label={props["aria-label"] ?? ""}
      variant={variant}
      size={size}
      className={look}
    />
  ) : (
    <Button variant={variant} size={size} className={look} />
  );
  const toggle = (
    <TogglePrimitive<Value>
      data-slot="toggle"
      {...props}
      render={inToolbar ? <ToolbarPrimitive.Button render={key} /> : key}
    >
      {children}
    </TogglePrimitive>
  );
  const label = inToolbar && iconOnly ? props["aria-label"] : undefined;
  return label ? <KeyTip label={label} shortcut={shortcut} trigger={toggle} /> : toggle;
}
