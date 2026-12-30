# Develop maemo-react

## Prerequisites

- A checkout of [n810-modern](https://github.com/mitoyarzun/n810-modern) next
  to this repository (`../n810-modern`), or the variable `N810_MODERN` set to
  its path. maemo-react uses its toolchain scripts (`tools/env.sh`,
  `tools/mk-sysroot.sh`) and its build of curl and OpenSSL.
- Docker, and the `n810-build` volume from n810-modern's
  `tools/build-in-docker.sh`, with the emulator from its
  `tools/mk-diablo-emulator.sh` and `STOCK=1 tools/emulator-gui-build.sh`.
- Node.js 22 or later on the development computer.

To see an application on a computer you need only Docker and Node.js:
`devhost/preview.sh <application folder> <out.png>`.

## Build and test

Add the GTK and Hildon packages to the Diablo sysroot once, then check the
environment:

```sh
devhost/run.sh 'cd /work && MANIFEST=/repo/devhost/sysroot-gtk.manifest /n810/tools/mk-sysroot.sh /work/sysroot-diablo | tail -6'
devhost/run.sh devhost/check-env.sh        # the environment is ready
npm ci                                      # not npm install: npm bug #4828 drops native bindings from the lock
npm run build:prelude
npm run build:test-bundles                  # without it, run.sh leaves out the React tests silently
devhost/run.sh 'runtime/build.sh desktop && runtime/build.sh diablo'
npm test                                    # JavaScript tests (Node)
devhost/run.sh 'runtime/test/run.sh desktop && runtime/test/run.sh diablo'
```

`devhost/run.sh` runs a command in the dev container. `diablo` builds for the
tablet and runs the tests under qemu-user with the Diablo libraries.
The image holds its own curl 8.22.0 with WebSocket support. After a change of
`devhost/Dockerfile`, build the image again with `docker build -t maemo-react-dev devhost`.
