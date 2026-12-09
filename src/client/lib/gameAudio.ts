import { uiClickMix } from './uiClickMix';
import barrelExplosionUrl from '../assets/audio/exploding-barrel-user.ogg';
import targetPickUrl from '../assets/audio/target-pick-click.ogg';
import mikhaelAttackDescentUrl from '../assets/audio/mikhael-attack-descent-user.ogg';
import mikhaelSwordLightUrl from '../assets/audio/mikhael-sword-light-user.ogg';
import gateLaunchUrl from '../assets/audio/heaven-gate-launch.ogg';
import gateFireImpactUrl from '../assets/audio/heaven-gate-fire-impact-mix.ogg';
import mikhaelSpearImpactUrl from '../assets/audio/mikhael-spear-impact-user.ogg';
import { heavenGateAccented } from '../../shared/game/heavenGates';
import mikhaelSealRevealUrl from '../assets/audio/mikhael-seal-reveal-user.ogg';
import enemyMajorBuffUrl from '../assets/audio/enemy-major-buff-user.ogg';
import { effectTierOf } from './effectScale';
import cervielCrackUrl from '../assets/audio/cerviel/arm-crack.ogg';
import cervielSealUrl from '../assets/audio/cerviel/seal-rise.ogg';
import cervielBladeUrl from '../assets/audio/cerviel/blade-arrival.ogg';
import tempestSpearUrl from '../assets/audio/tempest-spear.ogg';
import tempestWingsUrl from '../assets/audio/tempest-wings.ogg';
import tempestThunderUrl from '../assets/audio/tempest-thunder.ogg';
import tempestChargeUrl from '../assets/audio/tempest-charge.ogg';
import kemorSunAmbienceUrl from '../assets/audio/kemor-ruthless-sun-ambience.ogg';
import kemorAshfallDiveUrl from '../assets/audio/kemor-ashfall-dive-user.ogg';
import kemorDefeatTeleportUrl from '../assets/audio/kemor-defeat-teleport.ogg';
import kemorSunLaunchUrl from '../assets/audio/kemor-ruthless-sun-launch-user.ogg';
import kemorSunSurgeUrl from '../assets/audio/kemor-ruthless-sun-surge.ogg';
import rioStormRainUrl from '../assets/audio/rio-storm-rain.ogg';
import kemorSunRumbleUrl from '../assets/audio/kemor-ruthless-sun-rumble-loop.ogg';
// Final Judgment's big laser: Sam's laser boom (2026-12-04), replacing mikhael-rapture-laser-user.ogg.
import mikhaelRaptureBeamUrl from '../assets/audio/mikhael-rapture-laser-boom.ogg';
import mikhaelRaptureShockwaveUrl from '../assets/audio/mikhael-rapture-shockwave-user.ogg';
import tempestSkyBreakerUrl from '../assets/audio/tempest-sky-breaker.ogg';
import slothFootstepUrl from '../assets/audio/sloth-footstep-elevenlabs.ogg';
import slothRumbleUrl from '../assets/audio/sloth-rumble-elevenlabs.ogg';
import tempestRoarUrl from '../assets/audio/tempest-roar.ogg';
import griffonDiveWhooshUrl from '../assets/audio/griffon-dive-whoosh-user.ogg';
import playerDeathUrl from '../assets/audio/player-death-user.ogg';
import deathScreenUrl from '../assets/audio/death-screen-user.ogg';
import bossUncVoiceUrl from '../assets/audio/boss-unc-voice.ogg';
import bossRioVoiceUrl from '../assets/audio/boss-rio-voice.ogg';
import bossKemorVoiceUrl from '../assets/audio/boss-kemor-voice.ogg';
import griffonDiveUrl from '../assets/audio/griffon-dive-user.ogg';
import griffonTakeoffUrl from '../assets/audio/griffon-takeoff-user.ogg';
import uncUltimateUrl from '../assets/audio/unc-ultimate-user.ogg';
import bossDescentUrl from '../assets/audio/boss-descent-whoosh.ogg';
import bossTouchdownUrl from '../assets/audio/boss-touchdown-user.ogg';
import { deathVoiceCues, deathVoiceOf } from '../../shared/game/deathVoices';
import deathHumanLowA from '../assets/audio/death-human-low-a.ogg';
import deathHumanLowB from '../assets/audio/death-human-low-b.ogg';
import deathHumanMidA from '../assets/audio/death-human-mid-a.ogg';
import deathHumanMidB from '../assets/audio/death-human-mid-b.ogg';
import deathHumanGritA from '../assets/audio/death-human-grit-a.ogg';
import deathHumanGritB from '../assets/audio/death-human-grit-b.ogg';
import deathHumanBreathA from '../assets/audio/death-human-breath-a.ogg';
import deathHumanBreathB from '../assets/audio/death-human-breath-b.ogg';
import deathBossSol from '../assets/audio/death-boss-sol.ogg';
import deathBossRio from '../assets/audio/death-boss-rio.ogg';
import type { HeroId } from '../../shared/game/heroes';
import drawUrl from '../assets/audio/card-draw.ogg';
import discardUrl from '../assets/audio/paper-discard-slide.ogg';

