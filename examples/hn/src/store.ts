import type { Api } from './api.js';
import type { SavedStories } from './saved.js';
import type { Story, Tab, Thread } from './types.js';

export const PAGE_STORIES = 30;
/** A thread that is newer than this is not loaded again. */
const FRESH_MS = 5 * 60_000;

export interface Loaded<T> {
  value: T | null;
  /** When the value came from Hacker News, in milliseconds. */
  at: number;
  loading: boolean;
  error: string | null;
}

export interface OpenStory extends Loaded<Thread> {
  story: Story;
}

export interface State {
  tab: Tab;
  lists: Partial<Record<Tab, Loaded<Story[]>>>;
  open: OpenStory | null;
}

const EMPTY: Loaded<never> = { value: null, at: 0, loading: false, error: null };

function message(e: unknown): string {
  if (!(e instanceof Error)) return String(e);
  // fetch hides the reason of the network in the cause.
  return e.cause instanceof Error ? e.cause.message : e.message;
}

export function createStore({ api, saved, now }: { api: Api; saved: SavedStories; now: () => number }) {
  const listeners = new Set<() => void>();
  let state: State = { tab: 'top', lists: {}, open: null };
  /** The ids of each tab, for the next page of stories. */
  const ids: Partial<Record<Tab, number[]>> = {};

  function set(change: Partial<State>) {
    state = { ...state, ...change };
    for (const listener of [...listeners]) listener();
  }
  const setList = (tab: Tab, change: Partial<Loaded<Story[]>>) =>
    set({ lists: { ...state.lists, [tab]: { ...(state.lists[tab] ?? EMPTY), ...change } } });

  async function loadList(tab: Tab, more: boolean) {
    const list = state.lists[tab];
    if (list?.loading) return;
    setList(tab, { loading: true, error: null });
    try {
      const old = more ? (list?.value ?? []) : [];
      if (!more || !ids[tab]) ids[tab] = await api.ids(tab);
      // The order changes all the time, so the next page is by id, not by place.
      const known = new Set(old.map((story) => story.id));
      const next = ids[tab].filter((id) => !known.has(id)).slice(0, PAGE_STORIES);
      const value = [...old, ...(await api.stories(next))];
      const at = now();
      setList(tab, { value, at, loading: false });
      // Only the first page: the start must stay fast.
      if (!more) saved.setList(tab, at, value);
    } catch (e) {
      setList(tab, { loading: false, error: message(e) });
    }
  }

  function openTab(tab: Tab) {
    set({ tab });
    if (state.lists[tab]) return;
    const old = saved.list(tab);
    if (old) setList(tab, old);
    void loadList(tab, false);
  }

  async function loadThread(id: number) {
    // The user can open another story before the answer comes.
    const change = (part: Partial<OpenStory>) => {
      if (state.open?.story.id === id) set({ open: { ...state.open, ...part } });
    };
    change({ loading: true, error: null });
    try {
      const value = await api.thread(id);
      const at = now();
      saved.setThread(at, value);
      change({ value, at, story: value.story, loading: false });
    } catch (e) {
      change({ loading: false, error: message(e) });
    }
  }

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    openTab,
    more: () => void loadList(state.tab, true),
    refresh() {
      if (!state.open) void loadList(state.tab, false);
      else if (!state.open.loading) void loadThread(state.open.story.id);
    },
    openStory(story: Story) {
      const old = saved.thread(story.id);
      set({ open: { ...EMPTY, ...old, story } });
      const age = old ? now() - old.at : Infinity;
      // A clock that went back gives an age below zero.
      if (age < 0 || age > FRESH_MS) void loadThread(story.id);
    },
    back: () => set({ open: null }),
  };
}

export type Store = ReturnType<typeof createStore>;
