# HA Remote

A [Home Assistant](https://www.home-assistant.io) remote for the N810: lights,
switches, fans, climate devices and covers, with one page for each area.

- A tap on a tile switches it. The part on the right of a light opens its
  brightness. Covers and climate devices show their controls first, so a tap
  never opens a garage door by accident.
- The star puts a tile on the Favorites page.
- Changes from elsewhere show at once. Without a connection, the tiles are gray
  and show the last known state.

## Try it without Home Assistant

The button Demo house on the first screen opens an invented house that needs no
network. On a computer, `--demo` starts there:

```sh
npm run build
../../devhost/preview.sh . /tmp/ha-remote.png --demo
```

`--page=Kitchen` and `--select=light.counter` select what the picture shows.

## Connect it

1. In Home Assistant, open your profile, Security, and make a long-lived access
   token.
2. On a computer in the same Wi-Fi as the tablet, in this folder:

   ```sh
   node tools/sign-in.mjs
   ```

3. Give it the address and the token. It checks them and shows a code of 22
   letters. Type the code on the tablet.

The code works once. The tablet gets the token over TLS and keeps it in a file
that only its user can read. After that, the connection has the encryption of
your address: none with `http://`, TLS with `https://`.

## Code

- `src/ha`: the connection, the model and the store, without React or GTK.
- `src/ui`: the screens. `src/demo.ts`: the invented house.
- `tools/make-icons.py`: the icons, own drawings.
- [Design](../../docs/specs/2026-10-06-ha-remote-design.md). The screens differ
  from it: tiles in place of lists.

Not affiliated with Home Assistant or Nokia.
