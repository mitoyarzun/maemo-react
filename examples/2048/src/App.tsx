import { useState, useSyncExternalStore } from 'react';
import type { KeyPress } from '@maemo-react/types';
import { Box, Button, Label, Menu, MenuItem, Window } from '@maemo-react/widgets';
import type { Direction, Store } from './store.js';
import { tileName } from './theme.js';

const KEYS: Record<string, Direction> = { Up: 'up', Right: 'right', Down: 'down', Left: 'left' };
const GAP = 8;

/** A tile is a button that does nothing: a GtkLabel has no background. */
function Tile({ value }: { value: number }) {
  return (
    <Button name={tileName(value)} canFocus={false} expand fill>
      {value || ' '}
    </Button>
  );
}

function Board({ rows }: { rows: readonly (readonly number[])[] }) {
  return (
    <Box vertical homogeneous spacing={GAP} expand fill>
      {rows.map((row, y) => (
        <Box key={y} homogeneous spacing={GAP} expand fill>
          {row.map((value, x) => (
            <Tile key={x} value={value} />
          ))}
        </Box>
      ))}
    </Box>
  );
}

function Score({ title, value }: { title: string; value: number }) {
  return (
    <Box vertical expand fill>
      <Label name="small">{title}</Label>
      <Label name="number">{value}</Label>
    </Box>
  );
}

export function App({ store }: { store: Store }) {
  const { rows, score, best, end } = useSyncExternalStore(store.subscribe, store.getState);
  const [full, setFull] = useState(false);

  function onKeyPress({ key, repeat }: KeyPress): boolean {
    const direction = KEYS[key];
    if (!direction && key !== 'F6') return false;
    // One press is one move: a held key must not fill a queue on a slow CPU.
    if (repeat) return true;
    if (direction) store.move(direction);
    else setFull(!full);
    return true;
  }

  const arrow = (direction: Direction, text: string) => (
    <Button canFocus={false} heightRequest={62} expand fill onClick={() => store.move(direction)}>
      {text}
    </Button>
  );

  return (
    <Window title="2048" fullscreen={full} onKeyPress={onKeyPress} borderWidth={10}>
      <Box spacing={14}>
        <Board rows={rows} />
        <Box vertical spacing={8} widthRequest={210} expand={false}>
          <Box homogeneous expand={false}>
            <Score title="Score" value={score} />
            <Score title="Best" value={best} />
          </Box>
          <Label name="number" expand fill wrap justify="center">
            {end === 'won' ? 'You win!' : end === 'lost' ? 'Game over!' : ' '}
          </Label>
          {end === 'won' ? (
            <Button canFocus={false} heightRequest={52} expand={false} onClick={store.keepPlaying}>
              Keep going
            </Button>
          ) : null}
          <Button canFocus={false} heightRequest={52} expand={false} onClick={store.restart}>
            New game
          </Button>
          <Box expand={false}>{arrow('up', '↑')}</Box>
          <Box homogeneous spacing={8} expand={false}>
            {arrow('left', '←')}
            {arrow('down', '↓')}
            {arrow('right', '→')}
          </Box>
        </Box>
      </Box>
      <Menu>
        <MenuItem onActivate={store.restart}>New game</MenuItem>
        <MenuItem onActivate={() => setFull(!full)}>Full screen</MenuItem>
      </Menu>
    </Window>
  );
}
