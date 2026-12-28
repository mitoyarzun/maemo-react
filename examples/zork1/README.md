# Zork I

The text adventure from 1980, in a React window on the N810. Type a command on
the keyboard, for example `open mailbox`, or tap a button. The up and down keys
bring back earlier commands. The full screen key works. SAVE keeps one game,
also after the application closes; RESTORE continues it.

- `story/zork1.z3` is the game, a program for the Z-machine. It is the file
  `COMPILED/zork1.z3` of
  [historicalsource/zork1](https://github.com/historicalsource/zork1) (commit
  97b7b3d), which Microsoft put under the MIT license in 2025.
- `src/jszm.js` is [JSZM](https://github.com/DLehenbauer/jszm), a Z-machine in
  JavaScript, in the public domain.
- `src/game.ts` runs the game without a screen, and `src/App.tsx` is the screen.
- `src/story.ts` holds the game file as text. After a change of the file, run
  `node tools/embed-story.mjs`.

This project is not affiliated with Microsoft, Activision or Infocom. The MIT
license covers the code of the game, not the name Zork.
