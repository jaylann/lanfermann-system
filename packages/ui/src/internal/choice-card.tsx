import type { PointerEvent, ReactNode } from "react";

import { Icon, type IconSvgElement } from "@/components/icon/icon";
import { cn } from "@/lib/cn";

/** What a card that is a choice says about itself. */
export type ChoiceCardText = {
  /** The choice, in a word or two: "Team", "Rechnungen schreiben". It names the control. */
  title: ReactNode;
  /** One sentence on what choosing it means. It describes the control. */
  description?: ReactNode;
  /** A second fact at the end of the first line, in tabular digits: a price, a number. */
  detail?: ReactNode;
  /** A 16px symbol before the title. Give every card of a group one or none. */
  icon?: IconSvgElement;
  /** More that belongs to the choice, under its sentence: a short list, a `Badge`. */
  children?: ReactNode;
};

/**
 * The card around a radio or a checkbox: a bevelled card (`depth-bevel`) that is the control's
 * label, so the whole of it is the target. It keeps its size and place. Under the pointer a soft
 * light follows the pointer across its face (`followPointer`); edge and shadow stay. Under a
 * press its shadow goes down to the page while its mark dips as a plain `Radio` or `Checkbox`
 * does. (The whole card going down to the press scale was too heavy: Justin, 2026-11-19. A wide
 * shadow rising under the pointer was "odd"; the light was chosen over a firmer edge and over a
 * 1px lift: Justin, 2026-11-20.) It takes the accent outline when the keyboard is on its
 * control, and lies flat when the control is disabled. State is read from the control inside,
 * which carries `data-slot="choice-control"`.
 */
export const choiceCard = [
  "group/card relative isolate flex cursor-pointer items-start gap-3 rounded-xl bg-surface p-4 text-left depth-bevel select-none",
  // Everything the card does is one shadow easing: it goes down fast under the press, and
  // comes back up while the accent edge of the choice arrives (`settle`), so the two read as
  // one move. What is given up leaves faster.
  "transition-[box-shadow] spring-leave not-active:has-[[data-slot=choice-control][data-checked]]:spring-settle active:spring-snap",
  "not-has-[[data-slot=choice-control][data-disabled]]:active:shadow-bevel-pressed",
  // The light: a layer under the words, where the pointer is (`--lf-light-x`, `--lf-light-y`), that
  // fades in under the pointer and out when it leaves. Not on a touch screen, which has no
  // pointer to follow, and not on a card that cannot be chosen.
  "before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:rounded-[inherit] before:opacity-0",
  // The place is the card's alone (it does not inherit), so a move styles nothing but the light.
  "before:[--lf-light-x:inherit] before:[--lf-light-y:inherit]",
  "before:bg-[radial-gradient(240px_circle_at_var(--lf-light-x,50%)_var(--lf-light-y,50%),var(--depth-bevel-light),transparent_70%)]",
  "before:transition-opacity before:spring-settle not-has-[[data-slot=choice-control][data-disabled]]:hover:before:opacity-100",
  "has-[[data-slot=choice-control]:focus-visible]:outline-2 has-[[data-slot=choice-control]:focus-visible]:outline-offset-2 has-[[data-slot=choice-control]:focus-visible]:outline-accent",
  "has-[[data-slot=choice-control][data-disabled]]:cursor-default has-[[data-slot=choice-control][data-disabled]]:bg-disabled has-[[data-slot=choice-control][data-disabled]]:depth-flat",
].join(" ");

/**
 * Where the pointer is on the card, for its light: written straight onto the card as two custom
 * properties, so a move never renders. Put it on the card as `onPointerMove`. A part that covers
 * the card and hears the moves in its place (a `CardLink`) names the card.
 */
export function followPointer(
  event: PointerEvent<HTMLElement>,
  card: HTMLElement = event.currentTarget,
) {
  if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
  const box = card.getBoundingClientRect();
  card.style.setProperty("--lf-light-x", `${event.clientX - box.left}px`);
  card.style.setProperty("--lf-light-y", `${event.clientY - box.top}px`);
}

/** The chosen card wears the accent as its edge; it eases in on the card's own transition. */
export const choiceCardEdge = "has-[[data-slot=choice-control][data-checked]]:depth-bevel-chosen";

/**
 * The control inside the card: a box of the check size on the title's first line. The card
 * around it takes the presses and shows the focus, so the control gives both up; it dips
 * while the card is pressed, by as much as a plain `Radio` does under its own press, except
 * under reduced motion.
 *
 * In forced colours `outline-hidden` is a 2px outline 2px off the box, at all times: the box of
 * an unchosen `CheckboxCard` stood in a ring, round like a radio. So the control names the
 * socket's own edge there (`depth-socket`), as a plain `Checkbox` has it. Written as a whole
 * `outline`, because `outline-hidden` sets the style of every outline utility to none.
 */
export const choiceControl = [
  "group/control pointer-events-none mt-0.5 flex size-(--check-size) shrink-0 items-center justify-center outline-hidden",
  "transition-[scale] spring-seat group-active/card:scale-[0.92] group-active/card:spring-snap",
  // The same chain under `motion-reduce:` comes later and wins. A `motion-safe:` press would
  // come after `data-disabled:scale-100` too, and dip the control of a disabled card.
  "motion-reduce:group-active/card:scale-100 data-disabled:scale-100",
  "forced-colors:[outline-offset:-1px] forced-colors:[outline:1px_solid_ButtonBorder]",
].join(" ");

