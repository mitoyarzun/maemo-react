// Write story/zork1.z3 into src/story.ts, because an application is one
// JavaScript file. Run it only when the story file changes.
import { readFileSync, writeFileSync } from 'node:fs';

const at = (path) => new URL(`../${path}`, import.meta.url);
// esbuild keeps a comment with an exclamation mark, so the license is in the .deb.
const license = readFileSync(at('story/LICENSE'), 'utf8').trim();
const text = readFileSync(at('story/zork1.z3')).toString('base64');
writeFileSync(
  at('src/story.ts'),
  `// story/zork1.z3 in base64, made by tools/embed-story.mjs. Do not edit.
/*!
Zork I, https://github.com/historicalsource/zork1

${license}
*/
export const STORY =
  '${text}';
`,
);
