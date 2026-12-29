// Save today's stories with their comments in a localStorage.json, so that the
// reader has something to show without a network, for example in an emulator.
//
//   node tools/save-stories.mjs <data folder>/maemo-react-hn/localStorage.json
//
// Behind a proxy, Node needs NODE_USE_ENV_PROXY=1. The file holds the words of real people: keep it out of git.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const out = process.argv[2];
if (!out) {
  console.error('usage: node tools/save-stories.mjs <localStorage.json>');
  process.exit(2);
}
const THREADS = 30;
process.on('uncaughtException', (e) => {
  console.error('cannot save the stories:', e.message, e.cause?.message ?? '');
  process.exit(1);
});

const { outputFiles } = await build({
  stdin: {
    contents: "export * from './api.ts'; export * from './saved.ts'; export * from './store.ts';",
    resolveDir: fileURLToPath(new URL('../src', import.meta.url)),
  },
  bundle: true,
  format: 'esm',
  write: false,
});
const { createApi, createSaved, PAGE_STORIES } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));

const items = new Map();
const saved = createSaved({
  getItem: (k) => items.get(k) ?? null,
  setItem: (k, v) => void items.set(k, v),
  removeItem: (k) => void items.delete(k),
});
const api = createApi(fetch);
const at = Date.now();
const lists = {};
for (const tab of ['top', 'new', 'ask', 'show', 'job']) {
  lists[tab] = await api.stories((await api.ids(tab)).slice(0, PAGE_STORIES));
  saved.setList(tab, at, lists[tab]);
}
// The last one saved is the last one that goes, so save the first story last.
for (const story of lists.top.slice(0, THREADS).reverse()) saved.setThread(at, await api.thread(story.id));

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(Object.fromEntries(items)));
const threads = [...items.keys()].filter((k) => k.startsWith('thread-')).length;
console.log(`${out}: ${Object.values(lists).flat().length} stories, ${threads} with their comments`);
