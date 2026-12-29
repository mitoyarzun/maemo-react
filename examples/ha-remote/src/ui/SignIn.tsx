import { useState } from 'react';
import { Box, Entry, Image, Label } from '@maemo-react/widgets';
import { APP_ICON } from '../assets/icons.js';
import type { SignInState, Store } from '../ha/store.js';
import { Key } from './Key.js';

const WIDTH = 650;
const NOTICE = 'Not affiliated with Home Assistant or Nokia.';

export function SignIn({ signin, store, onDemo }: { signin: SignInState; store: Store; onDemo: () => void }) {
  const [byHand, setByHand] = useState(false);
  const [code, setCode] = useState('');
  const [server, setServer] = useState(signin.server);
  const [token, setToken] = useState('');
  const { busy, error } = signin;
  const ready = !busy && (byHand ? server.trim() !== '' && token.trim() !== '' : code.trim() !== '');
  const connect = () => {
    if (ready) void (byHand ? store.signIn(server, token) : store.signInWithCode(code));
  };
  const plain = byHand && !/^\s*https:/i.test(server) && server.trim() !== '';
  return (
    <Box vertical spacing={12} borderWidth={16}>
      <Box spacing={20} expand={false}>
        <Image data={APP_ICON()} width={96} height={96} expand={false} />
        <Box vertical spacing={8} expand fill>
          <Label useMarkup xalign={0}>{'<big><b>HA Remote for the N810</b></big>'}</Label>
          <Label wrap xalign={0} widthRequest={530}>
            {byHand
              ? 'Type the address of Home Assistant and a long-lived access token. You make the token in Home Assistant: your profile, Security.'
              : 'On your computer, in a copy of maemo-react, run:\n    node examples/ha-remote/tools/sign-in.mjs\nThen type the code that it shows:'}
          </Label>
        </Box>
      </Box>
      {byHand ? (
        <Box key="hand" vertical spacing={6} expand={false}>
          <Entry heightRequest={50} value={server} onChangeText={setServer} />
          <Entry heightRequest={50} visibility={false} value={token} onChangeText={setToken} onActivate={connect} />
        </Box>
      ) : (
        <Entry key="code" expand={false} heightRequest={50} value={code} onChangeText={setCode} onActivate={connect} />
      )}
      <Box spacing={6} expand={false}>
        <Key disabled={!ready} onClick={connect}>Connect</Key>
        <Key disabled={busy} onClick={onDemo}>Demo house</Key>
        <Key disabled={busy} onClick={() => setByHand(!byHand)}>{byHand ? 'Use a code' : 'Type the token'}</Key>
      </Box>
      <Label wrap xalign={0} widthRequest={WIDTH} expand={false}>
        {busy ? 'Connecting...' : (error ?? (plain ? 'With http, the token goes over your network without encryption.' : ' '))}
      </Label>
      <Box vertical expand fill />
      <Label xalign={0} expand={false}>{NOTICE}</Label>
    </Box>
  );
}
