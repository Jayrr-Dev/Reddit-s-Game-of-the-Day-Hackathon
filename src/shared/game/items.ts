// ===================================================================
// ITEMS
// THE ITEM LIST: every consumable a player can carry. Add an entry to
// ITEMS and it shows in the Inventory tab, is saved with the player's
// profile, and new players start with its startingQuantity.
// ===================================================================

// --- CATALOG ---
export const ITEMS = [
  {
    id: 'tome-of-regret',
    name: 'Tome of Regret',
    pluralName: 'Tomes of Regret',
    /** A Glyph name; the client type-checks it against the icon set. */
    icon: 'regretTome',
    /* description: the full rules (Inventory tab); summary: one short line for found/reward panels. */
    description: 'Spend one to refund all trait points or all skill points. Choose Respec in the tab you want to reset.', summary: "Refund all trait or skill points.",
    startingQuantity: 3,
  },
  {
    id: 'metatrons-apple',
    name: 'Apple',
    pluralName: 'Apples for Metatron',
    icon: 'heart',
    description: 'Fresh fruit rarely reaches this far. Give it to Metatron to refresh all five offers.', summary: "Refresh Metatron's five offers.",
    startingQuantity: 0,
  },
  {
    id: 'realm-apple',
    name: 'Realm Apple',
    pluralName: 'Realm Apples',
    icon: 'heart',
    description: 'Withered and dry. It tastes of sand.\nBut the favorite of angels.', summary: "Metatron shows a Legendary offer.",
    startingQuantity: 0,
  },
  { id: 'wayfarer-cache', name: 'Wayfarer Cache', pluralName: 'Wayfarer Caches', icon: 'padlock', description: 'Tier I: Raises rest-site stash capacity to 4 cards.', summary: "Stash holds 4 cards.", startingQuantity: 0, kind: 'capacity', upgrade: 'stash', tier: 1 },
  { id: 'hollow-lockbox', name: 'Hollow Lockbox', pluralName: 'Hollow Lockboxes', icon: 'padlock', description: 'Tier II: Raises rest-site stash capacity to 8 cards.', summary: "Stash holds 8 cards.", startingQuantity: 0, kind: 'capacity', upgrade: 'stash', tier: 2 },
  { id: 'vault-of-embers', name: 'Vault of Embers', pluralName: 'Vaults of Embers', icon: 'padlock', description: 'Tier III: Raises rest-site stash capacity to 16 cards.', summary: "Stash holds 16 cards.", startingQuantity: 0, kind: 'capacity', upgrade: 'stash', tier: 3 },
  { id: 'wayfarer-pack', name: 'Wayfarer Pack', pluralName: 'Wayfarer Packs', icon: 'padlock', description: 'Tier I: Expands the backpack to 16 slots.', summary: "Backpack holds 16.", startingQuantity: 0, kind: 'capacity', upgrade: 'backpack', tier: 1 },
  { id: 'hollow-satchel', name: 'Hollow Satchel', pluralName: 'Hollow Satchels', icon: 'padlock', description: 'Tier II: Expands the backpack to 20 slots.', summary: "Backpack holds 20.", startingQuantity: 0, kind: 'capacity', upgrade: 'backpack', tier: 2 },
  { id: 'endless-knapsack', name: 'Endless Knapsack', pluralName: 'Endless Knapsacks', icon: 'padlock', description: 'Tier III: Expands the backpack to 24 slots.', summary: "Backpack holds 24.", startingQuantity: 0, kind: 'capacity', upgrade: 'backpack', tier: 3 },
  { id: 'pilgrim-sling', name: 'Pilgrim Sling', pluralName: 'Pilgrim Slings', icon: 'padlock', description: 'Tier I: Pack up to 5 Album cards for a Story run.', summary: "Bring 5 Album cards.", startingQuantity: 0, kind: 'capacity', upgrade: 'carry', tier: 1 },
  { id: 'veil-satchel', name: 'Veil Satchel', pluralName: 'Veil Satchels', icon: 'padlock', description: 'Tier II: Pack up to 6 Album cards for a Story run.', summary: "Bring 6 Album cards.", startingQuantity: 0, kind: 'capacity', upgrade: 'carry', tier: 2 },
  { id: 'hellbound-reliquary', name: 'Hellbound Reliquary', pluralName: 'Hellbound Reliquaries', icon: 'padlock', description: 'Tier III: Pack up to 7 Album cards for a Story run.', summary: "Bring 7 Album cards.", startingQuantity: 0, kind: 'capacity', upgrade: 'carry', tier: 3 },
  { id: 'hex-box', name: 'Hex Box', pluralName: 'Hex Boxes', icon: 'hexBox', description: 'Open from the story map or camp to seal one card. It leaves your deck now and reaches your Album when the run ends. One box per run.', summary: "Seal one card into your Album.", startingQuantity: 0 },
  { id: 'pandoras-box', name: "Pandora's Box", pluralName: "Pandora's Boxes", icon: 'hexBox', description: 'It once held the evils of the world. Open it from your Inventory for jewelry, a card, Gold, a Tome, or a blessing or curse on your next conquest.', summary: 'Open it from your Inventory.', startingQuantity: 0 },
  { id: 'iron-key', name: 'Iron Key', pluralName: 'Iron Keys', icon: 'padlock', description: 'A plain iron key. Reserved for a future unlock.', summary: "Opens something, someday.", startingQuantity: 0, kind: 'key' },
  { id: 'vault-key', name: 'Vault Key', pluralName: 'Vault Keys', icon: 'padlock', description: 'Heavy brass with a double-cut tooth. Reserved for a future unlock.', summary: "Opens something, someday.", startingQuantity: 0, kind: 'key' },
  { id: 'sanctum-key', name: 'Sanctum Key', pluralName: 'Sanctum Keys', icon: 'padlock', description: 'Pale silver worked into a chapel crest. Reserved for a future unlock.', summary: "Opens something, someday.", startingQuantity: 0, kind: 'key' },
  { id: 'astral-key', name: 'Astral Key', pluralName: 'Astral Keys', icon: 'padlock', description: 'A violet key with a star-cut bow. Reserved for a future unlock.', summary: "Opens something, someday.", startingQuantity: 0, kind: 'key' },
] as const;

