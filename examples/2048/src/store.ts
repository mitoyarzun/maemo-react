// The original GameManager gets its input, screen and storage from three
// objects. In the web page they are the DOM; here they are a store for React.
import { GameManager, type Actuator, type InputManager, type StorageManager } from './game/game_manager.js';

export const SIZE = 4;
export type Direction = 'up' | 'right' | 'down' | 'left';
const DIRECTIONS: readonly Direction[] = ['up', 'right', 'down', 'left'];

export interface GameState {
  /** rows[y][x]: the number of the tile, or 0. */
  rows: readonly (readonly number[])[];
  score: number;
  best: number;
  /** The message to show: null while the game goes on. */
  end: 'won' | 'lost' | null;
}

export interface Store {
  getState(): GameState;
  subscribe(listener: () => void): () => void;
  move(direction: Direction): void;
  restart(): void;
  keepPlaying(): void;
}

function readGame(storage: Pick<Storage, 'getItem'>): unknown {
  try {
    const game = JSON.parse(storage.getItem('gameState') ?? 'null');
    return game?.grid?.size === SIZE && Array.isArray(game.grid.cells) ? game : null;
  } catch {
    return null;
  }
}

export function createStore(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): Store {
  const listeners = new Set<() => void>();
  const events: Partial<Record<string, (direction?: number) => void>> = {};
  let state!: GameState;

  function set(next: GameState) {
    state = next;
    for (const listener of [...listeners]) listener();
  }

  class Input implements InputManager {
    on(event: string, callback: (direction?: number) => void) {
      events[event] = callback;
    }
  }

  class Screen implements Actuator {
    actuate: Actuator['actuate'] = (grid, { score, bestScore, over, terminated }) => {
      const rows = Array.from({ length: SIZE }, (_, y) => Array.from({ length: SIZE }, (_, x) => grid.cells[x]![y]?.value ?? 0));
      set({ rows, score, best: bestScore, end: over ? 'lost' : terminated ? 'won' : null });
    };
    continueGame() {
      if (state.end) set({ ...state, end: null });
    }
  }

  class Memory implements StorageManager {
    getBestScore = () => Number(storage.getItem('bestScore')) || 0;
    setBestScore = (score: number) => storage.setItem('bestScore', String(score));
    getGameState = () => readGame(storage);
    setGameState = (game: unknown) => storage.setItem('gameState', JSON.stringify(game));
    clearGameState = () => storage.removeItem('gameState');
  }

  new GameManager(SIZE, Input, Screen, Memory);

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    move: (direction) => events.move!(DIRECTIONS.indexOf(direction)),
    restart: () => events.restart!(),
    keepPlaying: () => events.keepPlaying!(),
  };
}
