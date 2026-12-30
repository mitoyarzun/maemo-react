import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { openUrl } from 'maemo:app';
import * as gobject from 'maemo:gobject';
import type { WidgetTarget } from '@maemo-react/types';
import { Box, Button, Label, ScrolledWindow } from '@maemo-react/widgets';
import type { KeyHandler } from './App.js';
import { PAGE, visibleRows } from './comments.js';
import { status } from './Stories.js';
import type { OpenStory, Store } from './store.js';
import { ago, count, site, toText } from './text.js';
import { depthName } from './theme.js';
import type { Comment } from './types.js';

/** Comments to draw in one step. The first step fills the screen of the tablet. */
const STEP = 4;
const STEP_MS = 20;
const INDENT = 18;
/** A deeper comment does not move further to the right: its text needs the width. */
const MAX_INDENT = 8;

/** One comment. A tap on its first line hides it and its answers. */
const CommentView = memo(function CommentView({ comment, hidden, width, onToggle }: {
  comment: Comment;
  hidden: number | null;
  width: number;
  onToggle: (id: number) => void;
}) {
  const indent = Math.min(comment.depth, MAX_INDENT) * INDENT;
  const text = useMemo(() => toText(comment.html), [comment.html]);
  const more = hidden === null ? '' : hidden === 0 ? '  [+]' : `  [+ ${count(hidden, 'reply', 'replies')}]`;
  return (
    <Box expand={false}>
      <Box widthRequest={indent} expand={false} />
      {/* A button that does nothing: other widgets have no color. */}
      <Button name={depthName(comment.depth)} canFocus={false} widthRequest={4} expand={false} />
      <Box widthRequest={10} expand={false} />
      <Box vertical expand fill>
        <Button name="by" canFocus={false} xalign={0} heightRequest={34} expand={false} onClick={() => onToggle(comment.id)}>
          {`${comment.by || 'deleted'} · ${ago(comment.time, Date.now())}${more}`}
        </Button>
        {hidden === null ? (
          // GtkLabel wraps at its requested width, not at the width it gets.
          <Label wrap wrapMode="word-char" xalign={0} widthRequest={width - indent - 14} expand={false}>
            {text}
          </Label>
        ) : null}
      </Box>
    </Box>
  );
});

export function Story({ store, open, full, keys }: { store: Store; open: OpenStory; full: boolean; keys: KeyHandler }) {
  const { story, value } = open;
  const [page, setPage] = useState(0);
  const [closed, setClosed] = useState<ReadonlySet<number>>(new Set());
  const scroller = useRef<WidgetTarget>(null);
  const width = full ? 740 : 630;

  const rows = useMemo(() => (value ? visibleRows(value.comments, closed) : []), [value, closed]);
  const last = Math.max(0, Math.ceil(rows.length / PAGE) - 1);
  // Closing a comment, or a refresh, can take pages away.
  const at = Math.min(page, last);
  const shown = rows.slice(at * PAGE, (at + 1) * PAGE);

  // A page takes more than a second on the tablet. So the first comments show at
  // once, and the others follow in steps after that paint. A timer alone is too
  // early: GTK paints only when no timer is due, so all the steps came first.
  const [drawn, setDrawn] = useState({ at, value, n: STEP });
  const n = drawn.at === at && drawn.value === value ? drawn.n : STEP;
  const timer = useRef<number | null>(null);
  const drawMore = () => {
    // One paint can bring more than one event.
    timer.current ??= setTimeout(() => {
      timer.current = null;
      setDrawn({ at, value, n: n + STEP });
    }, STEP_MS);
  };
  useEffect(() => {
    if (n > STEP && n < PAGE) drawMore();
    return () => {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
    };
  }, [at, value, n]);

  // It never changes, so a tap draws only the comment under the finger.
  const [toggle] = useState(() => (id: number) => {
    setClosed((old) => {
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  });

  useEffect(() => {
    const scroll = (how: string) => {
      if (scroller.current) gobject.call(scroller.current.handle, 'object.emit', 'scroll-child', how, false);
      return true;
    };
    keys.current = (key) => {
      switch (key) {
        case 'Escape':
        case 'BackSpace':
          store.back();
          return true;
        case 'Up':
          return scroll('step-backward');
        case 'Down':
          return scroll('step-forward');
        case 'space':
        case 'Return':
        case 'KP_Enter':
          return scroll('page-forward');
        case 'Left':
          if (at === 0) store.back();
          else setPage(at - 1);
          return true;
        case 'Right':
          setPage(Math.min(last, at + 1));
          return true;
        default:
          return false;
      }
    };
    return () => {
      keys.current = null;
    };
  });

  const text = value?.html ? toText(value.html) : '';
  // Two short lines: the place, and what the network does.
  const place = [last > 0 ? `Page ${at + 1} of ${last + 1}` : '', open.loading ? 'Loading…' : open.error ? 'Offline' : ''];
  return (
    <Box vertical spacing={6} expand fill>
      <Box spacing={4} expand={false}>
        <Button name="tab-on" canFocus={false} heightRequest={46} widthRequest={120} expand={false} onClick={store.back}>
          ‹ Stories
        </Button>
        <Label name="faded" expand fill>
          {value ? place.filter((part) => part !== '').join('\n') : ''}
        </Label>
        <Button canFocus={false} heightRequest={46} widthRequest={90} sensitive={at > 0} expand={false} onClick={() => setPage(at - 1)}>
          ‹ Prev
        </Button>
        <Button canFocus={false} heightRequest={46} widthRequest={90} sensitive={at < last} expand={false} onClick={() => setPage(at + 1)}>
          Next ›
        </Button>
        <Button
          canFocus={false}
          heightRequest={46}
          widthRequest={130}
          sensitive={story.url !== null}
          expand={false}
          onClick={() => void (story.url && openUrl(story.url))}
        >
          Open page
        </Button>
      </Box>
      {/* A new page has a new key, so it starts at its top. */}
      <ScrolledWindow dragScroll key={at} ref={scroller} hscrollbarPolicy="never" vscrollbarPolicy="always" expand fill>
        <Box vertical spacing={8} onExposeEvent={n === STEP && shown.length > STEP ? drawMore : undefined}>
          {at === 0 ? (
            <Box vertical spacing={6} expand={false}>
              <Label name="title" wrap xalign={0} widthRequest={width} expand={false}>
                {story.title}
              </Label>
              <Label name="faded" wrap xalign={0} widthRequest={width} expand={false}>
                {[count(story.points, 'point'), story.by, site(story.url), ago(story.time, Date.now()), count(story.comments, 'comment')]
                  .filter((part) => part !== '')
                  .join(' · ')}
              </Label>
              {text ? (
                <Label wrap wrapMode="word-char" xalign={0} widthRequest={width} expand={false}>
                  {text}
                </Label>
              ) : null}
            </Box>
          ) : null}
          {value ? null : (
            <Label name="faded" wrap xalign={0} widthRequest={width} expand={false}>
              {status(open)}
            </Label>
          )}
          {shown.slice(0, n).map(({ comment, hidden }) => (
            <CommentView key={comment.id} comment={comment} hidden={hidden} width={width} onToggle={toggle} />
          ))}
        </Box>
      </ScrolledWindow>
    </Box>
  );
}
