// Every component of @maemo-react/widgets in one window, each under its name.
import { useState, type ReactNode } from 'react';
import { quit } from 'maemo:app';
import { banner } from '@maemo-react/core';
import {
  Box, Button, CheckButton, ComboBox, Entry, Image, Label, List, Menu, MenuItem, MenuSeparator, Scale, ScrolledWindow, ToggleButton, Window,
  type ListColumn,
} from '@maemo-react/widgets';
import { picture } from './picture.js';

const COLUMNS: ListColumn[] = [{ field: 'name', expand: true }, { field: 'on', kind: 'toggle' }];
const ROOMS = ['Kitchen', 'Living room', 'Bedroom', 'Workshop', 'Garden', 'Garage'];
const SIZES = ['Small', 'Medium', 'Large'];
const TEXT = ['One child, with', 'scroll bars when it', 'does not fit.', '', 'This text has more', 'lines than fit here.'].join('\n');

function Item({ name, expand, children }: { name: string; expand?: boolean; children: ReactNode }) {
  return (
    <Box vertical spacing={2} expand={expand}>
      <Label name="caption" xalign={0}>{name}</Label>
      <Box expand={expand}>{children}</Box>
    </Box>
  );
}

export function App() {
  const [taps, setTaps] = useState(0);
  const [pressed, setPressed] = useState(true);
  const [checked, setChecked] = useState(true);
  const [text, setText] = useState('Hello, N810');
  const [size, setSize] = useState(1);
  const [volume, setVolume] = useState(60);
  const [room, setRoom] = useState<string | null>('Living room');
  const [on, setOn] = useState<ReadonlySet<string>>(new Set(['Kitchen', 'Living room']));

  const setLight = (key: string, light: boolean) => {
    const next = new Set(on);
    if (light) next.add(key);
    else next.delete(key);
    setOn(next);
  };

  return (
    <Window title="Component gallery">
      <Menu>
        <MenuItem onActivate={() => banner('A banner')}>Show a banner</MenuItem>
        <MenuItem onActivate={() => setTaps(0)}>Set the taps to 0</MenuItem>
        <MenuSeparator />
        <MenuItem onActivate={() => quit(0)}>Quit</MenuItem>
      </Menu>
      <Box spacing={18}>
        <Box vertical spacing={12} widthRequest={206}>
          <Item name="Label"><Label>{'Volume ' + volume + ' %'}</Label></Item>
          <Item name="Button"><Button expand heightRequest={40} onClick={() => setTaps(taps + 1)}>{'Taps: ' + taps}</Button></Item>
          <Item name="ToggleButton"><ToggleButton expand heightRequest={40} active={pressed} onToggle={setPressed}>Favorite</ToggleButton></Item>
          <Item name="CheckButton"><CheckButton expand active={checked} onToggle={setChecked}>Notify me</CheckButton></Item>
          <Item name="Entry"><Entry expand widthRequest={100} value={text} onChangeText={setText} /></Item>
        </Box>
        <Box vertical spacing={12} widthRequest={206}>
          <Item name="ComboBox"><ComboBox expand items={SIZES} active={size} onChangeActive={setSize} /></Item>
          <Item name="Scale"><Scale expand value={volume} onChangeValue={setVolume} /></Item>
          <Item name="Image"><Image expand data={picture} width={200} height={120} radius={8} /></Item>
          <Item name="Box">
            <Box expand spacing={6}>
              <Button expand heightRequest={40}>1</Button>
              <Button expand heightRequest={40}>2</Button>
              <Button expand heightRequest={40}>3</Button>
            </Box>
          </Item>
        </Box>
        <Box vertical spacing={10} expand>
          <Item name="List" expand>
            <List
              expand
              data={ROOMS.map((name) => ({ key: name, name, on: on.has(name) }))}
              columns={COLUMNS}
              selected={room}
              onSelect={setRoom}
              onToggle={(key, _field, value) => setLight(key, value)}
            />
          </Item>
          <Item name="ScrolledWindow">
            <ScrolledWindow expand heightRequest={104} hscrollbarPolicy="never">
              <Label xalign={0}>{TEXT}</Label>
            </ScrolledWindow>
          </Item>
        </Box>
      </Box>
    </Window>
  );
}
