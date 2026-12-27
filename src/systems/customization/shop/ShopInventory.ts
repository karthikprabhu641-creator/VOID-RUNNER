import type { CustomizationManager } from '../CustomizationManager';
import type { ShopItem } from './ShopItem';

export class ShopInventory {
  public getItems(manager: CustomizationManager): readonly ShopItem[] {
    const skins = manager.getSkins().map((skin) => ({
      id: skin.id,
      kind: 'skin' as const,
      name: skin.name,
      description: skin.description,
      category: skin.category,
      rarity: skin.rarity,
      price: skin.price,
      icon: skin.icon,
    }));
    const accessories = manager.accessories.getDefinitions().map((item) => ({
      id: item.id,
      kind: 'accessory' as const,
      name: item.name,
      description: `${item.category} cosmetic`,
      category: item.category,
      rarity: item.rarity,
      price: item.price,
      icon: item.icon,
    }));
    return [...skins, ...accessories];
  }
}
