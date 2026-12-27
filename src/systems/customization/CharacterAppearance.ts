import type { CosmeticRarity } from './CharacterConfig';

export interface CharacterAppearance {
  readonly jacket: number;
  readonly pants: number;
  readonly shoes: number;
  readonly accent: number;
  readonly skin: number;
  readonly emissive?: number;
  readonly metalness: number;
  readonly roughness: number;
}

export interface CharacterSkinDefinition {
  readonly id: string;
  readonly name: string;
  readonly category: 'Default' | 'Adventure' | 'Futuristic' | 'Special';
  readonly description: string;
  readonly rarity: CosmeticRarity;
  readonly price: number;
  readonly unlockRequirement: string;
  readonly appearance: CharacterAppearance;
  readonly icon: string;
}
