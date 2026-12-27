export interface LevelProgress {
  readonly level: number;
  readonly currentXP: number;
  readonly xpRequired: number;
  readonly totalXP: number;
  readonly progressRatio: number;
}
