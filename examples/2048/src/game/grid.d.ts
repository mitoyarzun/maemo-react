import type { Tile } from './tile.js';

export class Grid {
  constructor(size: number, previousState?: unknown);
  size: number;
  /** cells[x][y]: x is the column. */
  cells: Array<Array<Tile | null>>;
}
