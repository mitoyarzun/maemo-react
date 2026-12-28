// Runs the story file in the Z-machine and keeps what the screen shows. It has
// no GTK and no React, so the tests can play it in Node.
import { fromBase64, toBase64 } from './base64.js';
import JSZM from './jszm.js';

export interface Turn {
  id: number;
  /** What the player typed, or null for the text at the start. */
  command: string | null;
  text: string;
}

export interface GameState {
  turns: readonly Turn[];
  room: string;
  score: number;
  moves: number;
  /** The story stopped: the player quit. */
  ended: boolean;
}

export interface Game {
  getState(): GameState;
  subscribe(listener: () => void): () => void;
  send(command: string): void;
  /** Start the story again from the beginning. The saved game stays. */
  restart(): void;
}

const SAVE_KEY = 'save';
/** Old turns leave the screen, so its layout stays cheap on the tablet. */
export const MAX_TURNS = 30;

export function createGame(story: Uint8Array, storage: Pick<Storage, 'getItem' | 'setItem'>): Game {
  const listeners = new Set<() => void>();
  let state: GameState;
  let run: Generator<unknown, void, string>;
  let output: string[] = [];
  let nextId = 1;
  let status = { room: '', score: 0, moves: 0 };

  function start() {
    const vm = new JSZM(story);
    vm.print = function* (text) {
      output.push(text);
    };
    vm.read = function* () {
      return yield;
    };
    vm.updateStatusLine = function* (room, moves, score) {
      status = { room, score, moves };
    };
    vm.save = function* (data) {
      try {
        storage.setItem(SAVE_KEY, toBase64(data));
        return true;
      } catch {
        return false;
      }
    };
    vm.restore = function* () {
      const text = storage.getItem(SAVE_KEY);
      return text ? fromBase64(text) : null;
    };
    run = vm.run();
  }

  /** Run until the story waits for a command, and return the new turn. */
  function advance(command: string | null): { turn: Turn; ended: boolean } {
    output = [];
    // The first next() of a generator ignores its argument.
    const { done } = run.next(command ?? '');
    // The entry field is the prompt, so the ">" of the story goes away.
    const text = output.join('').replace(/\n*>$/, '').replace(/^\n+|\s+$/g, '');
    return { turn: { id: nextId++, command, text }, ended: !!done };
  }

  function begin() {
    start();
    const { turn, ended } = advance(null);
    if (storage.getItem(SAVE_KEY)) turn.text += '\n\n(You have a saved game. Type RESTORE to continue it.)';
    state = { turns: [turn], ...status, ended };
  }

  function emit() {
    for (const listener of [...listeners]) listener();
  }

  begin();
  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    send(command) {
      if (state.ended) return;
      const { turn, ended } = advance(command);
      state = { turns: [...state.turns, turn].slice(-MAX_TURNS), ...status, ended };
      emit();
    },
    restart() {
      begin();
      emit();
    },
  };
}
