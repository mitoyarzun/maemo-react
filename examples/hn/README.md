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

The full screen key works. Drag the list or the comments to scroll. A tap on the
name above a comment hides the comment and its answers.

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

Measured on 2026-12-30 with version 0.1.0 and runtime 0.11.2, over Wi-Fi and with
simulated keys, in two or three runs. The tablet ran a test kernel, not Nokia's:

| | |
|---|---|
| A new list from the network | 3.5 to 4.6 s |
| A story with 50 comments, first time | 2.7 and 3.2 s |
| A story with 797 comments, first time | 4.3 and 4.6 s |
| The same story, saved | 0.4 to 0.5 s |
| Peak memory | 14 to 17 MB |

The first time also depends on Algolia: its server sometimes needs 10 to 20 s for a
story with many comments. Version 0.1.1 shows the first
comments of a page before the others; in a new story that made no clear difference:
573 ms to the first drawing (median of 12 pages), 607 ms before.

With version 0.1.2 and runtime 0.12.0, one step of a simulated drag takes 68 to
112 ms (medians for steps of 20 to 120 pixels), so 9 to 15 steps per second.
