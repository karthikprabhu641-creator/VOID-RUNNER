export interface CustomizationState {
  readonly ownedSkinIds: readonly string[];
  readonly equippedSkinId: string;
  readonly ownedAccessoryIds: readonly string[];
  readonly equippedAccessoryIds: readonly string[];
  readonly selectedPreferences: Readonly<Record<string, string>>;
}
