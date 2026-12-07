import type { HeroId } from './heroes.ts';
import type { SandboxScenario } from './sandbox.ts';

// --- TYPES ---
/** [key, name, blurb, heroIds] — same row shape as the regional pools. */
type TrainingLineupRow = readonly [string, string, string, readonly HeroId[]];

// --- LINEUPS ---
/**
 * Illusion Training-only lineups (Sam, 2026-12-07): they fill each region up
 * to 5 Easy / 4 Normal / 3 Hard / 2 Challenging / 1 Impossible next to the
 * regional pools. Story never rolls these, so REGIONAL_SCENARIO_POOLS stays
 * as it is. The difficulty label is computed (see scenarioDifficulty.ts),
 * never written here, so a stat change re-labels a lineup on its own.
 */
const TRAINING_LINEUPS = [
  [
    ['kings-road-muster', "King's Road Muster", 'A halberdier and squire hold the road while an arbalist, wizard and bard fire behind them.', ['gildedHalberdier', 'squire', 'gildedArbalist', 'hedgeWizard', 'bard']],
  ],
  [
    ['harpoon-line', 'Harpoon Line', 'A spearman holds the ice while a whaler throws from behind.', ['frostbornSpearman', 'harpoonWhaler']],
    ['hearthfire-watch', 'Hearthfire Watch', 'A spearman fights beside a hearth priest who keeps him standing.', ['frostbornSpearman', 'hearthPriest']],
    ['witchs-errand', "Witch's Errand", 'A glacier warden escorts a rime witch.', ['glacierWarden', 'rimeWitch']],
    ['trebuchet-crew', 'Trebuchet Crew', 'A warden guards a frost trebuchet.', ['glacierWarden', 'frostTrebuchet']],
    ['frozen-ford', 'Frozen Ford', 'Warden and spearman hold the ford for a whaler and a priest.', ['glacierWarden', 'frostbornSpearman', 'harpoonWhaler', 'hearthPriest']],
    ['witch-hunt', 'Witch Hunt', 'A trapper pins you down while a witch, ranger and priest work from range.', ['frostTrapper', 'rimeWitch', 'snowRanger', 'hearthPriest']],
    ['mammoth-caravan', 'Mammoth Caravan', 'A mammoth leads a warded caravan of witch, priest and ranger.', ['mammothRider', 'glacierWarden', 'rimeWitch', 'hearthPriest', 'snowRanger']],
    ['trebuchet-pass', 'Trebuchet Pass', 'A mammoth and spearman shield a trebuchet and a ranger.', ['mammothRider', 'frostbornSpearman', 'frostTrebuchet', 'snowRanger']],
    ['frostmantles-hold', "Frostmantle's Hold", 'Ragna Frostmantle holds her hall with warden, witch and priest.', ['ragnaFrostmantle', 'glacierWarden', 'rimeWitch', 'hearthPriest']],
  ],
  [
    ['warden-and-bow', 'Warden and Bow', 'A grove warden shields an elf archer.', ['groveWarden', 'elfArcher']],
    ['dancing-blades', 'Dancing Blades', 'A bladedancer strikes while a druid mends her.', ['elfBladedancer', 'druid']],
    ['sapling-shrine', 'Sapling Shrine', 'A sapling guards a druid’s shrine.', ['entSapling', 'druid']],
    ['moonlit-hunt', 'Moonlit Hunt', 'Werewolf and centaur hunt while an archer and druid back them.', ['ivoryWerewolf', 'wolfCentaur', 'elfArcher', 'druid']],
    ['heart-of-the-wilds', 'Heart of the Wilds', 'A werewolf and warden hold the grove for a thorn caller and bombard.', ['ivoryWerewolf', 'groveWarden', 'thornCaller', 'thornpodBombard']],
    ['alpha-moon', 'Alpha Moon', 'The pack leaders charge under thorns and druid magic.', ['ivoryWerewolf', 'wolfCentaur', 'thornCaller', 'druid']],
    ['wild-hunt', 'Wild Hunt', 'Werewolf and centaur ride with a thorn caller and a bombard.', ['ivoryWerewolf', 'wolfCentaur', 'thornCaller', 'thornpodBombard']],
    ['lords-of-the-wilds', 'Lords of the Wilds', 'Every power of the Wilds stands together.', ['ivoryWerewolf', 'wolfCentaur', 'groveWarden', 'thornCaller', 'thornpodBombard', 'druid']],
  ],
  [
    ['penitent-pair', 'Penitent Pair', 'A penitent blade closes in while a reliquary sister shoots.', ['penitentBlade', 'reliquarySister']],
    ['silent-vigil', 'Silent Vigil', 'A penitent blade fights to a choir nun’s hymn.', ['penitentBlade', 'choirNun']],
    ['choir-escort', 'Choir Escort', 'A battle nun guards a choir nun.', ['battleNun', 'choirNun']],
    ['oracle-watch', 'Oracle Watch', 'A battle nun shields an oracle and a reliquary sister.', ['battleNun', 'sevenEyedOracle', 'reliquarySister']],
    ['hymn-engine', 'Hymn Engine', 'Nun and penitent guard a Hymn Engine and its choir.', ['battleNun', 'penitentBlade', 'hymnEngine', 'choirNun']],
    ['vespers-three-bells', 'Vespers of Three Bells', 'The Vesper rings her bells behind a templar wall.', ['vesperThreeBells', 'templar', 'choirNun', 'battleNun']],
    ['hymn-of-judgment', 'Hymn of Judgment', 'A Hymn Engine and choir sing while inquisitor and oracle pass judgment.', ['battleNun', 'penitentBlade', 'hymnEngine', 'inquisitor', 'sevenEyedOracle', 'choirNun']],
    ['bells-toll', 'Bells Toll', 'The Vesper leads a templar, inquisitor, oracle and choir.', ['vesperThreeBells', 'templar', 'inquisitor', 'sevenEyedOracle', 'choirNun']],
    ['grand-conclave', 'Grand Conclave', 'The whole order gathers around the Vesper of Three Bells.', ['vesperThreeBells', 'templar', 'battleNun', 'inquisitor', 'sevenEyedOracle', 'choirNun']],
  ],
  [
    ['musket-post', 'Musket Post', 'A shieldbearer covers a musketeer.', ['dwarfShieldbearer', 'dwarfMusketeer']],
    ['tunnel-pair', 'Tunnel Pair', 'A miner holds the tunnel while a crossbow fires past him.', ['dwarfMiner', 'dwarfCrossbow']],
    ['rune-blessing', 'Rune Blessing', 'A tunnel cutter fights under a rune priest’s blessing.', ['tunnelCutter', 'runePriest']],
    ['cannon-nest', 'Cannon Nest', 'A shieldbearer guards a dwarf cannon.', ['dwarfShieldbearer', 'dwarfCannon']],
    ['powder-store', 'Powder Store', 'A miner guards the powder while a musketeer and priest hold the rear.', ['dwarfMiner', 'dwarfMusketeer', 'runePriest']],
    ['shaft-defense', 'Shaft Defense', 'Miner and cutter hold the shaft for a runesmith and musketeer.', ['dwarfMiner', 'tunnelCutter', 'runesmith', 'dwarfMusketeer']],
    ['deep-forge', 'Deep Forge', 'Shield and cutter guard the forge’s runesmith and priest.', ['dwarfShieldbearer', 'tunnelCutter', 'runesmith', 'runePriest']],
    ['brassbeards-battery', "Brassbeard's Battery", 'Hilde Brassbeard commands a cannon battery.', ['hildeBrassbeard', 'dwarfShieldbearer', 'dwarfMiner', 'dwarfCannon', 'dwarfMusketeer']],
    ['throne-of-brass', 'Throne of Brass', 'Hilde Brassbeard defends her throne with cannon, musket and runes.', ['hildeBrassbeard', 'dwarfShieldbearer', 'dwarfCannon', 'runesmith', 'runePriest', 'dwarfMusketeer']],
  ],
  [
    ['lone-lens', 'Lone Lens', 'A star blade guards a starfall lens.', ['starBlade', 'starfallLens']],
    ['comet-pair', 'Comet Pair', 'A star blade screens a star archer.', ['starBlade', 'starArcher']],
    ['cleric-escort', 'Cleric Escort', 'A star blade fights beside a star cleric.', ['starBlade', 'starCleric']],
    ['lens-watch', 'Lens Watch', 'A constellation guard shields a lens and a cleric.', ['constellationGuard', 'starfallLens', 'starCleric']],
    ['griffon-patrol', 'Griffon Patrol', 'A griffon knight leads a cleric and an archer.', ['griffonKnight', 'starCleric', 'starArcher']],
    ['orrery-keepers-court', "Orrery Keeper's Court", 'The Orrery Keeper holds court with guard, archmage and cleric.', ['orreryKeeperAldric', 'constellationGuard', 'archmage', 'starCleric']],
    ['night-of-falling-stars', 'Night of Falling Stars', 'The Orrery Keeper calls a griffon to his guard and archmage.', ['orreryKeeperAldric', 'constellationGuard', 'griffonKnight', 'archmage']],
    ['griffon-wing', 'Griffon Wing', 'Two griffon knights dive under archmage, archer and cleric cover.', ['griffonKnight', 'griffonKnight', 'archmage', 'starArcher', 'starCleric']],
    ['starfall-throne', 'Starfall Throne', 'The Orrery Keeper’s full court: guard, griffon, two archmages and a cleric.', ['orreryKeeperAldric', 'constellationGuard', 'griffonKnight', 'archmage', 'archmage', 'starCleric']],
  ],
  [
    ['marksman-post', 'Marksman Post', 'A dune spearman guards the prince’s marksman.', ['duneSpearman', 'princesMarksman']],
    ['sunlit-patrol', 'Sunlit Patrol', 'A desert blade fights under a sun priest’s light.', ['desertBlade', 'sunPriest']],
    ['strider-raid', 'Strider Raid', 'A strider rider and blade raid while two shooters cover them.', ['sandStriderRider', 'desertBlade', 'sandArcher', 'princesMarksman']],
    ['sun-captains-guard', "Sun Captain's Guard", 'The Sun Captain rides with a royal guard, a strider and a priest.', ['sunCaptainAzhar', 'royalGuard', 'sandStriderRider', 'sunPriest']],
    ['sandstorm-cavalry', 'Sandstorm Cavalry', 'A strider charges behind a royal guard while mage and priest support.', ['sandStriderRider', 'royalGuard', 'sunMage', 'sunPriest']],
    ['prince-road', 'Prince Road', 'A royal escort of five guards the prince’s road.', ['royalGuard', 'duneSpearman', 'desertBlade', 'sandArcher', 'sunPriest']],
    ['desert-lords', 'Desert Lords', 'Two strider riders charge behind a royal guard, a spearman and a priest.', ['sandStriderRider', 'sandStriderRider', 'royalGuard', 'duneSpearman', 'sunPriest']],
    ['strider-charge', 'Strider Charge', 'Two strider riders charge with royal guard, priest and archer.', ['sandStriderRider', 'sandStriderRider', 'royalGuard', 'sunPriest', 'sandArcher']],
    ['the-suns-due', "The Sun's Due", 'The Sun Captain comes to collect with two guards and two striders.', ['sunCaptainAzhar', 'royalGuard', 'royalGuard', 'sandStriderRider', 'sandStriderRider', 'sunPriest']],
  ],
  [
    ['tamer-pair', 'Tamer Pair', 'A drake squire guards a dragon tamer.', ['drakeSquire', 'dragonTamer']],
    ['squire-and-bow', 'Squire and Bow', 'A drake squire screens a drake archer.', ['drakeSquire', 'drakeArcher']],
    ['sun-watch', 'Sun Watch', 'A sun knight guards a dragon tamer.', ['sunKnight', 'dragonTamer']],
    ['moon-siphon', 'Moon Siphon', 'A moon knight and squire guard a dragonfire siphon and archer.', ['moonKnight', 'dragonfireSiphon', 'drakeArcher', 'drakeSquire']],
    ['knight-errant', 'Knight Errant', 'A moon knight rides with a squire and a tamer.', ['moonKnight', 'drakeSquire', 'dragonTamer']],
    ['marshal-of-the-eclipse', 'Marshal of the Eclipse', 'The Eclipse Marshal leads sun and moon knights and a mage.', ['eclipseMarshalDaerys', 'sunKnight', 'moonKnight', 'eclipseMage']],
    ['wyvern-flight', 'Wyvern Flight', 'A wyvern rider flies over sun and moon knights and a mage.', ['wyvernRider', 'sunKnight', 'moonKnight', 'eclipseMage']],
    ['total-eclipse', 'Total Eclipse', 'Two wyverns dive while a sun knight, mage and tamer hold.', ['sunKnight', 'wyvernRider', 'wyvernRider', 'eclipseMage', 'dragonTamer']],
    ['eclipse-crown', 'Eclipse Crown', 'The Eclipse Marshal’s full host takes the field.', ['eclipseMarshalDaerys', 'sunKnight', 'moonKnight', 'wyvernRider', 'eclipseMage', 'eclipseMage']],
  ],
  [
    ['mage-guard', 'Mage Guard', 'An assassin guards an angel mage and archer.', ['angelAssassin', 'angelMage', 'angelArcher']],
    ['judgment-gate', 'Judgment Gate', 'Sentinel and lancer guard a Judgment Engine and an archer.', ['hornedSentinel', 'wingedLancer', 'judgmentEngine', 'angelArcher']],
    ['seraphs-host', "Seraph's Host", 'The Seraph leads lancer, assassin, mage and archer.', ['apollyonSeraph', 'wingedLancer', 'angelAssassin', 'angelMage', 'angelArcher']],
    ['wrath-of-heaven', 'Wrath of Heaven', 'Two sentinels and a lancer guard the Seraph.', ['hornedSentinel', 'hornedSentinel', 'wingedLancer', 'apollyonSeraph']],
    ['heavens-gate', "Heaven's Gate", 'A sentinel, two lancers and an archer escort the Seraph.', ['hornedSentinel', 'wingedLancer', 'wingedLancer', 'apollyonSeraph', 'angelArcher']],
    ['sentinel-wall', 'Sentinel Wall', 'Two sentinels and two lancers form a wall of horns and spears.', ['hornedSentinel', 'hornedSentinel', 'wingedLancer', 'wingedLancer']],
    ['last-gate', 'Last Gate', 'Heaven’s last gate: two sentinels, three lancers and the Seraph.', ['hornedSentinel', 'hornedSentinel', 'wingedLancer', 'wingedLancer', 'wingedLancer', 'apollyonSeraph']],
  ],
] as const satisfies readonly (readonly TrainingLineupRow[])[];

// --- SCENARIOS ---
/** The training-only lineups as Illusion Training presets, tagged with their region. */
export const TRAINING_LINEUP_SCENARIOS: readonly SandboxScenario[] = TRAINING_LINEUPS.flatMap((pool, region) =>
  pool.map(([key, name, blurb, heroIds]): SandboxScenario => ({
    id: 'training:' + key, name, blurb, heroIds, region, startsInPlace: true,
  })));
