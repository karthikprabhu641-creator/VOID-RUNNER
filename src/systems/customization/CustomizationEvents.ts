export type CustomizationEvent =
  | { readonly type: 'skin-purchased'; readonly skinId: string }
  | { readonly type: 'accessory-purchased'; readonly accessoryId: string }
  | { readonly type: 'skin-equipped'; readonly skinId: string }
  | { readonly type: 'accessory-equipped'; readonly accessoryId: string }
  | { readonly type: 'accessory-unequipped'; readonly accessoryId: string };
