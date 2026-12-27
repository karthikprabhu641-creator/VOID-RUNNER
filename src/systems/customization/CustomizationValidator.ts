import { CHARACTER_REGISTRY } from './CharacterRegistry';
import { ACCESSORY_REGISTRY } from './accessories/AccessoryRegistry';

export class CustomizationValidator {
  public isSkinId(id: string): boolean {
    return CHARACTER_REGISTRY.some((skin) => skin.id === id);
  }

  public isAccessoryId(id: string): boolean {
    return ACCESSORY_REGISTRY.some((item) => item.id === id);
  }

  public normalizeLoadedState(profile: {
    ownedSkinIds?: unknown;
    equippedSkinId?: unknown;
    ownedAccessoryIds?: unknown;
    equippedAccessoryIds?: unknown;
  }): void {
    const owned = Array.isArray(profile.ownedSkinIds)
      ? profile.ownedSkinIds.filter((id): id is string => typeof id === 'string' && this.isSkinId(id))
      : ['original_runner'];
    if (!owned.includes('original_runner')) owned.unshift('original_runner');
    profile.ownedSkinIds = owned;
    profile.equippedSkinId =
      typeof profile.equippedSkinId === 'string' && owned.includes(profile.equippedSkinId)
        ? profile.equippedSkinId
        : 'original_runner';
    profile.ownedAccessoryIds = Array.isArray(profile.ownedAccessoryIds)
      ? profile.ownedAccessoryIds.filter((id): id is string => typeof id === 'string' && this.isAccessoryId(id))
      : [];
    const ownedAccessoryIds = profile.ownedAccessoryIds as unknown[];
    profile.equippedAccessoryIds = Array.isArray(profile.equippedAccessoryIds)
      ? profile.equippedAccessoryIds.filter((id): id is string =>
        typeof id === 'string' && ownedAccessoryIds.includes(id) && this.isAccessoryId(id))
      : [];
  }
}
