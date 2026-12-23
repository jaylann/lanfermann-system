/**
 * About how wide a text is in px at a font size, to leave it its room before it is drawn: a chart is
 * laid out on the server, where nothing can be measured. A little generous.
 */
export function textWidth(text: string, size = 12): number {
  let wide = 0;
  for (const sign of text)
    wide += /[\d€$£%MWmw]/.test(sign) ? 0.6 : /[\s.,:;'’ijlt]/.test(sign) ? 0.28 : 0.5;
  return wide * size;
}

/** On about how many lines a text stands in so much room, rather one more than one too few. */
export function textLines(text: string, room: number, size = 12): number {
  let lines = 1;
  let filled = 0;
  for (const word of text.split(" ")) {
    const wide = 1.05 * textWidth(word, size);
    const end = filled > 0 ? filled + 0.28 * size + wide : wide;
    if (filled > 0 && end > room) lines += 1;
    filled = filled > 0 && end > room ? wide : end;
  }
  return lines;
}
