"use client";

import { createContext } from "react";

import { buttonGroupFieldStates } from "@/components/button-group/button-group-variants";

/**
 * How a `DateRangeField` with `steps` shows that its text has the focus: the classes of the
 * fitting (the arrows and the field together) and of the field between the arrows.
 */
export type StepsFocus = { fitting: string; field: string };

/** The kit's own: the field's edge and halo around the whole fitting, eased on `snap`. */
export const stepsFocus: StepsFocus = { fitting: buttonGroupFieldStates, field: "" };

/**
 * Not part of the public API: the story „Steps focus picks“ hands the other ways to draw the ring
 * through it, side by side, while Justin picks one (#303). Once he has, the pick becomes
 * `stepsFocus` and this context goes.
 */
export const StepsFocusContext = createContext<StepsFocus>(stepsFocus);
