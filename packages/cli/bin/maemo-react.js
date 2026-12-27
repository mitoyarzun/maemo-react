#!/usr/bin/env node
// npm links the command only when its file exists at the install, and dist/ is
// not in git. Without this file, npx looks for "maemo-react" on npm.
import { existsSync } from 'node:fs';

const cli = new URL('../dist/cli.js', import.meta.url);
if (!existsSync(cli)) {
  console.error('maemo-react: run "npm run build:cli" in the maemo-react checkout first');
  process.exit(1);
}
await import(cli.href);
