#!/usr/bin/env python3
"""Draw the icons: own drawings, in SVG paths. Needs rsvg-convert (librsvg2-bin).

Writes src/assets/icons.ts, because an application is one JavaScript file, and
the icons of the package in assets/.
"""
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
LINE = 'fill="none" stroke="{c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'
ICONS = {  # on a ground of 24 x 24
    'light': f'<path {LINE} d="M8.5 14.5a6 6 0 1 1 7 0c-.6.5-1 1.200-1 2h-5c0-.8-.4-1.500-1-2zM10 20h4"/>',
    'switch': f'<path {LINE} d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>',
    'fan': f'<circle {LINE} cx="12" cy="12" r="1.500"/><path {LINE} d="M12 10.500c-3-2-3-7 0-7s3.500 4 0 7M13.300 12.800c3.200-1.600 7.600.900 6 3.500s-5.200 1-6-3.500M10.700 12.800c-.200 3.700-4.500 6.100-6 3.500s1.700-5 6-3.500"/>',
    'climate': f'<path {LINE} d="M9.500 14V5a2.500 2.500 0 0 1 5 0v9a4.500 4.500 0 1 1-5 0z"/><circle cx="12" cy="17.500" r="1.800" fill="{{c}}"/><path {LINE} d="M12 9v8"/>',
    'cover': f'<path {LINE} d="M4 4h16M6 4v13h12V4M6 8.300h12M6 12.600h12M12 17v3"/>',
    'up': f'<path {LINE} d="M5 15l7-7 7 7"/>',
    'stop': '<path fill="{c}" d="M7 7h10v10H7z"/>',
    'down': f'<path {LINE} d="M5 9l7 7 7-7"/>',
    'star': f'<path {LINE} d="M12 3.500l2.600 5.400 5.900.800-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.800z"/>',
}
# input_boolean has the icon of a switch.
KEYS = ['up', 'stop', 'down']  # on a key they have one color
COLORS = {'off': '#c9ced6', 'on': '#1b1508', 'none': '#6d7580'}


def png(svg: str, size: int) -> bytes:
    return subprocess.run(['rsvg-convert', '-w', str(size), '-h', str(size)], input=svg.encode(), capture_output=True, check=True).stdout


def icon(body: str, color: str) -> str:
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">{body.replace("{c}", color)}</svg>'


APP = (HERE / 'assets/icon.svg').read_text()
(HERE / 'assets/icon.png').write_bytes(png(APP, 64))
(HERE / 'assets/icon-26.png').write_bytes(png(APP, 26))
rows = '\n'.join(
    f'  {name}: {{ ' + ', '.join(f"{tone}: icon('{png(icon(body, color), 32).hex()}')" for tone, color in COLORS.items() if tone == 'off' or name not in KEYS) + ' },'
    for name, body in ICONS.items()
)
(HERE / 'src/assets/icons.ts').write_text(f"""// Made by tools/make-icons.py.
/** Decode an icon when it is used first: all of them together need a second at the start on the N810. */
const icon = (hex: string) => {{
  let bytes: ArrayBuffer | null = null;
  return (): ArrayBuffer => {{
    if (bytes === null) {{
      const out = new Uint8Array(hex.length / 2);
      for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(2 * i, 2), 16);
      bytes = out.buffer;
    }}
    return bytes;
  }};
}};

/** 32 pixels. `on` is dark, for a lit tile; `none` is for a tile that does nothing now. */
export const ICONS = {{
{rows}
}};

export const APP_ICON = icon('{png(APP, 96).hex()}');
""")
