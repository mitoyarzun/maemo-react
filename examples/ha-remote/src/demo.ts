// An invented house, for --demo: a small imitation of the WebSocket interface
// of Home Assistant. The application is the real one, and it needs no network.
import { SERVER_KEY, TOKEN_KEY } from './ha/auth.js';

type Attrs = Record<string, unknown>;
interface Thing {
  area: string;
  s: string;
  a: Attrs;
}

const AREAS = ['Living room', 'Kitchen', 'Bedroom', 'Workshop', 'Garden'];
const ANSWER_MS = 120;
const COVER_STEP_MS = 400;

const lamp = (name: string, brightness: number | null): Attrs & { s: string } => ({
  friendly_name: name, supported_color_modes: ['brightness'], brightness, s: brightness === null ? 'off' : 'on',
});
const plain = (name: string, s: string) => ({ friendly_name: name, s });
const cover = (name: string, position: number) => ({ friendly_name: name, supported_features: 15, current_position: position, s: position === 0 ? 'closed' : 'open' });
const heater = (name: string, s: string, temperature: number, now: number) => ({
  friendly_name: name, hvac_modes: ['off', 'heat', 'cool'], temperature, current_temperature: now, min_temp: 7, max_temp: 30, target_temp_step: 0.5, temperature_unit: '°C', s,
});

const HOUSE: Array<[area: string, id: string, thing: Attrs & { s: string }]> = [
  ['Living room', 'light.reading_lamp', lamp('Reading lamp', 230)],
  ['Living room', 'light.ceiling', lamp('Ceiling', 120)],
  ['Living room', 'light.shelf', lamp('Record shelf', 50)],
  ['Living room', 'switch.radio', plain('Valve radio', 'on')],
  ['Living room', 'climate.living_room', heater('Heating', 'heat', 21, 19.5)],
  ['Living room', 'cover.blinds', cover('Blinds', 60)],
  ['Living room', 'fan.ceiling_fan', plain('Ceiling fan', 'off')],
  ['Kitchen', 'light.counter', lamp('Counter', 255)],
  ['Kitchen', 'light.table', lamp('Table', null)],
  ['Kitchen', 'switch.coffee', plain('Coffee machine', 'off')],
  ['Kitchen', 'fan.hood', plain('Extractor hood', 'off')],
  ['Bedroom', 'light.bedside', lamp('Bedside lamp', 40)],
  ['Bedroom', 'light.wardrobe', lamp('Wardrobe', null)],
  ['Bedroom', 'climate.bedroom', heater('Air conditioner', 'cool', 23, 25)],
  ['Bedroom', 'cover.curtains', cover('Curtains', 0)],
  ['Workshop', 'light.bench', lamp('Workbench', 255)],
  ['Workshop', 'switch.soldering_iron', plain('Soldering iron', 'off')],
  ['Workshop', 'switch.printer', plain('3D printer', 'on')],
  ['Garden', 'light.path', lamp('Garden path', null)],
  ['Garden', 'switch.fountain', plain('Fountain', 'off')],
  ['Garden', 'cover.garage', cover('Garage door', 0)],
];

const FAVORITES = ['light.reading_lamp', 'light.ceiling', 'light.shelf', 'light.bedside', 'climate.living_room', 'cover.blinds', 'switch.coffee', 'switch.fountain'];

interface Command {
  id: number;
  type: string;
  access_token?: string;
  service?: string;
  service_data?: Attrs;
  target?: { entity_id: string };
}

/** The parts of a WebSocket that connection.ts uses. */
export class DemoSocket {
  onopen: unknown = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onerror: unknown = null;
  onclose: unknown = null;
  private readonly things = new Map<string, Thing>(HOUSE.map(([area, id, { s, ...a }]) => [id, { area, s, a }]));
  private readonly moves = new Map<string, number>();
  private subscription = 0;

  constructor(_url: string) {
    this.answer({ type: 'auth_required' });
  }