import menuUrl from '../assets/audio/paper-menu-tap.ogg';
import levelUpUrl from '../assets/audio/level-up-user.ogg';
import victoryUrl from '../assets/audio/victory-user.ogg';
import bossSpoilsScoreUrl from '../assets/audio/score-boss-spoils.ogg';
import runeClickUrl from '../assets/audio/paper-page-tick.ogg';
import shopCoinDropUrl from '../assets/audio/shop-coin-drop.ogg';
import resultsTickUrl from '../assets/audio/results-tick-elevenlabs.ogg';
import resultsLandUrl from '../assets/audio/results-land-elevenlabs.ogg';
import resultsFinaleUrl from '../assets/audio/results-finale-elevenlabs.ogg';
import equipUrl from '../assets/audio/equip.ogg';
import unequipUrl from '../assets/audio/unequip.ogg';
import bluntUrl from '../assets/audio/hit-dry-contact.ogg';
import enemyFootstepsUrl from '../assets/audio/enemy-footsteps-fast.ogg';
// 1.5 s cut from library/war-drums-3.ogg: a later wave marching onto the field.
import waveDrumsUrl from '../assets/audio/wave-drums.ogg';
import axeChopUrl from '../assets/audio/axe-chop.ogg';
import hammerSwingUrl from '../assets/audio/hammer-swing.ogg';
import magicBlockUrl from '../assets/audio/magic-block.ogg';
import boltReleaseUrl from '../assets/audio/bolt-release.ogg';
import crossbowReloadUrl from '../assets/audio/crossbow-reload.ogg';
import hedgeWizardCastUrl from '../assets/audio/hedge-wizard-cast.ogg';
import pinTrapUrl from '../assets/audio/pin-trap.ogg';
import legendaryFindUrl from '../assets/audio/legendary-find.ogg';
import swordSlashAUrl from '../assets/audio/sword-slash-a.ogg';
import swordSlashBUrl from '../assets/audio/sword-slash-b.ogg';
import swordKatanaUrl from '../assets/audio/sword-katana.ogg';
import swordParryUrl from '../assets/audio/sword-parry-magic.ogg';
// Parry block (Sam, 2026-12-07): plays when Parry turns aside a physical hit.
import parryBlockUrl from '../assets/audio/parry-block.ogg';
import arrowUrl from '../assets/audio/ballista-release.ogg';
import siegeArrowUrl from '../assets/audio/siege-ballista-shot.ogg';
import respecUrl from '../assets/audio/respec-paper.ogg';
import swiftArrowUrl from '../assets/audio/ballista-release.ogg';
import cardClickUrl from '../assets/audio/card-select-soft.ogg';
import hoverTickUrl from '../assets/audio/paper-hover.ogg';
import cardHoverUrl from '../assets/audio/paper-card-hover.ogg';
import arcaneUrl from '../assets/audio/magic-blast-user.ogg';
import cloakVanishUrl from '../assets/audio/cloak-vanish-user.ogg';
import defensiveSpellUrl from '../assets/audio/defensive-spell-cast.ogg';
import invincibleBlockUrl from '../assets/audio/invincible-glass-hit-contact.ogg';
import invincibleBreakUrl from '../assets/audio/invincible-glass-break-contact.ogg';
import reapCastUrl from '../assets/audio/reap-cast-necromantic.ogg';
import doomCastUrl from '../assets/audio/doom-cast-cinematic.ogg';
import doomWailUrl from '../assets/audio/doom-wail-muffled.ogg';
import dollSmileUrl from '../assets/audio/cursed-doll-smile-muffled.ogg';
import soulDrainUrl from '../assets/audio/consume-soul-drain.ogg';
import dollPulseUrl from '../assets/audio/cursed-doll-pulse.ogg';
import panicAmbienceUrl from '../assets/audio/panic-crowd-ambience.ogg';
import curseUrl from '../assets/audio/hex-cast-user.ogg';
import hexTriggerUrl from '../assets/audio/hex-damage-user.ogg';
import enemyGuardImpactUrl from '../assets/audio/guard-shield-impact-muffled.ogg';
import guardShieldImpactUrl from '../assets/audio/guard-shield-impact.ogg';
import guardUrl from '../assets/audio/shield-block.ogg';
import moveUrl from '../assets/audio/move.ogg';
import innExploreUrl from '../assets/audio/inn-explore.ogg';
import innDrinkUrl from '../assets/audio/inn-drink.ogg';
import forgeHammerUrl from '../assets/audio/forge-hammer-pick.ogg';
import forgeHammering1Url from '../assets/audio/forge-hammering-1.ogg';
import forgeHammering2Url from '../assets/audio/forge-hammering-2.ogg';
import forgeHammering3Url from '../assets/audio/forge-hammering-3.ogg';
import bucketSplashUrl from '../assets/audio/benny-bucket-splash.ogg';
import wellCoinUrl from '../assets/audio/well-coin-toss.ogg';
import potionUrl from '../assets/audio/potion-gulp.ogg';
import graveUrl from '../assets/audio/imbue.ogg';
import knockbackUrl from '../assets/audio/knockback-scuff.ogg';
import playerKnockbackSwooshUrl from '../assets/audio/player-knockback-swoosh.ogg';
import playerIceKnockbackUrl from '../assets/audio/player-ice-knockback.ogg';
import shuffleUrl from '../assets/audio/deck-paper-riffle.ogg';
import removeUrl from '../assets/audio/remove.ogg';
import rewardUrl from '../assets/audio/reward-card-stack.ogg';
import bladeHitUrl from '../assets/audio/blade-hit.ogg';
import shotMissUrl from '../assets/audio/shot-miss-user.ogg';
import poisonUrl from '../assets/audio/poison-user.ogg';
import conquestOpenUrl from '../assets/audio/conquest-open-user.ogg';
import conquestStartUrl from '../assets/audio/conquest-start-user.ogg';
import arrowHitUrl from '../assets/audio/arrow-impact-leather.ogg';
import bleedBiteUrl from '../assets/audio/bleed-mix-user.ogg';
import dragonfireUrl from '../assets/audio/dragonfire.ogg';
import magicFireUrl from '../assets/audio/spell-fire-whoosh.ogg';
// Fire cues mix Sam's burn crackles with the fireball crashes (2 takes each, rotated).
import meteorExplosionUrl from '../assets/audio/meteor-explosion-user.ogg';
import fireCrashMixAUrl from '../assets/audio/fire-crash-mix-a.ogg';
import fireCrashMixBUrl from '../assets/audio/fire-crash-mix-b.ogg';
import burnTickMixAUrl from '../assets/audio/burn-tick-mix-a.ogg';
import burnTickMixBUrl from '../assets/audio/burn-tick-mix-b.ogg';
import burnTickMixCUrl from '../assets/audio/burn-tick-mix-c.ogg';
import burnTickMixDUrl from '../assets/audio/burn-tick-mix-d.ogg';
import magicIceUrl from '../assets/audio/spell-ice-flight.ogg';
import magicIceHitUrl from '../assets/audio/ice-blast-impact-user.ogg';
import frostShatterUrl from '../assets/audio/spell-ice-burst.ogg';
import magicLightningUrl from '../assets/audio/spell-thunder-crack.ogg';
import stormThunderClapUrl from '../assets/audio/spell-thunder-impact.ogg';
import shockUrl from '../assets/audio/shock-cast-chain-user.ogg';
import shockBurstUrl from '../assets/audio/shock-burst-large-user.ogg';
import magicLightningHitUrl from '../assets/audio/lightning-strike-user.ogg';
import magicArcaneHitUrl from '../assets/audio/magic-impact-user.ogg';
import rushUrl from '../assets/audio/rush-user.ogg';
import chargeUrl from '../assets/audio/charge-user.ogg';
import backstepUrl from '../assets/audio/backstep.ogg';
import type { CardType, MagicElement, MeleeEdge } from '../../shared/game/types';
import turnEndUrl from '../assets/audio/turn-end.ogg';
import bluntImpactUrl from '../assets/audio/blunt-impact-user.ogg';
import armorUpUrl from '../assets/audio/armor-up.ogg';
import healUrl from '../assets/audio/heal-user.ogg';
import buffMinorUrl from '../assets/audio/buff-minor-user.ogg';
import buffMajorUrl from '../assets/audio/buff-major-user.ogg';
import utilityCueUrl from '../assets/audio/utility-cue.ogg';
import metatronMurmurUrl from '../assets/audio/metatron-murmur.ogg';
import metatronBreathUrl from '../assets/audio/metatron-breath.ogg';
import metatronUndertoneUrl from '../assets/audio/metatron-undertone.ogg';
import pandoraRewardUrl from '../assets/audio/pandora-reward.ogg';
import armorCling2Url from '../assets/audio/armor-cling-2.ogg';
import armorCling4Url from '../assets/audio/armor-cling-4.ogg';
import doorOpenUrl from '../assets/audio/door-open-creak.ogg';
import cityGateArrivalUrl from '../assets/audio/city-gate-elevenlabs.ogg';
import forestArrivalUrl from '../assets/audio/forest-entry-elevenlabs.ogg';
import campfireArrivalUrl from '../assets/audio/campfire-entry-elevenlabs.ogg';
import cannonFireUrl from '../assets/audio/cannon-fire.ogg';
import musketFireUrl from '../assets/audio/musket-fire.ogg';
import battleStartUrl from '../assets/audio/battle-start-steel-ready.ogg';
import hellGiftAcceptUrl from '../assets/audio/hell-gift-accept.ogg';
import heroLevelUpUrl from '../assets/audio/hero-level-up.ogg';
import artifactRevealUrl from '../assets/audio/artifact-reveal.ogg';
import bossBattleStartUrl from '../assets/audio/boss-battle-start.ogg';
import pandoraCurseUrl from '../assets/audio/pandora-curse.ogg';
import metatronDelightUrl from '../assets/audio/metatron-delight.ogg';
import { getCard, type CardId } from '../../shared/game/cards';
import { keyLabel } from './keyLabel';

