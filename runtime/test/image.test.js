import { test, assertEqual, assertThrows, run } from './harness.js';
import { create, get, call, destroy } from 'maemo:gobject';
import { stats } from 'maemo:debug';

// A green JPEG of 64 x 32 pixels, and a red PNG of 8 x 4 pixels.
const JPEG = bytes('/9j/4AAQSkZJRgABAQAAAAAAAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAgAEADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwC6Aj6CgAAAAAAAAAAAAAP/2Q==');
const PNG = bytes('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAECAIAAAA8r+mnAAAAEklEQVR4nGP4z8CAFWEXJUsCAFpeH+EeQoQoAAAAAElFTkSuQmCC');

function bytes(base64) {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const out = [];
  let acc = 0;
  let bits = 0;
  for (const c of base64.replace(/=+$/, '')) {
    acc = ((acc << 6) | abc.indexOf(c)) & 0xffff;
    bits += 6;
    if (bits >= 8) out.push((acc >> (bits -= 8)) & 0xff);
  }
  return new Uint8Array(out).buffer;
}

test('image.setData decodes a JPEG and a PNG at their own size', () => {
  const img = create('GtkImage');
  assertEqual(call(img, 'image.setData', JPEG), [64, 32]);
  assertEqual(call(img, 'image.setData', PNG), [8, 4]);
  destroy(img);
});

test('image.setData scales to fit the box and keeps the proportions', () => {
  const img = create('GtkImage');
  assertEqual(call(img, 'image.setData', JPEG, 32, 32), [32, 16]);
  assertEqual(call(img, 'image.setData', JPEG, 0, 8), [16, 8]);
  assertEqual(call(img, 'image.setData', PNG, 80, undefined), [80, 40]); // larger is possible too
  assertEqual(call(img, 'image.setData', JPEG, 1, 1), [1, 1]); // never 0 pixels
  destroy(img);
});

test('a radius rounds the corners and keeps the size', () => {
  const img = create('GtkImage');
  assertEqual(call(img, 'image.setData', JPEG, 32, 32, 4), [32, 16]);
  assertEqual(call(img, 'image.setData', PNG, 0, 0, 500), [8, 4]); // larger than the image
  destroy(img);
});

test('null clears the image', () => {
  const img = create('GtkImage');
  call(img, 'image.setData', PNG);
  assertEqual(get(img, 'storage-type'), 'pixbuf');
  assertEqual(call(img, 'image.setData', null), null);
  assertEqual(get(img, 'storage-type'), 'empty');
  destroy(img);
});

test('bad data and bad arguments throw, and keep the old image', () => {
  const img = create('GtkImage');
  call(img, 'image.setData', PNG);
  assertThrows(() => call(img, 'image.setData', new ArrayBuffer(0)), /TypeError: image.setData: /);
  assertThrows(() => call(img, 'image.setData', new Uint8Array(64).buffer), /TypeError: image.setData: /);
  assertThrows(() => call(img, 'image.setData', PNG.slice(0, 40)), /TypeError: image.setData: /);
  assertThrows(() => call(img, 'image.setData', 'x'), /TypeError/);
  assertThrows(() => call(img, 'image.setData', PNG, -1), /RangeError: image.setData: the width/);
  assertThrows(() => call(img, 'image.setData', PNG, 1, NaN), /RangeError: image.setData: the height/);
  assertThrows(() => call(img, 'image.setData', PNG, 1, 1, 9999), /RangeError: image.setData: the radius/);
  assertEqual(get(img, 'storage-type'), 'pixbuf');
  destroy(img);
});

test('200 images leave no handle', () => {
  const before = stats().handles;
  const img = create('GtkImage');
  for (let i = 0; i < 200; i++) call(img, 'image.setData', i % 2 ? JPEG : PNG, 100, 100, 4);
  destroy(img);
  assertEqual(stats().handles, before);
});

run();
