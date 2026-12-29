import { expect, test, vi } from 'vitest';
import { createApi, type Api } from '../src/api.js';
import { visibleRows } from '../src/comments.js';
import { createSaved, THREAD_CHARS } from '../src/saved.js';
import { createStore, PAGE_STORIES } from '../src/store.js';
import { ago, site, toText, wrap } from '../src/text.js';
import type { Comment, Story, Thread } from '../src/types.js';

const story = (id: number, more: Partial<Story> = {}): Story => ({ id, title: 'Story ' + id, url: null, by: 'ann', points: 1, comments: 0, time: 1000, ...more });
const comment = (id: number, depth: number): Comment => ({ id, by: 'bob', time: 1000, html: 'x', depth });
const thread = (id: number, html = ''): Thread => ({ story: story(id), html, comments: [] });

function fakeStorage() {
  const map = new Map<string, string>();
  return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) };
}

/** A server that knows these addresses. The first address that the request starts with wins. */
function fakeFetch(answers: Record<string, unknown>) {
  return vi.fn(async (url: string) => {
    const key = Object.keys(answers).find((k) => url.startsWith(k));
    return key ? Response.json(answers[key]) : new Response('', { status: 404 });
  });
}
const OFFICIAL = 'https://hacker-news.firebaseio.com/v0';
const ALGOLIA = 'https://hn.algolia.com/api/v1';
const api = (answers: Record<string, unknown>) => createApi(fakeFetch(answers) as unknown as typeof fetch);

test('the HTML of a comment becomes text', () => {
  expect(toText('It&#x27;s &lt;b&gt; &amp;amp; <i>so</i><p>Two')).toBe("It's <b> &amp; *so*\n\nTwo");
  expect(toText('<a href="https:&#x2F;&#x2F;example.com&#x2F;long" rel="nofollow">https:&#x2F;&#x2F;exam...</a>!')).toBe('https://example.com/long!');
  expect(toText('<p><pre><code>  a &lt; b\n  c\n</code></pre>')).toBe('a < b\n  c');
  expect(toText('&#0; &#x110000; &nope;')).toBe('&#0; &#x110000; &nope;');
});

test('ages, sites and lines', () => {
  expect(ago(1000, 1000_000 - 5000)).toBe('0 min ago');
  expect(ago(0, 59 * 60_000)).toBe('59 min ago');
  expect(ago(0, 47 * 3600_000)).toBe('47 h ago');
  expect(ago(0, 48 * 3600_000)).toBe('2 days ago');
  expect(site('https://www.example.com/a')).toBe('example.com');
  expect(site(null)).toBe('');
  expect(site('nonsense')).toBe('');
  expect(wrap('one two three', 7)).toBe('one two\nthree');
  expect(wrap('incomprehensible a', 5)).toBe('incomprehensible\na');
});

test('stories come in the order of the ids, and a missing one from the official API', async () => {
  const hit = (id: number) => ({ objectID: String(id), title: 'T' + id, author: 'a', points: 2, num_comments: null, created_at_i: 5 });
  const stories = await api({
    [`${ALGOLIA}/search`]: { hits: [hit(1), hit(3)] },
    [`${OFFICIAL}/item/2.json`]: { id: 2, title: 'New', by: 'b', score: 1, time: 9, url: 'https://e.com' },
    [`${OFFICIAL}/item/4.json`]: { id: 4, deleted: true },
  }).stories([3, 2, 4, 1]);
  expect(stories.map((s) => s.title)).toEqual(['T3', 'New', 'T1']);
  expect(stories[0]).toEqual({ id: 3, title: 'T3', url: null, by: 'a', points: 2, comments: 0, time: 5 });
});

const item = (id: number, children: unknown[] = [], text: string | null = 't' + id) => ({ id, author: 'a', created_at_i: 1, points: 4, title: 'T', url: '', text, children });

test('a thread has the order of the official API, and no empty deleted comments', async () => {
  const tree = item(1, [item(2, [item(5)]), item(3), item(4, [], null), item(6, [item(7)], null)]);
  const kids = { [`${OFFICIAL}/item/1.json`]: { kids: [3, 6, 2], score: 10, descendants: 9 } };
  const { story: s, comments } = await api({ [`${ALGOLIA}/items/1`]: tree, ...kids }).thread(1);
  expect(comments.map((c) => [c.id, c.depth])).toEqual([[3, 0], [6, 0], [7, 1], [2, 0], [5, 1]]);
  expect(comments[1]!.html).toBe('[deleted]');
  expect([s.points, s.comments, s.url]).toEqual([10, 9, null]);
  // Without the official answer, the comments still show.
  expect((await api({ [`${ALGOLIA}/items/1`]: tree }).thread(1)).comments.map((c) => c.id)).toEqual([2, 5, 3, 6, 7]);
});

