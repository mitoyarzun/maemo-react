# maemo-react

Write React applications for the Nokia N800 and N810 with Maemo 4.1 (Diablo).
React runs in QuickJS and draws native GTK 2 and Hildon widgets. There is no
browser.

![The hello example in the emulator](docs/hello-emulator.png)

## Install on the tablet

The package repository is **http://maemo.72.cl**. It has the runtime, Tocata (a
music remote made with maemo-react), and SSH, NetSurf, TLS and the kernel from
[n810-modern](https://github.com/mitoyarzun/n810-modern). The Application
manager lists Tocata, SSH and NetSurf. `n810-modern-tls-dev` comes only from
the [GitHub release](https://github.com/mitoyarzun/n810-modern/releases/tag/v1.2).

To install Tocata and all that it needs, open this address in the browser of
the tablet: `http://maemo.72.cl/tocata.install`

To install only the runtime, as root on the tablet:

```sh
echo 'deb http://maemo.72.cl diablo user' > /etc/apt/sources.list.d/maemo-72-cl.list
apt-get update
apt-get install maemo-react-runtime
```

The repository uses plain HTTP and has no signature, because a stock tablet
cannot use modern HTTPS. Thus the tablet cannot prove who made a package.

## Make an application

You need Node.js 22 and a checkout of this repository. The packages are not on
npm.

```sh
npm install
npm run build:cli
npx maemo-react create ../my-app --id my-app --name "My App"
cd ../my-app && npm install
npm run deploy -- --host <tablet address>
```

- Keep the checkout in its place. The new application has absolute paths to it.
- The tablet needs the runtime, R&D mode, and an SSH server on port 2222, for
  example `n810-modern-ssh` from [n810-modern](https://github.com/mitoyarzun/n810-modern).
- The application appears in the Extras menu.

Examples: [hello](examples/hello) (fetch over HTTPS),
[widgets](examples/widgets) (the components) and [bench](examples/bench) (the
frame benchmark).

## More

- [API notes](docs/api.md): controlled values, `fetch`, `WebSocket`, `localStorage`.
- [Development](docs/development.md): build the runtime and run the tests.
- [Benchmarks](docs/benchmarks.md) from a real N810.
- [Design](docs/specs/2026-10-06-maemo-react-design.md).

MIT licensed.
