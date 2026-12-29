import { expect, test, vi } from 'vitest';
import { DemoSocket, demoStorage } from '../src/demo.js';
import { createStore } from '../src/ha/store.js';

test('the invented house works with the real store', async () => {
  vi.useFakeTimers();
  const banners: string[] = [];
  const store = createStore({
    fetch,
    WebSocket: DemoSocket as unknown as typeof WebSocket,
    storage: demoStorage(),
    setTimeout: setTimeout as unknown as (fn: () => void, ms: number) => number,
    clearTimeout: clearTimeout as unknown as (id: number) => void,
    now: Date.now,
    banner: (text) => banners.push(text),
    pair: () => Promise.reject(new Error('no')),
    versions: { app: '', runtime: '' },
  });
  const state = (id: string) => store.getState().entities.get(id)!.state;
  store.start();
  await vi.advanceTimersByTimeAsync(2000);
  expect(store.getState().live).toBe(true);
  expect(store.getState().pages.map((p) => [p.name, p.rows.length])).toEqual([
    ['Favorites', 8], ['Living room', 7], ['Kitchen', 4], ['Bedroom', 4], ['Workshop', 3], ['Garden', 3],
  ]);
  store.tap('light.counter');
  store.cover('cover.garage', 'open');
  store.setBrightness('light.bench', 0);
  store.setMode('climate.living_room', 'off');
  await vi.advanceTimersByTimeAsync(1000);
  expect([state('light.counter'), state('cover.garage'), state('light.bench'), state('climate.living_room')]).toEqual(['off', 'opening', 'off', 'off']);
  await vi.advanceTimersByTimeAsync(60_000);
  expect(state('cover.garage')).toBe('open');
  expect(store.getState().entities.get('cover.garage')!.attrs.current_position).toBe(100);
  expect(banners).toEqual([]);
  store.signOut();
  vi.useRealTimers();
});
