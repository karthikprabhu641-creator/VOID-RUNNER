export type AudioEvent =
  | { readonly type: 'jump' }
  | { readonly type: 'slide' }
  | { readonly type: 'lane' }
  | { readonly type: 'footstep'; readonly worldId: string }
  | { readonly type: 'landing'; readonly worldId: string }
  | { readonly type: 'collision' }
  | { readonly type: 'obstacle-pass'; readonly obstacleType: string }
  | { readonly type: 'ui-click' }
  | { readonly type: 'achievement' }
  | { readonly type: 'level' }
  | { readonly type: 'reward' }
  | { readonly type: 'pause' }
  | { readonly type: 'resume' }
  | { readonly type: 'world'; readonly worldId: string };