export type AudioChannel = 'music' | 'sfx';
const defaults = { music: 35, sfx: 50 };
const volumes = { ...defaults };
const storageKey = (channel: AudioChannel) => 'villain-run.volume.' + channel;
for (const channel of ['music', 'sfx'] as const) {
  try {
    const saved = localStorage.getItem(storageKey(channel));
    if (saved !== null && saved.trim() && Number.isFinite(Number(saved)))
      volumes[channel] = Math.max(0, Math.min(100, Number(saved)));
  } catch { /* Session values work without storage. */ }
}
const sounds = { playerIceKnockback: playerIceKnockbackUrl, playerKnockbackSwoosh: playerKnockbackSwooshUrl, kemorAshfallDive: kemorAshfallDiveUrl, kemorDefeatTeleport: kemorDefeatTeleportUrl, kemorSunLaunch: kemorSunLaunchUrl, kemorSunSurge: kemorSunSurgeUrl, innExplore: innExploreUrl, innDrink: innDrinkUrl, forgeHammer: forgeHammerUrl, forgeHammering1: forgeHammering1Url, forgeHammering2: forgeHammering2Url, forgeHammering3: forgeHammering3Url, bucketSplash: bucketSplashUrl, wellCoin: wellCoinUrl,  dragonfire: dragonfireUrl, barrelExplosion: barrelExplosionUrl, mikhaelSpearImpact: mikhaelSpearImpactUrl, mikhaelRaptureBeam: mikhaelRaptureBeamUrl, mikhaelRaptureShockwave: mikhaelRaptureShockwaveUrl, gateLaunch: gateLaunchUrl, gateImpact: gateFireImpactUrl, meteorExplosion: meteorExplosionUrl, mikhaelSwordLight: mikhaelSwordLightUrl, cleansePowerUp: mikhaelSwordLightUrl, mikhaelAttackDescent: mikhaelAttackDescentUrl, mikhaelSealReveal: mikhaelSealRevealUrl, enemyMajorBuff: enemyMajorBuffUrl, pandoraReward: pandoraRewardUrl, armorCling2: armorCling2Url, armorCling4: armorCling4Url, doorOpen: doorOpenUrl, cityGateArrival: cityGateArrivalUrl, forestArrival: forestArrivalUrl, campfireArrival: campfireArrivalUrl, cannonFire: cannonFireUrl, musketFire: musketFireUrl, battleStart: battleStartUrl, bossBattleStart: bossBattleStartUrl, hellGiftAccept: hellGiftAcceptUrl, heroLevelUp: heroLevelUpUrl, artifactReveal: artifactRevealUrl, pandoraCurse: pandoraCurseUrl, metatronDelight: metatronDelightUrl, metatronMurmur: metatronMurmurUrl, metatronBreath: metatronBreathUrl, metatronUndertone: metatronUndertoneUrl, cervielCrack: cervielCrackUrl, cervielSeal: cervielSealUrl, cervielBlade: cervielBladeUrl, tempestSpear: tempestSpearUrl, tempestWings: tempestWingsUrl, tempestThunder: tempestThunderUrl, tempestCharge: tempestChargeUrl, tempestSkyBreaker: tempestSkyBreakerUrl, tempestRoar: tempestRoarUrl, draw: drawUrl, discard: discardUrl, menu: menuUrl, conquestOpen: conquestOpenUrl, conquestStart: conquestStartUrl, levelUp: levelUpUrl, victory: victoryUrl, runeClick: runeClickUrl, equip: equipUrl, shopCoinDrop: shopCoinDropUrl, resultsTick: resultsTickUrl, resultsLand: resultsLandUrl, resultsFinale: resultsFinaleUrl, unequip: unequipUrl, blunt: bluntUrl, legendaryFind: legendaryFindUrl, boltRelease: boltReleaseUrl, crossbowReload: crossbowReloadUrl, hedgeWizardCast: hedgeWizardCastUrl, pinTrap: pinTrapUrl, magicBlock: magicBlockUrl, hammerSwing: hammerSwingUrl, axeChop: axeChopUrl, swordSlashA: swordSlashAUrl, swordSlashB: swordSlashBUrl, swordKatana: swordKatanaUrl, swordParry: swordParryUrl, parryBlock: parryBlockUrl, arrow: arrowUrl, siegeArrow: siegeArrowUrl, respec: respecUrl, swiftArrow: swiftArrowUrl, cardClick: cardClickUrl, hoverTick: hoverTickUrl, targetPick: targetPickUrl, cardHover: cardHoverUrl, turnEnd: turnEndUrl, bluntImpact: bluntImpactUrl, guardSet: guardUrl, armorUp: armorUpUrl, heal: healUrl, buffMinor: buffMinorUrl, buffMajor: buffMajorUrl, utilityCue: utilityCueUrl, arcane: arcaneUrl, curse: curseUrl, cloakVanish: cloakVanishUrl, defensiveSpell: defensiveSpellUrl, invincibleBlock: invincibleBlockUrl, invincibleBreak: invincibleBreakUrl, reapCast: reapCastUrl, doomCast: doomCastUrl, doomWail: doomWailUrl, dollSmile: dollSmileUrl, soulDrain: soulDrainUrl, dollPulse: dollPulseUrl, hexTrigger: hexTriggerUrl, guard: guardShieldImpactUrl, enemyGuard: enemyGuardImpactUrl, move: moveUrl, potion: potionUrl, imbue: buffMinorUrl, grave: graveUrl, pushSlide: knockbackUrl, shuffle: shuffleUrl, remove: removeUrl, reward: rewardUrl, bladeHit: bladeHitUrl, arrowHit: arrowHitUrl, shotMiss: shotMissUrl, poison: poisonUrl, bleedBite: bleedBiteUrl, magicFire: magicFireUrl, fireCrashA: fireCrashMixAUrl, fireCrashB: fireCrashMixBUrl, burnTickA: burnTickMixAUrl, burnTickB: burnTickMixBUrl, burnTickC: burnTickMixCUrl, burnTickD: burnTickMixDUrl, magicIce: magicIceUrl, magicIceHit: magicIceHitUrl, frostShatter: frostShatterUrl, magicLightning: magicLightningUrl, magicLightningHit: magicLightningHitUrl, stormThunderClap: stormThunderClapUrl, shock: shockUrl, shockBurst: shockBurstUrl, magicArcaneHit: magicArcaneHitUrl, charge: chargeUrl, rush: rushUrl, backstep: backstepUrl, enemyStep: enemyFootstepsUrl, waveDrums: waveDrumsUrl, slothFootstep: slothFootstepUrl, bossDescent: bossDescentUrl, bossTouchdown: bossTouchdownUrl, bossUncVoice: bossUncVoiceUrl, bossRioVoice: bossRioVoiceUrl, bossKemorVoice: bossKemorVoiceUrl, deathScreen: deathScreenUrl, playerDeath: playerDeathUrl, uncUltimate: uncUltimateUrl, griffonTakeoff: griffonTakeoffUrl, griffonDive: griffonDiveUrl, griffonDiveWhoosh: griffonDiveWhooshUrl, deathHumanLowA, deathHumanLowB, deathHumanMidA, deathHumanMidB, deathHumanGritA, deathHumanGritB, deathHumanBreathA, deathHumanBreathB, deathBossSol, deathBossRio };
export type Sound = keyof typeof sounds;

// --- SOUND LIBRARY: EFFECTS ---
/** Every sound effect file once (cues that share a file keep the first name), A to Z. */
export const SOUND_EFFECTS: readonly { name: string; url: string }[] = [
  ...new Map(Object.entries(sounds).reverse().map(([key, url]) => [url, { name: keyLabel(key), url }])).values(),
].sort((a, b) => a.name.localeCompare(b.name));
const deathCues = Object.values(deathVoiceCues).flat();
const deathMixCues = new Set<Sound>([...deathCues, 'playerDeath', 'deathScreen']);
const DEATH_MIX_GAIN = 0.5;
const nextDeathByVoice = new Map<keyof typeof deathVoiceCues, number>();

