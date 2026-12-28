export interface Cell {
  x: number;
  y: number;
}

export class Tile {
  constructor(position: Cell, value?: number);
  x: number;
  y: number;
  value: number;
}
