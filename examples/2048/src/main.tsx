import { addStyle } from 'maemo:app';
import { render } from '@maemo-react/core';
import { App } from './App.js';
import { createStore } from './store.js';
import { THEME } from './theme.js';

addStyle(THEME);
render(<App store={createStore(localStorage)} />);
