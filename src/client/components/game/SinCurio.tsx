import greed from '../../assets/npcs/sin-curio-greed.webp';
import sloth from '../../assets/npcs/sin-curio-sloth.webp';
import envy from '../../assets/npcs/sin-curio-envy.webp';
import lust from '../../assets/npcs/sin-curio-lust.webp';
import pride from '../../assets/npcs/sin-curio-pride.webp';
import gluttony from '../../assets/npcs/sin-curio-gluttony.webp';
import wrath from '../../assets/npcs/sin-curio-wrath.webp';
import { canBuySinCurio, sinCurioGold, type RunAction, type RunState } from '../../../shared/game/run';
import { describeCard } from '../../../shared/game/describe';
import type { SinCurioScene } from '../../../shared/game/sinCurios';
import { Button } from '../ui/Button';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { EquipmentRules } from './EquipmentRules';
import { ShopJewelryArt } from './menu/ShopJewelryArt';

const SCENES = {
  greed: { art: greed, name: 'Greed the Gold Glutton' },
  sloth: { art: sloth, name: 'Sloth the Unmoving' },
  envy: { art: envy, name: 'Envy' },
  lust: { art: lust, name: 'Lust' },
  pride: { art: pride, name: 'Pride' },
  gluttony: { art: gluttony, name: 'Gluttony' },
  wrath: { art: wrath, name: 'Wrath' },
} satisfies Record<SinCurioScene, { art: string; name: string }>;

export function SinCurio({ run, onAction }: { run: RunState; onAction: (action: RunAction) => void }) {
  const { phase } = run;
  if (phase.kind !== 'sin-curio') return null;
  const scene = SCENES[phase.sin];
  return <section aria-label={scene.name} className="w-full max-w-3xl self-start overflow-hidden rounded-lg border border-accent/50 bg-surface-sunken">
    <ProgressiveImg src={scene.art} alt="" className="block aspect-video max-h-52 w-full object-cover object-center" />
    <div className="space-y-2 p-2">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg text-accent">{scene.name}</h2>
        {phase.offers.length > 0 && <span className="text-sm text-accent" aria-live="polite">{sinCurioGold(run)} Run Gold</span>}
      </header>
      {phase.offers.length > 0 && <ul className={'grid grid-cols-1 gap-1.5 overflow-y-auto min-[450px]:grid-cols-2 ' + (phase.sin === 'envy' ? 'max-h-[min(48dvh,24rem)]' : 'max-h-44')}>
        {phase.offers.map((offer, index) => <li key={index} className="flex items-center justify-between gap-2 rounded border border-accent/30 bg-surface p-1.5">
          {offer ? <>
            {offer.kind === 'item' && <div className="h-8 w-8 shrink-0"><ShopJewelryArt offer={offer} /></div>}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-ink">{offer.name}</div>
              <small className="block text-[10px] text-ink/70">{offer.rarity} · {offer.kind === 'item' ? offer.slot : 'card'}</small>
              {offer.kind === 'item' ? <EquipmentRules id={offer.id} className="text-[10px] leading-tight text-ink/85" />
                : <p className="text-[10px] leading-tight text-ink/85">{describeCard(offer.id).join(' / ')}</p>}
            </div>
            <Button variant="menu" aria-label={'Buy ' + offer.name + ' for ' + offer.price + ' Gold'} disabled={!canBuySinCurio(run, offer)}
              onClick={() => onAction({ type: 'sinCurioBuy', index })}>{offer.price} G</Button>
          </> : <span className="text-xs text-ink/70">Sold</span>}
        </li>)}
      </ul>}
      <Button variant="menuPrimary" onClick={() => onAction({ type: 'sinCurioExit' })}>Leave</Button>
    </div>
  </section>;
}
