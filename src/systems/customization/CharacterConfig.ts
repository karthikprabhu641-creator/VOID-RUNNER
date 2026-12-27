export type CosmeticRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';
export type CharacterCategory = 'Default' | 'Adventure' | 'Futuristic' | 'Special';

export const RARITY_COLORS: Record<CosmeticRarity, string> = {
  Common: '#94a3b8',
  Uncommon: '#34d399',
  Rare: '#38bdf8',
  Epic: '#a78bfa',
  Legendary: '#f59e0b',
};
