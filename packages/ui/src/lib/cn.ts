import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge, validators } from "tailwind-merge";

import { springNames } from "@/motion/springs";

/**
 * The `depth-*` utilities defined in src/styles/depth.css. tailwind-merge has to be told about
 * every custom utility, otherwise it treats e.g. `shadow-raised` as a colour and keeps both sides
 * of a conflict. A test asserts these lists match the stylesheet.
 */
export const depthNames = [
  "raised",
  "raised-hover",
  "raised-over",
  "pressed",
  "flat",
  "plug",
  "swatch",
  "swatch-chosen",
  "socket",
  "trough",
  "trough-control",
  "field",
  "field-focus",
  "field-invalid",
  "field-invalid-focus",
  "card",
  "bevel",
  "bevel-chosen",
  "gloss",
  "opening",
  "opening-pressed",
  "opening-over",
  "opening-over-pressed",
  "dock",
  "dock-focus",
  "dock-invalid",
  "dock-invalid-focus",
  "dock-shape",
  "dock-float",
  "floating",
  "overlay",
  "bar",
  "seam",
  "seam-lit",
  "none",
] as const;

export const depthToneNames = [
  "key",
  "key-block",
  "accent",
  "danger",
  "thumb",
  "tile",
  "swatch",
] as const;

const shadowNames = [
  "raised",
  "raised-hover",
  "pressed",
  "flat",
  "plug",
  "swatch",
  "socket",
  "field",
  "field-focus",
  "field-invalid",
  "field-invalid-focus",
  "field-blank",
  "card",
  "bevel",
  "bevel-pressed",
  "opening",
  "dock",
  "dock-focus",
  "dock-invalid",
  "dock-invalid-focus",
  "dock-near",
  "dock-far",
  "floating",
  "overlay",
  "bar",
  "trough-control",
];
const insetShadowNames = [
  "raised",
  "pressed",
  "flat",
  "socket",
  "trough",
  "trough-control",
  "field",
  "card",
  "bevel",
  "bevel-chosen",
  "gloss",
  "sheet",
  "bar",
];
const springKeys = springNames.map((name) => `spring-${name}`);

/** The slide type scale of src/styles/slides.css (`text-slide-title`, …). A test keeps the two together. */
export const slideTextNames = [
  "meta",
  "code",
  "body",
  "lead",
  "title",
  "statement",
  "cover",
  "figure",
] as const;

const twMerge = extendTailwindMerge<"depth" | "depth-tone" | "spring" | "stat-inset">({
  extend: {
    theme: {
      // `text-control` is a font size (density.css), and so are the slide sizes; unregistered
      // they would count as colours.
      text: ["control", ...slideTextNames.map((name) => `slide-${name}`)],
      shadow: shadowNames,
      "inset-shadow": insetShadowNames,
      ease: springKeys,
      animate: ["spinner", "indeterminate", "breathe"],
    },
    classGroups: {
      depth: [{ depth: [...depthNames] }],
      "depth-tone": [{ "depth-tone": [...depthToneNames] }],
      spring: [{ spring: [...springNames] }],
      duration: [{ duration: springKeys }],
      // `stat-inset-<n>` (stat.css), a whole number as in `p-<n>`.
      "stat-inset": [{ "stat-inset": [validators.isInteger] }],
    },
    conflictingClassGroups: {
      depth: ["shadow", "inset-shadow"],
      spring: ["duration", "ease"],
    },
  },
  override: {
    conflictingClassGroups: {
      // Tailwind v4's font sizes set `line-height: var(--tw-leading, …)`, so a `leading-*` before
      // `text-lg` still applies (`leading-snug text-lg` in EmptyTitle). tailwind-merge 3.7.3 put
      // back the v3 rule that drops it, for compatibility until its next major; the empty list
      // keeps the v4 behaviour. `text-lg/7` still replaces a `leading-*`.
      "font-size": [],
    },
  },
});

/**
 * Joins class names conditionally and resolves conflicting Tailwind utilities, last one wins.
 * Use it for every `className` a component composes from defaults plus caller overrides.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Merges a component's own classes with the caller's `className`, which on Base UI parts may be a
 * function of the part's state. The function form is preserved, so callers keep access to state.
 */
export function mergeClassName<State>(
  base: ClassValue,
  className: string | ((state: State) => string | undefined) | undefined,
): string | ((state: State) => string) {
  if (typeof className === "function") {
    return (state: State) => cn(base, className(state));
  }
  return cn(base, className);
}
