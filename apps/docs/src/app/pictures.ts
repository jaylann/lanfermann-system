/** A deck's title slide, 480 by 270: the title in two lines, the client under it. */
const SLIDE = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="0 0 480 270">',
  '<rect width="480" height="270" fill="#f6f4ef"/>',
  '<rect x="32" y="32" width="40" height="6" fill="#5f50d0"/>',
  '<rect x="32" y="120" width="300" height="22" rx="2" fill="#13121c"/>',
  '<rect x="32" y="150" width="220" height="22" rx="2" fill="#13121c"/>',
  '<rect x="32" y="196" width="160" height="10" rx="2" fill="#8a8794"/>',
  "</svg>",
].join("");

/**
 * That slide as a picture's address, written out here so the page needs no network and no file
 * for it. Plain text, so a Server Component and a client one can both hand it on as `src`.
 */
export const COVER = `data:image/svg+xml;utf8,${encodeURIComponent(SLIDE)}`;
