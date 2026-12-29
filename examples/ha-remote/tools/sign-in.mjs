#!/usr/bin/env node
// Give the address and the token of Home Assistant to the tablet.
//
//   node tools/sign-in.mjs [--address <address of this computer>]
//
// It asks for both, checks them, and shows a code of 22 letters. The user types
// the code in HA Remote. The token is never printed, never on a command line
// and never in a file on this computer. The same way as tools/sign-in.mjs of
// Tocata, which explains the code. src/ha/pair.ts reads it.
import { randomInt } from 'node:crypto';
import { createSocket } from 'node:dgram';
import { lookup } from 'node:dns/promises';
import { createServer } from 'node:https';
import { isIPv4 } from 'node:net';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { pathToFileURL } from 'node:url';

const LETTERS = 'abcdefghjkmnpqrstuvwxyz';
const PAIR_PORT = 8002;
const WAIT_MS = 10 * 60_000;
const TRIES = 5;

/** 8 letters for the address of this computer, 13 for a secret, and a check letter. */
export function makeCode(address) {
  const letters = [];
  let ip = address.split('.').reduce((n, part) => n * 256 + Number(part), 0);
  for (let i = 0; i < 8; i++, ip = Math.floor(ip / LETTERS.length)) letters.unshift(ip % LETTERS.length);
  while (letters.length < 21) letters.push(randomInt(LETTERS.length));
  letters.push(letters.reduce((sum, v, i) => sum + v * (i + 1), 0) % LETTERS.length);
  const code = letters.map((v) => LETTERS[v]).join('');
  return { code, secret: code.slice(8, 21) };
}

/**
 * The address for the tablet. A Maemo tablet cannot find names that end in
 * .local, so an http address gets the IP address in place of the name.
 */
export async function serverForTablet(input, resolve = lookup) {
  const text = input.trim();
  const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : 'http://' + text);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('The address must start with http:// or https://');
  if (url.hostname.endsWith('.local')) {
    if (url.protocol === 'https:') throw new Error('The tablet cannot find a name that ends in .local. Give the http:// address, or your public https:// address.');
    url.hostname = (await resolve(url.hostname, { family: 4 })).address;
  }
  if (url.hostname === 'localhost' || url.hostname.startsWith('127.')) throw new Error('This address works only on this computer. Give the address of Home Assistant in your home network.');
  return url.origin;
}

/** Ask Home Assistant if it accepts the token. */
export async function check(server, token, fetch = globalThis.fetch) {
  let r;
  try {
    r = await fetch(server + '/api/', { headers: { Authorization: 'Bearer ' + token }, redirect: 'manual', signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new Error(`Home Assistant does not answer at ${server}`);
  }
  if (r.status === 401) throw new Error('Home Assistant did not accept the token.');
  if (r.status !== 200) throw new Error(`${server} answered ${r.status}. Is this the address of Home Assistant?`);
}

/** Give the text to the first tablet that knows the secret, then stop. */
export function serve({ address, secret, text, port = PAIR_PORT, waitMs = WAIT_MS, onReady }) {
  return new Promise((resolve, reject) => {
    let tries = 0;
    let given = false;
    const finish = (fn, value) => {
      clearTimeout(timer);
      server.close();
      server.closeAllConnections();
      fn(value);
    };
    const server = createServer(
      {
        ciphers: 'ECDHE-PSK-CHACHA20-POLY1305',
        minVersion: 'TLSv1.2',
        maxVersion: 'TLSv1.2',
        pskCallback: () => (given || ++tries > TRIES ? null : Buffer.from(secret)),
      },
      (req, res) => {
        if (given || req.method !== 'GET' || req.url !== '/session') {
          res.writeHead(404, { Connection: 'close' }).end();
          return;
        }
        given = true;
        res.on('close', () => (res.writableFinished ? finish(resolve) : finish(reject, new Error('The connection to the tablet broke. Run the command again.'))));
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Connection: 'close' }).end(text);
      },
    );
    const timer = setTimeout(() => finish(reject, new Error('No tablet used the code in time. Run the command again.')), waitMs);
    server.on('tlsClientError', () => {
      if (tries >= TRIES && !given) finish(reject, new Error('Too many wrong codes. Run the command again for a new one.'));
    });
    server.on('error', (e) => finish(reject, e.code === 'EADDRINUSE' ? new Error(`Port ${port} is in use. Close the program that uses it, then run the command again.`) : e));
    server.listen(port, address, () => onReady(server.address().port));
  });
}

/** The address of this computer in the home network. The connect sends nothing: UDP only selects the network. */
function ownAddress() {
  return new Promise((resolve, reject) => {
    const socket = createSocket('udp4');
    const fail = () => reject(new Error('This computer has no network address. Connect it to the Wi-Fi of the tablet, or give --address.'));
    socket.on('error', fail);
    socket.connect(9, '192.0.2.1', () => {
      const { address } = socket.address();
      socket.close();
      isIPv4(address) && !address.startsWith('127.') ? resolve(address) : fail();
    });
  });
}

/** Ask one question. With hidden, the terminal does not show the answer. */
function ask(question, hidden = false) {
  const output = hidden ? new Writable({ write: (_chunk, _encoding, done) => done() }) : process.stdout;
  const rl = createInterface({ input: process.stdin, output, terminal: true });
  if (hidden) process.stdout.write(question);
  return new Promise((resolve, reject) => {
    rl.on('SIGINT', () => {
      rl.close();
      reject(new Error('Stopped.'));
    });
    rl.question(hidden ? '' : question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(answer.trim());
    });
  });
}

async function main() {
  const [option, value, ...more] = process.argv.slice(2);
  if (more.length > 0 || (option !== undefined && (option !== '--address' || !isIPv4(value ?? '')))) {
    throw new Error('usage: node tools/sign-in.mjs [--address <IPv4 address of this computer>]');
  }
  const address = value ?? (await ownAddress());
  const server = await serverForTablet(await ask('Address of Home Assistant, such as http://homeassistant.local:8123: '));
  console.log('Make a token in Home Assistant: your profile, Security, Long-lived access tokens.');
  const token = await ask('Token (the text stays hidden): ', true);
  await check(server, token);
  const { code, secret } = makeCode(address);
  await serve({
    address,
    secret,
    text: JSON.stringify({ server, token }),
    onReady: () => {
      console.log(`\nHome Assistant accepts the token. Open HA Remote on the N810 and type this code:\n\n    ${code.match(/.{1,4}/g).join(' ')}\n`);
      console.log('It works once, for 10 minutes. If this computer asks, let Node accept connections.');
    },
  });
  console.log('The tablet has the sign-in.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error('sign-in: ' + e.message);
    process.exitCode = 1;
  });
}
