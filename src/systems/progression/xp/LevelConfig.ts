export const LEVEL_BASE_XP = 100;
export const LEVEL_GROWTH = 1.18;

export function xpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.max(100, Math.round(LEVEL_BASE_XP * Math.pow(safeLevel, LEVEL_GROWTH)));
}
