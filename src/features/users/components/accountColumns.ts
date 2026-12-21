/**
 * The desktop columns, shared by the header and every row so they line up. Each one is its own
 * grid, so no width may depend on the content: the last column (the edit button) is fixed because
 * `auto` was 0 in the header and the button's width in the rows.
 */
export const ACCOUNT_COLUMNS =
  'lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,0.9fr)_5rem] lg:items-center lg:gap-4'
