export type ProgressionEvent =
  | { readonly type: 'xp'; readonly xp: number; readonly source: string }
  | { readonly type: 'coins'; readonly coins: number; readonly source: string }
  | { readonly type: 'level'; readonly level: number }
  | { readonly type: 'achievement'; readonly achievementId: string; readonly name: string }
  | { readonly type: 'daily'; readonly challengeId: string };

export type ProgressionEventListener = (event: ProgressionEvent) => void;
