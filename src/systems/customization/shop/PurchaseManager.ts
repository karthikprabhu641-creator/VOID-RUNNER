import type { PlayerProfileManager } from '../../progression/PlayerProfileManager';
import type { CustomizationManager } from '../CustomizationManager';
import { PurchaseValidator } from './PurchaseValidator';

export class PurchaseManager {
  private readonly validator = new PurchaseValidator();

  constructor(
    private readonly profileManager: PlayerProfileManager,
    private readonly customizationManager: CustomizationManager,
  ) {}

  public purchase(item: { readonly id: string; readonly kind: 'skin' | 'accessory'; readonly price: number }): { readonly ok: boolean; readonly reason?: string } {
    const profile = this.profileManager.getProfile();
    const reason = this.validator.validate(item.id, item.price, profile.coinBalance);
    if (reason) return { ok: false, reason };
    return item.kind === 'skin'
      ? this.customizationManager.purchaseSkin(item.id)
      : this.customizationManager.purchaseAccessory(item.id);
  }
}
