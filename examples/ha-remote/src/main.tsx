import { useState } from 'react';
import { addStyle, args, version } from 'maemo:app';
import { request } from 'maemo:http';
import { banner, render } from '@maemo-react/core';
import app from '../app.json';
import { App } from './App.js';
import { DemoSocket, demoStorage } from './demo.js';
import { createPair } from './ha/pair.js';
import { createStore, type Store } from './ha/store.js';
import { THEME } from './ui/theme.js';

/** The store of the real house, or of the invented one: that needs no network and does not read the real sign-in. */
function open(demo: boolean): Store {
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
  // Before the first render: a screen that is replaced at once costs seconds on the N810.
  store.start();
  return store;
}

const startInDemo = args.includes('--demo');
const first = open(startInDemo);

function Root() {
  const [{ store, demo }, setHouse] = useState({ store: first, demo: startInDemo });
  return (
    <App
      store={store}
      demo={demo}
      title={demo ? 'HA Remote (demo)' : 'HA Remote'}
      onDemo={() => setHouse({ store: open(true), demo: true })}
      onLeaveDemo={() => {
        store.signOut(); // stops the invented house; nothing of it is stored
        setHouse({ store: open(false), demo: false });
      }}
    />
  );
}

addStyle(THEME);
render(<Root />);
// --demo --page=Kitchen --select=light.counter: start there, for a picture. --about, --signed-out: that screen.
if (startInDemo) {
  const option = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  setTimeout(() => {
    const page = option('page');
    if (page) first.selectPage(page);
    const select = option('select');
    if (select) first.selectEntity(select);
    if (args.includes('--signed-out')) first.signOut();
    if (args.includes('--about')) first.showAbout();
  }, 1500);
}