  close() {
    this.onmessage = null;
    for (const timer of this.moves.values()) clearTimeout(timer);
  }

  send(text: string) {
    const m = JSON.parse(text) as Command;
    const result = (value: unknown) => this.answer({ id: m.id, type: 'result', success: true, result: value });
    switch (m.type) {
      case 'auth':
        return this.answer({ type: 'auth_ok', ha_version: 'demo' });
      case 'ping':
        return this.answer({ id: m.id, type: 'pong' });
      case 'config/area_registry/list':
        return result(AREAS.map((name) => ({ area_id: name, name })));
      case 'config/device_registry/list':
        return result([]);
      case 'config/entity_registry/list_for_display':
        return result({ entities: [...this.things].map(([ei, t]) => ({ ei, ai: t.area })) });
      case 'subscribe_entities':
        result(null);
        this.answer({ id: m.id, type: 'event', event: { a: Object.fromEntries([...this.things].map(([id, { s, a }]) => [id, { s, a }])) } });
        this.subscription = m.id;
        return;
      case 'call_service':
        if (m.target) this.act(m.target.entity_id, m.service ?? '', m.service_data ?? {});
        return result(null);
    }
  }

  /** The start gets its answers at once: a wait there only makes it longer. */
  private answer(message: unknown) {
    setTimeout(() => this.onmessage?.({ data: JSON.stringify(message) }), this.subscription === 0 ? 0 : ANSWER_MS);
  }

  private change(id: string, s: string, a: Attrs = {}) {
    const t = this.things.get(id)!;
    t.s = s;
    t.a = { ...t.a, ...a };
    this.answer({ id: this.subscription, type: 'event', event: { c: { [id]: { '+': { s, a } } } } });
  }

  private act(id: string, service: string, data: Attrs) {
    const t = this.things.get(id);
    if (!t) return;
    const dims = 'supported_color_modes' in t.a;
    switch (service) {
      case 'toggle':
        return t.s === 'on' ? this.change(id, 'off', dims ? { brightness: null } : {}) : this.change(id, 'on', dims ? { brightness: 200 } : {});
      case 'turn_on': {
        const pct = Number(data.brightness_pct);
        return pct > 0 ? this.change(id, 'on', { brightness: Math.round(pct * 2.55) }) : this.change(id, 'off', { brightness: null });
      }
      case 'set_temperature':
        return this.change(id, t.s, { temperature: data.temperature });
      case 'set_hvac_mode':
        return this.change(id, String(data.hvac_mode));
      case 'open_cover':
        return this.move(id, 100);
      case 'close_cover':
        return this.move(id, 0);
      case 'set_cover_position':
        return this.move(id, Number(data.position));
      case 'stop_cover':
        return this.move(id, Number(t.a.current_position));
    }
  }

  /** A cover needs some seconds. */
  private move(id: string, to: number) {
    clearTimeout(this.moves.get(id));
    const now = Number(this.things.get(id)!.a.current_position);
    if (now === to) return this.change(id, to === 0 ? 'closed' : 'open');
    this.change(id, to > now ? 'opening' : 'closing', { current_position: to > now ? Math.min(to, now + 10) : Math.max(to, now - 10) });
    this.moves.set(id, setTimeout(() => this.move(id, to), COVER_STEP_MS));
  }
}

/** A storage that is signed in to the invented house, and keeps nothing. */
export function demoStorage(): Storage {
  const items = new Map([
    [SERVER_KEY, 'http://demo.invalid'],
    [TOKEN_KEY, 'demo'],
    ['ha.favorites', JSON.stringify(FAVORITES)],
  ]);
  return {
    get length() {
      return items.size;
    },
    key: (n) => [...items.keys()][n] ?? null,
    getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => void items.set(k, v),
    removeItem: (k) => void items.delete(k),
    clear: () => items.clear(),
  };
}
