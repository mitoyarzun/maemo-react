# API notes

## Controlled values

`Entry` (`value`), `ToggleButton` and `CheckButton` (`active`), `ComboBox`
(`active`), `Scale` (`value`) and `List` (`selected`) are controlled when you
give the prop. The renderer puts the React value into GTK on each render, and
GTK then shows it again even if the user changed the widget. The renderer
does not run the handler for a change that it makes itself. The handler runs
only for a change by the user. The handler can keep the old state: the next
render puts the old value back in the widget.

## Web globals

The prelude gives `fetch`, `Headers`, `Request`, `Response`, `URL`,
`URLSearchParams`, `TextEncoder`, `TextDecoder`, `AbortController`,
`WebSocket` (`ws` and `wss`; `binaryType` is `'arraybuffer'` only) and
`localStorage` (a JSON file in `/home/user/.maemo-react/<app-id>/`, mode
0600, written during idle time). `packages/types/globals.d.ts` lists the exact
shape. TLS always checks the certificate against the n810-modern CA store.
