import { useState, useSyncExternalStore } from 'react';
import { quit } from 'maemo:app';
import { Menu, MenuItem, MenuSeparator, Window } from '@maemo-react/widgets';
import type { Store } from './ha/store.js';
import { About } from './ui/About.js';
import { Home } from './ui/Home.js';
import { SignIn } from './ui/SignIn.js';

/** The full screen button on the top edge of the N810. */
const FULL_SCREEN_KEY = 'F6';

export function App({ store, title, demo, onDemo, onLeaveDemo }: { store: Store; title: string; demo: boolean; onDemo: () => void; onLeaveDemo: () => void }) {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const [full, setFull] = useState(false);
  const signedIn = state.screen !== 'signin';

  return (
    <Window
      title={title}
      fullscreen={full}
      onTopmostChange={store.setTopmost}
      onKeyPress={({ key, repeat }) => {
        if (key !== FULL_SCREEN_KEY) return false;
        if (!repeat) setFull((on) => !on);
        return true;
      }}
    >
      <Menu>
        <MenuItem sensitive={signedIn} onActivate={store.reconnect}>Reconnect</MenuItem>
        <MenuItem onActivate={() => setFull(!full)}>{full ? 'Leave full screen' : 'Full screen'}</MenuItem>
        <MenuItem sensitive={signedIn} onActivate={store.showAbout}>About</MenuItem>
        <MenuItem sensitive={signedIn} onActivate={demo ? onLeaveDemo : store.signOut}>{demo ? 'Leave the demo' : 'Sign out'}</MenuItem>
        <MenuSeparator />
        <MenuItem onActivate={() => quit(0)}>Quit</MenuItem>
      </Menu>
      {state.screen === 'signin' ? (
        <SignIn signin={state.signin} store={store} onDemo={onDemo} />
      ) : state.screen === 'about' ? (
        <About state={state} store={store} />
      ) : (
        <Home state={state} store={store} />
      )}
    </Window>
  );
}