/**
 * Worn over `choiceCard` by a card whose symbol is its watermark and which draws no control.
 * It sets how strong the watermark is and how far it has moved, as custom properties the
 * symbol reads: a base that the choice raises, and a little more under the pointer, so the two
 * never fight over one value. The move is half the enter offset, which is zero under reduced
 * motion. Chosen, a wash of the accent fades in over the face (`after`, under the words).
 */
export const choiceCardWatermark = [
  // As tall as two lines of its sentence at least: a card with one line would cut the symbol
  // to a strip.
  "min-h-24",
  "[--watermark-base:0.1] [--watermark-more:0] [--watermark-shift:0px]",
  "has-[[data-slot=choice-control][data-checked]:not([data-disabled])]:[--watermark-base:0.22]",
  "not-has-[[data-slot=choice-control][data-disabled]]:hover:[--watermark-more:0.06]",
  "not-has-[[data-slot=choice-control][data-disabled]]:hover:[--watermark-shift:calc(var(--motion-enter-offset)/2)]",
  "after:pointer-events-none after:absolute after:inset-0 after:-z-1 after:rounded-[inherit] after:bg-accent after:opacity-0",
  "after:transition-opacity after:spring-leave",
  "has-[[data-slot=choice-control][data-checked]:not([data-disabled])]:after:opacity-8 has-[[data-slot=choice-control][data-checked]]:after:spring-settle",
].join(" ");

/**
 * The control of a watermark card that shows nothing: it keeps its role, its name, the keys and
 * the focus (which the card shows), and takes no room. Unseen, so the ring `outline-hidden`
 * leaves in forced colours is unseen with it.
 */
export const choiceControlUnseen =
  "pointer-events-none absolute top-4 left-4 size-px opacity-0 outline-hidden";

type ChoiceCardWatermarkProps = {
  /** The slot name of the card: "radio-card". */
  slot: string;
  icon: IconSvgElement;
};

/**
 * A card's symbol as its watermark: 80px in the bottom corner at the card's end, a fifth of it
 * past the card's edge and cut by the card's own corner, faint in the colour of quiet text.
 * Chosen, it takes the accent and more strength. It lies under the words and is no part of
 * what the card says: the symbol is said once, small, before the title.
 */
export function ChoiceCardWatermark({ slot, icon }: ChoiceCardWatermarkProps) {
  return (
    <span
      data-slot={`${slot}-watermark`}
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-1 overflow-hidden rounded-[inherit]"
    >
      <Icon
        icon={icon}
        size={80}
        // Finer than an icon of this size would be drawn: a watermark is a tint, not a drawing.
        stroke={4.4}
        className={cn(
          "absolute -right-4 -bottom-4 text-fg-muted opacity-[calc(var(--watermark-base)+var(--watermark-more))]",
          "[translate:calc(var(--watermark-shift)*-1)_calc(var(--watermark-shift)*-1)]",
          "transition-[opacity,translate,color] spring-settle group-hover/card:spring-snap",
          "group-has-[[data-checked]:not([data-disabled])]/card:text-accent",
          "group-has-[[data-disabled]]/card:text-on-disabled",
        )}
      />
    </span>
  );
}

type ChoiceCardBodyProps = ChoiceCardText & {
  /** The slot name of the card, for the parts' own slots: "radio-card". */
  slot: string;
  titleId: string;
  descriptionId: string;
  /** Set on a watermark card: its sentence then keeps clear of the symbol in the corner. */
  watermark?: boolean;
};

/** The words of the card, beside its control. */
export function ChoiceCardBody({
  slot,
  titleId,
  descriptionId,
  title,
  description,
  detail,
  icon,
  watermark,
  children,
}: ChoiceCardBodyProps) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="flex items-baseline gap-3">
        <span
          id={titleId}
          data-slot={`${slot}-title`}
          className={cn(
            "flex min-w-0 items-center gap-2 text-control font-medium text-fg",
            "group-has-[[data-disabled]]/card:text-on-disabled",
            watermark && "group-has-[[data-checked]]/card:font-semibold",
          )}
        >
          {icon && <Icon icon={icon} size={16} className="shrink-0 text-fg-muted" />}
          {title}
        </span>
        {detail !== undefined && (
          <span
            data-slot={`${slot}-detail`}
            className="ml-auto shrink-0 text-control whitespace-nowrap text-fg-body tabular-nums group-has-[[data-disabled]]/card:text-on-disabled"
          >
            {detail}
          </span>
        )}
      </span>
      {description !== undefined && (
        <span
          id={descriptionId}
          data-slot={`${slot}-description`}
          className={cn(
            "text-sm text-pretty text-fg-muted group-has-[[data-disabled]]/card:text-on-disabled",
            // Its lines end before the watermark's corner (the symbol reaches 48px into the
            // words' box), so none runs under it: quiet text over a stroke of the symbol is
            // below 4.5:1 (tokens.test.ts).
            watermark && "pe-12",
          )}
        >
          {description}
        </span>
      )}
      {children}
    </span>
  );
}
