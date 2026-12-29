import { useState } from 'react';
import { Box, Label, List, type ListColumn } from '@maemo-react/widgets';
import type { State, Store } from '../ha/store.js';
import { Controls } from './Controls.js';
import { Key } from './Key.js';
import { Tile } from './Tile.js';
import { LINE } from './theme.js';

const COLUMNS: ListColumn[] = [{ field: 'name', expand: true }];
const ROWS = 4;
const PER_SCREEN = 2 * ROWS;
const ROOMS_WIDTH = 150;

const STATUS: Record<State['status'], string> = { connected: 'Connected', connecting: 'Connecting...', offline: 'Offline' };

export function Home({ state, store }: { state: State; store: Store }) {
  // The part of a long room: it belongs to one room, so another room starts at its first part.
  const [part, setPart] = useState<{ page: string | null; at: number }>({ page: null, at: 0 });
  const page = state.pages.find((p) => p.key === state.selectedPage) ?? null;
  const rows = page?.rows ?? [];
  const parts = Math.max(1, Math.ceil(rows.length / PER_SCREEN));
  const at = part.page === state.selectedPage ? Math.min(part.at, parts - 1) : 0;
  const shown = rows.slice(at * PER_SCREEN, (at + 1) * PER_SCREEN);
  const { live } = state;
  const selected = state.selectedEntity === null ? null : (state.entities.get(state.selectedEntity) ?? null);

  const tile = (i: number) => {
    const row = shown[i];
    const entity = row && state.entities.get(row.key);
    if (!row || !entity) return <Box key={'empty ' + i} expand fill />;
    return (
      <Tile
        key={row.key}
        entity={entity}
        row={row}
        live={live}
        selected={selected === entity}
        onToggle={store.tap}
        onSelect={store.selectEntity}
      />
    );
  };

  return (
    <Box spacing={8} borderWidth={8}>
      <Box vertical spacing={6} widthRequest={ROOMS_WIDTH} expand={false}>
        <List expand fill columns={COLUMNS} rowLines={LINE} data={state.pageRows} selected={state.selectedPage} onSelect={(key) => key !== null && store.selectPage(key)} />
        {parts > 1 ? (
          <Key width={ROOMS_WIDTH} onClick={() => setPart({ page: state.selectedPage, at: (at + 1) % parts })}>{`More (${at + 1} of ${parts})`}</Key>
        ) : null}
        <Label expand={false} useMarkup>{`<small>${STATUS[state.status]}</small>`}</Label>
      </Box>
      <Box vertical spacing={8} expand fill>
        {rows.length === 0 ? (
          <Label expand fill>{live ? 'Home Assistant has no lights, switches, fans, climate devices or covers.' : state.status === 'offline' ? 'Home Assistant does not answer. Trying again...' : STATUS[state.status]}</Label>
        ) : (
          <Box vertical homogeneous spacing={6} expand fill>
            {Array.from({ length: ROWS }, (_, y) => (
              <Box key={y} homogeneous spacing={6} expand fill>
                {tile(2 * y)}
                {tile(2 * y + 1)}
              </Box>
            ))}
          </Box>
        )}
        {rows.length > 0 ? <Controls entity={selected} live={live} favorite={selected !== null && state.favorites.includes(selected.id)} store={store} /> : null}
      </Box>
    </Box>
  );
}
