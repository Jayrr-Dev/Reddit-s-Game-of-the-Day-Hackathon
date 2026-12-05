import { isCapacityUpgrade } from '../../../shared/game/capacityUpgrades';
import { isShopApple, isWorldKey, PANDORA_BOX_ITEM, type ItemDef, type WorldKeyId } from '../../../shared/game/items';
import { MysteryChest } from './menu/MysteryChest';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { Glyph } from '../ui/Glyph';
import { ShopAppleIcon } from './menu/ShopAppleIcon';

const UPGRADE_ART = import.meta.glob<string>('../../assets/artifacts/world-upgrade-*.webp', { eager: true, import: 'default', query: '?url' });

const KEY_COLORS: Record<WorldKeyId, readonly [string, string, string]> = {
  'iron-key': ['#d2d9d9', '#909b9e', '#535d65'],
  'vault-key': ['#ffdf90', '#c49645', '#73512d'],
  'sanctum-key': ['#d4f8fc', '#86bec3', '#4e7581'],
  'astral-key': ['#ecd0ff', '#ac7ecf', '#644879'],
};

export function WorldItemArt({ item, className }: { item: ItemDef; className?: string }) {
  if (isCapacityUpgrade(item)) {
    const art = UPGRADE_ART['../../assets/artifacts/world-upgrade-' + item.id + '.webp'];
    if (art) return <ProgressiveImg src={art} alt="" className={(className ?? '') + ' object-contain'} />;
    const metal = ['#c68e5e', '#bed7db', '#f0cc77'][item.tier - 1];
    const leather = ['#76403a', '#48576d', '#644057'][item.tier - 1];
    return <svg className={className} aria-hidden="true" viewBox="0 0 42 42" strokeLinejoin="round" strokeLinecap="round">
      {item.upgrade !== 'stash' ? <>
        <path d="M16 9V6q0-3 5-3t5 3v3M11 18Q3 26 7 35m24-17q8 8 4 17" fill="none" stroke={metal} strokeWidth="2.5" />
        <path d="M10 15q0-7 11-7t11 7l3 19q0 4-4 4H11q-4 0-4-4Z" fill={leather} stroke="#211620" strokeWidth="2" />
        <path d="M11 15q0-6 10-6t10 6l-4 8H15Z" fill={metal} stroke="#3d2931" strokeWidth="1.4" />
        <path d="M20 20h4v6h-4zM13 28h16v7H13z" fill="none" stroke="#372430" strokeWidth="1.4" />
      </> : <>
        <path d="M4 17q0-9 8-9h18q8 0 8 9v16l-4 4H8l-4-4Z" fill={leather} stroke="#20151f" strokeWidth="2" />
        <path d="M10 9v27m22-27v27M5 18h32M18 17v7l3 3 3-3v-7Z" fill="none" stroke={metal} strokeWidth="2" />
      </>}
      {Array.from({ length: item.tier }, (_, i) => <circle key={i} cx={21 + (i - (item.tier - 1) / 2) * 4.8} cy="32" r="1.55" fill={metal} />)}
    </svg>;
  }
  if (item.id === PANDORA_BOX_ITEM) return <MysteryChest {...(className && { className })} />;
  if (isShopApple(item.id)) return <ShopAppleIcon item={item.id} {...(className && { className })} />;
  if (!isWorldKey(item.id)) return <Glyph name={item.icon} className={className ?? ''} />;
  const [light, metal, shade] = KEY_COLORS[item.id];
  const crown = item.id === 'iron-key' ? 'M7 19a6.6 6.6 0 1 0 13.2 0A6.6 6.6 0 1 0 7 19Z'
    : item.id === 'vault-key' ? 'M13.6 11 21 15v8l-7.4 4L6 23v-8Z'
      : item.id === 'sanctum-key' ? 'M13 10l2 4 5 1 1 5-4 3-3 5-4-4-5-2 1-6 5-1Z'
        : 'M13.5 9l4 5.5L23 19l-5.5 4.5-4 5.5-4-5.5L4 19l5.5-4.5Z';
  return <svg className={className} viewBox="0 0 42 40" aria-hidden="true">
    <g transform="rotate(-36 21 20)" stroke={shade} strokeWidth="1.5" strokeLinejoin="round">
      <path d="M19 17h18v4h-2v4h-4v-4h-3v3h-3v-3h-6Z" fill={metal} />
      <path d={crown} fill={metal} />
      <circle cx="13.5" cy="19" r="3.15" fill="#251b2e" />
      <path d="M19 17.4h16M9 15.9l3.4-2.6" stroke={light} strokeWidth="1.1" strokeLinecap="round" fill="none"/>
    </g>
  </svg>;
}
