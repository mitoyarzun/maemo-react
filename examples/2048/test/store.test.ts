import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createStore } from '../src/store.js';

function fakeStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, String(v)),
    removeItem: (k: string) => void map.delete(k),
  };
}

/** A storage with a game in progress. */
function saved(rows: number[][], more: object = {}) {
  const storage = fakeStorage();
  const cells = [0, 1, 2, 3].map((x) => [0, 1, 2, 3].map((y) => (rows[y]![x] ? { position: { x, y }, value: rows[y]![x] } : null)));
  storage.setItem('gameState', JSON.stringify({ grid: { size: 4, cells }, score: 0, over: false, won: false, keepPlaying: false, ...more }));
  return storage;
}

// New tiles are a 2, in the first free cell by column.
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0));
afterEach(() => void vi.restoreAllMocks());

const EMPTY = [0, 0, 0, 0];

test('a new game has two tiles', () => {
  const { rows, score, best, end } = createStore(fakeStorage()).getState();
  expect(rows.flat().filter(Boolean)).toEqual([2, 2]);
  expect({ score, best, end }).toEqual({ score: 0, best: 0, end: null });
});

test('each direction moves the tiles to its side', () => {
  const at = { up: [0, 1], down: [3, 1], left: [1, 0], right: [1, 3] } as const;
  for (const direction of ['up', 'down', 'left', 'right'] as const) {
    const store = createStore(saved([EMPTY, [0, 8, 0, 0], EMPTY, EMPTY]));
    store.move(direction);
    const [y, x] = at[direction];
    expect(store.getState().rows[y]![x], direction).toBe(8);
  }
});

test('equal tiles join once in a move, and the score and the best score grow', () => {
  const storage = saved([[2, 2, 4, 0], EMPTY, EMPTY, [4, 4, 4, 4]]);
  const store = createStore(storage);
  store.move('left');
  expect(store.getState().rows[0]!.slice(0, 2)).toEqual([4, 4]);
  expect(store.getState().rows[3]).toEqual([8, 8, 0, 0]);
  expect(store.getState()).toMatchObject({ score: 20, best: 20 });
  expect(createStore(storage).getState()).toEqual(store.getState());
});

test('a move that moves nothing adds no tile', () => {
  const store = createStore(saved([[2, 4, 0, 0], EMPTY, EMPTY, EMPTY]));
  const heard = vi.fn();
  store.subscribe(heard);
  store.move('left');
  expect(heard).not.toHaveBeenCalled();
});

test('2048 wins, and the player can go on', () => {
  const store = createStore(saved([[1024, 1024, 0, 0], EMPTY, EMPTY, EMPTY]));
  store.move('left');
  expect(store.getState().end).toBe('won');
  store.move('right');
  expect(store.getState().rows[0]![0]).toBe(2048);
  store.keepPlaying();
  expect(store.getState().end).toBeNull();
  store.move('right');
  expect(store.getState().rows[0]![3]).toBe(2048);
  expect(store.getState().end).toBeNull();
});

test('a full board without a move loses, and a new game keeps the best score', () => {
  const storage = saved([[16, 8, 16, 0], [16, 8, 16, 8], [8, 16, 8, 16], [16, 8, 16, 32]], { score: 500 });
  const store = createStore(storage);
  store.move('right'); // the 2 comes in at the left, and nothing can join
  expect(store.getState().end).toBe('lost');
  store.restart();
  expect(store.getState()).toMatchObject({ score: 0, best: 500, end: null });
});

test('a damaged save starts a new game', () => {
  const storage = fakeStorage();
  storage.setItem('gameState', '{"grid":');
  expect(createStore(storage).getState().rows.flat().filter(Boolean)).toHaveLength(2);
});
