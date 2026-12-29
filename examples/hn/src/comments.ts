import type { Comment } from './types.js';

/** Comments on one screen. Each is some widgets, and the tablet has a slow CPU. */
export const PAGE = 15;

export interface Row {
  comment: Comment;
  /** The answers that are hidden, or null when the comment is open. */
  hidden: number | null;
}

/** The comments to show: without the answers of a closed comment. */
export function visibleRows(comments: readonly Comment[], closed: ReadonlySet<number>): Row[] {
  const rows: Row[] = [];
  for (let i = 0; i < comments.length; i++) {
    const comment = comments[i]!;
    if (!closed.has(comment.id)) {
      rows.push({ comment, hidden: null });
      continue;
    }
    const first = i;
    while (i + 1 < comments.length && comments[i + 1]!.depth > comment.depth) i++;
    rows.push({ comment, hidden: i - first });
  }
  return rows;
}
