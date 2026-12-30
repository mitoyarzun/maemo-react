// The props of a scale and of a combo box that are not GObject properties.
import type { ElementExt, ExtContext, ExtInstance } from './elements.js';

type Props = Record<string, unknown>;

const num = (v: unknown, fallback: number) => (typeof v === 'number' ? v : fallback);

/**
 * The value that React put into each range last. When a drag ends and React
 * puts the old value back, GTK still emits value-changed after it, with that
 * old value: this is not a change by the user.
 */
const putBack = new WeakMap<ExtInstance, number>();

/** min, max, step, value and onChangeValue of a GtkHScale or a GtkVScale. */
export const RANGE_EXT: ElementExt = {
  props: new Set(['min', 'max', 'step', 'value', 'onChangeValue']),
  update(ctx: ExtContext, inst: ExtInstance, prev: Props | null, next: Props) {
    const b = ctx.bridge;
    const h = inst.handle;
    const min = num(next.min, 0);
    const max = num(next.max, 100);
    const step = num(next.step, 1);
    if (!prev) {
      // GTK changes the value when the user releases the slider, not during
      // the drag (the HA Remote spec, section 4). A key press also changes it.
      b.set(h, 'update-policy', 'discontinuous');
      b.connect(h, 'value-changed', () => {
        const fn = inst.props.onChangeValue;
        if (inst.muted || typeof fn !== 'function') return;
        const now = b.call(h, 'range.getValue') as number;
        if (putBack.get(inst) === now) return;
        putBack.delete(inst);
        ctx.run(() => fn(now, inst.target));
      });
    }
    const rangeChanged = !prev || num(prev.min, 0) !== min || num(prev.max, 100) !== max;
    const stepChanged = !prev || num(prev.step, 1) !== step;
    const value = typeof next.value === 'number' && Number.isFinite(next.value) ? Math.min(max, Math.max(min, next.value)) : null;
    const was = inst.muted;
    inst.muted = true; // GTK clamps the value in setRange, and emits value-changed; the user did not do that
    try {
      if (rangeChanged) b.call(h, 'range.setRange', min, max);
      if (stepChanged) b.call(h, 'range.setIncrements', step, step * 10);
      if (value !== null) {
        if (b.call(h, 'range.getValue') !== value) b.call(h, 'range.setValue', value);
        putBack.set(inst, value);
      }
    } finally {
      inst.muted = was;
    }
  },
};

const sameItems = (a: unknown, b: readonly string[]) => Array.isArray(a) && a.length === b.length && a.every((x, i) => x === b[i]);

/** items of a GtkComboBox: the text rows of its model. */
export const COMBO_EXT: ElementExt = {
  props: new Set(['items']),
  update(ctx: ExtContext, inst: ExtInstance, prev: Props | null, next: Props) {
    const b = ctx.bridge;
    const items = (next.items ?? []) as readonly string[];
    if (prev && sameItems(prev.items ?? [], items)) return;
    const was = inst.muted;
    inst.muted = true; // new rows reset the active row; that is not a user change
    try {
      b.call(inst.handle, 'comboBox.setItems', items);
      // Apply active again now: the generic loop sees no change in the prop.
      if (typeof next.active === 'number') b.set(inst.handle, 'active', next.active);
    } finally {
      inst.muted = was;
    }
  },
};

/** data, width, height, radius, onLoad and onError of a GtkImage. */
export const IMAGE_EXT: ElementExt = {
  props: new Set(['data', 'width', 'height', 'radius', 'onLoad', 'onError']),
  update(ctx: ExtContext, inst: ExtInstance, prev: Props | null, next: Props) {
    const data = next.data ?? null;
    // The decode is slow on the tablet. Do it only when one of these changes.
    if (prev ? (prev.data ?? null) === data && ['width', 'height', 'radius'].every((k) => prev[k] === next[k]) : !data) return;
    // The handlers run after the commit: React does not allow an update in it.
    const later = (prop: string, ...args: unknown[]) =>
      queueMicrotask(() => {
        const fn = inst.props[prop];
        // inst.muted: the widget is gone. Other data: a newer image is in the widget.
        if (inst.muted || typeof fn !== 'function' || (inst.props.data ?? null) !== data) return;
        ctx.run(() => fn(...args, inst.target));
      });
    try {
      const size = ctx.bridge.call(inst.handle, 'image.setData', data, next.width, next.height, next.radius);
      if (data) later('onLoad', size);
    } catch (e) {
      // A bad image must not take down the application. Show nothing.
      ctx.bridge.call(inst.handle, 'image.setData', null);
      if (typeof next.onError === 'function') later('onError', e);
      else console.error('maemo-react: cannot show an image:', e instanceof Error ? e.message : e);
    }
  },
};

/** After this time without a press, a key is not held: the window can miss a release when it loses the focus. */
const HELD_MS = 1000;

/**
 * onTopmostChange of a window: true when the window is on top. Hildon has
 * the is-topmost property (notify::is-topmost); a GtkWindow on the desktop
 * host has is-active instead. The handler does not run at mount.
 *
 * onKeyPress: the window gets each key before the widget with the focus.
 * fullscreen: the window covers the whole screen.
 */
export const WINDOW_EXT: ElementExt = {
  props: new Set(['onTopmostChange', 'onKeyPress', 'fullscreen']),
  update(ctx: ExtContext, inst: ExtInstance, prev: Props | null, next: Props) {
    const b = ctx.bridge;
    const h = inst.handle;
    const connected = (inst.ext ??= { topmost: false, keys: false }) as { topmost: boolean; keys: boolean };
    // Connected once; the handlers read the newest prop at each event.
    if (typeof next.onTopmostChange === 'function' && !connected.topmost) {
      connected.topmost = true;
      const prop = ctx.platform === 'hildon' ? 'is-topmost' : 'is-active';
      b.connect(h, 'notify::' + prop, () => {
        const fn = inst.props.onTopmostChange;
        if (inst.muted || typeof fn !== 'function') return;
        ctx.run(() => fn(b.get(h, prop) === true, inst.target));
      });
    }
    if (typeof next.onKeyPress === 'function' && !connected.keys) {
      connected.keys = true;
      // A held key sends more presses, with no release between them.
      const held = new Map<string, number>();
      b.connect(h, 'key-press-event', (key) => {
        const fn = inst.props.onKeyPress;
        if (inst.muted || typeof fn !== 'function' || typeof key !== 'string') return false;
        const now = Date.now();
        const last = held.get(key);
        held.set(key, now);
        const repeat = last !== undefined && now - last < HELD_MS;
        return ctx.run(() => fn({ key, repeat }, inst.target)) === true;
      });
      b.connect(h, 'key-release-event', (key) => {
        if (typeof key === 'string') held.delete(key);
        return false;
      });
    }
    const fullscreen = next.fullscreen === true;
    if (fullscreen !== (prev?.fullscreen === true)) b.call(h, 'window.setFullscreen', fullscreen);
  },
};

export const SCROLLED_EXT: ElementExt = {
  props: new Set(['dragScroll']),
  update({ bridge }: ExtContext, inst: ExtInstance, prev: Props | null, next: Props) {
    const on = next.dragScroll === true;
    if (on !== (prev?.dragScroll === true)) bridge.call(inst.handle, 'scrolled.setDragScroll', on);
  },
};
