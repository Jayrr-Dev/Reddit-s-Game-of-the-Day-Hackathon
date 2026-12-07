import type { HeroId } from './heroes.ts';
import type { SandboxScenario } from './sandbox.ts';
import type { GodlyBlessingTier } from './godlyBlessing.ts';

// --- TYPES ---
/** [key, name, blurb, heroIds]; the first id is the lead boss. */
type SectionRow = readonly [string, string, string, readonly HeroId[]];

// --- BOSS SUPPORT ---
/**
 * Bosses fighting with their region's own units (Sam, 2026-12-07): one boss
 * with 3-4 supports, or a region's two bosses with 2. Each unit's own
 * placement puts melee in front of the boss and ranged/mage/support behind.
 * Mikhael never gets help (Sam: he always fights solo).
 */
const BOSS_SUPPORT = [
  [
    ['cambiel-court', "Cambiel's Court", 'Cambiel fights behind a shield and squire, with an archer and priest at the back.', ['grandangelCambiel', 'shieldmaiden', 'squire', 'archer', 'priest']],
    ['greed-and-cambiel', 'Greed and Cambiel', 'Greed and Cambiel share the field, guarded by a halberdier and a bard.', ['grandangelCambiel', 'greed', 'gildedHalberdier', 'bard']],
  ],
  [
    ['geonosis-host', "Geonosis's Host", 'Geonosis leads a warden and spearman, with a witch and priest behind.', ['grandangelGeonosis', 'glacierWarden', 'frostbornSpearman', 'rimeWitch', 'hearthPriest']],
    ['sloth-and-geonosis', 'Sloth and Geonosis', 'Sloth and Geonosis wake together behind a warden, with a priest at the back.', ['grandangelGeonosis', 'sloth', 'glacierWarden', 'hearthPriest']],
  ],
  [
    ['raziel-grove', "Raziel's Grove", 'Raziel holds the grove with a warden and bladedancer, and an archer and druid behind.', ['grandangelRaziel', 'groveWarden', 'elfBladedancer', 'elfArcher', 'druid']],
    ['envy-and-raziel', 'Envy and Raziel', 'Envy and Raziel hunt together, covered by a sapling and a druid.', ['grandangelRaziel', 'envy', 'entSapling', 'druid']],
  ],
  [
    ['cerviel-order', "Cerviel's Order", 'Cerviel marches with a templar and penitent, and an oracle and choir behind.', ['cervielSword', 'templar', 'penitentBlade', 'sevenEyedOracle', 'choirNun']],
    ['cerviel-and-khan', 'Cerviel and Khan', 'Cerviel and General Khan fight side by side, backed by a battle nun and a choir nun.', ['cervielSword', 'twinAxeKnight', 'battleNun', 'choirNun']],
  ],
  [
    ['zadkiel-forge', "Zadkiel's Forge", 'Zadkiel rules from behind a shieldbearer and miner, with a musketeer and rune priest.', ['zadkielOfDominations', 'dwarfShieldbearer', 'dwarfMiner', 'dwarfMusketeer', 'runePriest']],
    ['gluttony-and-zadkiel', 'Gluttony and Zadkiel', 'Gluttony feasts beside Zadkiel behind a shieldbearer and a rune priest.', ['zadkielOfDominations', 'gluttony', 'dwarfShieldbearer', 'runePriest']],
  ],
  [
    ['cherubiel-choir', "Cherubiel's Choir", 'Cherubiel leads a constellation guard and star blade, with an archmage and cleric.', ['grandangelCherubiel', 'constellationGuard', 'starBlade', 'archmage', 'starCleric']],
    ['lust-and-cherubiel', 'Lust and Cherubiel', 'Lust and Cherubiel dance under the stars behind a guard and a cleric.', ['grandangelCherubiel', 'lust', 'constellationGuard', 'starCleric']],
  ],
  [
    ['uriel-legion', "Uriel's Legion", 'Uriel leads a royal guard and spearman, with a sun mage and priest behind.', ['archangelUriel', 'royalGuard', 'duneSpearman', 'sunMage', 'sunPriest']],
    ['pride-and-uriel', 'Pride and Uriel', 'Pride and Uriel stand together behind a royal guard and a sun priest.', ['archangelUriel', 'pride', 'royalGuard', 'sunPriest']],
  ],
  [
    ['zeruel-eclipse', "Zeruel's Eclipse", 'Zeruel holds the sky behind sun and moon knights, with a mage and tamer.', ['archangelZeruel', 'sunKnight', 'moonKnight', 'eclipseMage', 'dragonTamer']],
    ['zeruel-and-fulgur', 'Zeruel and Fulgur', 'Zeruel and Fulgur ride together behind a moon knight and an eclipse mage.', ['archangelZeruel', 'fulgurDragonknight', 'moonKnight', 'eclipseMage']],
  ],
] as const satisfies readonly (readonly SectionRow[])[];

