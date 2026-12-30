import { test, assert, assertEqual, assertThrows, run } from './harness.js';
import { create, get, set, call, connect, destroy } from 'maemo:gobject';
import { pointer } from 'maemo:debug';

/** Show child in a scrolled window of about 300x200 pixels. */
function show(child, ...inner) {
  const win = create('GtkWindow');
  set(win, 'default-width', 300);
  set(win, 'default-height', 200);
  const scrolled = create('GtkScrolledWindow');
  const adj = create('GtkAdjustment');
  set(scrolled, 'vadjustment', adj);
  call(scrolled, 'scrolled.setDragScroll', true);
  call(scrolled, 'scrolled.add', child);
  call(win, 'container.add', scrolled);
  for (const h of [...inner, child, scrolled, win]) call(h, 'widget.show');
  return { win, scrolled, top: () => Math.round(get(adj, 'value')) };
}

function buttons(count) {
  const box = create('GtkVBox');
  const clicks = [];
  const all = [];
  for (let i = 0; i < count; i++) {
    const b = create('GtkButton');
    set(b, 'height-request', 40);
    connect(b, 'clicked', () => clicks.push(i));
    call(box, 'container.add', b);
    all.push(b);
  }
  return { box, clicks, all };
}

/** Put a finger on the widget at y and lift it dy pixels lower. */
function touch(widget, y, dy) {
  pointer(widget, 'press', 10, y);
  pointer(widget, 'release', 10, y + dy);
}

function touchButton(b, dy) {
  pointer(b, 'enter', 10, 20); // X tells the button that the pointer is over it
  touch(b, 20, dy);
}

test('a tap clicks the button; a drag scrolls and does not click', () => {
  const { box, clicks, all } = buttons(20);
  const { win, scrolled, top } = show(box, ...all);
  touchButton(all[2], 0);
  touchButton(all[2], -10); // a finger is never quite still
  assertEqual([clicks, top()], [[2, 2], 0]);
  touchButton(all[2], -60);
  assertEqual([clicks, top()], [[2, 2], 60]);
  touchButton(all[2], 25);
  assertEqual([clicks, top()], [[2, 2], 35]);
  touchButton(all[2], 500);
  assertEqual(top(), 0, 'not above the start');
  touchButton(all[2], -5000);
  const end = top();
  assert(end > 500 && end < 800, 'not below the end: ' + end);
  call(scrolled, 'scrolled.setDragScroll', false);
  touchButton(all[2], -60);
  assertEqual([clicks, top()], [[2, 2, 2], end]);
  destroy(win);
});

test('content that fits does not scroll, and its buttons work as in GTK', () => {
  const { box, clicks, all } = buttons(2);
  const { win, top } = show(box, ...all);
  touchButton(all[1], -30);
  assertEqual([clicks, top()], [[1], 0]);
  destroy(win);
});

test('a tap selects a row; a drag scrolls and does not select', () => {
  const store = create('GtkListStore');
  call(store, 'listStore.setColumnTypes', ['string']);
  for (let i = 0; i < 50; i++) call(store, 'listStore.insert', -1, ['row ' + i]);
  const view = create('GtkTreeView');
  set(view, 'model', store);
  set(view, 'headers-visible', false);
  const col = create('GtkTreeViewColumn');
  const text = create('GtkCellRendererText');
  call(col, 'column.pack', text);
  call(col, 'column.addAttribute', text, 'text', 0);
  call(view, 'treeView.appendColumn', col);
  const releases = [];
  connect(view, 'button-release-event', () => (releases.push(call(view, 'treeView.selectedIndex')), false));
  const { win, top } = show(view);
  call(view, 'treeView.selectIndex', -1);
  touch(view, 70, -50);
  assertEqual([call(view, 'treeView.selectedIndex'), releases, top()], [-1, [], 50]);
  touch(view, 70, 0);
  const row = call(view, 'treeView.selectedIndex');
  assert(row > 0, 'row ' + row);
  assertEqual(releases, [row], 'the row is selected before the release');
  destroy(win);
});

test('a slider in the content keeps its own drag', () => {
  const { box, all } = buttons(20);
  const scale = create('GtkHScale');
  call(scale, 'range.setRange', 0, 100);
  call(box, 'container.add', scale);
  call(box, 'box.reorder', scale, 0);
  const { win, top } = show(box, scale, ...all);
  let presses = 0;
  connect(scale, 'button-press-event', () => (presses++, true));
  pointer(scale, 'press', 10, 5);
  assertEqual(presses, 1);
  pointer(scale, 'release', 10, -60);
  assertEqual(top(), 0);
  destroy(win);
});

test('the window can go away during a drag', () => {
  const { box, clicks, all } = buttons(20);
  const { win } = show(box, ...all);
  pointer(all[2], 'press', 10, 20);
  destroy(win);
  const other = buttons(20);
  const next = show(other.box, ...other.all);
  touchButton(other.all[1], 0);
  assertEqual([clicks, other.clicks], [[], [1]]);
  destroy(next.win);
});

test('setDragScroll needs a boolean', () => {
  const s = create('GtkScrolledWindow');
  assertThrows(() => call(s, 'scrolled.setDragScroll', 1), /expected a boolean/);
  destroy(s);
});

run();
