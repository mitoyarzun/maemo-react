// What the reader has loaded, in localStorage: it shows at once at the next
// start, and it is there without a network.
import type { Story, Tab, Thread } from './types.js';

export interface Saved<T> {
  /** Milliseconds since 1970. */
  at: number;
  value: T;
}

/** The characters of all saved threads. localStorage takes 1,048,576 in all. */
export const THREAD_CHARS = 600_000;

type Backend = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function createSaved(storage: Backend) {
  function read<T>(key: string): Saved<T> | null {
    try {
      return JSON.parse(storage.getItem(key) ?? 'null');
    } catch {
      return null;
    }
  }
  /** The saved threads with their sizes, the newest first. */
  const index = () => read<[id: number, chars: number][]>('threads')?.value ?? [];

  return {
    list: (tab: Tab) => read<Story[]>('list-' + tab),
    setList: (tab: Tab, at: number, value: Story[]) => storage.setItem('list-' + tab, JSON.stringify({ at, value })),

    thread: (id: number) => read<Thread>('thread-' + id),
    setThread(at: number, value: Thread) {
      const id = value.story.id;
      const text = JSON.stringify({ at, value });
      const old = index().filter(([other]) => other !== id);
      if (text.length > THREAD_CHARS) return;
      let room = THREAD_CHARS - text.length;
      const keep = old.filter(([other, chars]) => {
        room -= chars;
        // All threads after the first that has no room go too: they are older.
        if (room >= 0) return true;
        storage.removeItem('thread-' + other);
        return false;
      });
      storage.setItem('thread-' + id, text);
      storage.setItem('threads', JSON.stringify({ at, value: [[id, text.length], ...keep] }));
    },
  };
}

export type SavedStories = ReturnType<typeof createSaved>;
