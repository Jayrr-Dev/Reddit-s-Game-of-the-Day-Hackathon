import { isShopApple, isWorldKey, type ItemDef, type WorldKeyId } from '../../../shared/game/items';
import { Glyph } from '../ui/Glyph';
import { ShopAppleIcon } from './menu/ShopAppleIcon';

const KEY_COLORS: Record<WorldKeyId, readonly [string, string, string]> = {
  'iron-key': ['#d2d9d9', '#909b9e', '#535d65'],
  'vault-key': ['#ffdf90', '#c49645', '#73512d'],
  'sanctum-key': ['#d4f8fc', '#86bec3', '#4e7581'],
  'astral-key': ['#ecd0ff', '#ac7ecf', '#644879'],
};

export function WorldItemArt({ item, className }: { item: ItemDef; className?: string }) {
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
