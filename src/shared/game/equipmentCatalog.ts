import { BOSS_EQUIPMENT, type BossEquipmentId } from './bossEquipment.ts';
import type { Equipment } from './character.ts';

export const AZRAELS_REMEMBRANCE = 'azraels-remembrance';
export const FATEWEAVER = 'vr-a035';
export const ECLIPSE_SHELL = 'eclipse-shell';
export const UNNAMED_RING = 'unnamed-ring';
export const FERRYMAN_DUE = 'ferrymans-due';
export const BELL_OF_THE_UNBOUND = 'bell-of-the-unbound';
export const SUNCLAY_RING = 'sunclay-ring';
export const CRUCIBLE_MITT = 'crucible-mitt';
// --- VITAL BOON GEAR (SLOTH'S SANCTUM SHELF) ---
// Sam (2026-12-07): massive max HP, scaled as a percent of max HP, and sand-themed Guard.
// Never loot: they only come from Sloth's Sanctum shelf on newer runs (VITAL_BOONS_CONQUEST_VERSION).
export const HALLOWED_MARROW = 'vr-vital-hallowed-marrow';
export const SERAPHS_GIRDLE = 'vr-vital-seraphs-girdle';
export const DUNEWALL_BAND = 'vr-vital-dunewall-band';
export const SANDGLASS_AEGIS = 'vr-vital-sandglass-aegis';
export const VITAL_GEAR_IDS = [HALLOWED_MARROW, SERAPHS_GIRDLE, DUNEWALL_BAND, SANDGLASS_AEGIS] as const;
export const STARTER_AMULET_NAME = "Strung Rabbit's Foot";
export const STARTER_AMULET_FLAVOR = 'It reeks of hell. Not so lucky for the rabbit.';
// --- APPROVED EQUIPMENT CATALOG ---
// Stable IDs are additive; existing starter and shop IDs remain readable.
export const EQUIPMENT_CATALOG = [
  {
    id: HALLOWED_MARROW, name: 'Hallowed Marrow', slot: 'amulet', rarity: 'Epic', family: 'Max HP',
    description: 'Maximum HP +25% while worn. Healing received reduced by 10%.',
    bullets: ['Max HP +25%', 'Healing Received -10%'],
    art: 'vr-vital-hallowed-marrow.svg', implemented: true, lootEligible: false,
    flavor: 'A saint\'s fingerbone in silver. It still aches when the bells ring.',
    modifiers: [{ kind: 'maxHpPercentBonus', value: 25 }, { kind: 'healingReductionPercent', value: 10 }],
  }, {
    id: SERAPHS_GIRDLE, name: "Seraph's Girdle", slot: 'ring', rarity: 'Legendary', family: 'Max HP',
    description: 'Maximum HP +40% while worn. Healing received reduced by 25%.',
    bullets: ['Max HP +40%', 'Healing Received -25%'],
    art: 'vr-vital-seraphs-girdle.svg', implemented: true, lootEligible: false,
    flavor: 'Cut from the belt of an angel who would not kneel. It fits any finger. It never loosens.',
    modifiers: [{ kind: 'maxHpPercentBonus', value: 40 }, { kind: 'healingReductionPercent', value: 25 }],
  }, {
    id: DUNEWALL_BAND, name: 'Dunewall Band', slot: 'ring', rarity: 'Epic', family: 'Guard',
    description: 'Guard gained +30% while worn.',
    bullets: ['Guard gained +30%'],
    art: 'vr-vital-dunewall-band.svg', implemented: true, lootEligible: false,
    flavor: 'Basin sand packed into a ring of glass. Strike it and the grains close ranks.',
    modifiers: [{ kind: 'shieldPercent', value: 30 }],
  }, {
    id: SANDGLASS_AEGIS, name: 'Sandglass Aegis', slot: 'amulet', rarity: 'Legendary', family: 'Guard',
    description: 'Guard gained +50% while worn. Healing received reduced by 20%.',
    bullets: ['Guard gained +50%', 'Healing Received -20%'],
    art: 'vr-vital-sandglass-aegis.svg', implemented: true, lootEligible: false,
    flavor: 'The sand never runs out. It only runs between you and the blade.',
    modifiers: [{ kind: 'shieldPercent', value: 50 }, { kind: 'healingReductionPercent', value: 20 }],
  },
  {
    id: BELL_OF_THE_UNBOUND, name: 'Bell of the Unbound', slot: 'amulet', rarity: 'Epic', family: 'Guard',
    description: 'Start the first turn of each fight with 16 Guard. Reserve Energy capacity reduced by 1 (minimum 0).',
    bullets: ['Turn 1: 16 Guard', 'Reserve Energy -1'],
    art: 'starter-strung-rabbits-foot.svg', implemented: true, lootEligible: false,
    flavor: 'Its clapper has gone. The cage still answers it.',
    modifiers: [{ kind: 'fightOpeningGuard', value: 16 }, { kind: 'reserveReduction', value: 1 }],
  }, {
    id: CRUCIBLE_MITT, name: 'Crucible Mitt', slot: 'amulet', rarity: 'Epic', family: 'Blunt',
    description: 'First successful Blunt hit each fight grants 18 Guard. Healing received during combat is reduced by 10% while equipped.',
    bullets: ['First successful Blunt hit each fight: Guard +18', 'Combat Healing Received -10%'],
    art: 'vr-r023-rivet.svg', implemented: true, lootEligible: false,
    flavor: 'The glove holds a handprint that never cools.',
    modifiers: [{ kind: 'crucibleFirstBluntGuard', value: 18 }, { kind: 'combatHealingReductionPercent', value: 10 }],
  }, {
    id: ECLIPSE_SHELL, name: 'Eclipse Shell', slot: 'ring', rarity: 'Legendary', family: 'Graze',
    description: 'The first direct hit you take each fight has a 50% chance to Graze. Healing received reduced by 20% while worn.',
    bullets: ['First direct hit each fight: 50% Graze chance.', 'Healing Received -20%'],
    art: 'vr-r065-pilgrims-turn.svg', implemented: true, lootEligible: false,
    flavor: 'Look through the break. The sun is still dark.',
    modifiers: [{ kind: 'eclipseShellGraze', value: 50 }, { kind: 'healingReductionPercent', value: 20 }],
  },
  {
    id: UNNAMED_RING, name: 'Unnamed Ring', slot: 'ring', rarity: 'Legendary', family: 'Poison',
    description: 'First Poison application each fight adds 5 stacks. Guard received reduced by 20% while worn.',
    bullets: ['First Poison application each fight: +5 stacks', 'Guard Received -20%'],
    art: 'vr-r065-pilgrims-turn.svg', implemented: true, lootEligible: false,
    flavor: 'The root removed the name, leaving the outline of each letter.',
    modifiers: [{ kind: 'firstPoisonStacks', value: 5 }, { kind: 'guardReductionPercent', value: 20 }],
  },
  {
    id: FERRYMAN_DUE, name: "Ferryman's Due", slot: 'ring', rarity: 'Legendary', family: 'Reserve Energy',
    description: 'Begin turn one of each fight with 1 Reserve Energy. Healing received reduced by 20% while worn.',
    bullets: ['Turn 1: Reserve Energy +1', 'Healing Received -20%'],
    art: 'vr-r065-pilgrims-turn.svg', implemented: true, lootEligible: false,
    flavor: 'The inside of the ring is stamped PAID. No name follows.',
    modifiers: [{ kind: 'fightOpeningReserve', value: 1 }, { kind: 'healingReductionPercent', value: 20 }],
  },
  {
    id: SUNCLAY_RING, name: 'Sunclay Ring', slot: 'ring', rarity: 'Legendary', family: 'Guard',
    description: 'After the first HP damage you take each fight, gain 25 Guard. Direct attack damage reduced by 20%.',
    bullets: ['After the first HP damage each fight, gain 25 Guard.', 'Direct attack damage -20%.'],
    art: 'vr-r065-pilgrims-turn.svg', implemented: true, lootEligible: false,
    flavor: 'Najet pressed the coin into the clay while the pipes were still dry.',
    modifiers: [{ kind: 'sunclayFirstDamageGuard', value: 25 }, { kind: 'sunclayDirectDamageReduction', value: 20 }],
  },
  {
    id: AZRAELS_REMEMBRANCE, name: "Azrael's Remembrance", slot: 'ring', rarity: 'Legendary', family: 'Wrath',
    description: 'Reserve Energy +1. Wrath +3 while worn. All healing reduced by 33%.',
    bullets: ['Reserve Energy +1', 'Wrath +3', 'Healing Received -33%'],
    art: 'starter-iron-ring.svg', implemented: true, lootEligible: false,
    flavor: 'Hell hath no fury like an angel scorned. For Azrael, my love.',
    modifiers: [{ kind: 'retainEnergy', value: 1 }, { kind: 'passiveWrath', value: 3 }, { kind: 'healingReductionPercent', value: 33 }],
  },
  {
    id: 'travelers-amulet', name: STARTER_AMULET_NAME, slot: 'amulet', rarity: 'Rare', family: 'Reward Reroll',
    description: 'One additional card reroll at Spoils of War when rerolls are available.',
    bullets: ['Card reward rerolls +1.'],
    art: 'starter-strung-rabbits-foot.svg', implemented: true,
    flavor: STARTER_AMULET_FLAVOR,
    modifier: { kind: 'rewardRerolls', value: 1 },
  },
  {
    "id": "vr-r001",
    "name": "Iron Vow",
    "slot": "ring",
    "rarity": "Common",
    "family": "Melee",
    "description": "Melee damage +1 per hit.",
    "bullets": [
      "Melee damage +1 per hit."
    ],
    "art": "vr-r001-iron-vow.svg",
    "implemented": true,
    "modifier": {
      "kind": "melee",
      "value": 1
    }
  },
  {
    "id": "vr-r002",
    "name": "Edge Signet",
    "slot": "ring",
    "rarity": "Common",
    "family": "Sharp",
    "description": "Sharp damage +1 per hit.",
    "bullets": [
      "Sharp damage +1 per hit."
    ],
    "art": "vr-r002-honeband.svg",
    "implemented": true,
    "modifier": {
      "kind": "sharp",
      "value": 1
    }
  },
  {
    "id": "vr-r003",
    "name": "Bellmetal Band",
    "slot": "ring",
    "rarity": "Common",
    "family": "Blunt",
    "description": "Blunt damage +1 per hit.",
    "bullets": [
      "Blunt damage +1 per hit."
    ],
    "art": "vr-r003-bellmetal.svg",
    "implemented": true,
    "modifier": {
      "kind": "blunt",
      "value": 1
    }
  },
  {
    "id": "vr-r004",
    "name": "Arrowband",
    "slot": "ring",
    "rarity": "Common",
    "family": "Projectile",
    "description": "Projectile damage +1 per hit.",
    "bullets": [
      "Projectile damage +1 per hit."
    ],
    "art": "vr-r004-arrowband.svg",
    "implemented": true,
    "modifier": {
      "kind": "projectile",
      "value": 1
    }
  },
  {
    "id": "vr-r005",
    "name": "Mage’s Ring",
    "slot": "ring",
    "rarity": "Common",
    "family": "Magic",
    "description": "Magic damage +1 per hit.",
    "bullets": [
      "Magic damage +1 per hit."
    ],
    "art": "vr-r005-spellseal.svg",
    "implemented": true,
    "modifier": {
      "kind": "magic",
      "value": 1
    }
  },
  {
    "id": "vr-r006",
    "name": "Ring of Flame",
    "slot": "ring",
    "rarity": "Common",
    "family": "Burn",
    "description": "Burn +2.",
    "bullets": [
      "Burn +2."
    ],
    "art": "vr-r006-ring-of-flame.svg",
    "implemented": true,
    "modifier": {
      "kind": "burn",
      "value": 2
    }
  },
  {
    "id": "vr-r007",
    "name": "Ring of Rime",
    "slot": "ring",
    "rarity": "Common",
    "family": "Frost",
    "description": "Frost +2 on each existing Frost application.",
    "bullets": [
      "Frost +2 on each existing Frost application."
    ],
    "art": "vr-r007-rimeband.svg",
    "implemented": true,
    "modifier": {
      "kind": "frost",
      "value": 2
    }
  },
  {
    "id": "vr-r008",
    "name": "Spark Ring",
    "slot": "ring",
    "rarity": "Common",
    "family": "Shock",
    "description": "Shock +2 on each existing Shock application.",
    "bullets": [
      "Shock +2 on each existing Shock application."
    ],
    "art": "vr-r008-sparkband.svg",
    "implemented": true,
    "modifier": {
      "kind": "shock",
      "value": 2
    }
  },
  {
    "id": "vr-r009",
    "name": "Blood Band",
    "slot": "ring",
    "rarity": "Common",
    "family": "Bleed",
    "description": "Bleed +2 on each existing Bleed application.",
    "bullets": [
      "Bleed +2 on each existing Bleed application."
    ],
    "art": "vr-r009-red-thread.svg",
    "implemented": true,
    "modifier": {
      "kind": "bleed",
      "value": 2
    }
  },
  {
    "id": "vr-r010",
    "name": "Ring of Venom",
    "slot": "ring",
    "rarity": "Common",
    "family": "Poison",
    "description": "Poison +2 on each existing Poison application.",
    "bullets": [
      "Poison +2 on each existing Poison application."
    ],
    "art": "vr-r010-venomband.svg",
    "implemented": true,
    "modifier": {
      "kind": "poison",
      "value": 2
    }
  },
  {
    "id": "vr-r011",
    "name": "Hex Signet",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Hex",
    "description": "Hex +1 on each existing Hex application.",
    "bullets": [
      "Hex +1 on each existing Hex application."
    ],
    "art": "vr-r011-malison.svg",
    "implemented": true,
    "modifier": {
      "kind": "hex",
      "value": 1
    }
  },
  {
    "id": "vr-r012",
    "name": "Watchband",
    "slot": "ring",
    "rarity": "Common",
    "family": "Guard",
    "description": "Printed Guard gained +2 per card resolution.",
    "bullets": [
      "Printed Guard gained +2 per card resolution."
    ],
    "art": "vr-r012-watchband.svg",
    "implemented": true,
    "modifier": {
      "kind": "guard",
      "value": 2
    }
  },
  {
    "id": "vr-r013",
    "name": "Ring of Mercy",
    "slot": "ring",
    "rarity": "Common",
    "family": "Heal",
    "description": "Printed Heal +2 per card resolution.",
    "bullets": [
      "Printed Heal +2 per card resolution."
    ],
    "art": "vr-r013-mercy.svg",
    "implemented": true,
    "modifier": {
      "kind": "heal",
      "value": 2
    }
  },
  {
    "id": "vr-r014",
    "name": "Braced Vow",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Brace",
    "description": "Existing Brace +1 stack per card resolution.",
    "bullets": [
      "Existing Brace +1 stack per card resolution."
    ],
    "art": "vr-r014-braced-vow.svg",
    "implemented": true,
    "modifier": {
      "kind": "brace",
      "value": 1
    }
  },
  {
    "id": "vr-r015",
    "name": "Ironclad Ring",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Armour",
    "description": "Existing Armour +1 stack per card resolution.",
    "bullets": [
      "Existing Armour +1 stack per card resolution."
    ],
    "art": "vr-r015-iron-rite.svg",
    "implemented": true,
    "modifier": {
      "kind": "armor",
      "value": 1
    }
  },
  {
    "id": "vr-r016",
    "name": "Absolution",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Cleanse",
    "description": "Existing Cleanse removes 1 additional affliction stack per card resolution; no extra removal if none remain.",
    "bullets": [
      "Existing Cleanse removes 1 additional affliction stack per card resolution; no extra removal if none remain."
    ],
    "art": "vr-r016-absolution.svg",
    "implemented": true,
    "modifier": {
      "kind": "cleanse",
      "value": 1
    }
  },
  {
    "id": "vr-r017",
    "name": "Mirror Circle",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Reflect",
    "description": "Existing Reflect +1 stack per card resolution.",
    "bullets": [
      "Existing Reflect +1 stack per card resolution."
    ],
    "art": "vr-r017-mirrorband.svg",
    "implemented": true,
    "modifier": {
      "kind": "reflect",
      "value": 1
    }
  },
  {
    "id": "vr-r018",
    "name": "Briarband",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Thorns",
    "description": "Existing Thorns +1 stack per card resolution.",
    "bullets": [
      "Existing Thorns +1 stack per card resolution."
    ],
    "art": "vr-r018-briarband.svg",
    "implemented": true,
    "modifier": {
      "kind": "thorns",
      "value": 1
    }
  },
  {
    "id": "vr-r019",
    "name": "Reprisal",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Retaliate",
    "description": "Existing Retaliate +1 stack per card resolution.",
    "bullets": [
      "Existing Retaliate +1 stack per card resolution."
    ],
    "art": "vr-r019-reprisal.svg",
    "implemented": true,
    "modifier": {
      "kind": "retaliate",
      "value": 1
    }
  },
  {
    "id": "vr-r020",
    "name": "Whetstone Band",
    "slot": "ring",
    "rarity": "Common",
    "family": "Hone",
    "description": "Existing Hone +1 stack per card resolution.",
    "bullets": [
      "Existing Hone +1 stack per card resolution."
    ],
    "art": "vr-r020-whetstone.svg",
    "implemented": true,
    "modifier": {
      "kind": "hone",
      "value": 1
    }
  },
  {
    "id": "vr-r021",
    "name": "Votive",
    "slot": "ring",
    "rarity": "Common",
    "family": "Might",
    "description": "Existing Might +1 stack per card resolution.",
    "bullets": [
      "Existing Might +1 stack per card resolution."
    ],
    "art": "vr-r021-votive.svg",
    "implemented": true,
    "modifier": {
      "kind": "might",
      "value": 1
    }
  },
  {
    "id": "vr-r022",
    "name": "Ire",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Wrath",
    "description": "Existing Wrath +1 stack per card resolution.",
    "bullets": [
      "Existing Wrath +1 stack per card resolution."
    ],
    "art": "vr-r022-ire.svg",
    "implemented": true,
    "modifier": {
      "kind": "wrath",
      "value": 1
    }
  },
  {
    "id": "vr-r023",
    "name": "Rivet Band",
    "slot": "ring",
    "rarity": "Common",
    "family": "Reinforce",
    "description": "Existing Reinforce +1 stack per card resolution.",
    "bullets": [
      "Existing Reinforce +1 stack per card resolution."
    ],
    "art": "vr-r023-rivet.svg",
    "implemented": true,
    "modifier": {
      "kind": "reinforce",
      "value": 1
    }
  },
  {
    "id": "vr-r024",
    "name": "Vigil",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Instinct",
    "description": "Existing Instinct +1 stack per card resolution.",
    "bullets": [
      "Existing Instinct +1 stack per card resolution."
    ],
    "art": "vr-r024-vigil.svg",
    "implemented": true,
    "modifier": {
      "kind": "instinct",
      "value": 1
    }
  },
  {
    "id": "vr-r025",
    "name": "Quickening",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Surge",
    "description": "Existing Surge +1 stack per card resolution.",
    "bullets": [
      "Existing Surge +1 stack per card resolution."
    ],
    "art": "vr-r025-quickening.svg",
    "implemented": true,
    "modifier": {
      "kind": "surge",
      "value": 1
    }
  },
  {
    "id": "vr-r026",
    "name": "Consecration",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Empower",
    "description": "Existing Empower +1 stack per card resolution.",
    "bullets": [
      "Existing Empower +1 stack per card resolution."
    ],
    "art": "vr-r026-consecration.svg",
    "implemented": true,
    "modifier": {
      "kind": "empower",
      "value": 1
    }
  },
  {
    "id": "vr-r027",
    "name": "Momentum Annulus",
    "slot": "ring",
    "rarity": "Epic",
    "family": "Momentum",
    "description": "Existing Momentum +1 stack per card resolution. Healing received reduced by 25%.",
    "bullets": [
      "Existing Momentum +1 stack per card resolution.",
      "Healing Received -25%"
    ],
    "art": "vr-r027-procession.svg",
    "implemented": true,
    "modifiers": [{ "kind": "momentum", "value": 1 }, { "kind": "healingReductionPercent", "value": 25 }]
  },
  {
    "id": "vr-r028",
    "name": "Sanctuary",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Protection",
    "description": "Existing Protection +1 stack per card resolution.",
    "bullets": [
      "Existing Protection +1 stack per card resolution."
    ],
    "art": "vr-r028-sanctuary.svg",
    "implemented": true,
    "modifier": {
      "kind": "protection",
      "value": 1
    }
  },
  {
    "id": "vr-r029",
    "name": "Spur",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Charge",
    "description": "First manually played Charge card each turn: its first direct hit deals +3 damage.",
    "bullets": [
      "First manually played Charge card each turn: its first direct hit deals +3 damage."
    ],
    "art": "vr-r029-spur.svg",
    "implemented": true,
    "modifier": {
      "kind": "chargeDamage",
      "value": 3
    }
  },
  {
    "id": "vr-r030",
    "name": "Crosswind Band",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Backstep",
    "description": "After voluntary Backstep, your next manually played Projectile card that turn gains Piercing 1, or +1 existing Piercing; once per turn.",
    "bullets": [
      "After voluntary Backstep, your next manually played Projectile card that turn gains Piercing 1, or +1 existing Piercing; once per turn."
    ],
    "art": "vr-r030-crosswind-band.svg",
    "implemented": true,
    "modifier": {
      "kind": "crosswind",
      "value": 1
    }
  },
  {
    "id": "vr-r031",
    "name": "Pursuit",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Rush",
    "description": "First manually played Rush card each turn: its first direct hit deals +3 damage.",
    "bullets": [
      "First manually played Rush card each turn: its first direct hit deals +3 damage."
    ],
    "art": "vr-r031-pursuit.svg",
    "implemented": true,
    "modifier": {
      "kind": "rushDamage",
      "value": 3
    }
  },
  {
    "id": "vr-r032",
    "name": "Clapper",
    "slot": "ring",
    "rarity": "Common",
    "family": "Knockback",
    "description": "Existing Knockback distance +1 tile per ordered Knockback effect; stop at the normal board limit.",
    "bullets": [
      "Existing Knockback distance +1 tile per ordered Knockback effect; stop at the normal board limit."
    ],
    "art": "vr-r032-clapper.svg",
    "implemented": true,
    "modifier": {
      "kind": "knockback",
      "value": 1
    }
  },
  {
    "id": "vr-r033",
    "name": "Gravehook",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Pull",
    "description": "Once per turn, your Pull card gains Pull +1 against a Hexed enemy.",
    "bullets": [
      "Once per turn, your Pull card gains Pull +1 against a Hexed enemy."
    ],
    "art": "vr-r033-gravehook.svg",
    "implemented": true,
    "modifier": {
      "kind": "gravehook",
      "value": 1
    }
  },
  {
    "id": "vr-r034",
    "name": "Repulse",
    "slot": "ring",
    "rarity": "Common",
    "family": "Push",
    "description": "Existing Push distance +1 tile per ordered Push effect; stop at the normal board limit.",
    "bullets": [
      "Existing Push distance +1 tile per ordered Push effect; stop at the normal board limit."
    ],
    "art": "vr-r034-repulse.svg",
    "implemented": true,
    "modifier": {
      "kind": "push",
      "value": 1
    }
  },
  {
    "id": "vr-r035",
    "name": "Nail",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Pin",
    "description": "Existing Pin +1 stack per card resolution.",
    "bullets": [
      "Existing Pin +1 stack per card resolution."
    ],
    "art": "vr-r035-nail.svg",
    "implemented": true,
    "modifier": {
      "kind": "pin",
      "value": 1
    }
  },
  {
    "id": "vr-r036",
    "name": "Awl",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Piercing",
    "description": "Existing Piercing +1 per Projectile play; does not grant Piercing to cards without it.",
    "bullets": [
      "Existing Piercing +1 per Projectile play; does not grant Piercing to cards without it."
    ],
    "art": "vr-r036-awl.svg",
    "implemented": true,
    "modifier": {
      "kind": "piercing",
      "value": 1
    }
  },
  {
    "id": "vr-r037",
    "name": "Marginalia",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Draw",
    "description": "After your first manually played card with printed Draw resolves each turn, draw 1 additional card.",
    "bullets": [
      "After your first manually played card with printed Draw resolves each turn, draw 1 additional card."
    ],
    "art": "vr-r037-marginalia.svg",
    "implemented": true,
    "modifier": {
      "kind": "draw",
      "value": 1
    }
  },
  {
    "id": "vr-r038",
    "name": "Capacitor",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Energy",
    "description": "Your first manually played card with printed Energy gain each turn grants +1 Energy after resolution.",
    "bullets": [
      "Your first manually played card with printed Energy gain each turn grants +1 Energy after resolution."
    ],
    "art": "vr-r038-capacitor.svg",
    "implemented": true,
    "modifier": {
      "kind": "energy",
      "value": 1
    }
  },
  {
    "id": "vr-r039",
    "name": "Stillness",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Wait",
    "description": "First Wait spell queued by manual play each turn has Wait reduced by 1, minimum 1; no extra effect on already queued spells.",
    "bullets": [
      "First Wait spell queued by manual play each turn has Wait reduced by 1, minimum 1; no extra effect on already queued spells."
    ],
    "art": "vr-r039-stillness.svg",
    "implemented": true,
    "modifier": {
      "kind": "wait",
      "value": 1
    }
  },
  {
    "id": "vr-r040",
    "name": "Incense",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Lasting",
    "description": "First manually played Lasting card each fight gains 1 additional pulse; every pulse uses its normal printed effects.",
    "bullets": [
      "First manually played Lasting card each fight gains 1 additional pulse; every pulse uses its normal printed effects."
    ],
    "art": "vr-r040-incense.svg",
    "implemented": true,
    "modifier": {
      "kind": "lasting",
      "value": 1
    }
  },
  {
    "id": "vr-r041",
    "name": "Twin Nails",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Hit",
    "description": "First manually played card each turn with printed Hit at least 2 gains +1 Hit; no effect on single-hit cards.",
    "bullets": [
      "First manually played card each turn with printed Hit at least 2 gains +1 Hit; no effect on single-hit cards."
    ],
    "art": "vr-r041-twin-nails.svg",
    "implemented": true,
    "modifier": {
      "kind": "hit",
      "value": 1
    }
  },
  {
    "id": "vr-r042",
    "name": "Forked Seal",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Target",
    "description": "First manually played card each turn with printed Target at least 2 gains +1 distinct legal target; no repeated target.",
    "bullets": [
      "First manually played card each turn with printed Target at least 2 gains +1 distinct legal target; no repeated target."
    ],
    "art": "vr-r042-forked-seal.svg",
    "implemented": true,
    "modifier": {
      "kind": "target",
      "value": 1
    }
  },
  {
    "id": "vr-r043",
    "name": "Refrain",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Repeat",
    "description": "First manual Repeat of a card each turn deals +3 direct damage on its first landed hit; no automatic Echo trigger.",
    "bullets": [
      "First manual Repeat of a card each turn deals +3 direct damage on its first landed hit; no automatic Echo trigger."
    ],
    "art": "vr-r043-refrain.svg",
    "implemented": true,
    "modifier": {
      "kind": "repeatDamage",
      "value": 3
    }
  },
  {
    "id": "vr-r044",
    "name": "Keepsake",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Uses",
    "description": "At fight start, every card with printed Consume at least 2 gains +1 Consume for that fight; no Unique or Remove upgrade.",
    "bullets": [
      "At fight start, every card with printed Consume at least 2 gains +1 Consume for that fight; no Unique or Remove upgrade."
    ],
    "art": "vr-r044-keepsake.svg",
    "implemented": true,
    "modifier": {
      "kind": "uses",
      "value": 1
    }
  },
  {
    "id": "vr-r045",
    "name": "Bellfounder",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Trigger",
    "description": "First summon you deploy by manual card each turn enters with +1 Trigger; no new final effect is created.",
    "bullets": [
      "First summon you deploy by manual card each turn enters with +1 Trigger; no new final effect is created."
    ],
    "art": "vr-r045-bellfounder.svg",
    "implemented": true,
    "modifier": {
      "kind": "trigger",
      "value": 1
    }
  },
  {
    "id": "vr-r046",
    "name": "Tripwire",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Trap",
    "description": "First trap you deploy by manual card each turn gains +1 charge; does not duplicate placement or trigger immediately.",
    "bullets": [
      "First trap you deploy by manual card each turn gains +1 charge; does not duplicate placement or trigger immediately."
    ],
    "art": "vr-r046-tripwire.svg",
    "implemented": true,
    "modifier": {
      "kind": "trap",
      "value": 1
    }
  },
  {
    "id": "vr-r047",
    "name": "Longshot",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Projectile",
    "description": "Projectile damage +2 per hit; stronger Arrowband.",
    "bullets": [
      "Projectile damage +2 per hit; stronger Arrowband."
    ],
    "art": "vr-r047-longshot.svg",
    "implemented": true,
    "modifier": {
      "kind": "projectile",
      "value": 2
    }
  },
  {
    "id": "vr-r048",
    "name": "Zeruel's Vow",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Sharp",
    "description": "Sharp damage +3 per hit; stronger Honeband.",
    "bullets": [
      "Sharp damage +3 per hit; stronger Honeband."
    ],
    "art": "vr-r048-zeruels-vow.svg",
    "implemented": true,
    "modifier": {
      "kind": "sharp",
      "value": 3
    }
  },
  {
    "id": "vr-r049",
    "name": "Zadkiel's Bell",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Blunt",
    "description": "Blunt damage +3 per hit; stronger Bellmetal.",
    "bullets": [
      "Blunt damage +3 per hit; stronger Bellmetal."
    ],
    "art": "vr-r049-zadkiels-bell.svg",
    "implemented": true,
    "modifier": {
      "kind": "blunt",
      "value": 3
    }
  },
  {
    "id": "vr-r050",
    "name": "Cinder Rite",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Burn",
    "description": "Burn +3 on each existing Burn application; stronger Ring of Flame.",
    "bullets": [
      "Burn +3 on each existing Burn application; stronger Ring of Flame."
    ],
    "art": "vr-r050-cinder-rite.svg",
    "implemented": true,
    "modifier": {
      "kind": "burn",
      "value": 3
    }
  },
  {
    "id": "vr-r051",
    "name": "Gelothiel Seal",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Frost",
    "description": "Frost +3 on each existing Frost application; stronger Rimeband.",
    "bullets": [
      "Frost +3 on each existing Frost application; stronger Rimeband."
    ],
    "art": "vr-r051-geonosis-seal.svg",
    "implemented": true,
    "modifier": {
      "kind": "frost",
      "value": 3
    }
  },
  {
    "id": "vr-r052",
    "name": "Stormrite",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Shock",
    "description": "Shock +3 on each existing Shock application; stronger Sparkband.",
    "bullets": [
      "Shock +3 on each existing Shock application; stronger Sparkband."
    ],
    "art": "vr-r052-stormrite.svg",
    "implemented": true,
    "modifier": {
      "kind": "shock",
      "value": 3
    }
  },
  {
    "id": "vr-r053",
    "name": "Scarlet Vow",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Bleed",
    "description": "Bleed +3 on each existing Bleed application; stronger Red Thread.",
    "bullets": [
      "Bleed +3 on each existing Bleed application; stronger Red Thread."
    ],
    "art": "vr-r053-scarlet-vow.svg",
    "implemented": true,
    "modifier": {
      "kind": "bleed",
      "value": 3
    }
  },
  {
    "id": "vr-r054",
    "name": "Gateward",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Guard",
    "description": "Printed Guard gained +4 per card resolution; stronger Watchband.",
    "bullets": [
      "Printed Guard gained +4 per card resolution; stronger Watchband."
    ],
    "art": "vr-r054-gateward.svg",
    "implemented": true,
    "modifier": {
      "kind": "guard",
      "value": 4
    }
  },
  {
    "id": "vr-r055",
    "name": "Greater Mercy",
    "slot": "ring",
    "rarity": "Uncommon",
    "family": "Heal",
    "description": "Printed Heal +4 per card resolution; stronger Mercy.",
    "bullets": [
      "Printed Heal +4 per card resolution; stronger Mercy."
    ],
    "art": "vr-r055-greater-mercy.svg",
    "implemented": true,
    "modifier": {
      "kind": "heal",
      "value": 4
    }
  },
  {
    "id": "vr-r056",
    "name": "Sightline",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Archer",
    "description": "First manually played Projectile card each turn with existing Piercing gains +1 Piercing and +10 percentage points Accuracy for that play.",
    "bullets": [
      "Your first Piercing Projectile card each turn gains Piercing +1 and Accuracy +10 percentage points."
    ],
    "art": "vr-r056-sightline.svg",
    "implemented": true,
    "modifier": {
      "kind": "sightline",
      "value": 1
    }
  },
  {
    "id": "vr-r057",
    "name": "Scatterbell",
    "slot": "ring",
    "rarity": "Epic",
    "family": "Ranger",
    "description": "First manually played Projectile card each turn with Target at least 2 gains +1 distinct target and +1 existing Knockback distance. That card deals 15% less direct damage.",
    "bullets": [
      "Your first multi-target Projectile card each turn gains Target +1 and existing Knockback +1.",
      "That card deals 15% less direct damage."
    ],
    "art": "vr-r057-scatterbell.svg",
    "implemented": true,
    "modifier": {
      "kind": "scatterbell",
      "value": 1
    }
  },
  {
    "id": "vr-r058",
    "name": "Penitent Hook",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Sharp",
    "description": "Once per turn, after a manually played Sharp Charge card resolves, Pull its surviving primary target 1 tile toward you if legal; damage and printed movement resolve first.",
    "bullets": [
      "Once per turn, after your Sharp Charge card resolves, Pull its surviving primary target 1 tile toward you."
    ],
    "art": "vr-r058-penitent-hook.svg",
    "implemented": true,
    "modifier": {
      "kind": "penitentHook",
      "value": 1
    }
  },
  {
    "id": "vr-r059",
    "name": "Rimebreaker",
    "slot": "ring",
    "rarity": "Epic",
    "family": "Blunt",
    "description": "First manually played Blunt Knockback card each turn deals +25% Frost Shatter damage. That card deals 20% less direct damage; it adds no Frost.",
    "bullets": [
      "Your first Blunt Knockback card each turn deals +25% Frost Shatter damage.",
      "That card deals 20% less direct damage."
    ],
    "art": "vr-r059-rimebreaker.svg",
    "implemented": true,
    "modifier": {
      "kind": "rimebreaker",
      "value": 1
    }
  },
  {
    "id": "vr-r060",
    "name": "Almsblade",
    "slot": "ring",
    "rarity": "Epic",
    "family": "Rogue",
    "description": "After your first manually played Melee card each turn with current cost at most 1 and Target at least 2 resolves, gain 1 Energy. That card deals 15% less direct damage.",
    "bullets": [
      "Your first Melee card each turn costing 0–1 Energy with Target 2+ grants 1 Energy after resolving.",
      "That card deals 15% less direct damage."
    ],
    "art": "vr-r060-almsblade.svg",
    "implemented": true,
    "modifier": {
      "kind": "almsblade",
      "value": 1
    }
  },
  {
    "id": "vr-r061",
    "name": "Red Requiem",
    "slot": "ring",
    "rarity": "Epic",
    "family": "Assassin",
    "description": "First manually played Bleed card each turn gains Return after resolving. Its printed Bleed application is reduced by 1 stack, minimum 1; no effect if it already has Return.",
    "bullets": [
      "Your first Bleed card each turn gains Return if it lacks it.",
      "That card applies 1 less Bleed, minimum 1."
    ],
    "art": "vr-r061-red-requiem.svg",
    "implemented": true,
    "modifier": {
      "kind": "redRequiem",
      "value": 1
    }
  },
  {
    "id": "vr-r062",
    "name": "Glacier Glass",
    "slot": "ring",
    "rarity": "Epic",
    "family": "Magic",
    "description": "Double Frost applied by your Wait spells when they finish naturally. Breaks after boosting 2 completed spells across the run; Haste consumes no charge.",
    "bullets": [
      "Double Frost applied by your Wait spells when they finish naturally.",
      "Breaks after boosting 2 spells."
    ],
    "art": "vr-r062-glacier-glass.svg",
    "implemented": true,
    "modifier": {
      "kind": "glacierGlass",
      "value": 1
    },
    "lootEligible": false,
    "availability": "Needs an eligible Frost Wait spell; none exists in the current card pool."
  },
  {
    "id": "vr-r063",
    "name": "Crooked Litany",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Curse",
    "description": "Once per turn, when a manually played card applies Hex before its printed Pull or Push, add +1 tile to that displacement against that Hexed target; preserve printed order.",
    "bullets": [
      "Once per turn, a card that applies Hex before Pull or Push gains +1 displacement against that Hexed target."
    ],
    "art": "vr-r063-crooked-litany.svg",
    "implemented": true,
    "modifier": {
      "kind": "crookedLitany",
      "value": 1
    }
  },
  {
    "id": "vr-r064",
    "name": "Bulwark Vow",
    "slot": "ring",
    "rarity": "Epic",
    "family": "Guard",
    "description": "First manually played attack each turn with printed Guard gains +4 direct damage on its first landed hit. That card grants 2 less Guard, minimum 0.",
    "bullets": [
      "Your first attack each turn with printed Guard deals +4 direct damage on its first landed hit.",
      "That card grants 2 less Guard, minimum 0."
    ],
    "art": "vr-r064-bulwark-vow.svg",
    "implemented": true,
    "modifier": {
      "kind": "bulwark",
      "value": 1
    }
  },
  {
    "id": "vr-r065",
    "name": "Pilgrim's Turn",
    "slot": "ring",
    "rarity": "Rare",
    "family": "Movement",
    "description": "After voluntary Backstep, your next manually played Rush card that turn gains +4 direct damage on its first landed hit; once per turn.",
    "bullets": [
      "After Backstep, your next Rush card that turn deals +4 direct damage on its first landed hit; once per turn."
    ],
    "art": "vr-r065-pilgrims-turn.svg",
    "implemented": true,
    "modifier": {
      "kind": "pilgrim",
      "value": 1
    }
  },
  {
    "id": "vr-r066",
    "name": "Choir of Cinders",
    "slot": "ring",
    "rarity": "Legendary",
    "family": "Fire",
    "description": "First Burn-only spell you manually play each turn gets Burn +3 and, if already Lasting, +2 pulses. That spell costs +1 Energy.",
    "bullets": [
      "Your first Burn-only spell each turn gains Burn +3 and, if already Lasting, +2 pulses.",
      "That spell costs +1 Energy."
    ],
    "art": "vr-r066-choir-of-cinders.svg",
    "implemented": true,
    "modifier": {
      "kind": "choir",
      "value": 2
    }
  },
  {
    "id": "vr-r067",
    "name": "Frost Sacristan",
    "slot": "ring",
    "rarity": "Epic",
    "family": "Frost",
    "description": "First manually played summon each turn with printed Frost gains +2 Frost per printed application. Your Frost Shatter deals +20% damage, but those summons enter with 1 fewer Trigger, minimum 1.",
    "bullets": [
      "Your first Frost summon each turn gains Frost +2; your Frost Shatter deals +20% damage.",
      "Those summons enter with 1 fewer Trigger, minimum 1."
    ],
    "art": "vr-r067-frost-sacristan.svg",
    "implemented": true,
    "modifier": {
      "kind": "frostSacristan",
      "value": 1
    }
  },
  {
    "id": "vr-r068",
    "name": "Storm Rosary",
    "slot": "ring",
    "rarity": "Epic",
    "family": "Lightning",
    "description": "Once per turn, after a manually played card applies Shock, apply 2 Shock to one other enemy adjacent to the primary target; choose and preview it. That card deals 15% less direct damage.",
    "bullets": [
      "Once per turn after your card applies Shock, apply 2 Shock to another enemy beside its primary target.",
      "That card deals 15% less direct damage."
    ],
    "art": "vr-r068-storm-rosary.svg",
    "implemented": true,
    "modifier": {
      "kind": "stormRosary",
      "value": 1
    }
  },
  {
    "id": "vr-r069",
    "name": "Mercy Seat",
    "slot": "ring",
    "rarity": "Epic",
    "family": "Healing",
    "description": "First manually played Heal card each turn also grants 2 Protection after healing resolves. That card heals 20% less, rounded down.",
    "bullets": [
      "Your first Heal card each turn also grants 2 Protection.",
      "That card heals 20% less."
    ],
    "art": "vr-r069-mercy-seat.svg",
    "implemented": true,
    "modifier": {
      "kind": "mercySeat",
      "value": 1
    }
  },
  {
    "id": "vr-a001",
    "name": "Heartstone",
    "slot": "amulet",
    "rarity": "Common",
    "family": "Max HP",
    "description": "Character maximum HP +10; raise current HP by 10 when equipped, clamp on removal; no repeat equip healing.",
    "bullets": [
      "Character maximum HP +10; raise current HP by 10 when equipped, clamp on removal; no repeat equip healing."
    ],
    "art": "vr-a001-heartstone.svg",
    "implemented": true,
    "modifier": {
      "kind": "maxHp",
      "value": 10
    }
  },
  {
    "id": "vr-a002",
    "name": "Vigor Seal",
    "slot": "amulet",
    "rarity": "Uncommon",
    "family": "Shield %",
    "description": "Character Guard gained +10%, rounded down per gain.",
    "bullets": [
      "Character Guard gained +10%, rounded down per gain."
    ],
    "art": "vr-a002-vigor-seal.svg",
    "implemented": true,
    "modifier": {
      "kind": "shieldPercent",
      "value": 10
    }
  },
  {
    "id": "vr-a003",
    "name": "Knuckle Relic",
    "slot": "amulet",
    "rarity": "Common",
    "family": "Melee flat",
    "description": "Character Melee direct damage +1 per landed hit before percentage modifiers.",
    "bullets": [
      "Character Melee direct damage +1 per landed hit before percentage modifiers."
    ],
    "art": "vr-a003-knuckle-relic.svg",
    "implemented": true,
    "modifier": {
      "kind": "meleeFlat",
      "value": 1
    }
  },
  {
    "id": "vr-a004",
    "name": "Strength Medal",
    "slot": "amulet",
    "rarity": "Common",
    "family": "Melee %",
    "description": "Character Melee direct damage +10%, rounded down per hit.",
    "bullets": [
      "Character Melee direct damage +10%, rounded down per hit."
    ],
    "art": "vr-a004-strength-medal.svg",
    "implemented": true,
    "modifier": {
      "kind": "meleePercent",
      "value": 10
    }
  },
  {
    "id": "vr-a005",
    "name": "Fletching",
    "slot": "amulet",
    "rarity": "Common",
    "family": "Ranged flat",
    "description": "Character Ranged direct damage +1 per landed hit before percentage modifiers.",
    "bullets": [
      "Character Ranged direct damage +1 per landed hit before percentage modifiers."
    ],
    "art": "vr-a005-fletching.svg",
    "implemented": true,
    "modifier": {
      "kind": "rangeFlat",
      "value": 1
    }
  },
  {
    "id": "vr-a006",
    "name": "Hunt Medal",
    "slot": "amulet",
    "rarity": "Common",
    "family": "Ranged %",
    "description": "Character Ranged direct damage +10%, rounded down per hit.",
    "bullets": [
      "Character Ranged direct damage +10%, rounded down per hit."
    ],
    "art": "vr-a006-hunt-medal.svg",
    "implemented": true,
    "modifier": {
      "kind": "rangePercent",
      "value": 10
    }
  },
  {
    "id": "vr-a007",
    "name": "Clear Eye",
    "slot": "amulet",
    "rarity": "Uncommon",
    "family": "Accuracy",
    "description": "Character Accuracy +5 percentage points, capped at 100%.",
    "bullets": [
      "Character Accuracy +5 percentage points, capped at 100%."
    ],
    "art": "vr-a007-clear-eye.svg",
    "implemented": true,
    "modifier": {
      "kind": "accuracyPercent",
      "value": 5
    }
  },
  {
    "id": "vr-a008",
    "name": "Spellweight",
    "slot": "amulet",
    "rarity": "Common",
    "family": "Magic flat",
    "description": "Character Magic direct damage +1 per landed hit before percentage modifiers.",
    "bullets": [
      "Character Magic direct damage +1 per landed hit before percentage modifiers."
    ],
    "art": "vr-a008-spellweight.svg",
    "implemented": true,
    "modifier": {
      "kind": "magicFlat",
      "value": 1
    }
  },
  {
    "id": "vr-a009",
    "name": "Intellect Seal",
    "slot": "amulet",
    "rarity": "Common",
    "family": "Magic %",
    "description": "Character Magic direct damage +10%, rounded down per hit.",
    "bullets": [
      "Character Magic direct damage +10%, rounded down per hit."
    ],
    "art": "vr-a009-intellect-seal.svg",
    "implemented": true,
    "modifier": {
      "kind": "magicPercent",
      "value": 10
    }
  },
  {
    "id": "vr-a010",
    "name": "Malice Bead",
    "slot": "amulet",
    "rarity": "Rare",
    "family": "Affliction stacks",
    "description": "Character applies +1 stack to each existing Burn, Frost, Shock, Bleed, Poison or Hex application; never creates an absent affliction.",
    "bullets": [
      "Character applies +1 stack to each existing Burn, Frost, Shock, Bleed, Poison or Hex application; never creates an absent affliction."
    ],
    "art": "vr-a010-malice-bead.svg",
    "implemented": true,
    "modifier": {
      "kind": "afflictionFlat",
      "value": 1
    }
  },
  {
    "id": "vr-a011",
    "name": "Black Censer",
    "slot": "amulet",
    "rarity": "Rare",
    "family": "Affliction damage %",
    "description": "Character affliction damage +15%, rounded down per damage event; does not add stacks.",
    "bullets": [
      "Character affliction damage +15%, rounded down per damage event; does not add stacks."
    ],
    "art": "vr-a011-black-censer.svg",
    "implemented": true,
    "modifier": {
      "kind": "afflictionDamagePercent",
      "value": 15
    }
  },
  {
    "id": "vr-a012",
    "name": "Wardstone",
    "slot": "amulet",
    "rarity": "Common",
    "family": "Guard flat",
    "description": "Character gains +2 Guard per Guard-gaining card resolution; no extra on passive ticks or item-generated Guard.",
    "bullets": [
      "Character gains +2 Guard per Guard-gaining card resolution; no extra on passive ticks or item-generated Guard."
    ],
    "art": "vr-a012-wardstone.svg",
    "implemented": true,
    "modifier": {
      "kind": "shieldFlat",
      "value": 2
    }
  },
  {
    "id": "vr-a013",
    "name": "Dawn Bell",
    "slot": "amulet",
    "rarity": "Uncommon",
    "family": "Opening Energy",
    "description": "Gain 1 additional Energy on the first turn of each fight only; obey maximum Energy.",
    "bullets": [
      "Gain 1 additional Energy on the first turn of each fight only; obey maximum Energy."
    ],
    "art": "vr-a013-dawn-bell.svg",
    "implemented": true,
    "modifier": {
      "kind": "openingEnergy",
      "value": 1
    }
  },
  {
    "id": "vr-a014",
    "name": "Hoarded Ember",
    "slot": "amulet",
    "rarity": "Uncommon",
    "family": "Reserve",
    "description": "Character Reserve capacity +1; generates no Energy and does not change maximum Energy.",
    "bullets": [
      "Character Reserve capacity +1; generates no Energy and does not change maximum Energy."
    ],
    "art": "vr-a014-hoarded-ember.svg",
    "implemented": true,
    "modifier": {
      "kind": "retainEnergy",
      "value": 1
    }
  },
  {
    "id": "vr-a015",
    "name": "Empty Vessel",
    "slot": "amulet",
    "rarity": "Uncommon",
    "family": "Max Energy",
    "description": "Character maximum Energy +1; no extra income or opening Energy.",
    "bullets": [
      "Character maximum Energy +1; no extra income or opening Energy."
    ],
    "art": "vr-a015-empty-vessel.svg",
    "implemented": true,
    "modifier": {
      "kind": "maxEnergy",
      "value": 1
    }
  },
  {
    "id": "vr-a016",
    "name": "Merciful Icon",
    "slot": "amulet",
    "rarity": "Common",
    "family": "Healing %",
    "description": "Character healing received +10%, rounded down per heal; no effect on HP payment or maximum HP.",
    "bullets": [
      "Character healing received +10%, rounded down per heal; no effect on HP payment or maximum HP."
    ],
    "art": "vr-a016-merciful-icon.svg",
    "implemented": true,
    "modifier": {
      "kind": "healingPercent",
      "value": 10
    }
  },
  {
    "id": "vr-a017",
    "name": "Edge Medal",
    "slot": "amulet",
    "rarity": "Uncommon",
    "family": "Sharp %",
    "description": "Character Sharp direct damage +15%, rounded down per hit.",
    "bullets": [
      "Character Sharp direct damage +15%, rounded down per hit."
    ],
    "art": "vr-a017-edge-medal.svg",
    "implemented": true,
    "modifier": {
      "kind": "sharpPercent",
      "value": 15
    }
  },
  {
    "id": "vr-a018",
    "name": "Hammer Medal",
    "slot": "amulet",
    "rarity": "Uncommon",
    "family": "Blunt %",
    "description": "Character Blunt direct damage +15%, rounded down per hit.",
    "bullets": [
      "Character Blunt direct damage +15%, rounded down per hit."
    ],
    "art": "vr-a018-hammer-medal.svg",
    "implemented": true,
    "modifier": {
      "kind": "bluntPercent",
      "value": 15
    }
  },
  {
    "id": "vr-a019",
    "name": "Veil",
    "slot": "amulet",
    "rarity": "Uncommon",
    "family": "Dodge",
    "description": "Character Dodge +5 percentage points, capped at 100%.",
    "bullets": [
      "Character Dodge +5 percentage points, capped at 100%."
    ],
    "art": "vr-a019-veil.svg",
    "implemented": true,
    "modifier": {
      "kind": "dodgePercent",
      "value": 5
    }
  },
  {
    "id": "vr-a020",
    "name": "Open Scripture",
    "slot": "amulet",
    "rarity": "Uncommon",
    "family": "Opening draw",
    "description": "Draw 1 additional card on the first turn of each fight only.",
    "bullets": [
      "Draw 1 additional card on the first turn of each fight only."
    ],
    "art": "vr-a020-open-scripture.svg",
    "implemented": true,
    "modifier": {
      "kind": "openingDraw",
      "value": 1
    }
  },
  {
    "id": "vr-a021",
    "name": "Daily Office",
    "slot": "amulet",
    "rarity": "Rare",
    "family": "Draw per turn",
    "description": "Draw 1 additional card at every turn start, including the first; obey normal hand capacity.",
    "bullets": [
      "Draw 1 additional card at every turn start, including the first; obey normal hand capacity."
    ],
    "art": "vr-a021-daily-office.svg",
    "implemented": true,
    "modifier": {
      "kind": "cardsPerTurn",
      "value": 1
    }
  },
  {
    "id": "vr-a022",
    "name": "Living Ember",
    "slot": "amulet",
    "rarity": "Rare",
    "family": "Energy per turn",
    "description": "Gain 1 additional Energy at every turn start, including the first; obey maximum Energy.",
    "bullets": [
      "Gain 1 additional Energy at every turn start, including the first; obey maximum Energy."
    ],
    "art": "vr-a022-living-ember.svg",
    "implemented": true,
    "modifier": {
      "kind": "startingEnergy",
      "value": 1
    }
  },
  {
    "id": "vr-a023",
    "name": "Mikhael's Heart",
    "slot": "amulet",
    "rarity": "Rare",
    "family": "Max HP",
    "description": "Character maximum HP +20; raise current HP by 20 when equipped, clamp on removal; no repeat equip healing; stronger Heartstone.",
    "bullets": [
      "Character maximum HP +20; raise current HP by 20 when equipped, clamp on removal; no repeat equip healing; stronger Heartstone."
    ],
    "art": "vr-a023-mikhaels-heart.svg",
    "implemented": true,
    "modifier": {
      "kind": "maxHp",
      "value": 20
    }
  },
  {
    "id": "vr-a024",
    "name": "Wrath Medal",
    "slot": "amulet",
    "rarity": "Rare",
    "family": "Melee %",
    "description": "Character Melee direct damage +20%, rounded down per hit; stronger Strength Medal.",
    "bullets": [
      "Character Melee direct damage +20%, rounded down per hit; stronger Strength Medal."
    ],
    "art": "vr-a024-wrath-medal.svg",
    "implemented": true,
    "modifier": {
      "kind": "meleePercent",
      "value": 20
    }
  },
  {
    "id": "vr-a025",
    "name": "Raziel's Seal",
    "slot": "amulet",
    "rarity": "Rare",
    "family": "Magic %",
    "description": "Character Magic direct damage +20%, rounded down per hit; stronger Intellect Seal.",
    "bullets": [
      "Character Magic direct damage +20%, rounded down per hit; stronger Intellect Seal."
    ],
    "art": "vr-a025-raziels-seal.svg",
    "implemented": true,
    "modifier": {
      "kind": "magicPercent",
      "value": 20
    }
  },
  {
    "id": "vr-a026",
    "name": "Cherubiel's Mercy",
    "slot": "amulet",
    "rarity": "Rare",
    "family": "Healing %",
    "description": "Character healing received +20%, rounded down per heal; stronger Merciful Icon.",
    "bullets": [
      "Character healing received +20%, rounded down per heal; stronger Merciful Icon."
    ],
    "art": "vr-a026-cherubiels-mercy.svg",
    "implemented": true,
    "modifier": {
      "kind": "healingPercent",
      "value": 20
    }
  },
  {
    "id": "vr-a027",
    "name": "Third Toll",
    "slot": "amulet",
    "rarity": "Rare",
    "family": "Third-card draw",
    "description": "Draw 1 after your third successful manual play each turn; triggers once and resets next turn.",
    "bullets": [
      "Draw 1 after your third manual play each turn."
    ],
    "art": "vr-a027-third-toll.svg",
    "implemented": true,
    "modifier": {
      "kind": "thirdDraw",
      "value": 1
    }
  },
  {
    "id": "vr-a028",
    "name": "The Second Voice",
    "slot": "amulet",
    "rarity": "Legendary",
    "family": "First-card Echo",
    "description": "First manual play each turn echoes once for free if eligible; no reroll for an ineligible opener. Gain 1 less Energy at every turn start, minimum 0.",
    "bullets": [
      "Your first manual play each turn echoes once for free if eligible.",
      "Gain 1 less Energy at every turn start."
    ],
    "art": "vr-a028-the-second-voice.svg",
    "implemented": true,
    "modifier": {
      "kind": "echoFirst",
      "value": 1
    }
  },
  {
    "id": "vr-a029",
    "name": "Blood Toll",
    "slot": "amulet",
    "rarity": "Legendary",
    "family": "HP per card",
    "description": "After your third manual play each turn, draw 1 and gain 1 Energy. Every manual play costs 1 HP, including 0-Energy cards; proposed nonlethal payment, play blocked if total HP costs cannot be paid.",
    "bullets": [
      "After your third manual play each turn, draw 1 and gain 1 Energy.",
      "Every manual play costs 1 HP."
    ],
    "art": "vr-a029-blood-toll.svg",
    "implemented": true,
    "modifier": {
      "kind": "bloodToll",
      "value": 1
    }
  },
  {
    "id": "vr-a030",
    "name": "Brittle Oath",
    "slot": "amulet",
    "rarity": "Epic",
    "family": "Guard carryover",
    "description": "Keep up to 12 otherwise-expiring Guard at the next turn start. Voluntary Backstep clears all current Guard; Charge and forced movement do not.",
    "bullets": [
      "Keep up to 12 Guard between turns.",
      "Voluntary Backstep clears your Guard."
    ],
    "art": "vr-a030-brittle-oath.svg",
    "implemented": true,
    "modifier": {
      "kind": "guardCarry",
      "value": 12
    }
  },
  {
    "id": "vr-a031",
    "name": "Hourglass Heart",
    "slot": "amulet",
    "rarity": "Epic",
    "family": "Wait-release rewards",
    "description": "First natural Wait release each turn grants 1 Energy and draws 1; Haste grants neither. Draw 1 fewer card on turn one.",
    "bullets": [
      "Your first natural Wait release each turn grants 1 Energy and draws 1.",
      "Draw 1 fewer card on turn one."
    ],
    "art": "vr-a031-hourglass-heart.svg",
    "implemented": true,
    "modifier": {
      "kind": "waitReward",
      "value": 1
    }
  },
  {
    "id": "vr-a032",
    "name": "Last-Breath Reliquary",
    "slot": "amulet",
    "rarity": "Legendary",
    "family": "Emergency survival",
    "description": "When you would die, survive at 1 HP and draw 2. Breaks after saving you.",
    "bullets": [
      "When you would die, survive at 1 HP and draw 2.",
      "Breaks after saving you."
    ],
    "art": "vr-a032-last-breath-reliquary.svg",
    "implemented": true,
    "modifier": {
      "kind": "lastBreath",
      "value": 1
    }
  },
  {
    "id": "vr-a033",
    "name": "Dead Man's Switch",
    "slot": "amulet",
    "rarity": "Legendary",
    "family": "Manual summon detonation",
    "description": "Once per turn, manually resolve one eligible friendly summon's printed final Trigger effect and remove it. Your summons enter with 1 fewer Trigger, minimum 1; no invented final payoff.",
    "bullets": [
      "Once per turn, detonate one eligible friendly summon: resolve its printed final Trigger and remove it.",
      "Your summons enter with 1 fewer Trigger, minimum 1."
    ],
    "art": "vr-a033-dead-mans-switch.svg",
    "implemented": true,
    "modifier": {
      "kind": "detonate",
      "value": 1
    }
  },
  {
    id: 'vr-r070', name: 'Ember Ward', slot: 'ring', rarity: 'Common', family: 'Burn / Guard',
    description: 'Burn +1 and Guard +1 on cards that already have those effects.',
    bullets: ['Burn +1', 'Guard +1'],
    art: 'vr-r070-ember-ward.svg', implemented: true,
    modifiers: [{ kind: 'burn', value: 1 }, { kind: 'guard', value: 1 }],
  },
  {
    id: 'vr-r071', name: 'Winter Band', slot: 'ring', rarity: 'Common', family: 'Frost / Guard',
    description: 'Frost +1 and Guard +1 on cards that already have those effects.',
    bullets: ['Frost +1', 'Guard +1'],
    art: 'vr-r071-winter-band.svg', implemented: true,
    modifiers: [{ kind: 'frost', value: 1 }, { kind: 'guard', value: 1 }],
  },
  {
    id: 'vr-r072', name: 'Suture Signet', slot: 'ring', rarity: 'Common', family: 'Bleed / Heal',
    description: 'Bleed +1 and Heal +1 on cards that already have those effects.',
    bullets: ['Bleed +1', 'Heal +1'],
    art: 'vr-r072-suture-signet.svg', implemented: true,
    modifiers: [{ kind: 'bleed', value: 1 }, { kind: 'heal', value: 1 }],
  },
  {
    id: 'vr-r073', name: 'Storm Ward', slot: 'ring', rarity: 'Common', family: 'Shock / Guard',
    description: 'Shock +1 and Guard +1 on cards that already have those effects.',
    bullets: ['Shock +1', 'Guard +1'],
    art: 'vr-r073-storm-ward.svg', implemented: true,
    modifiers: [{ kind: 'shock', value: 1 }, { kind: 'guard', value: 1 }],
  },
  {
    id: 'vr-a034', name: 'Pilgrim Hearth', slot: 'amulet', rarity: 'Uncommon', family: 'Rest site recovery',
    description: 'Resting restores an extra 10% of max HP.',
    bullets: ['Resting restores an extra 10% of max HP.'],
    art: 'vr-a034-pilgrim-hearth.svg', implemented: true, lootEligible: false,
    modifier: { kind: 'restHealPercent', value: 10 },
  },
  {
    id: FATEWEAVER, name: 'Fateweaver', slot: 'amulet', rarity: 'Rare', family: 'Card choices',
    description: 'See one extra card option when choosing a card. Still take only one.',
    bullets: ['Card choices +1', 'Still take only one.'],
    art: 'vr-a035-fateweaver.svg', implemented: true,
    modifier: { kind: 'cardOfferBonus', value: 1 },
  },
  // --- STATUS AMULETS ---
  // Lust's second shelf (Sam, 2026-12-06). Each adds stacks to one status a card already prints,
  // like the matching ring but stronger, since only one amulet can be worn. Kept out of other loot pools.
  {
    id: 'vr-a036', name: 'Cinder Locket', slot: 'amulet', rarity: 'Rare', family: 'Burn',
    description: 'Existing Burn +3 stacks per card resolution; never creates Burn on a card without it.',
    bullets: ['Burn +3'],
    art: 'vr-a036-cinder-locket.svg', implemented: true, lootEligible: false,
    flavor: 'The ash inside is still warm. It always will be.',
    modifier: { kind: 'burn', value: 3 },
  },
  {
    id: 'vr-a037', name: 'Rime Pendant', slot: 'amulet', rarity: 'Rare', family: 'Frost',
    description: 'Existing Frost +3 stacks per card resolution; never creates Frost on a card without it.',
    bullets: ['Frost +3'],
    art: 'vr-a037-rime-pendant.svg', implemented: true, lootEligible: false,
    flavor: 'Breathe on it and the frost grows back.',
    modifier: { kind: 'frost', value: 3 },
  },
  {
    id: 'vr-a038', name: 'Storm Pendant', slot: 'amulet', rarity: 'Rare', family: 'Shock',
    description: 'Existing Shock +3 stacks per card resolution; never creates Shock on a card without it.',
    bullets: ['Shock +3'],
    art: 'vr-a038-storm-pendant.svg', implemented: true, lootEligible: false,
    flavor: 'It hums before every storm, and during every argument.',
    modifier: { kind: 'shock', value: 3 },
  },
  {
    id: 'vr-a039', name: 'Crimson Locket', slot: 'amulet', rarity: 'Rare', family: 'Bleed',
    description: 'Existing Bleed +3 stacks per card resolution; never creates Bleed on a card without it.',
    bullets: ['Bleed +3'],
    art: 'vr-a039-crimson-locket.svg', implemented: true, lootEligible: false,
    flavor: 'Open it and a single drop is always waiting.',
    modifier: { kind: 'bleed', value: 3 },
  },
  {
    id: 'vr-a040', name: 'Venom Vial', slot: 'amulet', rarity: 'Rare', family: 'Poison',
    description: 'Existing Poison +3 stacks per card resolution; never creates Poison on a card without it.',
    bullets: ['Poison +3'],
    art: 'vr-a040-venom-vial.svg', implemented: true, lootEligible: false,
    flavor: 'Stoppered with wax. The wax is losing.',
    modifier: { kind: 'poison', value: 3 },
  },
  {
    id: 'vr-a041', name: 'Evil Eye', slot: 'amulet', rarity: 'Uncommon', family: 'Hex',
    description: 'Existing Hex +1 stack per card resolution; never creates Hex on a card without it.',
    bullets: ['Hex +1'],
    art: 'vr-a041-evil-eye.svg', implemented: true, lootEligible: false,
    flavor: 'It looks where you look, a moment sooner.',
    modifier: { kind: 'hex', value: 1 },
  },
  {
    id: 'vr-a042', name: 'Bracing Charm', slot: 'amulet', rarity: 'Rare', family: 'Brace',
    description: 'Existing Brace +2 stacks per card resolution; never creates Brace on a card without it.',
    bullets: ['Brace +2'],
    art: 'vr-a042-bracing-charm.svg', implemented: true, lootEligible: false,
    flavor: 'Iron bands around nothing at all. They hold anyway.',
    modifier: { kind: 'brace', value: 2 },
  },
  {
    id: 'vr-a043', name: 'Iron Reliquary', slot: 'amulet', rarity: 'Rare', family: 'Armour',
    description: 'Existing Armour +2 stacks per card resolution; never creates Armour on a card without it.',
    bullets: ['Armour +2'],
    art: 'vr-a043-iron-reliquary.svg', implemented: true, lootEligible: false,
    flavor: 'A saint’s knuckle, riveted into plate.',
    modifier: { kind: 'armor', value: 2 },
  },
  {
    id: 'vr-a044', name: 'Pinion Nail', slot: 'amulet', rarity: 'Rare', family: 'Pin',
    description: 'Existing Pin +2 stacks per card resolution; never creates Pin on a card without it.',
    bullets: ['Pin +2'],
    art: 'vr-a044-pinion-nail.svg', implemented: true, lootEligible: false,
    flavor: 'Pulled from a door that was never opened again.',
    modifier: { kind: 'pin', value: 2 },
  },
  {
    id: 'vr-a045', name: 'Mirror Locket', slot: 'amulet', rarity: 'Rare', family: 'Reflect',
    description: 'Existing Reflect +2 stacks per card resolution; never creates Reflect on a card without it.',
    bullets: ['Reflect +2'],
    art: 'vr-a045-mirror-locket.svg', implemented: true, lootEligible: false,
    flavor: 'The face inside is yours. It does not blink.',
    modifier: { kind: 'reflect', value: 2 },
  },
  {
    id: 'vr-a046', name: 'Briar Pendant', slot: 'amulet', rarity: 'Rare', family: 'Thorns',
    description: 'Existing Thorns +2 stacks per card resolution; never creates Thorns on a card without it.',
    bullets: ['Thorns +2'],
    art: 'vr-a046-briar-pendant.svg', implemented: true, lootEligible: false,
    flavor: 'Whoever strung it bled for the privilege.',
    modifier: { kind: 'thorns', value: 2 },
  },
  {
    id: 'vr-a047', name: 'Votive Pendant', slot: 'amulet', rarity: 'Rare', family: 'Might',
    description: 'Existing Might +2 stacks per card resolution; never creates Might on a card without it.',
    bullets: ['Might +2'],
    art: 'vr-a047-votive-pendant.svg', implemented: true, lootEligible: false,
    flavor: 'A prayer for strength, worn smooth by a fist.',
    modifier: { kind: 'might', value: 2 },
  },
] as const;
/** Lust's status-amulet shelf, in catalog order. */
export const STATUS_AMULET_IDS = ['vr-a036', 'vr-a037', 'vr-a038', 'vr-a039', 'vr-a040', 'vr-a041', 'vr-a042', 'vr-a043', 'vr-a044', 'vr-a045', 'vr-a046', 'vr-a047'] as const satisfies readonly (typeof EQUIPMENT_CATALOG)[number]['id'][];
export type ProductionEquipmentId = (typeof EQUIPMENT_CATALOG)[number]['id'] | BossEquipmentId;
export const ALL_EQUIPMENT = [...EQUIPMENT_CATALOG, ...BOSS_EQUIPMENT] as const;
/** Separates a jewelry copy's number from its original id, as in `vr-r001#2`. */
export const COPY_MARK = '#';
/** The original piece a jewelry id (or copy id) refers to. */
export const baseEquipmentId = (id: string): string => id.split(COPY_MARK)[0]!;
/** The catalog entry for a piece of equipment; a copy reads as its original. */
export const equipmentItem = (id: string | null | undefined) => {
  if (!id) return undefined;
  const base = baseEquipmentId(id);
  return ALL_EQUIPMENT.find(item => item.id === base);
};
export const isProductionEquipmentId = (id: unknown): id is ProductionEquipmentId => typeof id === 'string' && ALL_EQUIPMENT.some(item => item.id === id);
const PENDING_RULES = new Set<string>();
export const implementedEquipment = EQUIPMENT_CATALOG.filter(item => item.implemented && !('lootEligible' in item && item.lootEligible === false) && (!('modifier' in item) || !PENDING_RULES.has(item.modifier.kind)));
/** Sum one named rule over equipped items, ignoring designs that are not live yet. */
export function equipmentValue(equipment: Pick<Equipment, 'amulet' | 'artifactRule' | 'legacyTravelersDraw'> & { rings: readonly (string | null)[] } | undefined, kind: string): number {
  return equipment ? [...equipment.rings, equipment.amulet].reduce<number>((sum,id) => {
    if (id === 'travelers-amulet' && equipment.legacyTravelersDraw) return sum + (kind === 'cardsPerTurn' ? 1 : 0);
    const item = equipmentItem(id);
    if (item && 'modifiers' in item) return sum + item.modifiers.reduce<number>((part, modifier) => part + (modifier.kind === kind ? modifier.value : 0), 0);
    return sum + (item && 'modifier' in item && item.modifier?.kind === kind ? item.modifier.value : 0);
  }, equipment.artifactRule?.kind === kind ? equipment.artifactRule.value : 0) : 0;
}

/** Spend exceptional gear for this run and free its slot after its effect. */
export function breakEquipment(equipment: Equipment, id: string): Equipment {
  return { ...equipment, rings: equipment.rings.map(item => item === id ? null : item), amulet: equipment.amulet === id ? null : equipment.amulet,
    broken: [...new Set([...(equipment.broken ?? []), id])], charges: { ...equipment.charges, [id]: 0 } };
}
