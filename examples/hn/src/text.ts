// Hacker News gives the text of a comment as a small part of HTML: p, a, i,
// pre, code and character references. GtkLabel shows plain text.
const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(text: string): string {
  return text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (all, hex, dec, name) => {
    if (name) return NAMED[name] ?? all;
    const code = hex ? parseInt(hex, 16) : Number(dec);
    // GTK does not take a text with a zero in it.
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });
}

/** Plain text. Italic text gets its asterisks back, as its author typed it. */
export function toText(html: string): string {
  const text = html
    // The text of a long link is cut, and its href is not.
    .replace(/<a\s[^>]*?href="([^"]*)"[^>]*>.*?<\/a>/gis, '$1')
    .replace(/<p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?i>/gi, '*')
    .replace(/<\/?[a-z][^>]*>/gi, '');
  return decode(text).trim();
}

export function ago(time: number, now: number): string {
  // The clock of an old tablet can be behind.
  const minutes = Math.max(0, Math.floor((now / 1000 - time) / 60));
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 48 * 60) return `${Math.floor(minutes / 60)} h ago`;
  return `${Math.floor(minutes / 1440)} days ago`;
}

export function site(url: string | null): string {
  if (!url || !URL.canParse(url)) return '';
  return new URL(url).hostname.replace(/^www\./, '');
}

export const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/** Cut a text in lines at its spaces: a row of a GtkTreeView does not wrap. */
export function wrap(text: string, width: number): string {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else line = line ? line + ' ' + word : word;
  }
  return [...lines, line].join('\n');
}
