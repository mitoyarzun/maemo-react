type Hook<T = unknown> = Generator<unknown, T, string>;

export default class JSZM {
  constructor(story: ArrayLike<number>);
  print: (text: string, scripting: boolean) => Hook;
  read: (maxLength: number) => Hook<string>;
  save: (data: Uint8Array) => Hook<boolean>;
  restore: () => Hook<Uint8Array | null>;
  /** score and moves: the globals 17 and 18 of the story. */
  updateStatusLine: ((room: string, moves: number, score: number) => Hook) | null;
  /** False when the story file is damaged. */
  verify(): boolean;
  run(): Hook<void>;
}