test('a closed comment hides all its answers, and only them', () => {
  const list = [comment(1, 0), comment(2, 1), comment(3, 2), comment(4, 1), comment(5, 0)];
  const rows = (...closed: number[]) => visibleRows(list, new Set(closed)).map((r) => [r.comment.id, r.hidden]);
  expect(rows(2)).toEqual([[1, null], [2, 1], [4, null], [5, null]]);
  expect(rows(1, 2)).toEqual([[1, 3], [5, null]]);
  expect(rows(5)).toEqual([[1, null], [2, null], [3, null], [4, null], [5, 0]]);
});

test('saved threads stay under their limit, and the oldest goes first', () => {
  const storage = fakeStorage();
  const saved = createSaved(storage);
  const third = 'x'.repeat(Math.floor(THREAD_CHARS / 3) - 500);
  for (const id of [1, 2, 3, 1, 4]) saved.setThread(id, thread(id, third));
  expect([1, 2, 3, 4].map((id) => saved.thread(id)?.value.story.id)).toEqual([1, undefined, 3, 4]);
  saved.setThread(9, thread(5, 'x'.repeat(THREAD_CHARS)));
  expect(saved.thread(5)).toBeNull();
  expect(saved.thread(4)).not.toBeNull();
  storage.map.set('thread-4', '{bad');
  expect(saved.thread(4)).toBeNull();
});

const settle = () => new Promise((done) => setTimeout(done, 0));

function setup(fake: Partial<Api>, storage = fakeStorage()) {
  const clock = { now: 1_000_000 };
  const all: Api = { ids: async () => [], stories: async (ids) => ids.map((id) => story(id)), thread: async (id) => thread(id), ...fake };
  const saved = createSaved(storage);
  return { clock, storage, saved, store: createStore({ api: all, saved, now: () => clock.now }) };
}

test('More adds the next stories, and only the first page is saved', async () => {
  const { store, saved } = setup({ ids: async () => Array.from({ length: 40 }, (_, i) => i + 1) });
  store.openTab('top');
  await settle();
  expect(store.getState().lists.top!.value).toHaveLength(PAGE_STORIES);
  store.more();
  store.more(); // A second tap while the first loads does nothing.
  await settle();
  expect(store.getState().lists.top!.value!.map((s) => s.id)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
  expect(saved.list('top')!.value).toHaveLength(PAGE_STORIES);
});

test('without a network, the saved stories and comments show', async () => {
  const before = setup({ ids: async () => [7] });
  before.store.openTab('top');
  before.store.openStory(story(7));
  await settle();

  const fail = async () => {
    throw new TypeError('Failed to fetch', { cause: new Error('Could not resolve host') });
  };
  const { store, clock } = setup({ ids: fail, thread: fail }, before.storage);
  clock.now += 3600_000;
  store.openTab('top');
  expect(store.getState().lists.top!.value).toHaveLength(1); // At once, before the network answers.
  await settle();
  expect(store.getState().lists.top).toMatchObject({ loading: false, at: 1_000_000, error: 'Could not resolve host' });
  store.openStory(story(7));
  await settle();
  expect(store.getState().open).toMatchObject({ value: { story: { id: 7 } }, error: 'Could not resolve host' });
  store.openStory(story(8));
  await settle();
  expect(store.getState().open).toMatchObject({ value: null, loading: false, error: 'Could not resolve host' });
});

test('a late answer does not show in another story, and a fresh thread is not loaded again', async () => {
  const answers = new Map<number, (t: Thread) => void>();
  const load = vi.fn((id: number) => new Promise<Thread>((done) => void answers.set(id, done)));
  const { store } = setup({ thread: load });
  store.openStory(story(1));
  store.back();
  store.openStory(story(2));
  answers.get(1)!(thread(1));
  await settle();
  expect(store.getState().open).toMatchObject({ story: { id: 2 }, value: null, loading: true });
  store.openStory(story(1));
  expect(store.getState().open!.value!.story.id).toBe(1);
  expect(load).toHaveBeenCalledTimes(2);
});
