import { addStyle } from 'maemo:app';
import { render } from '@maemo-react/core';
import { App } from './App.js';
import { fromBase64 } from './base64.js';
import { createGame } from './game.js';
import { STORY } from './story.js';
import { THEME } from './theme.js';

addStyle(THEME);
render(<App game={createGame(fromBase64(STORY)!, localStorage)} />);
