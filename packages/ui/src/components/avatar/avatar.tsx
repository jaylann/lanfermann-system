"use client";

import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import { cva, type VariantProps } from "class-variance-authority";
import type { CSSProperties } from "react";

import { initialsOf, type Presence } from "@/components/avatar-group/people";
import { AVATAR_GAP, avatarGeometry, cutMask } from "@/internal/avatar-cut";
import { PresenceDot } from "@/internal/presence-dot";
import { mergeClassName } from "@/lib/cn";
import { useLocale } from "@/locale/locale";

const avatarVariants = cva(
  // `avatar` is the text colour on a light ground and a lifted grey on a dark one, where a white
  // tile would outshine the headings beside it.
  "relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-avatar font-semibold text-on-avatar select-none forced-colors:outline",
  {
    variants: {
      size: {
        sm: "size-6 text-[0.625rem]",
        md: "size-7 text-xs",
        lg: "size-9 text-sm",
        xl: "size-12 text-base",
      },
      // Round: a person is not a part of the machine (Justin, 2026-11-19; before, a rounded
      // square).
      shape: { circle: "rounded-full", square: "" },
    },
    // A square rounds like an app icon: its corner about a fifth of its side at every size, the
    // steps of the radius scale the avatar had when it was square (5, 6, 8 and 10px).
    compoundVariants: [
      { shape: "square", size: "sm", className: "rounded-xs" },
      { shape: "square", size: "md", className: "rounded-sm" },
      { shape: "square", size: "lg", className: "rounded-md" },
      { shape: "square", size: "xl", className: "rounded-lg" },
    ],
    defaultVariants: { size: "md", shape: "circle" },
  },
);

export type AvatarProps = AvatarPrimitive.Root.Props &
  Omit<VariantProps<typeof avatarVariants>, "shape"> & {
    /**
     * Whether the person is there: a dot on the edge at the bottom end, cut out of the avatar
     * with a gap, so it reads on every ground. It is said in words as well (`presenceLabel`).
     * It is placed for the circle of a person; a square (a project, a team) carries none.
     */
    presence?: Presence;
    /** The word assistive tech hears for the presence. „Online“, „Abwesend“, „Offline“. */
    presenceLabel?: string;
    /**
     * Whose avatar it is. Without children the avatar then shows the name's initials („Anna
     * Weber“ gives „AW“, by the rule of `initialsOf`), so every place that shows one login
     * derives them the same way. The name is not read out: it stands in the text beside the
     * avatar; an avatar that stands alone takes an `aria-label`.
     */
    name?: string;
    /**
     * The address of a picture, on a host the page does not run as well: it is asked for without
     * a referrer, so that host does not learn which page shows it. The initials of `name` stand
     * until it has loaded, where it cannot be loaded, and without it (`null`, empty). Used when
     * the avatar has no children.
     */
    src?: string | null;
    /**
     * `circle` (the default) for a person. `square` for something with a face of its own, a
     * project or an app: rounded like an app icon, its corner growing with the size. An
     * `AvatarGroup` is people only and stays round, as its cut follows the circle in front.
     */
    shape?: "circle" | "square";
  };

/**
 * A person or a business, as a circle; a project or an app as a rounded square
 * (`shape="square"`). Give it a `name` and, where there is one, a picture (`src`); or put an
 * `AvatarImage` and an `AvatarFallback` with one or two initials inside. The initials show until
 * the picture has loaded, or if there is none. Several people at once are an `AvatarGroup`.
 */
export function Avatar({
  className,
  size,
  shape,
  presence,
  presenceLabel,
  name,
  src,
  children,
  style,
  ...props
}: AvatarProps) {
  const { messages } = useLocale();
  const root = (cut?: string, cutRtl?: string) => {
    const vars = { "--avatar-cut": cut, "--avatar-cut-rtl": cutRtl } as CSSProperties;
    return (
      <AvatarPrimitive.Root
        data-slot="avatar"
        data-cut={cut ? "" : undefined}
        style={
          !cut
            ? style
            : typeof style === "function"
              ? (state) => ({ ...vars, ...style(state) })
              : { ...vars, ...style }
        }
        className={mergeClassName(avatarVariants({ size, shape }), className)}
        {...props}
      >
        {children ?? (
          <>
            {src ? <AvatarImage src={src} referrerPolicy="no-referrer" /> : null}
            {name === undefined ? null : <AvatarFallback>{initialsOf(name)}</AvatarFallback>}
          </>
        )}
      </AvatarPrimitive.Root>
    );
  };
  if (!presence) return root();

  const geometry = avatarGeometry[size ?? "md"];
  const cut = { size: geometry.size, gap: AVATAR_GAP, dot: geometry.dot };
  return (
    <span data-slot="avatar-place" className="relative inline-flex shrink-0">
      {root(cutMask(cut), cutMask({ ...cut, rtl: true }))}
      <PresenceDot slot="avatar-presence" presence={presence} diameter={geometry.dot} />
      <span className="sr-only">{presenceLabel ?? messages.avatar.presence[presence]}</span>
    </span>
  );
}

export function AvatarImage({ className, alt = "", ...props }: AvatarPrimitive.Image.Props) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      // The name stands next to the avatar almost everywhere, so the picture is decorative.
      alt={alt}
      className={mergeClassName("size-full object-cover", className)}
      {...props}
    />
  );
}

export function AvatarFallback({ className, ...props }: AvatarPrimitive.Fallback.Props) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={mergeClassName("flex size-full items-center justify-center", className)}
      {...props}
    />
  );
}
