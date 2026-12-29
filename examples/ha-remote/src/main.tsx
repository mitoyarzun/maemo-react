import { addStyle, args, version } from 'maemo:app';
import { request } from 'maemo:http';
import { banner, render } from '@maemo-react/core';
import app from '../app.json';
import { App } from './App.js';
import { DemoSocket, demoStorage } from './demo.js';
import { createPair } from './ha/pair.js';
import { createStore } from './ha/store.js';
import { THEME } from './ui/theme.js';

// --demo: an invented house, no network, and the real sign-in is not read.
// For screenshots, videos and work on the screens.
const demo = args.includes('--demo');

const store = createStore({
  fetch,
  WebSocket: demo ? (DemoSocket as unknown as typeof WebSocket) : WebSocket,
  storage: demo ? demoStorage() : localStorage,
  setTimeout,
  clearTimeout,
  now: Date.now,
  banner,
  pair: createPair(request),
  versions: { app: app.version, runtime: version },
});

addStyle(THEME);
render(<App store={store} title={demo ? 'HA Remote (demo)' : 'HA Remote'} />);
// --demo --page=Kitchen --select=light.counter: start there, for a picture. --about: that screen.
if (demo) {
  const option = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  setTimeout(() => {
    const page = option('page');
    if (page) store.selectPage(page);
    store.selectEntity(option('select') ?? null);
    if (args.includes('--signed-out')) store.signOut();
    if (args.includes('--about')) store.showAbout();
  }, 1500);
}
