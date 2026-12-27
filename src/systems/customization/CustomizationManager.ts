import type { PlayerProfileManager } from '../progression/PlayerProfileManager';
import { CHARACTER_REGISTRY } from './CharacterRegistry';
import type { CharacterSkinDefinition } from './CharacterAppearance';
import { CustomizationValidator } from './CustomizationValidator';
import { AccessoryManager } from './accessories/AccessoryManager';
import type { CustomizationEvent } from './CustomizationEvents';

export class CustomizationManager {
  public readonly accessories: AccessoryManager;
  private readonly validator = new CustomizationValidator();
  private readonly listeners = new Set<(event: CustomizationEvent) => void>();

  constructor(private readonly profileManager: PlayerProfileManager) {
    this.accessories = new AccessoryManager(profileManager);
    this.normalize();
  }

  public normalize(): void {
    const profile = this.profileManager.getProfile();
    this.validator.normalizeLoadedState(profile);
  }

  public onEvent(listener: (event: CustomizationEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: CustomizationEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  public getSkins(): readonly CharacterSkinDefinition[] {
    return CHARACTER_REGISTRY;
  }

  public getEquippedSkin(): CharacterSkinDefinition {
    const id = this.profileManager.getProfile().equippedSkinId;
    return CHARACTER_REGISTRY.find((skin) => skin.id === id) ?? CHARACTER_REGISTRY[0];
  }

  public ownsSkin(id: string): boolean {
    return this.profileManager.getProfile().ownedSkinIds.includes(id);
  }

  public equipSkin(id: string): boolean {
    const profile = this.profileManager.getProfile();
    if (!this.validator.isSkinId(id) || !profile.ownedSkinIds.includes(id)) return false;
    profile.equippedSkinId = id;
    this.profileManager.save();
    this.emit({ type: 'skin-equipped', skinId: id });
    return true;
  }

  public purchaseSkin(id: string): { readonly ok: boolean; readonly reason?: string } {
    const profile = this.profileManager.getProfile();
    const skin = CHARACTER_REGISTRY.find((item) => item.id === id);
    if (!skin) return { ok: false, reason: 'Unknown cosmetic.' };
    if (profile.ownedSkinIds.includes(id)) return { ok: false, reason: 'Already owned.' };
    if (!this.profileManager.spendCoins(skin.price, `purchase:skin:${id}`, skin.name)) {
      return { ok: false, reason: 'Insufficient coins.' };
    }
    profile.ownedSkinIds.push(id);
    this.profileManager.save();
    this.emit({ type: 'skin-purchased', skinId: id });
    return { ok: true };
  }

  public purchaseAccessory(id: string): { readonly ok: boolean; readonly reason?: string } {
    const profile = this.profileManager.getProfile();
    const accessory = this.accessories.getDefinitions().find((item) => item.id === id);
    if (!accessory) return { ok: false, reason: 'Unknown cosmetic.' };
    if (profile.ownedAccessoryIds.includes(id)) return { ok: false, reason: 'Already owned.' };
    if (!this.profileManager.spendCoins(accessory.price, `purchase:accessory:${id}`, accessory.name)) {
      return { ok: false, reason: 'Insufficient coins.' };
    }
    profile.ownedAccessoryIds.push(id);
    this.profileManager.save();
    this.emit({ type: 'accessory-purchased', accessoryId: id });
    return { ok: true };
  }

  public getOwnedAccessoryIds(): readonly string[] {
    return this.profileManager.getProfile().ownedAccessoryIds;
  }

  public getEquippedAccessoryIds(): readonly string[] {
    return this.profileManager.getProfile().equippedAccessoryIds;
  }
}
