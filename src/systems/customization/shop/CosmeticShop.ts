import type { PlayerProfileManager } from '../../progression/PlayerProfileManager';
import type { CustomizationManager } from '../CustomizationManager';
import { ShopInventory } from './ShopInventory';
import { PurchaseManager } from './PurchaseManager';
import type { ShopItem } from './ShopItem';

export class CosmeticShop {
  public readonly inventory = new ShopInventory();
  public readonly purchases: PurchaseManager;

  constructor(
    profileManager: PlayerProfileManager,
    customizationManager: CustomizationManager,
  ) {
    this.purchases = new PurchaseManager(profileManager, customizationManager);
  }

  public getItems(manager: CustomizationManager): readonly ShopItem[] {
    return this.inventory.getItems(manager);
  }
}
