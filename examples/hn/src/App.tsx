import { useRef, useState, useSyncExternalStore } from 'react';
import { openUrl } from 'maemo:app';
import type { KeyPress } from '@maemo-react/types';
import { Box, Menu, MenuItem, MenuSeparator, Window } from '@maemo-react/widgets';
import { Stories } from './Stories.js';
import type { Store } from './store.js';
import { Story } from './Story.js';

/** A screen gets the keys that the window does not use. Return true to keep a key. */
export type KeyHandler = { current: ((key: string) => boolean) | null };

export function App({ store }: { store: Store }) {
  const { tab, lists, open } = useSyncExternalStore(store.subscribe, store.getState);
  const [full, setFull] = useState(false);
  const listKeys: KeyHandler = useRef(null);
  const storyKeys: KeyHandler = useRef(null);

  function onKeyPress({ key, repeat }: KeyPress): boolean {
    if (key === 'F6') {
      if (!repeat) setFull(!full);
      return true;
    }
    return (open ? storyKeys : listKeys).current?.(key) ?? false;
  }

  return (
    <Window title="HN Reader" fullscreen={full} onKeyPress={onKeyPress} borderWidth={6}>
      <Box vertical>
        {/* Hidden, not removed: the list keeps its place, and is back at once. */}
        <Stories store={store} tab={tab} lists={lists} visible={open === null} full={full} keys={listKeys} />
        {open ? <Story key={open.story.id} store={store} open={open} full={full} keys={storyKeys} /> : null}
      </Box>
      <Menu>
        <MenuItem onActivate={store.refresh}>Refresh</MenuItem>
        <MenuItem
          sensitive={open !== null}
          onActivate={() => openUrl(`https://news.ycombinator.com/item?id=${open?.story.id}`)}
        >
          Open comments in browser
        </MenuItem>
        <MenuSeparator />
        <MenuItem onActivate={() => setFull(!full)}>{full ? 'Leave full screen' : 'Full screen'}</MenuItem>
      </Menu>
    </Window>
  );
}