/** Rotates the takes within a character's voice family. */
export const playUnitDeath = (heroId: HeroId) => {
  const voice = deathVoiceOf(heroId);
  if (!voice) return;
  const cues = deathVoiceCues[voice];
  const index = nextDeathByVoice.get(voice) ?? 0;
  const cue = cues[index % cues.length];
  if (!cue) return;
  nextDeathByVoice.set(voice, index + 1);
  playSound(cue, 1, voice === 'sol' || voice === 'rio' ? .96 : .82);
};
// Keep a whole meteor shower audible without stealing slots from other combat cues.
const FIRE_CUES = { crash: ['fireCrashA', 'fireCrashB'], burnTick: ['burnTickA', 'burnTickB', 'burnTickC', 'burnTickD'] } as const satisfies Record<string, readonly Sound[]>;
const FIRE_VOICES = new Set<Sound>(['meteorExplosion', 'magicFire', ...Object.values(FIRE_CUES).flat()]);
const STACKABLE_COMBAT_CUES = new Set<Sound>([
  'swordSlashA', 'swordSlashB', 'swordKatana', 'swordParry', 'bladeHit', 'blunt', 'bluntImpact', 'arrow', 'swiftArrow', 'siegeArrow', 'arrowHit', 'shotMiss',
  'arcane', 'magicArcaneHit', 'magicIce', 'magicIceHit', 'frostShatter', 'magicLightning', 'magicLightningHit', 'stormThunderClap',
  'shock', 'shockBurst', 'poison', 'bleedBite', 'hexTrigger', 'guard', 'enemyGuard', 'invincibleBlock', 'invincibleBreak', 'pushSlide',
]);
// Keep the barrel's long tail out of the turn, UI and combat cue voice budgets.
type VoiceGroup = 'gate' | 'fire' | 'combat' | 'parry' | 'tail' | 'other';
const VOICE_LIMIT: Record<VoiceGroup, number> = { gate: 10, fire: 12, combat: 12, parry: 3, tail: 12, other: 5 };
const REPEAT_CUE_GAP_MS = 90;
type Voice = { gain: number; group: VoiceGroup; isMeteor: boolean };
const voices = new Map<HTMLAudioElement, Voice>();

/** Leave headroom as several battle transients play together. */
function updateVoiceVolumes() {
  const battleCount = [...voices.values()].filter(voice => voice.group !== 'other' && voice.group !== 'tail').length;
  const battleHeadroom = 1 / Math.sqrt(Math.max(1, battleCount));
  const volume = (volumes.sfx / 100) ** 2;
  // Keep the newest impact audible over the decaying tails of earlier meteors.
  const leadMeteor = [...voices.values()].findLast(voice => voice.isMeteor);
  for (const [sound, voice] of voices) {
    const headroom = voice.group === 'other' || voice.group === 'tail' ? 1 : voice === leadMeteor || voice.group === 'parry' ? Math.max(.9, battleHeadroom) : battleHeadroom;
    sound.volume = Math.min(1, volume * voice.gain * headroom);
  }
}

/** Release a voice without letting another cue type steal its slot. */
function reserveVoice(group: VoiceGroup) {
  const peers = [...voices].filter(([, voice]) => voice.group === group);
  if (peers.length < VOICE_LIMIT[group]) return;
  const oldest = peers[0]?.[0];
  if (oldest) {
    voices.delete(oldest);
    oldest.pause();
  }
}
const preloaded = new Map<Sound, HTMLAudioElement>();
const gateAudioPools = new Map<Sound, HTMLAudioElement[]>();
/** Warm a handful of reusable voices while the seals are still opening. */
export function prepareHeavenGateAudio() {
  for (const cue of ['gateLaunch', 'gateImpact', 'mikhaelSpearImpact'] as const) {
    if (gateAudioPools.has(cue)) continue;
    gateAudioPools.set(cue, Array.from({ length: 5 }, () => {
      const voice = new Audio();
      voice.preload = 'auto';
      voice.src = sounds[cue];
      return voice;
    }));
  }
}
const lastCue = new Map<Sound, number>();
let unlocked = false;
const subscribers = new Set<() => void>();

export const getVolume = (channel: AudioChannel) => volumes[channel];
export const subscribeVolume = (listener: () => void) => {
  subscribers.add(listener);
  return () => { subscribers.delete(listener); };
};

/** Bind once at app startup, outside React's replayable render lifecycle. */
export function installGameAudio(root: HTMLElement) {
  for (const name of ['playerIceKnockback', 'cityGateArrival', 'forestArrival', 'campfireArrival', 'innExplore', 'defensiveSpell', 'invincibleBlock', 'invincibleBreak', 'reapCast', 'doomCast', 'doomWail', 'dollSmile', 'soulDrain', 'dollPulse', 'innDrink', 'forgeHammer', 'bucketSplash', 'wellCoin', 'barrelExplosion', 'kemorAshfallDive', 'kemorDefeatTeleport', 'kemorSunLaunch', 'meteorExplosion', 'mikhaelSwordLight', 'cleansePowerUp', 'mikhaelAttackDescent', 'mikhaelSealReveal', 'enemyMajorBuff', 'pandoraReward', 'pandoraCurse', 'cervielCrack', 'cervielSeal', 'cervielBlade', 'tempestSpear', 'tempestWings', 'tempestThunder', 'tempestCharge', 'tempestSkyBreaker', 'mikhaelRaptureBeam', 'mikhaelRaptureShockwave', 'mikhaelSpearImpact', 'tempestRoar', 'legendaryFind', 'boltRelease', 'crossbowReload', 'hedgeWizardCast', 'pinTrap', 'magicBlock', 'hammerSwing', 'axeChop', 'swordSlashA', 'swordSlashB', 'swordKatana', 'swordParry', 'parryBlock', 'bladeHit', 'arrow', 'swiftArrow', 'siegeArrow', 'respec', 'arcane', 'magicFire', 'magicIce', 'magicLightning', 'cardClick', 'discard', 'shuffle', 'blunt', 'guard', 'charge', 'rush', 'backstep', 'enemyStep', 'waveDrums', 'slothFootstep', 'bossDescent', 'bossTouchdown', 'bossUncVoice', 'bossRioVoice', 'deathScreen', 'playerDeath', 'uncUltimate', 'griffonTakeoff', 'griffonDive', 'griffonDiveWhoosh', 'curse', 'hexTrigger', 'arrowHit', 'shotMiss', 'poison', 'bleedBite', 'fireCrashA', 'fireCrashB', 'burnTickA', 'burnTickB', 'burnTickC', 'burnTickD', 'magicIceHit', 'magicLightningHit', 'stormThunderClap', 'magicArcaneHit', 'shock', 'shockBurst', 'runeClick', 'victory', 'levelUp', 'heroLevelUp', 'artifactReveal', 'equip', 'shopCoinDrop', 'resultsTick', 'resultsLand', 'resultsFinale', 'unequip', 'imbue', 'pushSlide', 'potion', 'hoverTick', 'targetPick', 'cardHover', 'turnEnd', 'conquestOpen', 'conquestStart', 'bluntImpact', 'guardSet', 'armorUp', 'heal', 'buffMinor', 'buffMajor', 'utilityCue', ...deathCues] as const) {
    if (preloaded.has(name)) continue;
    const cue = new Audio();
    cue.preload = 'auto';
    cue.src = sounds[name];
    preloaded.set(name, cue);
  }
  const unlock = () => { unlocked = true; };
  root.addEventListener('pointerup', unlock);
  root.addEventListener('keydown', unlock);
  root.addEventListener('pointerover', event => {
    if (!unlocked || (event.pointerType !== 'mouse' && event.pointerType !== 'pen') || event.buttons !== 0) return;
    const selector = 'button, a[href], summary, input, select, [role="button"], [role="tab"], [role="menuitem"], [role="option"], [data-hero-uid]';
    const target = event.target instanceof Element ? event.target.closest(selector) : null;
    if (!target || !root.contains(target) || target.closest('[inert], :disabled, [aria-disabled="true"]')) return;
    if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return;
    const card = target.hasAttribute('data-card-size') || target.hasAttribute('data-card-id');
    playSound(card ? 'cardHover' : 'hoverTick', .96, card ? .29 : .34);
  });
  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('button, a[href], summary, [role="button"], [role="tab"], [role="menuitem"], [role="option"], input[type="checkbox"], input[type="radio"], select') : null;
    if (!button || !root.contains(button) || button.closest('[inert], :disabled, [aria-disabled="true"]')) return;
    if (button.closest('.carry-bag-source')) return;
    if (button.hasAttribute('data-card-size')) {
      const { rate, gain } = uiClickMix(.48, false);
      playSound('cardClick', rate, gain);
      return;
    }
    if (button.matches('[data-move], [data-hero-uid], .table-end, [data-own-sound]')) return;
    const label = (button.getAttribute('aria-label') ?? button.getAttribute('title') ?? button.textContent ?? '').trim();
    const closes = button.getAttribute('data-ui-audio') === 'close' || /^(?:close|dismiss|cancel|leave|back|exit)(?:$|\b)/i.test(label);
    if (button.closest('.trait-spiral, .cs-skill-tree, .cs-pages') && !closes) {
      const { rate, gain } = uiClickMix(.68, false);
      playSound('runeClick', rate, gain);
      return;
    }
    const { rate, gain } = uiClickMix(.65, closes);
    playSound('menu', rate, gain);
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { for (const sound of voices.keys()) sound.pause(); voices.clear(); }
  });
}

