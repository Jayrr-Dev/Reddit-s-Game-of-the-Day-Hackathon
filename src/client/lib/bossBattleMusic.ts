import { getHero, type HeroId } from '../../shared/game/heroes.ts';
import type { HeroUnit } from '../../shared/game/types.ts';

/** Dedicated encounter loops. Archangel Mikhael intentionally uses Army of Minotaur. */
export const BOSS_BATTLE_MUSIC: Readonly<Partial<Record<HeroId, { title: string; stem: string }>>> = {
  angelknightYulael: { title: "Starvault Oath", stem: "angelknight-yulael" },
  kemor: { title: "Crown of the Ruthless Sun", stem: "kemor" },
  grandangelGeonosis: { title: "Whitefall Lullaby", stem: "grandangel-geonosis" },
  grandangelCambiel: { title: "Gilded Shade", stem: "grandangel-cambiel" },
  grandangelRaziel: { title: "Keeper of the Unspoken", stem: "grandangel-raziel" },
  cervielSword: { title: "One Will, Three Forms", stem: "cerviel-sword" },
  zadkielOfDominations: { title: "Edict of Zadkiel", stem: "zadkiel-of-dominations" },
  grandangelCherubiel: { title: "Warden of the Broken Halo", stem: "grandangel-cherubiel" },
  archangelUriel: { title: "Warden of the Crimson Gate", stem: "archangel-uriel" },
  lightLordMori: { title: "Keeper of the Last Light", stem: "light-lord-mori" },
  grandGriffon: { title: "Talon of the High Sky", stem: "grand-griffon" },
  holyKing: { title: "Crownfall Procession", stem: "holy-king" },
  heroOfTheNorth: { title: "The Last Hearth", stem: "hero-of-the-north" },
  winterfallStag: { title: "Iron Beneath Winterfall", stem: "winterfall-stag" },
  elfQueen: { title: "Beneath Her Boughs", stem: "elf-queen" },
  mageBorneAzula: { title: "The Seventh Eye", stem: "mage-borne-azula" },
  abbess: { title: "Keeper of the Nave", stem: "abbess" },
  twinAxeKnight: { title: "Twin Axe Gauntlet", stem: "twin-axe-knight" },
  dwarfKing: { title: "Hands That Built the Gate", stem: "dwarf-king" },
  mageBorneAstra: { title: "The Last Word", stem: "mage-borne-astra" },
  heroOfTheSouth: { title: "Blade of the Southern Sun", stem: "hero-of-the-south" },
  desertPrince: { title: "Water Before the Throne", stem: "desert-prince" },
  dragonRiderCaptain: { title: "Vesper Roost Cavalry", stem: "dragon-rider-captain" },
  archangelZeruel: { title: "The Violet Halos", stem: "archangel-zeruel" },
  grandangelSariel: { title: "The Written Sentence", stem: "grandangel-sariel" },
  grandangelApollyon: { title: "The Unanswered Trumpet", stem: "grandangel-apollyon" },
  greed: { title: "Gilded Vault Trespass", stem: "greed" },
  sloth: { title: "The Unmoving Wakes", stem: "sloth" },
  envy: { title: "The Borrowed Face", stem: "envy" },
  pride: { title: "The Pinnacle of Strength", stem: "pride" },
  lust: { title: "The Veiled Apparition", stem: "lust" },
  gluttony: { title: "The Hollow Hunger", stem: "gluttony" },
  previousLordOfWrath: { title: "The Seventh Seal Unbound", stem: "previous-lord-of-wrath" },
  holyDragon: { title: "Wyrm of the Last Light", stem: "holy-dragon" },
  fulgurDragonknight: { title: "Road of the Storm", stem: "fulgur-dragonknight" },
  tempestWyrm: { title: "Spear of the Breaking Sky", stem: "tempest-wyrm" },
  colossus: { title: "Ruins That Walk", stem: "colossus" },
};

const aliases: Readonly<Partial<Record<HeroId, HeroId>>> = {
  grandangelCerviel: 'cervielSword', cervielBow: 'cervielSword',
};

/** A persistent boss can change forms; the encounter still has one music identity. */
export function bossBattleMusicOf(id: HeroId | undefined) {
  return id === undefined ? undefined : BOSS_BATTLE_MUSIC[aliases[id] ?? id];
}

/** Prefer a living lead; if only escorts remain, finish the wave on the boss theme. */
export function bossMusicLeadOf(heroes: readonly Pick<HeroUnit, 'heroId' | 'hp'>[], fallen: readonly Pick<HeroUnit, 'heroId'>[]): HeroId | undefined {
  const boss = heroes.find(unit => unit.hp > 0 && getHero(unit.heroId).tier === 'boss');
  if (boss) return boss.heroId;
  if (!heroes.some(unit => unit.hp > 0)) return undefined;
  return fallen.find(unit => getHero(unit.heroId).tier === 'boss')?.heroId;
}