// --- TYPES ---
export type ItemDef = (typeof ITEMS)[number];
export type ItemId = ItemDef['id'];
export type WorldKeyId = Extract<ItemDef, { kind: 'key' }>['id'];
export const isWorldKey = (id: unknown): id is WorldKeyId => ITEMS.some(item => 'kind' in item && item.kind === 'key' && item.id === id);
/** How many of each item one player owns. A missing id means none. */
export type ItemBag = Partial<Record<ItemId, number>>;

// --- ROLES ---
/** The item spent to respec traits. */
export const HEX_BOX = 'hex-box';
/** A bought Pandora's Box, opened from the Inventory. */
export const PANDORA_BOX_ITEM = 'pandoras-box';
export const SHOP_APPLE = 'metatrons-apple';
export const REALM_APPLE = 'realm-apple';
export type ShopApple = typeof SHOP_APPLE | typeof REALM_APPLE;
export const isShopApple = (value: unknown): value is ShopApple => value === SHOP_APPLE || value === REALM_APPLE;
export const RESPEC_ITEM = 'tome-of-regret';
export const TOME_STOCK_CHANCE = 10;
export const TOME_STOCK_PRICE = 95;

// --- LOOKUPS ---
/** True for an id from the item list. */
export const isItemId = (id: unknown): id is ItemId => ITEMS.some((item) => item.id === id);
/** The catalog entry for one item. */
export const getItem = (id: ItemId): ItemDef => ITEMS.find((item) => item.id === id) ?? ITEMS[0];
/** How many of one item a bag holds. */
export const itemQuantity = (bag: ItemBag, id: ItemId) => bag[id] ?? 0;

// --- BAGS ---
/** A new player's bag: every item at its starting quantity. */
export const startingBag = (): ItemBag =>
  Object.fromEntries(ITEMS.map((item) => [item.id, item.startingQuantity]));

/** Validates a saved bag: known item ids with whole, non-negative counts. */
export function isItemBag(data: unknown): data is ItemBag {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  return Object.entries(data).every(
    ([id, count]) => isItemId(id) && Number.isInteger(count) && count >= 0
  );
}

/** Destroys a whole stack (the Inventory trash); the bag remembers the item as 0. */
export const discardStack = (bag: ItemBag, id: ItemId): ItemBag => ({ ...bag, [id]: 0 });

/** Spends one item; returns null when the bag has none to spend. */
export const spendItem = (bag: ItemBag, id: ItemId): ItemBag | null => {
  const count = itemQuantity(bag, id);
  return count > 0 ? { ...bag, [id]: count - 1 } : null;
};
