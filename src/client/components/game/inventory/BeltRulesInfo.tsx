// ===================================================================
// BELT RULES INFO
// The "i" button on the belt row. It opens a small dialog that explains
// where belt and backpack items can be switched.
// ===================================================================
import { useState } from 'react';
import { ItemInfoPopover } from '../../ui/ItemInfoPopover';
import { RichText } from '../../ui/RichText';
import { BAG_AREA_HELP } from '../../../content/bagSwapRules';

/** Info button plus its popover; the copy lives in content/bagSwapRules.ts. */
export const BagRulesInfo = ({ area }: { area: keyof typeof BAG_AREA_HELP }) => {
  const { title, rules } = BAG_AREA_HELP[area];
  const [anchor, setAnchor] = useState<HTMLButtonElement>();
  return <>
    <button type="button" className="inv-info inv-bag-rules-trigger" aria-haspopup="dialog" aria-expanded={!!anchor}
      aria-label={title + ' info'} title={title + ' info'}
      onPointerDown={event => event.stopPropagation()}
      onClick={event => { const target = event.currentTarget; setAnchor(current => current ? undefined : target); }}>i</button>
    {anchor && <ItemInfoPopover anchor={anchor} title={title} onDismiss={() => setAnchor(undefined)}>
      <div className="item-info-popover-copy inv-belt-rules">
        <strong>{title}</strong>
        <ul>
          {rules.map(rule => <li key={rule}><RichText text={rule} /></li>)}
        </ul>
      </div>
    </ItemInfoPopover>}
  </>;
};
