export const DEFAULT_LIBRARY_GRID_COLUMNS = 5;

export function normalizeLibraryGridColumns(value) {
  const columns = Number(value);
  return Number.isInteger(columns) && columns >= 4 && columns <= 6
    ? columns
    : DEFAULT_LIBRARY_GRID_COLUMNS;
}
