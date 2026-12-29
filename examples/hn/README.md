# HN Reader

Read [Hacker News](https://news.ycombinator.com) on the N810: the top, new, ask,
show and job stories, with all their comments. The lists and the comments that
you opened stay on the tablet, so they are also there without a network.

| Key | In the list | In a story |
| --- | --- | --- |
| Up, Down | choose a story | scroll |
| Center or Return | open it | scroll one screen |
| Left, Right | Right opens it | the page before, the next page |
| Escape or Backspace | | back to the list |

The full screen key works. A tap on the name above a comment hides the comment
and its answers.

- `src/api.ts` uses two public APIs, without a key. The
  [official one](https://github.com/HackerNews/API) has the order, but needs one
  request for each story and comment. [Algolia's](https://hn.algolia.com/api) has
  a story with all its comments in one request. So a list or a story takes two
  requests, and only the first level of comments has the order of the website.
- `src/store.ts` and `src/saved.ts` are the state, and what `localStorage` keeps:
  the first page of each list, and the newest comments up to 600,000 characters.
- `src/Stories.tsx` is one `GtkTreeView` for each tab. `src/Story.tsx` draws 15
  comments at a time, because each comment is some widgets.
- `tools/save-stories.mjs` fills the `localStorage` file from a computer, for a
  tablet or an emulator without a network.

It only reads: no sign-in, votes or answers. This project is not affiliated with
Y Combinator or Algolia.

## On a real N810

Measured on 2026-12-29 with version 0.1.0 before its release, over Wi-Fi and with
simulated keys. The largest story had 689 comments.

| | |
|---|---|
| Start with saved stories, until they show | 2.7 s |
| A new list from the network | 4.8 to 5.1 s |
| A story with about 50 comments, first time | 3.4 and 4.5 s |
| The largest story, first time | 26 s |
| The largest story, saved | 0.25 to 0.34 s |
| The next page of comments, all 15 drawn | 1.2 s |
| Peak memory | 12 to 17 MB |

After these measurements, the comments of a page appear in steps, and runtime
0.11.2 decodes text faster. The new times are not measured on a tablet yet.