export function setVolume(channel: AudioChannel, value: number) {
  volumes[channel] = Math.max(0, Math.min(100, value));
  try { localStorage.setItem(storageKey(channel), String(volumes[channel])); } catch { /* Session only. */ }
  if (channel === 'sfx') updateVoiceVolumes();
  subscribers.forEach(notify => notify());
}

/** Limit overlapping voices and group repeated hits from a single animation frame. */
// --- HAMMER BURSTS ---
/** Short bursts cut from Sam's hammering clip: 2, 3 and 4 strikes. */
const HAMMER_BURSTS = ['forgeHammering1', 'forgeHammering2', 'forgeHammering3'] as const;

/** One random hammering burst: the smith's idle work and every Imbue being pressed into a card. */
export function playHammerBurst(gain = .5) {
  const burst = HAMMER_BURSTS[Math.floor(Math.random() * HAMMER_BURSTS.length)] ?? 'forgeHammering1';
  // A small pitch wobble keeps repeats from sounding copied.
  playSound(burst, .94 + Math.random() * .12, gain);
}

/** A Magic card that protects you instead of attacking: Guard, Invincible, Protection and the like, with no Damage. */
const isDefensiveSpell = (card: ReturnType<typeof getCard>): boolean =>
  !card.effects.some(effect => effect.kind === 'damage') &&
  card.effects.some(effect => effect.kind === 'guard' || effect.kind === 'protect' || (effect.kind === 'buff' && DEFENSIVE_BUFFS.has(effect.buff)));
const DEFENSIVE_BUFFS: ReadonlySet<string> = new Set(['invincible', 'reflect', 'thorns', 'brace', 'reinforce', 'fortify', 'armor']);

export function playSound(name: Sound, rate = 1, gain = 1, onFinished?: () => void) {
  if (!volumes.sfx || document.hidden) { onFinished?.(); return; }
  const now = performance.now();
  const gate = name === 'gateLaunch' || name === 'gateImpact' || name === 'mikhaelSpearImpact';
  const group = name === 'parryBlock' ? 'parry' : name === 'barrelExplosion' ? 'tail' : gate ? 'gate' : FIRE_VOICES.has(name) ? 'fire'
    : STACKABLE_COMBAT_CUES.has(name) ? 'combat' : 'other';
  if (group === 'other') {
    if (now - (lastCue.get(name) ?? -Infinity) < REPEAT_CUE_GAP_MS) { onFinished?.(); return; }
    lastCue.set(name, now);
  }
  reserveVoice(group);
  const pool = gate ? gateAudioPools.get(name) : undefined;
  // End notifications may lag when frames are busy. Reuse the oldest voice
  // of this cue rather than allocate another decoder mid-barrage.
  const cached = pool?.find(voice => !voices.has(voice))
    ?? (pool ? [...voices.keys()].find(voice => pool.includes(voice)) : preloaded.get(name));
  const voice = cached && (gate || !voices.has(cached)) ? cached : new Audio(sounds[name]);
  if (gate && voices.has(voice)) { voice.pause(); voices.delete(voice); }
  if (voice.currentTime > 0) voice.currentTime = 0;
  const mixedGain = deathMixCues.has(name) ? gain * DEATH_MIX_GAIN : gain;
  const entry: Voice = { gain: mixedGain, group, isMeteor: name === 'meteorExplosion' };
  voices.set(voice, entry);
  updateVoiceVolumes();
  voice.playbackRate = rate;
  voice.preservesPitch = false;
  const release = () => {
    if (voices.get(voice) !== entry) return;
    voices.delete(voice);
    updateVoiceVolumes();
  };
  const finish = () => {
    if (voices.get(voice) !== entry) return;
    release();
    onFinished?.();
  };
  voice.onended = finish;
  voice.onerror = onFinished ? finish : null;
  void voice.play().catch(finish);
  return () => {
    if (voices.get(voice) !== entry) return;
    voice.pause();
    release();
  };
}

/** One non-looping score, owned by the boss Spoils screen and mixed by Music volume. */
export function playBossSpoilsMusic() {
  const clip = new Audio(bossSpoilsScoreUrl);
  const sync = () => {
    clip.volume = .82 * (getVolume('music') / 100) ** 2;
    if (document.hidden || clip.volume === 0) clip.pause();
    else if (clip.paused && !clip.ended) void clip.play().catch(() => {});
  };
  const unsubscribe = subscribeVolume(sync);
  const stop = () => {
    unsubscribe();
    document.removeEventListener('visibilitychange', sync);
    clip.pause();
    clip.onended = null;
  };
  clip.onended = stop;
  document.addEventListener('visibilitychange', sync);
  sync();
  return stop;
}

/** Separate the snappy launch from the deeper contact; accent the start of each burst. */
export function playHeavenGateCue(moment: 'launch' | 'impact', index: number, apostles = false) {
  const rate = (moment === 'launch' ? 1.14 : 1) + ((index * 7) % 13 - 6) * .016;
  const accent = heavenGateAccented(index);
  const cue = moment === 'launch' ? 'gateLaunch' : apostles ? 'mikhaelSpearImpact' : 'gateImpact';
  return playSound(cue, rate,
    moment === 'launch' ? (accent ? .82 : .66) : (accent ? .96 : .79));
}

