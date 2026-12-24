/**
 * The page's words with the caller's own in their place. One that is `undefined` stays the page's, as if
 * it had been left out: a caller may only have it in some languages.
 */
export function ownWords<Words extends object>(words: Words, own?: Partial<Words>): Words {
  const said = Object.entries(own ?? {}).filter(([, word]) => word !== undefined);
  return { ...words, ...Object.fromEntries(said) };
}
