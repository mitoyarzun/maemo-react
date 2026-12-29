import { addStyle } from 'maemo:app';
import { render } from '@maemo-react/core';
import { createApi } from './api.js';
import { App } from './App.js';
import { createSaved } from './saved.js';
import { createStore } from './store.js';
import { THEME } from './theme.js';

const store = createStore({ api: createApi(fetch), saved: createSaved(localStorage), now: Date.now });
store.openTab('top');

addStyle(THEME);
render(<App store={store} />);
