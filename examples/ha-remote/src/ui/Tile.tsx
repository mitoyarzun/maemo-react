import { memo } from 'react';
import { Box, Button, Image, Label } from '@maemo-react/widgets';
import { hasBrightness } from '../ha/actions.js';
import type { Entity, Row } from '../ha/types.js';
import { ICONS } from '../assets/icons.js';
import { bold, small } from './text.js';
import { toneOf } from './tones.js';

const MORE_WIDTH = 40;
/** The text gets all the free width of the tile. Without a small request, a long name makes the tile wider. */
const MIN_TEXT_WIDTH = 60;

/**
 * One thing of the house. A tap switches it. A light that can be dimmed has a
 * second part on the right, which opens its controls and does not switch it.
 * Climate devices and covers have no single switch: a tap opens the controls.
 */
export const Tile = memo(function Tile({ entity, row, live, selected, onToggle, onSelect }: {
  entity: Entity;
  row: Row;
  live: boolean;
  selected: boolean;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
}) {
  const { id, domain } = entity;
  const tone = toneOf(entity, live);
  const icons = ICONS[domain === 'input_boolean' ? 'switch' : domain];
  const usable = tone !== 'none';
  const switches = domain !== 'climate' && domain !== 'cover';
  const more = switches && domain === 'light' && hasBrightness(entity);
  return (
    // A new tone makes new buttons: GTK reads the style of the text in them only once.
    <Box key={tone} spacing={2} expand fill>
      <Button name={tone} canFocus={false} expand fill onClick={usable ? () => (switches ? onToggle(id) : onSelect(id)) : undefined}>
        <Box spacing={6} borderWidth={4}>
          <Image data={icons[tone === 'none' ? 'none' : tone === 'off' || tone === 'dim' ? 'off' : 'on']()} width={32} height={32} expand={false} />
          <Box vertical expand fill>
            <Label useMarkup xalign={0} ellipsize="end" widthRequest={MIN_TEXT_WIDTH} expand fill yalign={1}>{bold(row.name)}</Label>
            <Label useMarkup xalign={0} ellipsize="end" widthRequest={MIN_TEXT_WIDTH} expand fill yalign={0}>{small(row.state)}</Label>
          </Box>
        </Box>
      </Button>
      {more ? (
        <Button name={tone} canFocus={false} widthRequest={MORE_WIDTH} expand={false} onClick={usable ? () => onSelect(id) : undefined}>
          {selected ? '•' : '···'}
        </Button>
      ) : null}
    </Box>
  );
});
