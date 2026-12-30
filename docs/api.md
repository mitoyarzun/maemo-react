# API notes

## Controlled values

`Entry` (`value`), `ToggleButton` and `CheckButton` (`active`), `ComboBox`
(`active`), `Scale` (`value`) and `List` (`selected`) are controlled when you
give the prop. The renderer puts the React value into GTK on each render, and
GTK then shows it again even if the user changed the widget. The renderer
does not run the handler for a change that it makes itself. The handler runs
only for a change by the user. The handler can keep the old state: the next
render puts the old value back in the widget.

## Images

```tsx
<Image src="https://example.com/cover.jpg" width={300} height={300} radius={4} onError={showError} />
```

`Image` shows a file from an `http` or `https` address (`src`), or from its
bytes (`data`, an `ArrayBuffer`). It uses the decoders of gdk-pixbuf, for
example JPEG and PNG. The image is scaled to fit in `width` x `height` and
keeps its proportions. The decoder scales during the load, so a large JPEG
does not use the memory of its full size. `radius` rounds the corners.

The widget has its size before the image arrives. A new `src` clears the old
image and stops its download. There is no cache. The decode runs on the main
loop, so ask the server for a file near the size on the screen.

## Keys and full screen

```tsx
const [full, setFull] = useState(false);
<Window
  fullscreen={full}
  onKeyPress={({ key, repeat }) => {
    if (key !== 'F6') return false;
    if (!repeat) setFull(!full);
    return true;
  }}
>
```

`onKeyPress` of a `Window` gets each key before the widget with the focus.
Return `true` to keep the key from that widget. On the N810, F6 is the full
screen key, and F7 and F8 are the zoom keys. Hildon uses F4 for the menu.

## One copy

A second start of an installed application shows the window of the copy that
already runs, also when it was minimized. A start with arguments, or of a file
that is not installed, always makes a new copy.

## Web globals

The prelude gives `fetch`, `Headers`, `Request`, `Response`, `URL`,
`URLSearchParams`, `TextEncoder`, `TextDecoder`, `AbortController`,
`WebSocket` (`ws` and `wss`; `binaryType` is `'arraybuffer'` only) and
`localStorage` (a JSON file in `/home/user/.maemo-react/<app-id>/`, mode
0600, written during idle time), and the timers, `console` and event classes that
go with them. `packages/types/globals.d.ts` lists the exact
shape. TLS always checks the certificate against the n810-modern CA store.

## A secure connection to a computer at home

A computer in the home network cannot have a certificate that the tablet
trusts. `request` from `maemo:http` can use a shared secret in its place:

```ts
request({ url: 'https://192.168.1.20:8001/', psk: secret }, onEvent);
```

This is TLS 1.2 with ECDHE-PSK-CHACHA20-POLY1305 and the identity
`maemo-react`. A server that does not know the secret cannot finish the
handshake. Make the secret random, and long enough: 8 to 256 bytes.

## Styles

An application has the theme of the tablet. To change it, call `addStyle` from
`maemo:app` before the first `render`, with a text in the gtkrc format of
GTK 2:

```ts
addStyle(`
  style "night" { engine "" { } bg[NORMAL] = "#141b29" fg[NORMAL] = "#f3e9d2" }
  class "GtkWidget" style "night"
`);
```

`engine "" { }` turns off the image engine of the Maemo themes: without it,
their images cover your colors. The `name` of a component is its widget name
in the rules.

## Open a web page

`openUrl(url)` from `maemo:app` shows an `http` or `https` page in the browser
of the tablet (`xdg-open` in the desktop host).
