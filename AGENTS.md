# Instructions for agents: maemo-react

React 19 for the Nokia N800 and N810 (Maemo 4.1, Diablo). React runs in QuickJS
in a C host and draws native GTK 2 widgets. You can make, run and see an
application on a normal computer, without a tablet.

## Rules

- No browser and no Node on the tablet: no DOM, no CSS, no Node modules.
  `docs/api.md` and `packages/types` list what exists.
- The screen is 800x480. The tablet has a 400 MHz CPU and 128 MB of RAM. The
  preview on a computer says nothing about speed.
- Install on a tablet only when your user asks, and never change its kernel.
- Never put passwords or tokens in git, logs or screenshots.

## Start

You need Node.js 22, and Docker for the preview.

```sh
npm ci                  # not npm install: it can drop native bindings
npm run build:prelude
npm run build:cli
npm test && npm run typecheck
```

## Make an application and see it

```sh
npx maemo-react create ../my-app --id my-app --name "My App"
(cd ../my-app && npm install && npm run typecheck && npm run build)
devhost/preview.sh ../my-app /tmp/my-app.png
```

`preview.sh` runs the application on a virtual 800x480 screen and saves a
screenshot. Look at the picture after each change. The first run builds a
Docker image, which takes some minutes. Arguments after the picture go to the
application. If the application stops, the script prints its error.

- Without Docker, on Ubuntu 24.04: install `build-essential
  pkg-config libgtk2.0-dev libssl-dev xvfb python3`, and curl 8.22 as in
  `devhost/Dockerfile`. The script then uses them.
- The application has absolute paths to this checkout. Do not move it.
- Start from `src/App.tsx`. Examples: `examples/hello` (fetch),
  `examples/gallery` (all components), `examples/hn` (lists, an API, saved data). Components: `packages/widgets/src/index.tsx`.

## Install on a tablet

The tablet needs the runtime and an SSH server. Both come from the Application
manager. To set up SSH, follow
[n810-modern](https://github.com/mitoyarzun/n810-modern/blob/main/AGENTS.md#install-on-a-tablet).
R&D mode must be on, because the install runs as root; your user turns it on.

```sh
npm run deploy -- --host <tablet address> --port 22   # in the application folder
```

The port is 2222 if the tablet also has Diablo's own SSH server. `npm run
package` makes only the `.deb`, in `dist/`. The application appears in the
Extras menu.

## Change the runtime

| Folder | Contents |
| --- | --- |
| `runtime/src` | the C host: GTK, network, storage |
| `prelude/src` | web globals: fetch, WebSocket, URL |
| `packages/core` | the React renderer |
| `packages/widgets`, `packages/types` | components and types |
| `packages/cli` | create, build, package, deploy |

Desktop build and tests need only the image that `preview.sh` made:

```sh
npm run build:test-bundles   # without it, the React tests are left out silently
docker run --rm --init -v "$PWD:/repo" -w /repo maemo-react-dev \
  bash -c 'runtime/build.sh desktop && runtime/test/run.sh desktop'
```

The build for the tablet also needs n810-modern. Use it only for a change in
`runtime/` that must go to a tablet: [docs/development.md](docs/development.md).
