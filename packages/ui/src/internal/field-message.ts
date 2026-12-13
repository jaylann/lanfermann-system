import type { ReactNode } from "react";

// No `"use client"`: `SelectField`, which a server page places, calls it while rendering.
/**
 * Whether a field was given a message of its own to show: not nothing, `false` or an empty
 * string. The field is then invalid (`Field invalid`) and its line says the message.
 */
export function hasError(error: ReactNode): boolean {
  return error !== undefined && error !== null && error !== false && error !== "";
}
