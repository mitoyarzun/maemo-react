import { useEffect, useRef, useState } from 'react';
import { args, quit } from 'maemo:app';
import { call } from 'maemo:gobject';
import { bridgeTime, cpu, flushPaint } from 'maemo:debug';
import type { WidgetTarget } from '@maemo-react/types';
import { Box, Button, Image, Label, Window } from '@maemo-react/widgets';
import { COVERS } from './covers.js';

/** Each case shows a JPEG of file x file pixels at size x size pixels. */
const CASES = [
  { name: '300 at 300', file: 300, size: 300, radius: 0 },
  { name: '300 at 300, round corners', file: 300, size: 300, radius: 4 },
  { name: '640 at 300, round corners', file: 640, size: 300, radius: 4 },
  { name: '64 at 48, round corners', file: 64, size: 48, radius: 4 },
] as const;
const COUNT = 20;

function decodeBase64(s: string): ArrayBuffer {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const value = new Map([...abc].map((c, i) => [c, i]));
  const text = s.replace(/=+$/, '');
  const out = new Uint8Array((text.length * 3) >> 2);
  let acc = 0;
  let bits = 0;
  let n = 0;
  for (const c of text) {
    acc = ((acc << 6) | value.get(c)!) & 0xffff;
    bits += 6;
    if (bits >= 8) out[n++] = (acc >> (bits -= 8)) & 0xff;
  }
  return out.buffer;
}

function stat(values: number[]) {
  const s = [...values].sort((a, b) => a - b);
  const r = (x: number) => Math.round(x * 10) / 10;
  return { median: r(s[s.length >> 1]), max: r(s[s.length - 1]) };
}

export function App() {
  const [test, setTest] = useState(0);
  const [data, setData] = useState<ArrayBuffer | null>(null);
  const [report, setReport] = useState('Press the button. A new image every 250 ms, timed from the click to the paint.');
  const step = useRef<WidgetTarget | null>(null);
  const files = useRef<[ArrayBuffer, ArrayBuffer] | null>(null);

  function run(i: number) {
    const c = CASES[i];
    const bytes = decodeBase64(COVERS[c.file]);
    files.current = [bytes, bytes.slice(0)]; // two buffers: each click is a new image
    setData(null);
    setTest(i);
    setTimeout(() => {
      flushPaint();
      const total: number[] = [];
      const js: number[] = [];
      const decode: number[] = [];
      const paint: number[] = [];
      let clock: ReturnType<typeof cpu> = null;
      const id = setInterval(() => {
        if (total.length === COUNT >> 1) clock = cpu();
        bridgeTime();
        const t0 = performance.now();
        call(step.current!.handle, 'button.clicked'); // renders before it returns
        const t1 = performance.now();
        const g = bridgeTime();
        flushPaint();
        const t2 = performance.now();
        total.push(t2 - t0);
        js.push(t1 - t0 - g);
        decode.push(g);
        paint.push(t2 - t1);
        if (total.length < COUNT) return;
        clearInterval(id);
        const result = { test: c.name, bytes: bytes.byteLength, n: COUNT, cpu: clock, total: stat(total), js: stat(js), decode: stat(decode), paint: stat(paint) };
        console.log('BENCH ' + JSON.stringify(result));
        setReport(`${c.name}: ${result.total.median} ms median (JS ${result.js.median}, decode ${result.decode.median}, paint ${result.paint.median})`);
        if (i + 1 < CASES.length) run(i + 1);
        else if (args.includes('--auto')) quit(0);
      }, 250);
    }, 500);
  }

  useEffect(() => {
    if (args.includes('--auto')) run(0);
  }, []);

  const c = CASES[test];
  return (
    <Window title="Image Bench">
      <Box vertical spacing={6}>
        <Button onClick={() => run(0)}>Run</Button>
        <Label wrap>{report}</Label>
        <Button ref={step} onClick={() => setData((d) => (d === files.current![0] ? files.current![1] : files.current![0]))}>
          Next image
        </Button>
        <Image data={data} width={c.size} height={c.size} radius={c.radius} />
      </Box>
    </Window>
  );
}
