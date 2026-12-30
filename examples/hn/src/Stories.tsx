import { memo, useEffect, useMemo, useRef } from 'react';
import * as gobject from 'maemo:gobject';
import type { ListColumn, WidgetTarget } from '@maemo-react/types';
import { Box, Button, Label, ScrolledWindow } from '@maemo-react/widgets';
import type { KeyHandler } from './App.js';
import type { Loaded, State, Store } from './store.js';
import { ago, count, site, wrap } from './text.js';
import { LINE } from './theme.js';
import type { Story, Tab } from './types.js';

const TABS: [Tab, string][] = [
  ['top', 'Top'],
  ['new', 'New'],
  ['ask', 'Ask'],
  ['show', 'Show'],
  ['job', 'Jobs'],
];
const COLUMNS: ListColumn[] = [{ field: 'rank' }, { field: 'title', expand: true }];

/** The line that says how old the content is, and what went wrong. */
export function status({ value, at, loading, error }: Loaded<unknown>): string {
  const when = new Date(at);
  const two = (n: number) => String(n).padStart(2, '0');
  const saved = `${when.getFullYear()}-${two(when.getMonth() + 1)}-${two(when.getDate())} ${two(when.getHours())}:${two(when.getMinutes())}`;
  if (loading) return value ? `Saved ${saved}. Loading…` : 'Loading…';
  if (error) return value ? `Offline. Saved ${saved}` : `Cannot load: ${error}`;
  return `Updated ${saved}`;
}

/** One list, with its own place. Each tab has one, and only one is visible. */
const StoryList = memo(function StoryList({ stories, visible, onTop, full, onOpen, keys }: {
  stories: readonly Story[];
  visible: boolean;
  /** No story covers the lists. */
  onTop: boolean;
  full: boolean;
  onOpen: (story: Story) => void;
  keys: KeyHandler;
}) {
  const selected = useRef<string | null>(null);
  const tree = useRef<WidgetTarget>(null);
  const data = useMemo(() => {
    const now = Date.now();
    return stories.map((story, i) => ({
      key: String(story.id),
      rank: `${i + 1}`,
      title:
        wrap(story.title, full ? 74 : 60) +
        '\n' +
        [count(story.points, 'point'), count(story.comments, 'comment'), site(story.url), ago(story.time, now)]
          .filter((part) => part !== '')
          .join(' · '),
    }));
  }, [stories, full]);

  function openSelected() {
    const story = stories.find((s) => String(s.id) === selected.current);
    if (story) onOpen(story);
  }

  // The arrow keys work at once, also after the user comes back from a story.
  useEffect(() => {
    if (visible && onTop && tree.current) gobject.set(tree.current.handle, 'has-focus', true);
  }, [visible, onTop]);

  useEffect(() => {
    if (!visible) return undefined;
    keys.current = (key) => {
      // The center of the arrow keys on the N810 is KP_Enter.
      if (key !== 'Return' && key !== 'KP_Enter' && key !== 'Right') return false;
      openSelected();
      return true;
    };
    return () => {
      keys.current = null;
    };
  });

  return (
    <ScrolledWindow dragScroll visible={visible} hscrollbarPolicy="never" vscrollbarPolicy="automatic" expand fill>
      <gtk-tree-view
        ref={tree}
        columns={COLUMNS}
        data={data}
        headersVisible={false}
        enableSearch={false}
        rowLines={LINE}
        onSelect={(key) => {
          selected.current = key;
        }}
        // Not in onSelect: the arrow keys select too, and Maemo selects the
        // first row by itself. GTK finishes with the finger before the list goes.
        onButtonReleaseEvent={() => void setTimeout(openSelected, 0)}
      />
    </ScrolledWindow>
  );
});

export function Stories({ store, tab, lists, visible, full, keys }: {
  store: Store;
  tab: Tab;
  lists: State['lists'];
  visible: boolean;
  full: boolean;
  keys: KeyHandler;
}) {
  const list = lists[tab];
  return (
    <Box vertical spacing={6} visible={visible} expand fill>
      <Box homogeneous spacing={4} expand={false}>
        {TABS.map(([key, title]) => (
          // The new key makes a new button: GTK reads the style of the text only once.
          <Button
            key={key === tab ? key + '-on' : key}
            name={key === tab ? 'tab-on' : undefined}
            canFocus={false}
            heightRequest={46}
            expand
            fill
            onClick={() => store.openTab(key)}
          >
            {title}
          </Button>
        ))}
      </Box>
      {TABS.map(([key]) => {
        const stories = lists[key]?.value;
        return stories ? (
          <StoryList key={key} stories={stories} visible={key === tab} onTop={visible} full={full} onOpen={store.openStory} keys={keys} />
        ) : null;
      })}
      {list?.value ? null : <Box expand fill />}
      <Box spacing={6} expand={false}>
        <Label name="faded" xalign={0} ellipsize="end" expand fill>
          {list ? status(list) : ' '}
        </Label>
        <Button canFocus={false} heightRequest={44} widthRequest={130} expand={false} onClick={store.refresh}>
          Refresh
        </Button>
        <Button canFocus={false} heightRequest={44} widthRequest={130} expand={false} onClick={store.more}>
          More
        </Button>
      </Box>
    </Box>
  );
}
