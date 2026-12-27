export interface AccessoryAttachment {
  readonly slot: 'head' | 'glasses' | 'back' | 'clothing' | 'gloves' | 'feet';
  readonly position: readonly [number, number, number];
  readonly scale: readonly [number, number, number];
}