/** ElevenLabs bedrock rumble: one loop per Sloth wind-up, controlled by the SFX slider. */
export function playSlothChargeRumble() {
  const audio = new Audio(slothRumbleUrl);
  audio.loop = true;
  const sync = () => {
    audio.volume = .58 * (getVolume('sfx') / 100) ** 2;
    if (document.hidden || audio.volume === 0) audio.pause();
    else if (audio.paused) void audio.play().catch(() => {});
  };
  const unsubscribe = subscribeVolume(sync);
  document.addEventListener('visibilitychange', sync);
  sync();
  return () => {
    unsubscribe();
    document.removeEventListener('visibilitychange', sync);
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  };
}

function createLoopBed(url: string, gains: readonly number[], volumeCurve = 2, attackMs = 230) {
  const audio = new Audio(url);
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 0;
  let frame = 0;
  let level = 0;
  const sync = () => {
    cancelAnimationFrame(frame);
    const target = document.hidden ? 0 : (gains[level] ?? 0) * (getVolume('sfx') / 100) ** volumeCurve;
    if (document.hidden) {
      audio.volume = 0;
      audio.pause();
      return;
    }
    if (target > 0 && audio.paused) void audio.play().catch(() => {});
    if (target === 0 && audio.paused) return;
    const start = audio.volume;
    const startedAt = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / (target > start ? attackMs : 440));
      audio.volume = start + (target - start) * progress;
      if (progress < 1) frame = requestAnimationFrame(step);
      else if (target === 0) {
        audio.pause();
        if (level === 0) audio.currentTime = 0;
      }
    };
    frame = requestAnimationFrame(step);
  };
  // A loop started by a scripted enemy turn may need a player gesture to unlock playback.
  const retry = () => { if (level > 0 && audio.paused) sync(); };
  const unsubscribe = subscribeVolume(sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pointerdown', retry);
  window.addEventListener('keydown', retry);
  return {
    setLevel(next: number) {
      if (level === next) return;
      level = next;
      sync();
    },
    dispose() {
      cancelAnimationFrame(frame);
      unsubscribe();
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pointerdown', retry);
      window.removeEventListener('keydown', retry);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
  };
}

/** Rain is battle-scoped and follows the existing SFX slider, including mute. */
export function startRioRainBed() {
  const rain = createLoopBed(rioStormRainUrl, [0, .68], 1, 4000);
  rain.setLevel(1);
  return rain.dispose;
}

// The trimmed and crossfaded ElevenLabs clip loops sample-exactly in Web Audio.
function createKemorRumble() {
  let context: AudioContext | undefined;
  let buffer: Promise<AudioBuffer> | undefined;
  let voice: { source: AudioBufferSourceNode; gain: GainNode } | undefined;
  let level = 0;
  let stopped = false;
  let stopTimer: number | undefined;
  const stopVoice = () => {
    voice?.source.stop();
    voice?.source.disconnect();
    voice?.gain.disconnect();
    voice = undefined;
  };
  const target = () => document.hidden ? 0 : ([0, .28, .80, 1][level] ?? 0) * getVolume('sfx') / 100;
  const sync = () => {
    window.clearTimeout(stopTimer);
    const volume = target();
    if (voice && context) {
      const gain = voice.gain.gain;
      const now = context.currentTime;
      gain.cancelAndHoldAtTime(now);
      gain.linearRampToValueAtTime(volume, now + (volume === 0 ? .44 : .23));
      if (volume === 0) stopTimer = window.setTimeout(stopVoice, 470);
    }
    if (volume === 0 || stopped) return;
    context ??= new AudioContext();
    const ctx = context;
    void ctx.resume().catch(() => {});
    if (voice) return;
    buffer ??= fetch(kemorSunRumbleUrl).then(response => {
      if (!response.ok) throw new Error('Rumble audio unavailable');
      return response.arrayBuffer();
    }).then(bytes => ctx.decodeAudioData(bytes)).catch(error => {
      buffer = undefined;
      throw error;
    });
    void buffer.then(decoded => {
      if (stopped || voice || target() === 0) return;
      const gain = ctx.createGain();
      const source = ctx.createBufferSource();
      source.buffer = decoded;
      source.loop = true;
      source.connect(gain).connect(ctx.destination);
      gain.gain.value = 0;
      source.start();
      voice = { source, gain };
      sync();
    }).catch(() => {});
  };
  const retry = () => { if (level > 0 && context?.state !== 'running') sync(); };
  const unsubscribe = subscribeVolume(sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pointerdown', retry);
  window.addEventListener('keydown', retry);
  return {
    setLevel(next: number) {
      if (next === level) return;
      level = next;
      sync();
    },
    dispose() {
      stopped = true;
      window.clearTimeout(stopTimer);
      unsubscribe();
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('pointerdown', retry);
      window.removeEventListener('keydown', retry);
      stopVoice();
      if (context) void context.close().catch(() => {});
    },
  };
}

/** Fire through the charge, with a dedicated ElevenLabs seismic loop under the larger sun. */
export function createKemorSunAmbience() {
  const fire = createLoopBed(kemorSunAmbienceUrl, [0, .2, .33, .48]);
  const rumble = createKemorRumble();
  return {
    setLevel(level: number) { fire.setLevel(level); rumble.setLevel(level); },
    dispose() { fire.dispose(); rumble.dispose(); },
  };
}

// --- PANIC AMBIENCE ---
/** Panic's crowd bed: heavily muffled in the file, and quiet under the fight. */
const PANIC_AMBIENCE_GAIN = .22;
const PANIC_FADE_IN_S = .6;
const PANIC_FADE_OUT_S = 1.6;
/** How long the cast alone keeps the crowd up, until Panic's Lasting takes over the hold. */
const PANIC_CAST_HOLD_MS = 6000;

/**
 * Why Web Audio: an <audio> element pauses for a few ms at every loop
 * point, which Sam heard as a seam. An AudioBufferSource loops sample-
 * exact, and the file itself is cut with a 1.4 s equal-power crossfade
 * from its tail into its head, so the loop point has no click or jump.
 */
let panicContext: AudioContext | undefined;
let panicBuffer: Promise<AudioBuffer> | undefined;
let panicVoice: { source: AudioBufferSourceNode; gain: GainNode } | undefined;
let panicHolds = 0;

/** Target loudness for the crowd: SFX slider squared, silent while the tab is hidden. */
const panicLevel = () => document.hidden ? 0 : PANIC_AMBIENCE_GAIN * (getVolume('sfx') / 100) ** 2;

/** Ramps the playing crowd toward `level` over `seconds`. */
function rampPanic(level: number, seconds: number) {
  if (!panicContext || !panicVoice) return;
  const { gain } = panicVoice.gain;
  const now = panicContext.currentTime;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(gain.value, now);
  gain.linearRampToValueAtTime(level, now + seconds);
}

/** Starts the gapless loop at silence and fades it in (no-op when already playing). */
async function startPanicLoop() {
  panicContext ??= new AudioContext();
  panicBuffer ??= fetch(panicAmbienceUrl).then(response => response.arrayBuffer())
    .then(data => panicContext!.decodeAudioData(data));
  const buffer = await panicBuffer.catch(() => undefined);
  if (!buffer || panicVoice || panicHolds === 0) return;
  void panicContext.resume();
  const gain = panicContext.createGain();
  gain.gain.value = 0;
  gain.connect(panicContext.destination);
  const source = panicContext.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.connect(gain);
  source.start();
  panicVoice = { source, gain };
  rampPanic(panicLevel(), PANIC_FADE_IN_S);
}

/** Fades the loop out, then stops and frees it, unless a new hold arrived meanwhile. */
function stopPanicLoop() {
  const voice = panicVoice;
  if (!voice) return;
  rampPanic(0, PANIC_FADE_OUT_S);
  window.setTimeout(() => {
    if (panicHolds > 0 || panicVoice !== voice) return;
    voice.source.stop();
    voice.gain.disconnect();
    panicVoice = undefined;
  }, PANIC_FADE_OUT_S * 1000 + 50);
}

/** Keeps the crowd level in step with the SFX slider and tab visibility. */
const syncPanicLevel = () => rampPanic(panicLevel(), .15);
subscribeVolume(syncPanicLevel);
document.addEventListener('visibilitychange', syncPanicLevel);

/**
 * Holds Panic's crowd on: it plays while at least one hold is open. The
 * cast takes a short hold so the crowd starts the moment Panic activates;
 * CombatView holds it for as long as Panic's Lasting is in play.
 * Returns the release.
 */
export function holdPanicAmbience() {
  panicHolds += 1;
  if (panicVoice) rampPanic(panicLevel(), PANIC_FADE_IN_S);
  else void startPanicLoop();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    panicHolds -= 1;
    if (panicHolds === 0) stopPanicLoop();
  };
}

// --- SOUL DRAIN ---
/**
 * Where the final gulp starts in Sam's soul-suck file (ms). The file is
 * his recording with the long pause before the gulp cut to 120 ms.
 */
const SOUL_DRAIN_GULP_MS = 1050;

/**
 * Consume Curses: the reversed soul-suck plays while the banshees fly
 * out of the target, started so its gulp lands as the last one reaches
 * you (`landsAfterMs` from now), just before the heal.
 */
export function playSoulDrain(landsAfterMs: number) {
  window.setTimeout(() => playSound('soulDrain', 1, .9), Math.max(0, landsAfterMs - SOUL_DRAIN_GULP_MS));
}

export const playShopCoinDrop = () => playSound('shopCoinDrop', 1, .58);

/** Black Note keeps Hex's recordings but lowers the pitch, with a heavier final strike. */
export const playBlackNoteCue = (moment: 'cast' | 'kill') => moment === 'cast'
  ? playSound('curse', .78, .76)
  : playSound('hexTrigger', .7, .7);

export const playDraw = () => playSound('draw');

// --- FIRE CUES ---
const nextFireTake = new Map<keyof typeof FIRE_CUES, number>();

/** Fireball landing (crash, then lingering ground flames) or a Burn tick crackle. */
export function playFireCue(moment: keyof typeof FIRE_CUES, gain: number) {
  const takes = FIRE_CUES[moment];
  const index = nextFireTake.get(moment) ?? 0;
  nextFireTake.set(moment, index + 1);
  return playSound(takes[index % takes.length] ?? takes[0], 1, gain);
}

// HEAVY SWINGS: blunt attacks alternate the war hammer and the battle-axe chop;
// their contact recording still plays on impact.
const HEAVY_SWINGS = ['hammerSwing', 'axeChop'] as const;
let heavySwingTurn = 0;

/** Play the next blunt weapon swing. */
export function playHeavySwing(rate = 1) {
  return playSound(HEAVY_SWINGS[heavySwingTurn++ % HEAVY_SWINGS.length]!, rate, .7);
}

// SWORD SWINGS: light swings rotate through Sam's slashes so repeats don't sound identical;
// heavy swings (12+ damage) ring with the magical parry.
const SWORD_SLASHES = ['swordSlashA', 'swordSlashB', 'swordKatana'] as const;
let swordSlashTurn = 0;

/** Play one sword swing; heavy blows get the parry ring. */
export function playSwordSwing(heavy = false, rate = 1) {
  if (heavy) return playSound('swordParry', 1, .7);
  const slash = SWORD_SLASHES[swordSlashTurn++ % SWORD_SLASHES.length]!;
  return playSound(slash, rate, slash === 'swordKatana' ? .78 : .62);
}

/** Give critical impacts a modest boost without exceeding full volume. */
export const impactGain = (gain: number, isCritical?: boolean): number =>
  isCritical ? Math.min(1, gain * 1.15) : gain;

/** Use Ruin's recording when a Knockback lands, regardless of the attack type. */
export const playKnockbackImpact = (gain = .82) => playCombatImpact('melee', undefined, 'blunt', gain, true);

/** Play a short contact cue when the animation registers damage. */
export function playCombatImpact(type?: CardType, element?: MagicElement, edge?: MeleeEdge, gain = .76, heavy = false, light = false) {
  if (type === 'melee' && edge === 'sharp') return playSound('bladeHit', heavy ? .92 : 1, gain);
  if (type === 'melee') return playSound('bluntImpact', heavy ? .84 : light ? 1.31 : 1.03, gain);
  if (type === 'range') return playSound('arrowHit', 1, gain);
  if (type === 'magic') {
    if (element === 'fire') return playFireCue('crash', gain);
    const hit = element === 'ice' ? 'magicIceHit' : element === 'lightning' ? 'magicLightningHit' : 'magicArcaneHit';
    return playSound(hit, 1, hit === "magicArcaneHit" ? gain * .72 : gain);
  }
  if (type === 'curse') return playSound('hexTrigger', 1, gain);
  return playSound('blunt', 1, gain);
}

type BurstEvent = { kind: string; tick?: 'hex' | 'poison' | 'burn' | undefined; shockStacks?: number };

export function playAfflictionBurst({ kind, tick, shockStacks = 0 }: BurstEvent) {
  if (kind === 'shockBurst') return playSound('shockBurst', 1, [.88, .92, .96, 1][effectTierOf(shockStacks)]);
  if (kind === 'bleedBite') return playSound('bleedBite', 1, .58);
  if (tick === 'hex') return playSound('hexTrigger', 1, .69);
  if (tick === 'burn') return playFireCue('burnTick', .49);
  if (kind === 'miss') return playSound('shotMiss', 1, .8);
  if (tick === 'poison') return playSound('poison', 1, .55);
  if (kind === 'poison') return playSound('poison', 1, .73);
}

/** Shock cards share a single action cue, regardless of how they deliver it. */
export function usesShockCue(card: ReturnType<typeof getCard>) {
  return card.effects.some(effect =>
    effect.kind === 'shock' || (effect.kind === 'amplify' && effect.status === 'shock')
  );
}

/** Use the card's material and element, with individual accents for signature effects. */
// --- CURSE ECHOES ---
/** Pitches for each extra target's curse cue: alternating up and down, so a chorus never repeats one note. */
const CURSE_ECHO_RATES = [1.16, .87, 1.32, .77, 1.48] as const;
/** Gap between echoes (ms); past REPEAT_CUE_GAP_MS so none is dropped. */
const CURSE_ECHO_GAP_MS = 110;

/** A curse on several targets: one more curse cue per extra target, each at its own pitch. */
export function playCurseEchoes(targetCount: number) {
  for (let i = 1; i < targetCount; i++) {
    const rate = CURSE_ECHO_RATES[(i - 1) % CURSE_ECHO_RATES.length]!;
    window.setTimeout(() => playSound('curse', rate, .7), i * CURSE_ECHO_GAP_MS);
  }
}

/** Cursed Doll's smile on cast: muffled in the file and played quiet. */
const DOLL_SMILE_GAIN = .4;


// --- LASTING PULSES ---
/** Sounds a Lasting card makes each time it goes off on a later turn. */
const LASTING_PULSE_SOUNDS: Partial<Record<CardId, { name: Sound; gain: number }>> = {
  bloodTithe: { name: 'dollPulse', gain: .8 },
};

/** Plays a Lasting card's own pulse sound, if it has one. */
export function playLastingPulseSound(id: CardId) {
  const cue = LASTING_PULSE_SOUNDS[id];
  if (cue) playSound(cue.name, 1, cue.gain);
}

/** The drowned wail under Doom's cast: a muted bed, not a lead. */
const DOOM_WAIL_GAIN = .35;

/** Plays a card's own cast cue, if it has one (true when it did). */
function playOwnCardCue(id: CardId): boolean {
  switch (id) {
    case 'rainOfCoals': playSound('dragonfire', 1, .86); return true;
    // Reap casts with Sam's necromantic spell; its Hex damage still gets its cue at contact.
    case 'reap': playSound('reapCast', 1, .85); return true;
    // Force Reap: the same spell pitched down, heavier for the shove.
    case 'forceReap': playSound('reapCast', .8, .9); return true;
    // Doom casts with Sam's cinematic cue under its banshee swarm, with a
    // drowned wail layered underneath (low-passed in the file, played quiet).
    case 'doom':
      playSound('doomWail', 1, DOOM_WAIL_GAIN);
      playSound('doomCast', 1, .9);
      return true;
    // Cursed Doll: a muffled sinister smile under the usual curse cue.
    case 'bloodTithe':
      playSound('dollSmile', 1, DOLL_SMILE_GAIN);
      playSound('curse', 1, .83);
      return true;
    // Panic: the crowd starts on cast; its Lasting then keeps it going.
    case 'winterTithe':
      window.setTimeout(holdPanicAmbience(), PANIC_CAST_HOLD_MS);
      playSound('curse', 1, .83);
      return true;
  }
  return false;
}

export function playCardSound(id: CardId) {
  const card = getCard(id);
  // A card with its own cue (below) plays it first; the generic cues
  // (Disrupt, Shock, Armor) used to win and hid Panic's crowd on cast.
  if (playOwnCardCue(id)) return;
  if (card.effects.some(effect => effect.kind === 'disrupt')) return playSound('curse', 1, .83);
  if (usesShockCue(card)) return playSound('shock', 1, .84);
  // Armor plays on the actual status gain in CombatView, not on card selection.
  if (card.effects.some(effect => effect.kind === 'armor')) return;
  switch (id) {
    case 'blackNote': return; // Its accepted cast and confirmed kill own both cues.
    case 'arrowShot': case 'volley': case 'venomDart': return playSound('swiftArrow', 1.12, .85);
    case 'healingPotion': case 'rushPotion': case 'swiftTonic': case 'antidote': return playSound('potion');
  }
  switch (card.type) {
    case 'melee': return card.edge === 'sharp'
      ? playSwordSwing(card.effects.some(effect => effect.kind === 'damage' && effect.amount >= 12), card.cost <= 1 ? 1.08 : 1)
      : playHeavySwing(card.cost <= 1 ? 1.08 : 1);
    case 'range': return playSound('arrow');
    case 'magic':
      if (card.element === 'healing') return; // Sound follows restored HP.
      // DEFENSIVE SPELLS (Arcane Shell, Hexagonal Matrix): no Damage, only Guard or a protective buff.
      if (isDefensiveSpell(card)) return playSound('defensiveSpell', 1, .85);
      // Fire casts with the regular spell sound; its crash plays on impact.
      return playSound(card.element === 'ice' ? 'magicIce' : card.element === 'lightning' ? 'magicLightning' : 'arcane');
    case 'curse': return playSound('curse', 1, .83);
    case 'defend':
      // The Guard gain itself is sounded in CombatView.
      if (card.effects.some(effect => effect.kind === 'guard')) return;
      return playSound('guardSet', 1, .8);
    case 'imbue': return playSound('imbue');
    case 'movement':
      if (card.effects.every(effect => effect.kind === 'rush')) return;
      return playSound('move');
    case 'buff': {
      const statGains = card.effects.filter(effect => effect.kind === 'buff' || effect.kind === 'wrath');
      const major = card.cost >= 2 || card.rarity === 'rare' || card.rarity === 'epic' || card.rarity === 'legendary' || statGains.length > 1;
      return playSound(major ? 'buffMajor' : 'buffMinor', 1, major ? .85 : .74);
    }
    case 'utility':
      if (card.effects.some(effect => effect.kind === 'heal')) return;
      if (card.effects.some(effect => effect.kind === 'draw')) return playSound('draw', 1.1, .75);
      return playSound('utilityCue');
  }
}

// --- QUEST ACCEPTED ---
/** "Quest accepted": a bright chime (the level-up fanfare pitched up) over a soft commit click. */
// ARTIFACT REVEAL: each offer row gets its own pitch, so the three gifts sound distinct.
const ARTIFACT_REVEAL_TONES = [.84, 1, 1.19] as const;

/** Play the magical reveal tuned to the clicked offer's row. */
export function playArtifactReveal(row: number) {
  playSound('artifactReveal', ARTIFACT_REVEAL_TONES[row % ARTIFACT_REVEAL_TONES.length], .8);
}

export function playQuestAccepted() {
  playSound('levelUp', 1.2, .75);
  playSound('equip', 1.1, .45);
}

// --- TRAITS SAVED ---
/** Soft confirm chime when the skill tree save locks in: a bright shimmer over a quiet paper tick. */
export function playTraitsSaved() {
  playSound('buffMinor', 1.15, .7);
  playSound('runeClick', 1, .55);
}

// --- ARMOR CLING ---
/** Armor blocks ring out in threes: two light clings, then the heavier one. */
const ARMOR_CLING_PATTERN = ['armorCling2', 'armorCling2', 'armorCling4'] as const;
let armorClingCount = 0;

/** Plays the next cling in the pattern when Armor soaks a hit. */
/** Armor block clings sit a little under full volume (Sam, 2026-12-05: "turn down a little"). */
const ARMOR_CLING_GAIN = .75;

export function playArmorCling() {
  const cling = ARMOR_CLING_PATTERN[armorClingCount % ARMOR_CLING_PATTERN.length]!;
  armorClingCount += 1;
  playSound(cling, [1, .94, 1.07, .98][(armorClingCount - 1) % 4]!, ARMOR_CLING_GAIN);
}

// --- BUILDING DOORS ---
/**
 * Each kind of building opens its own door: the same creak at its own pitch,
 * with a hint of what is inside (the forge, the shop's coins).
 * Keyed by the visit button's label. Curios (Explore) walk in with low footsteps,
 * and leaving the area closes the way with a deeper creak.
 */
const BUILDING_DOORS: Readonly<Record<string, readonly (readonly [Sound, number, number])[]>> = {
  'Enter Inn': [['doorOpen', .86, .9]],
  'Explore': [['enemyStep', .8, .7]],
  'Leave area': [['doorOpen', .9, .85]],
  'Enter Rest Site': [['doorOpen', .78, .75]],
  'Enter Blacksmith': [['doorOpen', .95, .85], ['forgeHammer', 1, .35]],
  'Enter Shop': [['doorOpen', 1.12, .8], ['shopCoinDrop', 1.05, .35]],
  // The home menu Shop button plays only the door: no menu click, no coin drop.
  'Open Shop Door': [['doorOpen', 1.12, .8]],
  'Enter building': [['doorOpen', 1.04, .85]],
};

/** Plays the door for a building visit; other visits (skirmish, explore) stay silent. */
export function playDoorFor(visitLabel: string) {
  for (const [sound, rate, gain] of BUILDING_DOORS[visitLabel] ?? []) playSound(sound, rate, gain);
}

// --- BATTLE START ---
/** The click and the switch into combat can both start a battle; only the first one sounds. */
const BATTLE_START_DEDUPE_MS = 2500;
let lastBattleStartAt = -Infinity;

/** Sounds a battle starting: "Steel Ready", or the boss fanfare for a boss fight. */
export function playBattleStart(boss = false) {
  const now = performance.now();
  if (now - lastBattleStartAt < BATTLE_START_DEDUPE_MS) return;
  lastBattleStartAt = now;
  playSound(boss ? 'bossBattleStart' : 'battleStart', 1, .9);
}
