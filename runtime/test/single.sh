#!/usr/bin/env bash
# One copy of an application: a second start ends with code 0 and the first
# one goes on. HOST_RUN comes from test/run.sh.
set -uo pipefail
D=$(mktemp -d /tmp/mr-single.XXXXXX)
export MR_APP_ID=single-sh
PIDS=()
trap 'kill "${PIDS[@]}" 2>/dev/null; rm -rf "$D"' EXIT
fail() { echo "$1"; cat "$D"/*; exit 1; }
start() { $HOST_RUN test/single/app.js "${@:2}" > "$D/$1" 2>&1 & PIDS+=($!); }
mapped() { for _ in $(seq 100); do grep -q mapped "$D/$1" && return 0; sleep 0.1; done; fail "$1 shows no window"; }

# Two starts at the same moment: one stays.
start a; start b
wait -n "${PIDS[@]}"; rc=$?
[ $rc -eq 0 ] || fail "the second copy ended with $rc"
[ "$(cat "$D/a" "$D/b" | grep -c 'runs already')" = 1 ] || fail "expected one message"
sleep 1
n=0; for p in "${PIDS[@]}"; do kill -0 "$p" 2>/dev/null && { n=$((n+1)); LIVE=$p; }; done
[ $n -eq 1 ] || fail "$n copies run, not 1"

# A start with an argument, and another application, are not second copies.
start c --demo; mapped c
MR_APP_ID=single-other start d; mapped d

# After the end of the first copy, also by a kill, a start works again.
kill -9 "$LIVE"; wait "$LIVE" 2>/dev/null
start e; mapped e
exit 0
