import type { Grid } from './grid.js';

export interface InputManager {
  on(event: 'move' | 'restart' | 'keepPlaying', callback: (direction?: number) => void): void;
}

export interface Actuator {
  actuate(grid: Grid, metadata: { score: number; over: boolean; won: boolean; bestScore: number; terminated: boolean }): void;
  /** The message about a win or a loss goes away. */
  continueGame(): void;
}

export interface StorageManager {
  getBestScore(): number;
  setBestScore(score: number): void;
  getGameState(): unknown;
  setGameState(state: unknown): void;
  clearGameState(): void;
}

export class GameManager {
  constructor(size: number, input: new () => InputManager, actuator: new () => Actuator, storage: new () => StorageManager);
}
