import { ACCESSORY_REGISTRY } from './AccessoryRegistry';

export class AccessoryValidator {
  public isValidAccessoryId(id: string): boolean {
    return ACCESSORY_REGISTRY.some((item) => item.id === id);
  }

  public canEquip(ids: readonly string[], nextId: string): boolean {
    const next = ACCESSORY_REGISTRY.find((item) => item.id === nextId);
    if (!next) return false;
    return !ids.some((id) => {
      const current = ACCESSORY_REGISTRY.find((item) => item.id === id);
      return current?.slot === next.slot;
    });
  }
}
