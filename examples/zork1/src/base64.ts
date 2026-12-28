// The tablet has no atob and no btoa.
const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function toBase64(bytes: Uint8Array): string {
  const out: string[] = [];
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const left = bytes.length - i;
    out.push(CHARS[n >> 18]! + CHARS[(n >> 12) & 63]! + (left > 1 ? CHARS[(n >> 6) & 63]! : '=') + (left > 2 ? CHARS[n & 63]! : '='));
  }
  return out.join('');
}

/** Returns null when the text is not base64. */
export function fromBase64(text: string): Uint8Array | null {
  if (text.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(text)) return null;
  const codes = new Uint8Array(128);
  for (let i = 0; i < 64; i++) codes[CHARS.charCodeAt(i)] = i;
  const end = text.indexOf('=');
  const length = end < 0 ? text.length : end;
  const bytes = new Uint8Array((length * 3) >> 2);
  let bits = 0;
  let n = 0;
  let at = 0;
  for (let i = 0; i < length; i++) {
    n = ((n << 6) | codes[text.charCodeAt(i)]!) & 0xffffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[at++] = (n >> bits) & 255;
    }
  }
  return bytes;
}
