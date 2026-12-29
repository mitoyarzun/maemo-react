// The color of a tile: what the thing does now, at a glance.
import type { Entity } from '../ha/types.js';

export type Tone = 'dim' | 'half' | 'bright' | 'on' | 'heat' | 'cool' | 'open' | 'off' | 'none';

const COOL = ['cool', 'dry', 'fan_only'];

/** live: the connection is up. Without it, a tile shows the last known state in gray. */
export function toneOf(e: Entity, live: boolean): Tone {
  if (!live || e.state === 'unavailable' || e.state === 'unknown') return 'none';
  if (e.domain === 'climate') return e.state === 'off' ? 'off' : COOL.includes(e.state) ? 'cool' : 'heat';
  if (e.domain === 'cover') return e.state === 'closed' ? 'off' : 'open';
  if (e.state !== 'on') return 'off';
  if (e.domain !== 'light') return 'on';
  const b = e.attrs.brightness;
  return typeof b !== 'number' || b > 170 ? 'bright' : b > 85 ? 'half' : 'dim';
}
