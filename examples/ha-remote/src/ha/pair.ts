// Sign in without typing the token of 183 characters: tools/sign-in.mjs on a
// computer shows a code, the user types it here, and the tablet gets the
// server and the token from the computer. The same way as in Tocata
// (github.com/mitoyarzun/tocata, src/spotify/pair.ts).
//
// The code has the address of the computer (8 letters), a secret that is used
// once (13) and a check letter. Both sides prove that they know the secret,
// with TLS and a pre-shared key: see the psk option in docs/api.md.
import type { request } from 'maemo:http';

export interface PairedSignIn {
  server: string;
  token: string;
}

export const PAIR_PORT = 8002;
/** No i, l and o: they look like 1 and 0. No digits: they need the Fn key of the N810. */
export const LETTERS = 'abcdefghjkmnpqrstuvwxyz';
const ADDRESS = 8;
const LENGTH = 22; // not more: with 23, the check misses a swap of the last two letters
const TIMEOUT_MS = 20_000;
/** curl: the TLS handshake failed. */
const CURLE_SSL_CONNECT_ERROR = 35;

/** The address and the secret, or null when the text is not a code. Spaces and capitals do not matter. */
export function readCode(text: string): { host: string; secret: string } | null {
  const code = text.toLowerCase().replace(/[\s-]/g, '');
  const values = [...code].map((c) => LETTERS.indexOf(c));
  if (values.length !== LENGTH || values.includes(-1)) return null;
  // The number of letters is a prime, so this finds each wrong letter and each swap of two letters.
  const check = values.slice(0, -1).reduce((sum, v, i) => sum + v * (i + 1), 0) % LETTERS.length;
  const ip = values.slice(0, ADDRESS).reduce((n, v) => n * LETTERS.length + v, 0);
  if (check !== values[LENGTH - 1] || ip >= 2 ** 32) return null;
  return {
    host: [24, 16, 8, 0].map((shift) => Math.floor(ip / 2 ** shift) % 256).join('.'),
    secret: code.slice(ADDRESS, LENGTH - 1),
  };
}

function parse(body: string): PairedSignIn | null {
  try {
    const v = JSON.parse(body) as Partial<PairedSignIn> | null;
    return typeof v?.server === 'string' && typeof v.token === 'string' ? { server: v.server, token: v.token } : null;
  } catch {
    return null;
  }
}

/** Get the sign-in from the computer. Errors have a message for the screen. */
export function createPair(send: typeof request) {
  return (text: string): Promise<PairedSignIn> =>
    new Promise((resolve, reject) => {
      const code = readCode(text);
      if (!code) return reject(new Error('This is not the code from the computer. Check its letters.'));
      let body = '';
      let status = 0;
      send({ url: `https://${code.host}:${PAIR_PORT}/session`, psk: code.secret, timeoutMs: TIMEOUT_MS }, (ev) => {
        if (ev.type === 'headers') status = ev.status;
        else if (ev.type === 'data') body += new TextDecoder().decode(ev.chunk); // only ASCII
        else if (ev.type === 'end') {
          const paired = status === 200 ? parse(body) : null;
          if (paired) resolve(paired);
          else reject(new Error('The computer did not send the sign-in. Run the command again.'));
        } else if (ev.code === CURLE_SSL_CONNECT_ERROR) reject(new Error('The computer did not accept the code. Use the last code that it shows.'));
        else reject(new Error('The computer does not answer. Check that the command still runs, and that both are on the same Wi-Fi.'));
      });
    });
}