/**
 * Sam: "mix it up" by blessing some weaker bosses. The early region bosses
 * are the weakest next to their own escorts (lowest power ratio), so they
 * get a Godly Blessing on the lead boss slot; everyone else stays plain.
 */
const BOSS_BLESSINGS: Readonly<Record<string, readonly (GodlyBlessingTier | 0)[]>> = {
  'cambiel-court': [2],
  'geonosis-host': [2],
  'raziel-grove': [1],
  'greed-and-cambiel': [1, 1],
};

// --- TERRAIN ---
/**
 * City obstacles in training (Sam, 2026-12-07): per region a Gate with
 * defenders, a Wall with a siege engine, and a Blockage before a ranged
 * squad. Obstacle HP already grows by region (obstacles.ts).
 */
const TERRAIN = [
  [
    ['lowlands-gate', 'Lowlands Gate', 'A shield and squire hold the gate while an archer shoots over it.', ['gate', 'shieldmaiden', 'squire', 'archer']],
    ['lowlands-wall', 'Lowlands Wall', 'Crossbows and a ballista fire from behind the wall.', ['wall', 'squire', 'townCrossbowman', 'ballista']],
    ['lowlands-blockage', 'Lowlands Barricade', 'Archers and a wizard shoot past a barricade.', ['blockage', 'archer', 'townCrossbowman', 'hedgeWizard']],
  ],
  [
    ['glacier-gate', 'Glacier Gate', 'A warden and spearman hold the ice gate for a ranger.', ['gate', 'glacierWarden', 'frostbornSpearman', 'snowRanger']],
    ['glacier-wall', 'Glacier Wall', 'A trebuchet and whaler throw from behind an ice wall.', ['wall', 'glacierWarden', 'harpoonWhaler', 'frostTrebuchet']],
    ['glacier-blockage', 'Glacier Barricade', 'A witch, ranger and whaler fire past a snow barricade.', ['blockage', 'rimeWitch', 'snowRanger', 'harpoonWhaler']],
  ],
  [
    ['wilds-gate', 'Wilds Gate', 'A warden and bladedancer hold the grove gate for an archer.', ['gate', 'groveWarden', 'elfBladedancer', 'elfArcher']],
    ['wilds-wall', 'Wilds Wall', 'A thornpod bombard lobs over a root wall with a thorn caller.', ['wall', 'entSapling', 'thornCaller', 'thornpodBombard']],
    ['wilds-blockage', 'Wilds Barricade', 'Archer, thorn caller and druid hide behind fallen trees.', ['blockage', 'elfArcher', 'thornCaller', 'druid']],
  ],
  [
    ['threefold-gate', 'Threefold Gate', 'A templar and battle nun hold the chapel gate for an inquisitor.', ['gate', 'templar', 'battleNun', 'inquisitor']],
    ['threefold-wall', 'Threefold Wall', 'A Hymn Engine sings behind the cloister wall with an oracle.', ['wall', 'battleNun', 'hymnEngine', 'sevenEyedOracle']],
    ['threefold-blockage', 'Threefold Barricade', 'A reliquary sister, inquisitor and choir fire past the pews.', ['blockage', 'reliquarySister', 'inquisitor', 'choirNun']],
  ],
  [
    ['dominion-gate', 'Dominion Gate', 'A shieldbearer and miner hold the mine gate for a musketeer.', ['gate', 'dwarfShieldbearer', 'dwarfMiner', 'dwarfMusketeer']],
    ['dominion-wall', 'Dominion Wall', 'A dwarf cannon fires from behind a stone wall.', ['wall', 'dwarfShieldbearer', 'dwarfCrossbow', 'dwarfCannon']],
    ['dominion-blockage', 'Dominion Barricade', 'Crossbow, musket and rune priest shoot past a cart barricade.', ['blockage', 'dwarfCrossbow', 'dwarfMusketeer', 'runePriest']],
  ],
  [
    ['astral-gate', 'Astral Gate', 'A guard and star blade hold the observatory gate for an archer.', ['gate', 'constellationGuard', 'starBlade', 'starArcher']],
    ['astral-wall', 'Astral Wall', 'A starfall lens burns from behind the observatory wall.', ['wall', 'constellationGuard', 'starArcher', 'starfallLens']],
    ['astral-blockage', 'Astral Barricade', 'Archer, mage and cleric cast past fallen star-stones.', ['blockage', 'starArcher', 'astralMage', 'starCleric']],
  ],
  [
    ['dawnfire-gate', 'Dawnfire Gate', 'A royal guard and spearman hold the palace gate for a marksman.', ['gate', 'royalGuard', 'duneSpearman', 'princesMarksman']],
    ['dawnfire-wall', 'Dawnfire Wall', 'A sun mirror blazes from behind the sandstone wall.', ['wall', 'royalGuard', 'sandArcher', 'sunMirror']],
    ['dawnfire-blockage', 'Dawnfire Barricade', 'Archer, marksman and sun mage shoot past a dune barricade.', ['blockage', 'sandArcher', 'princesMarksman', 'sunMage']],
  ],
  [
    ['eclipse-gate', 'Eclipse Gate', 'Sun and moon knights hold the keep gate for a drake archer.', ['gate', 'sunKnight', 'moonKnight', 'drakeArcher']],
    ['eclipse-wall', 'Eclipse Wall', 'A dragonfire siphon breathes from behind the keep wall.', ['wall', 'drakeSquire', 'drakeArcher', 'dragonfireSiphon']],
    ['eclipse-blockage', 'Eclipse Barricade', 'Archer, eclipse mage and tamer fight past a rubble barricade.', ['blockage', 'drakeArcher', 'eclipseMage', 'dragonTamer']],
  ],
  [
    ['summit-gate', 'Summit Gate', 'A sentinel and lancer hold heaven’s gate for an angel archer.', ['gate', 'hornedSentinel', 'wingedLancer', 'angelArcher']],
    ['summit-wall', 'Summit Wall', 'A Judgment Engine fires from behind the summit wall.', ['wall', 'hornedSentinel', 'angelArcher', 'judgmentEngine']],
    ['summit-blockage', 'Summit Barricade', 'Archers and an angel mage shoot past a cloud barricade.', ['blockage', 'angelArcher', 'wingedArcher', 'angelMage']],
  ],
] as const satisfies readonly (readonly SectionRow[])[];

// --- SCENARIOS ---
/** Rows of one section as Illusion Training presets, tagged with region and section. */
const toScenarios = (pools: readonly (readonly SectionRow[])[], section: 'bossSupport' | 'terrain', prefix: string) =>
  pools.flatMap((pool, region) => pool.map(([key, name, blurb, heroIds]): SandboxScenario => ({
    id: prefix + key, name, blurb, heroIds, region, section, startsInPlace: true,
    ...(BOSS_BLESSINGS[key] && { blessings: BOSS_BLESSINGS[key] }),
  })));

export const BOSS_SUPPORT_SCENARIOS = toScenarios(BOSS_SUPPORT, 'bossSupport', 'bossSupport:');
export const TERRAIN_SCENARIOS = toScenarios(TERRAIN, 'terrain', 'terrain:');
