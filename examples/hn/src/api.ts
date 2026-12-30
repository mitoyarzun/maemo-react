// Two public APIs, both without a key. The official one has the order of the
// front page, but needs one request for each story and each comment. Algolia's
// has everything of a story in one request, but not the order. Together: two
// requests for a page of stories, and two for a story with all its comments.
import type { Comment, Story, Tab, Thread } from './types.js';

const OFFICIAL = 'https://hacker-news.firebaseio.com/v0';
const ALGOLIA = 'https://hn.algolia.com/api/v1';
/** Algolia can need more than 20 seconds for a story with many comments. */
const TIMEOUT_MS = 60_000;

export interface Api {
  ids(tab: Tab): Promise<number[]>;
  stories(ids: readonly number[]): Promise<Story[]>;
  thread(id: number): Promise<Thread>;
}

interface Item {
  id: number;
  author: string | null;
  created_at_i: number;
  points: number | null;
  title: string | null;
  url: string | null;
  text: string | null;
  children: Item[];
}

/** The tree of answers as a list. A deleted comment stays only when it has answers. */
function flatten(items: readonly Item[], depth: number, out: Comment[]): Comment[] {
  for (const item of items) {
    if (item.text === null && item.children.length === 0) continue;
    out.push({ id: item.id, by: item.author ?? '', time: item.created_at_i, html: item.text ?? '[deleted]', depth });
    flatten(item.children, depth + 1, out);
  }
  return out;
}

export function createApi(fetch: typeof globalThis.fetch): Api {
  async function get(url: string): Promise<any> {
    const r = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  }

  /** For a story that is too new for Algolia. */
  async function single(id: number): Promise<Story | null> {
    const item = await get(`${OFFICIAL}/item/${id}.json`);
    if (!item?.title || item.deleted || item.dead) return null;
    return {
      id,
      title: item.title,
      url: item.url || null,
      by: item.by ?? '',
      points: item.score ?? 0,
      comments: item.descendants ?? 0,
      time: item.time,
    };
  }

  return {
    ids: async (tab) => (await get(`${OFFICIAL}/${tab}stories.json`)) ?? [],

    async stories(ids) {
      if (ids.length === 0) return [];
      const tags = `(story,job,poll),(${ids.map((id) => 'story_' + id).join(',')})`;
      const fields = 'title,url,author,points,num_comments,created_at_i';
      const { hits } = await get(
        `${ALGOLIA}/search?tags=${tags}&hitsPerPage=${ids.length}&attributesToRetrieve=${fields}&attributesToHighlight=none`,
      );
      const found = new Map<number, Story>();
      for (const hit of hits) {
        const id = Number(hit.objectID);
        found.set(id, {
          id,
          title: hit.title ?? '',
          url: hit.url || null,
          by: hit.author ?? '',
          points: hit.points ?? 0,
          comments: hit.num_comments ?? 0,
          time: hit.created_at_i,
        });
      }
      const all = await Promise.all(ids.map((id) => found.get(id) ?? single(id).catch(() => null)));
      return all.filter((story) => story !== null);
    },

    async thread(id) {
      const [item, official] = await Promise.all([
        get(`${ALGOLIA}/items/${id}`) as Promise<Item>,
        // Only for the order: the comments are more important than their order.
        get(`${OFFICIAL}/item/${id}.json`).catch(() => null),
      ]);
      const rank = new Map<number, number>((official?.kids ?? []).map((kid: number, i: number) => [kid, i]));
      const place = (kid: Item) => rank.get(kid.id) ?? rank.size;
      const comments = flatten([...item.children].sort((a, b) => place(a) - place(b)), 0, []);
      return {
        story: {
          id,
          title: item.title ?? '',
          url: item.url || null,
          by: item.author ?? '',
          points: official?.score ?? item.points ?? 0,
          comments: official?.descendants ?? comments.length,
          time: item.created_at_i,
        },
        html: item.text ?? '',
        comments,
      };
    },
  };
}
