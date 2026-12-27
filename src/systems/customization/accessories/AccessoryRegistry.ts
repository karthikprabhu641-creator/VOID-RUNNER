import type { AccessoryCategory, AccessorySlot } from './AccessoryConfig';
import type { CosmeticRarity } from '../CharacterConfig';

export interface AccessoryDefinition {
  readonly id: string;
  readonly name: string;
  readonly category: AccessoryCategory;
  readonly slot: AccessorySlot;
  readonly rarity: CosmeticRarity;
  readonly price: number;
  readonly color: number;
  readonly accent: number;
  readonly icon: string;
}

export const ACCESSORY_REGISTRY: readonly AccessoryDefinition[] = [
  { id:'sport_cap', name:'Sport Cap', category:'Headwear', slot:'head', rarity:'Common', price:180, color:0x2563eb, accent:0xffffff, icon:'CAP' },
  { id:'tactical_helmet', name:'Tactical Helmet', category:'Headwear', slot:'head', rarity:'Rare', price:900, color:0x334155, accent:0xf97316, icon:'HLM' },
  { id:'sun_glasses', name:'Sunglasses', category:'Glasses', slot:'glasses', rarity:'Common', price:220, color:0x0f172a, accent:0x94a3b8, icon:'SUN' },
  { id:'neon_glasses', name:'Neon Glasses', category:'Glasses', slot:'glasses', rarity:'Epic', price:1300, color:0x111827, accent:0x22d3ee, icon:'NEON' },
  { id:'small_backpack', name:'Small Backpack', category:'Back', slot:'back', rarity:'Common', price:350, color:0x475569, accent:0x38bdf8, icon:'PACK' },
  { id:'future_backpack', name:'Futuristic Backpack', category:'Back', slot:'back', rarity:'Legendary', price:2800, color:0x312e81, accent:0xf472b6, icon:'FUT' },
  { id:'cyan_trim', name:'Cyan Clothing Trim', category:'Clothing', slot:'clothing', rarity:'Uncommon', price:480, color:0x0f172a, accent:0x22d3ee, icon:'TRM' },
  { id:'gold_trim', name:'Gold Clothing Trim', category:'Clothing', slot:'clothing', rarity:'Legendary', price:3000, color:0x78350f, accent:0xfacc15, icon:'GLD' },
  { id:'red_gloves', name:'Red Running Gloves', category:'Gloves', slot:'gloves', rarity:'Uncommon', price:420, color:0xb91c1c, accent:0xfca5a5, icon:'GLV' },
  { id:'tech_gloves', name:'Tech Gloves', category:'Gloves', slot:'gloves', rarity:'Epic', price:1500, color:0x1e293b, accent:0x34d399, icon:'TEC' },
  { id:'track_shoes', name:'Track Running Shoes', category:'Footwear', slot:'feet', rarity:'Rare', price:800, color:0xf8fafc, accent:0xef4444, icon:'SHO' },
  { id:'void_shoes', name:'Void Running Shoes', category:'Footwear', slot:'feet', rarity:'Legendary', price:2600, color:0x111827, accent:0xa78bfa, icon:'VOID' },
];
