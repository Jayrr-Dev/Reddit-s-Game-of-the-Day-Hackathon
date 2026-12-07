// ===================================================================
// BELT RULES INFO
// The "i" button on the belt row. It opens a small dialog that explains
// where belt and backpack items can be switched.
// ===================================================================
import { useState } from 'react';
import { ItemInfoPopover } from '../../ui/ItemInfoPopover';
import { BAG_SWAP_RULES, BAG_SWAP_RULES_TITLE } from '../../../content/bagSwapRules';

/** Info button plus its popover; the copy lives in content/bagSwapRules.ts. */
export const BeltRulesInfo = () => {
  const [anchor, setAnchor] = useState<HTMLButtonElement>();
  return <>
    <button type="button" className="inv-info inv-belt-info" aria-haspopup="dialog" aria-expanded={!!anchor}
      aria-label={BAG_SWAP_RULES_TITLE} title={BAG_SWAP_RULES_TITLE}
      onPointerDown={event => event.stopPropagation()}
      onClick={event => { const target = event.currentTarget; setAnchor(current => current ? undefined : target); }}>i</button>
    {anchor && <ItemInfoPopover anchor={anchor} title={BAG_SWAP_RULES_TITLE} onDismiss={() => setAnchor(undefined)}>
      <div className="item-info-popover-copy">
        <strong>{BAG_SWAP_RULES_TITLE}</strong>
        {BAG_SWAP_RULES.map(({ area, rule }) => <p key={area}><b>{area}:</b> {rule}</p>)}
      </div>
    </ItemInfoPopover>}
  </>;
};
