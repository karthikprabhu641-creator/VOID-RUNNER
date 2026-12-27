export interface ShopItem {
  readonly id: string;
  readonly kind: 'skin' | 'accessory';
  readonly name: string;
  readonly description: string;
  readonly category: string;
  readonly rarity: string;
  readonly price: number;
  readonly icon: string;
}
