import { useEffect, useState } from 'react';
import { Box, Image, Label, Scale } from '@maemo-react/widgets';
import { brightnessPct, coverFeatures, hasBrightness, hvacModes } from '../ha/actions.js';
import type { Store } from '../ha/store.js';
import type { Entity } from '../ha/types.js';
import { stateText } from '../ha/model.js';
import { ICONS } from '../assets/icons.js';
import { Key } from './Key.js';
import { bold, small } from './text.js';

const HEIGHT = 56;
const CAPTION_WIDTH = 116;
/** Small keys, so that the slider beside them is long enough for a finger. */
const COVER_KEY_WIDTH = 52;
/** A light has only a slider beside its name. */
const LIGHT_CAPTION_WIDTH = 170;
/** More modes than this do not fit beside the temperature: one key then goes to the next mode. */
const MODE_KEYS = 3;

const words = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ');

/** What the controls belong to, and its state. */
function Caption({ entity, text, width = CAPTION_WIDTH }: { entity: Entity; text?: string; width?: number }) {
  return (
    <Box vertical expand={false}>
      <Label useMarkup ellipsize="end" widthRequest={width} expand fill yalign={1}>{bold(entity.name)}</Label>
      <Label useMarkup ellipsize="end" widthRequest={width} expand fill yalign={0}>{small(text ?? stateText(entity.domain, entity.state, entity.attrs))}</Label>
    </Box>
  );
}

/** How long a slider waits for the new state before it goes back to the old one. */
const WAIT_MS = 5000;

/** A slider that stays where the finger left it until Home Assistant sends the new state. */
function Slider({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [wanted, setWanted] = useState<number | null>(null);
  useEffect(() => setWanted(null), [value]);
  useEffect(() => {
    if (wanted === null) return undefined;
    const timer = setTimeout(() => setWanted(null), WAIT_MS);
    return () => clearTimeout(timer);
  }, [wanted]);
  return (
    <Scale
      expand
      fill
      widthRequest={90}
      drawValue={false}
      min={0}
      max={100}
      value={wanted ?? value}
      onChangeValue={(v) => {
        const next = Math.round(v);
        setWanted(next);
        onChange(next);
      }}
    />
  );
}

function Climate({ entity, store }: { entity: Entity; store: Store }) {
  const { temperature, temperature_unit: unit } = entity.attrs;
  const modes = hvacModes(entity);
  const next = modes[(modes.indexOf(entity.state) + 1) % modes.length];
  return (
    <Box spacing={6} expand fill>
      {typeof temperature === 'number' ? (
        <Box spacing={6} expand={false}>
          <Key width={60} height={HEIGHT} onClick={() => store.stepTemperature(entity.id, -1)}>−</Key>
          <Caption entity={entity} text={temperature.toFixed(1) + ' ' + (typeof unit === 'string' ? unit : '°C')} />
          <Key width={60} height={HEIGHT} onClick={() => store.stepTemperature(entity.id, 1)}>+</Key>
        </Box>
      ) : (
        <Caption entity={entity} />
      )}
      {modes.length <= MODE_KEYS
        ? modes.map((mode) => (
            <Key key={mode} height={HEIGHT} on={mode === entity.state} onClick={() => store.setMode(entity.id, mode)}>
              {words(mode)}
            </Key>
          ))
        : <Key height={HEIGHT} onClick={() => store.setMode(entity.id, next)}>{'Change to ' + words(next).toLowerCase()}</Key>}
    </Box>
  );
}

function Cover({ entity, store }: { entity: Entity; store: Store }) {
  const can = coverFeatures(entity);
  const position = entity.attrs.current_position;
  return (
    <Box spacing={6} expand fill>
      <Caption entity={entity} />
      {can.open ? <Key width={COVER_KEY_WIDTH} height={HEIGHT} onClick={() => store.cover(entity.id, 'open')}><Image data={ICONS.up.off()} width={32} height={32} /></Key> : null}
      {can.stop ? <Key width={COVER_KEY_WIDTH} height={HEIGHT} onClick={() => store.cover(entity.id, 'stop')}><Image data={ICONS.stop.off()} width={32} height={32} /></Key> : null}
      {can.close ? <Key width={COVER_KEY_WIDTH} height={HEIGHT} onClick={() => store.cover(entity.id, 'close')}><Image data={ICONS.down.off()} width={32} height={32} /></Key> : null}
      {can.position && typeof position === 'number' ? (
        <Slider key={entity.id} value={position} onChange={(v) => store.setPosition(entity.id, v)} />
      ) : null}
    </Box>
  );
}

/** The controls of the thing that was tapped last. */
export function Controls({ entity, live, favorite, store }: { entity: Entity | null; live: boolean; favorite: boolean; store: Store }) {
  if (entity === null) {
    return <Label heightRequest={HEIGHT} expand={false} xalign={0} xpad={6}>{live ? 'Tap a tile to switch it.' : 'Offline: this is the last known state.'}</Label>;
  }
  const dims = entity.domain === 'light' && hasBrightness(entity);
  return (
    <Box spacing={8} expand={false} heightRequest={HEIGHT}>
      {live && dims ? (
        <Box spacing={8} expand fill>
          <Caption entity={entity} width={LIGHT_CAPTION_WIDTH} />
          <Slider key={entity.id} value={brightnessPct(entity)} onChange={(v) => store.setBrightness(entity.id, v)} />
        </Box>
      ) : live && entity.domain === 'climate' ? (
        <Climate entity={entity} store={store} />
      ) : live && entity.domain === 'cover' ? (
        <Cover entity={entity} store={store} />
      ) : (
        <Box expand fill>
          <Caption entity={entity} />
        </Box>
      )}
      <Key width={HEIGHT} height={HEIGHT} on={favorite} onClick={() => store.setFavorite(entity.id, !favorite)}>
        <Image data={ICONS.star[favorite ? 'on' : 'off']()} width={32} height={32} />
      </Key>
    </Box>
  );
}
