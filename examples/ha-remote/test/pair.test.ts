import { request as httpsRequest } from 'node:https';
import { describe, expect, test } from 'vitest';
import { createPair, readCode } from '../src/ha/pair.js';
// @ts-expect-error a script without types
import { check, makeCode, serve, serverForTablet } from '../tools/sign-in.mjs';

describe('the code', () => {
  test('the tablet reads what the computer makes, with spaces and capitals', () => {
    for (const address of ['192.168.1.20', '10.0.0.1', '255.255.255.255', '0.0.0.0']) {
      const { code, secret } = makeCode(address);
      expect(readCode(' ' + code.toUpperCase().match(/.{1,4}/g).join(' '))).toEqual({ host: address, secret });
    }
  });

  test('one wrong letter or a swap of two is not a code', () => {
    const { code } = makeCode('192.168.1.20');
    for (let i = 0; i < code.length; i++) {
      expect(readCode(code.slice(0, i) + (code[i] === 'a' ? 'b' : 'a') + code.slice(i + 1))).toBeNull();
      if (i > 0 && code[i] !== code[i - 1]) expect(readCode(code.slice(0, i - 1) + code[i] + code[i - 1] + code.slice(i + 1))).toBeNull();
    }
    expect(readCode('')).toBeNull();
  });
});

describe('the address for the tablet', () => {
  const find = async () => ({ address: '192.168.1.5' });
  test('a .local name becomes its address, and the path goes away', async () => {
    expect(await serverForTablet('homeassistant.local:8123/lovelace/0', find)).toBe('http://192.168.1.5:8123');
    expect(await serverForTablet('https://example.ui.nabu.casa/', find)).toBe('https://example.ui.nabu.casa');
  });
  test('an address that the tablet cannot use is refused', async () => {
    await expect(serverForTablet('https://homeassistant.local', find)).rejects.toThrow('.local');
    await expect(serverForTablet('http://localhost:8123', find)).rejects.toThrow('only on this computer');
    await expect(serverForTablet('ftp://ha', find)).rejects.toThrow('http');
  });
});

test('the check of the token never puts the token in a message', async () => {
  const answer = (status: number) => async () => new Response('', { status });
  await expect(check('http://ha', 'secret', answer(200))).resolves.toBeUndefined();
  for (const status of [401, 302, 404]) {
    await expect(check('http://ha', 'secret', answer(status))).rejects.toThrow(/^(?!.*secret)/);
  }
});

const get = (port: number, secret: string) =>
  new Promise<string>((resolve, reject) => {
    const options = { host: '127.0.0.1', port, path: '/session', ciphers: 'ECDHE-PSK-CHACHA20-POLY1305', maxVersion: 'TLSv1.2' as const, checkServerIdentity: () => undefined, pskCallback: () => ({ psk: Buffer.from(secret), identity: 'maemo-react' }) };
    httpsRequest(options, (res) => {
      let text = '';
      res.on('data', (d) => (text += d)).on('end', () => resolve(text));
    }).on('error', reject).end();
  });

test('only a tablet that knows the secret gets the sign-in, and only once', async () => {
  let port = 0;
  let ready = () => {};
  const listening = new Promise<void>((resolve) => (ready = resolve));
  const done = serve({ address: '127.0.0.1', secret: 'thirteenchars', text: '{"server":"s","token":"t"}', port: 0, onReady: (p: number) => ((port = p), ready()) });
  await listening;
  await expect(get(port, 'wrongwrongwro')).rejects.toThrow();
  expect(await get(port, 'thirteenchars')).toBe('{"server":"s","token":"t"}');
  await done;
  await expect(get(port, 'thirteenchars')).rejects.toThrow();
});

test('the tablet refuses an answer that is not a sign-in', async () => {
  const send = (body: string) => ((_options: unknown, on: (e: unknown) => void) => {
    on({ type: 'headers', status: 200 });
    on({ type: 'data', chunk: new TextEncoder().encode(body) });
    on({ type: 'end' });
    return 1;
  }) as unknown as Parameters<typeof createPair>[0];
  const { code } = makeCode('192.168.1.20');
  await expect(createPair(send('{"server":"s","token":"t"}'))(code)).resolves.toEqual({ server: 's', token: 't' });
  await expect(createPair(send('<html>'))(code)).rejects.toThrow('did not send');
});
