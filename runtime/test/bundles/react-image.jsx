import { render } from '@maemo-react/core';
import { Box, Image, Window } from '@maemo-react/widgets';
import { get } from 'maemo:gobject';
import { stats } from 'maemo:debug';
import { test, assertEqual, run } from '../harness.js';

const URL_OK = 'https://localhost:8443/image.png';
const before = stats().handles;
const events = [];
let img;

const ui = (props) => (
  <Window title="react-image test">
    <Box>
      <Image
        ref={(r) => (img = r)}
        width={80}
        height={80}
        onLoad={(size) => events.push('load ' + size)}
        onError={(e) => events.push('error ' + e.message)}
        {...props}
      />
    </Box>
  </Window>
);

const root = render(ui({ src: URL_OK }));
const kind = () => get(img.handle, 'storage-type');

async function event() {
  for (let i = 0; i < 200 && !events.length; i++) await new Promise((r) => setTimeout(r, 10));
  return events.shift();
}

test('an image from an https address loads, scaled; the widget has its size before that', async () => {
  assertEqual([kind(), get(img.handle, 'width-request')], ['empty', 80]);
  assertEqual(await event(), 'load 80,40');
  assertEqual(kind(), 'pixbuf');
});

test('a new address clears the old image; a 404 goes to onError', async () => {
  root.render(ui({ src: 'https://localhost:8443/status/404' }));
  assertEqual(kind(), 'empty');
  assertEqual(await event(), 'error Image: HTTP 404 for https://localhost:8443/status/404');
});

test('a file that is not an image goes to onError', async () => {
  root.render(ui({ src: 'https://localhost:8443/json' }));
  const e = await event();
  assertEqual(e.startsWith('error image.setData: '), true, e);
  assertEqual(kind(), 'empty');
});

test('only the last of two fast changes loads', async () => {
  root.render(ui({ src: 'https://localhost:8443/slow' }));
  root.render(ui({ src: URL_OK }));
  assertEqual(await event(), 'load 80,40');
  assertEqual(events, []);
});

test('unmount during a download releases every handle and calls nothing', async () => {
  root.render(ui({ src: 'https://localhost:8443/big' }));
  root.unmount();
  await new Promise((r) => setTimeout(r, 300));
  assertEqual(events, []);
  assertEqual(stats().handles, before);
});

run();
