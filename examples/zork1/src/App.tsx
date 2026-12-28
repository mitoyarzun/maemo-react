import { memo, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import * as gobject from 'maemo:gobject';
import type { KeyPress, WidgetTarget } from '@maemo-react/types';
import { Box, Button, Entry, Label, Menu, MenuItem, ScrolledWindow, Window } from '@maemo-react/widgets';
import type { Game, Turn } from './game.js';

/** Commands for a finger. The first text is on the button. */
const QUICK = [
  ['N', 'north'],
  ['S', 'south'],
  ['E', 'east'],
  ['W', 'west'],
  ['Up', 'up'],
  ['Down', 'down'],
  ['Look', 'look'],
  ['Items', 'inventory'],
] as const;

/** Text of one turn. It never changes, so a new turn costs only its own labels. */
const TurnView = memo(function TurnView({ turn, width }: { turn: Turn; width: number }) {
  return (
    <Box vertical spacing={4} expand={false}>
      {turn.command === null ? null : (
        <Label name="strong" xalign={0} expand={false}>
          {'> ' + turn.command}
        </Label>
      )}
      {/* GtkLabel wraps at its requested width, not at the width it gets. */}
      <Label wrap xalign={0} widthRequest={width} expand={false}>
        {turn.text}
      </Label>
    </Box>
  );
});

export function App({ game }: { game: Game }) {
  const { turns, room, score, moves, ended } = useSyncExternalStore(game.subscribe, game.getState);
  const [text, setText] = useState('');
  const [full, setFull] = useState(false);
  const scroller = useRef<WidgetTarget>(null);
  const entry = useRef<WidgetTarget>(null);
  // The commands before this one, for the up and down keys. back = 0 is the new line.
  const history = useRef<string[]>([]);
  const back = useRef(0);

  // GTK gives the new text its size after this render, so scroll a moment later.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (scroller.current) gobject.call(scroller.current.handle, 'object.emit', 'scroll-child', 'end', false);
    }, 50);
    return () => clearTimeout(timer);
  }, [turns, full]);

  // The keyboard types into the entry at once. The hasFocus prop is too early:
  // the entry must be in the window before GTK can give it the focus.
  useEffect(() => {
    if (entry.current) gobject.set(entry.current.handle, 'has-focus', true);
  }, [ended]);

  function edit(next: string) {
    back.current = 0;
    setText(next);
  }

  function send(command: string) {
    if (command.trim() === '') return;
    if (history.current.at(-1) !== command) history.current.push(command);
    back.current = 0;
    setText('');
    game.send(command);
  }

  // A command from the history: put the cursor at its end.
  useEffect(() => {
    if (entry.current && back.current > 0) gobject.call(entry.current.handle, 'object.emit', 'move-cursor', 'buffer-ends', 1, false);
  }, [text]);

  function recall(step: number) {
    const all = history.current;
    back.current = Math.min(all.length, Math.max(0, back.current + step));
    setText(all[all.length - back.current] ?? '');
  }

  function onKeyPress({ key, repeat }: KeyPress): boolean {
    if (key === 'Up') recall(1);
    else if (key === 'Down') recall(-1);
    else if (key === 'F6') {
      if (!repeat) setFull(!full);
    } else return false;
    return true;
  }

  return (
    <Window title="Zork I" fullscreen={full} onKeyPress={onKeyPress} borderWidth={8}>
      <Box vertical spacing={8}>
        <Box expand={false}>
          <Label name="strong" xalign={0} expand fill>
            {room}
          </Label>
          <Label expand={false}>{`Score: ${score}   Moves: ${moves}`}</Label>
        </Box>
        <ScrolledWindow ref={scroller} hscrollbarPolicy="never" vscrollbarPolicy="automatic" expand fill>
          <Box vertical spacing={12}>
            {turns.map((turn) => (
              <TurnView key={turn.id} turn={turn} width={full ? 750 : 620} />
            ))}
          </Box>
        </ScrolledWindow>
        {ended ? (
          <Button heightRequest={56} expand={false} onClick={game.restart}>
            The game has ended. Play again
          </Button>
        ) : (
          <Entry ref={entry} value={text} onChangeText={edit} onActivate={() => send(text)} expand={false} />
        )}
        <Box homogeneous spacing={6} expand={false}>
          {QUICK.map(([label, command]) => (
            <Button key={label} canFocus={false} heightRequest={46} sensitive={!ended} expand fill onClick={() => send(command)}>
              {label}
            </Button>
          ))}
        </Box>
      </Box>
      <Menu>
        <MenuItem onActivate={() => send('save')}>Save</MenuItem>
        <MenuItem onActivate={() => send('restore')}>Restore</MenuItem>
        <MenuItem onActivate={() => setFull(!full)}>Full screen</MenuItem>
      </Menu>
    </Window>
  );
}
