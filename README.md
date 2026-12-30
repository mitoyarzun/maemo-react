# maemo-react

Write React applications for the Nokia N800 and N810 with Maemo 4.1 (Diablo).
React runs in QuickJS and draws native GTK 2 and Hildon widgets. There is no
browser required.

![The component gallery: a label, buttons, a text field, a drop-down list, a slider, an image and lists](docs/gallery.png)

The [gallery example](examples/gallery), drawn by Maemo's own GTK and window
manager on a computer.

## Components

Import them from `@maemo-react/widgets`:

| Component | What it is |
| --- | --- |
| `Window` | A top-level window, with one child and a `Menu` |
| `Box` | A row or, with `vertical`, a column of children |
| `ScrolledWindow` | Scroll bars around one child; `dragScroll` also scrolls it by dragging the content |
| `Label` | Text |
| `Image` | An image from a web address or from bytes |
| `Button` | A push button with text or a widget inside |
| `ToggleButton` | A button that stays pressed |
| `CheckButton` | A check box with a label |
| `Entry` | A one-line text field |
| `ComboBox` | A drop-down list of texts |
| `Scale` | A slider, horizontal or `vertical` |
| `List` | Rows with columns of text, check boxes or images, and a selection |
| `Menu`, `MenuItem`, `MenuSeparator` | The menu in the title of the window |

`banner(text)` from `@maemo-react/core` shows a short message. Each component
is a thin layer over an element such as `<gtk-button>`, which you can also use
directly. The props are in [the source](packages/widgets/src/index.tsx) and in
[the types](packages/types/generated/intrinsics.d.ts).

## Install on the tablet

In the Application manager, add the web address **http://maemo.72.cl**
([steps](https://github.com/mitoyarzun/n810-modern#install)). An application
made with maemo-react, such as [Tocata](https://github.com/mitoyarzun/tocata), a
music remote, then brings the runtime with it.

To install only the runtime, as root in a terminal:

```sh
echo 'deb http://maemo.72.cl diablo user' > /etc/apt/sources.list.d/maemo-72-cl.list
apt-get update
apt-get install maemo-react-runtime
```

The address is plain HTTP, and the packages have no signature.

With an AI agent, point it at this repository: [AGENTS.md](AGENTS.md) has the
steps to make an application and see it without a tablet.

## Make an application

You need Node.js 22 and a checkout of this repository. The packages are not on
npm.

```sh
npm ci
npm run build:cli
npx maemo-react create ../my-app --id my-app --name "My App"
cd ../my-app && npm install
npm run deploy -- --host <tablet address>
```

- Keep the checkout in its place. The new application has absolute paths to it.
- The tablet needs the runtime, R&D mode, and an SSH server, for example
  `n810-modern-ssh` from [n810-modern](https://github.com/mitoyarzun/n810-modern).
  `deploy` uses port 2222. If the server is on port 22, add `--port 22`.
- The application appears in the Extras menu.

Examples: [hello](examples/hello) (fetch over HTTPS),
[gallery](examples/gallery) (every component),
[widgets](examples/widgets) (a list with a detail panel), [bench](examples/bench) (the
frame benchmark) and [bench-image](examples/bench-image) (the image benchmark).
Live data, long lists and nested comments: [hn](examples/hn), a Hacker News reader.
Games: [zork1](examples/zork1) (the text adventure from 1980) and
[2048](examples/2048).
[ha-remote](examples/ha-remote) is a remote for Home Assistant, with a demo mode.

## More

- [API notes](docs/api.md): controlled values, images, keys and full
  screen, styles, `fetch`, `WebSocket`, `localStorage`.
- [Development](docs/development.md): build the runtime and run the tests.
- [Benchmarks](docs/benchmarks.md) from a real N810.
- [Design](docs/specs/2026-10-06-maemo-react-design.md).

MIT licensed.
