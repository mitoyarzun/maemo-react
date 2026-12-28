# 2048

The number puzzle [2048](https://github.com/gabrielecirulli/2048) by Gabriele
Cirulli (MIT license), with GTK widgets on the N810. Use the arrow keys or the
buttons. The game and the best score stay after the application closes.

- `src/game` holds the original game logic (commit 478b6ec). Only its import and
  export lines are new.
- `src/store.ts` replaces the web page: the original game takes objects for its
  input, screen and storage.
- `src/App.tsx` and `src/theme.ts` are the screen, in the original colors. The
  tiles do not slide: each move draws the new board at once.
