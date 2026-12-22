/** The narrowest view, in rem, that still shows a value beside the names: a phone's. */
export const FIRST_STEP = 18;

/**
 * The widths of a view, in rem, below which a column can leave: every whole one up to 128, then
 * every fourth up to 256. The stylesheet has a rule for each (`database-columns.generated.css`);
 * and one that is never met, `Infinity`, for a column that needs more than the last.
 */
export const columnSteps: readonly number[] = [
  ...Array.from({ length: 128 - FIRST_STEP + 1 }, (_, index) => FIRST_STEP + index),
  ...Array.from({ length: 32 }, (_, index) => 132 + index * 4),
];
