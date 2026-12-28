import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { fromBase64, toBase64 } from '../src/base64.js';
import { createGame, MAX_TURNS, type Game } from '../src/game.js';
import { STORY } from '../src/story.js';

const story = fromBase64(STORY)!;

function fakeStorage() {
  const map = new Map<string, string>();
  return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, String(v)) };
}
const last = (game: Game) => game.getState().turns.at(-1)!.text;
const play = (game: Game, ...commands: string[]) => commands.map((c) => (game.send(c), last(game)));

// The story rolls dice, for example in a fight. The same seed gives the same game.
beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.5));
afterEach(() => void vi.restoreAllMocks());

test('base64 goes both ways, for each length', () => {
  for (let n = 0; n < 6; n++) {
    const bytes = Uint8Array.from({ length: n }, (_, i) => 251 - i * 37);
    expect(toBase64(bytes)).toBe(Buffer.from(bytes).toString('base64'));
    expect(fromBase64(toBase64(bytes))).toEqual(bytes);
  }
  expect(fromBase64('not base64!')).toBeNull();
});

test('the embedded story is story/zork1.z3, and its checksum is right', () => {
  expect(Buffer.from(story).equals(readFileSync(new URL('../story/zork1.z3', import.meta.url)))).toBe(true);
  expect(play(createGame(story, fakeStorage()), '$verify')[0]).toContain('The disk is correct.');
});

test('the game starts west of the house', () => {
  const { turns, room, score, moves, ended } = createGame(story, fakeStorage()).getState();
  expect(turns).toHaveLength(1);
  expect(turns[0]!.text).toMatch(/^ZORK I/);
  expect(turns[0]!.text).toMatch(/There is a small mailbox here\.$/);
  expect({ room, score, moves, ended }).toEqual({ room: 'West of House', score: 0, moves: 0, ended: false });
});

test('a walk into the cellar: the score, the moves and the room follow', () => {
  const game = createGame(story, fakeStorage());
  const said = play(game, 'open mailbox', 'read leaflet', 'south', 'east', 'open window', 'enter house', 'west', 'take lamp',
    'move rug', 'open trap door', 'turn on lamp', 'down');
  expect(said[0]).toBe('Opening the small mailbox reveals a leaflet.');
  expect(said[1]).toContain('WELCOME TO ZORK!');
  expect(said[8]).toContain('trap door');
  expect(game.getState()).toMatchObject({ room: 'Cellar', score: 35 });
  expect(game.getState().moves).toBeGreaterThan(10);
});

test('save, then restore in a new start of the application', () => {
  const storage = fakeStorage();
  const first = createGame(story, storage);
  expect(play(first, 'open mailbox', 'take leaflet', 'north', 'save').at(-1)).toContain('Ok.');

  const second = createGame(story, storage);
  expect(last(second)).toContain('Type RESTORE');
  expect(play(second, 'restore')[0]).toContain('Ok.');
  expect(play(second, 'inventory')[0]).toContain('A leaflet');
  expect(second.getState().room).toBe('North of House');
});

test('a full disk and a damaged save fail without a stop', () => {
  const full = createGame(story, { getItem: () => null, setItem: () => { throw new Error('full'); } });
  expect(play(full, 'save')[0]).toContain('Failed.');
  const bad = createGame(story, { getItem: () => 'AAAA', setItem: () => {} });
  expect(play(bad, 'restore')[0]).toContain('Failed.');
  expect(play(bad, 'open mailbox')[0]).toContain('leaflet');
});

test('quit ends the game, and restart begins again', () => {
  const game = createGame(story, fakeStorage());
  const heard = vi.fn();
  game.subscribe(heard);
  play(game, 'quit', 'y');
  expect(game.getState().ended).toBe(true);
  heard.mockClear();
  game.send('look');
  expect(heard).not.toHaveBeenCalled();
  game.restart();
  expect(game.getState()).toMatchObject({ room: 'West of House', ended: false });
});

test('old turns leave the screen', () => {
  const game = createGame(story, fakeStorage());
  for (let i = 0; i < MAX_TURNS + 5; i++) game.send('wait');
  expect(game.getState().turns).toHaveLength(MAX_TURNS);
  expect(new Set(game.getState().turns.map((t) => t.id)).size).toBe(MAX_TURNS);
});

test('text that the story cannot know does no harm', () => {
  const game = createGame(story, fakeStorage());
  for (const text of ['', '   ', 'ñandú 🎩', '"', 'a'.repeat(500)]) game.send(text);
  expect(play(game, 'open mailbox')[0]).toContain('leaflet');
});
