import { dailyModeName } from '../../../shared/game/features';
import { KEEP_FIGHTING_GOLD_RATE } from '../../../shared/game/battleTiers';
import { REST_FRACTION } from '../../../shared/game/conquestAreas';
import { healingAmount } from '../../../shared/game/character';
import type { RunAction, RunState } from '../../../shared/game/run';
import { Button } from '../ui/Button';
import { ProgressiveImg } from '../ui/ProgressiveImage';
import { MAP_IMAGES, mapIndexOf } from './combat/Backdrop';
import respiteRest from '../../assets/terrain/respite-choice-rest.webp';
import respiteExplore from '../../assets/terrain/respite-choice-explore.webp';
import respiteFight from '../../assets/terrain/respite-choice-fight.webp';
import './battleRespite.css';
import { OfferView } from './OfferView';
import { PANDORA_BOX_NAME } from '../../../shared/game/ringShop';
import { MysteryReveal } from './menu/MysteryReveal';
import { BorrowedPowerChoices } from './BorrowedPowerView';
import { activeCopies } from '../../../shared/game/borrowedPowers';
import { DailyExploreEvent } from './DailyExploreEvent';
import { DailyRestSite } from './DailyRestSite';
import { restHealPercent } from '../../../shared/game/restSites';

/** The player can recover, search, or press on without resetting the battle. */
export function BattleRespite({ run, endless, onAction, onExit }: {
  run: RunState; endless: boolean; onAction: (action: RunAction) => void; onExit?: (() => void) | undefined;
}) {
  if (run.phase.kind !== 'combat' || !run.area?.respite) return null;
  const area = run.area;
  const { combat } = run.phase;
  const wave = (area.waveBase ?? 0) + area.wave + 1;
  const recover = (fraction: number) => Math.min(combat.player.maxHp - combat.player.hp,
    healingAmount(Math.ceil(run.maxHp * fraction), { ...run.character, ...(combat.player.borrowedStats && { borrowedStats: combat.player.borrowedStats }) }));
  if (area.respite?.powers) return <BorrowedPowerChoices powers={area.respite.powers} caption="Choose one power for this run."
    deck={{ cards: run.deck, live: activeCopies(combat), imbues: combat.copies?.gifts ?? {} }}
    onPick={(index, targets) => onAction({ type: 'takeBorrowedPower', index, ...(targets && { targets }) })}
    onBack={() => onAction({ type: 'closeBorrowedPowers' })} />;
  if (area.respite?.restSite) return <main className="run-results results-layout">
    <DailyRestSite run={run} combat={combat} scene={area.respite.restSite} onAction={onAction} />
  </main>;
  if (area.respite?.event) return <main className="run-results results-layout">
    <DailyExploreEvent scene={area.respite.event} onAction={onAction} />
  </main>;
  const offers = area.respite?.offers;
  if (offers) return <main className="run-results results-layout">
    <OfferView title="Marching spoils" subtitle="Pick a card to add to your discard pile, or skip." offers={offers} onAction={onAction} />
    {onExit && <Button variant="menu" className="min-w-44" onClick={onExit}>{dailyModeName()} menu</Button>}
  </main>;
  const backdrop = MAP_IMAGES[mapIndexOf(area.site.map)] ?? MAP_IMAGES[0];
  return <main className="run-results results-layout battle-respite" aria-labelledby="respite-title">
    <div className="battle-respite__scene" aria-hidden="true">
      <ProgressiveImg className="battle-respite__backdrop" src={backdrop} alt="" />
      <div className="battle-respite__shade" />
    </div>
    <header>
      <h1 id="respite-title">Respite</h1>
      <p className="mt-2 text-sm text-ink-muted">Wave {wave} cleared</p>
      {!!area.respite?.returned && <p className="mt-1 text-sm text-ink-muted">{area.respite.returned === 1 ? '1 stashed card returned' : area.respite.returned + ' stashed cards returned'}</p>}
    </header>
    <div className="battle-respite__choices" role="group" aria-label="Respite choices">
      <RespiteChoice title="Rest" tone="rest" art={respiteRest}
        detail={endless && run.currentEndlessRestSite ? 'Heal ' + restHealPercent(run, 'campfire') + '% and stash cards' : 'Recover ' + recover(REST_FRACTION) + ' HP'} onClick={() => onAction({ type: 'battleRespite', choice: 'rest' })} />
      <RespiteChoice title="Explore" tone="explore" art={respiteExplore} disabled={endless && !run.currentEndlessExploreEvents}
        detail={endless ? 'Search the quiet field. You may find an event.' : 'Search where the fighting has fallen quiet.'}
        onClick={() => onAction({ type: 'battleRespite', choice: 'explore' })} />
      <RespiteChoice title={endless ? 'Borrowed Power' : 'Keep Fighting'} tone="fight" art={respiteFight}
        detail={endless ? 'Choose one of three run-only powers' : '+' + KEEP_FIGHTING_GOLD_RATE * 100 + '% battle Gold; better card odds'}
        onClick={() => onAction({ type: 'battleRespite', choice: endless ? 'borrow' : 'fight' })} />
    </div>
    {endless && !area.pandoraOpened && <Button variant="menu" onClick={() => onAction({ type: 'battleRespite', choice: 'pandora' })}>
      {PANDORA_BOX_NAME}
    </Button>}
    {endless && area.respite?.pandora && <MysteryReveal reward={{ kind: 'dailyPower', power: area.respite.pandora }}
      onClose={() => onAction({ type: 'acceptDailyPandora' })} />}
    {onExit && <Button variant="menu" className="min-w-44" onClick={onExit}>{endless ? dailyModeName() + ' menu' : 'Main menu'}</Button>}
  </main>;
}

/** The whole illustrated card is a single keyboard- and touch-friendly action. */
function RespiteChoice({ title, detail, tone, art, disabled, onClick }: {
  title: string; detail: string; tone: 'rest' | 'explore' | 'fight'; art: string;
  disabled?: boolean; onClick: () => void;
}) {
  return <button type="button" className="battle-respite-card" data-tone={tone} disabled={disabled}
      aria-label={title} aria-describedby={'respite-choice-' + tone} onClick={onClick}>
    <ProgressiveImg className="battle-respite-card__art" src={art} alt="" />
    <span className="battle-respite-card__wash" aria-hidden="true" />
    <span className="battle-respite-card__copy">
      <strong>{title}</strong>
      <small id={'respite-choice-' + tone}>{detail}</small>
    </span>
  </button>;
}