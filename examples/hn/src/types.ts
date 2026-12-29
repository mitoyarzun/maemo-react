export type Tab = 'top' | 'new' | 'ask' | 'show' | 'job';

export interface Story {
  id: number;
  title: string;
  /** Null for a story that is only text, such as Ask HN. */
  url: string | null;
  by: string;
  points: number;
  comments: number;
  /** Seconds since 1970. */
  time: number;
}

export interface Comment {
  id: number;
  by: string;
  time: number;
  /** The HTML that Hacker News gives. */
  html: string;
  /** 0 for an answer to the story. */
  depth: number;
}

export interface Thread {
  story: Story;
  /** The text of an Ask HN story, as HTML. */
  html: string;
  /** In the order of the screen: each comment comes before its answers. */
  comments: Comment[];
}
