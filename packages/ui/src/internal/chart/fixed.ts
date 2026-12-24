/** A number as it stands in an outline: two decimals at most, and never „-0“. */
export function fixed(value: number): string {
  const text = String(Math.round(value * 100) / 100);
  return text === "-0" ? "0" : text;
}
