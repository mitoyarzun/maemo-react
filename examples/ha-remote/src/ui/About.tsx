import { Box, Label } from '@maemo-react/widgets';
import type { State, Store } from '../ha/store.js';
import { Key } from './Key.js';

export function About({ state, store }: { state: State; store: Store }) {
  const { app, runtime } = state.versions;
  return (
    <Box vertical spacing={16} borderWidth={16}>
      <Label useMarkup xalign={0} expand={false}>{'<big><b>HA Remote</b></big>'}</Label>
      <Label wrap xalign={0} widthRequest={650} expand={false}>
        {`Version ${app}, with maemo-react ${runtime}. ${state.haVersion ? `Home Assistant ${state.haVersion}.` : ''}\n\nSign out deletes the token from this tablet only. To stop the token, delete it in Home Assistant: your profile, Security.\n\nNot affiliated with Home Assistant or Nokia.`}
      </Label>
      <Box expand={false}>
        <Key width={160} onClick={store.showMain}>Back</Key>
      </Box>
      <Box vertical expand fill />
    </Box>
  );
}
