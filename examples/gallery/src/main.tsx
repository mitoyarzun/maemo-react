import { addStyle } from 'maemo:app';
import { render } from '@maemo-react/core';
import { App } from './App.js';

addStyle(`
  style "caption" { fg[NORMAL] = "#6b7280" font_name = "Sans 11" }
  widget "*.caption" style "caption"
`);

render(<App />);
