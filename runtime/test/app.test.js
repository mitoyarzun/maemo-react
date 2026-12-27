import { test, assert, assertEqual, run } from './harness.js';
import { addStyle, args, openUrl, version, platform } from 'maemo:app';

test('console.log prints a line', () => {
  console.log('hello from QuickJS');
});

test('maemo:app exports the version, the platform and the arguments', () => {
  assertEqual(version, '0.11.1');
  assert(platform === 'hildon' || platform === 'desktop', platform);
  assert(args[0].endsWith('app.test.js'), args[0]);
});

test('openUrl refuses everything that is not an http or https URL', () => {
  for (const bad of [undefined, null, 1, '', '--help', 'file:///etc/passwd', 'javascript:1', ' http://a']) {
    let error = null;
    try {
      openUrl(bad);
    } catch (e) {
      error = e;
    }
    assert(error instanceof TypeError, String(bad));
  }
});

test('addStyle takes a gtkrc text, and only a string', () => {
  addStyle('style "t" { bg[NORMAL] = "#102030" }\nclass "GtkButton" style "t"');
  addStyle('style "t" {'); // a mistake is a warning, not a crash
  for (const bad of [undefined, null, 1, {}]) {
    let error = null;
    try {
      addStyle(bad);
    } catch (e) {
      error = e;
    }
    assert(error instanceof TypeError, String(bad));
  }
});

test('performance.now() does not go back', () => {
  const a = performance.now();
  let x = 0;
  for (let i = 0; i < 100000; i++) x += i;
  assert(performance.now() >= a && x > 0);
});

await run();
