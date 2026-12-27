import type { PlayerProfileManager } from '../../progression/PlayerProfileManager';
import { ACCESSORY_REGISTRY, type AccessoryDefinition } from './AccessoryRegistry';
import { AccessoryValidator } from './AccessoryValidator';

export class AccessoryManager {
  private readonly validator = new AccessoryValidator();

  constructor(private readonly profileManager: PlayerProfileManager) {}

  public getDefinitions(): readonly AccessoryDefinition[] {
    return ACCESSORY_REGISTRY;
  }

  public equip(id: string): boolean {
    const profile = this.profileManager.getProfile();
    if (!profile.ownedAccessoryIds.includes(id) || !this.validator.isValidAccessoryId(id)) return false;
    if (!this.validator.canEquip(profile.equippedAccessoryIds, id)) {
      const next = ACCESSORY_REGISTRY.find((item) => item.id === id);
      profile.equippedAccessoryIds = profile.equippedAccessoryIds.filter((ownedId) => {
        const owned = ACCESSORY_REGISTRY.find((item) => item.id === ownedId);
        return owned?.slot !== next?.slot;
      });
    }
    if (!profile.equippedAccessoryIds.includes(id)) profile.equippedAccessoryIds.push(id);
    this.profileManager.save();
    return true;
  }

  public unequip(id: string): boolean {
    const profile = this.profileManager.getProfile();
    if (!profile.equippedAccessoryIds.includes(id)) return false;
    profile.equippedAccessoryIds = profile.equippedAccessoryIds.filter((item) => item !== id);
    this.profileManager.save();
    return true;
  }

  public getEquipped(): readonly AccessoryDefinition[] {
    const ids = new Set(this.profileManager.getProfile().equippedAccessoryIds);
    return ACCESSORY_REGISTRY.filter((item) => ids.has(item.id));
  }
}
