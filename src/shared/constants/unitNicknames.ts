// --- UNIT NICKNAMES ---
// Sam (2026-12-06): Officers and Elites in Story fights carry a random name.
// Each region has its own name pool so a name sounds like where it was met.
// Officers also get a rank title; Elites go by their name alone.

/** First names per campaign region, in region order. */
export const REGION_NICKNAMES: readonly (readonly string[])[] = [
  // Gilded Lowlands: plain farmland and town names.
  ['Aldric', 'Bertram', 'Corwin', 'Edda', 'Gilda', 'Hal', 'Ida', 'Merrick', 'Osric', 'Rowan', 'Tilda', 'Wendel'],
  // Glacier March: northern names.
  ['Bjorn', 'Eira', 'Frode', 'Gunnhild', 'Hakon', 'Ingrid', 'Kari', 'Leif', 'Runa', 'Sigrun', 'Torvald', 'Ylva'],
  // Veiled Wilds: elven and fey names.
  ['Aelith', 'Caelan', 'Elowen', 'Faelar', 'Ilyra', 'Lirien', 'Maelis', 'Nimra', 'Sylvar', 'Thalion', 'Vaela', 'Ythir'],
  // Threefold Reach: church and saint names.
  ['Ambrose', 'Benedicta', 'Clement', 'Dorothea', 'Gregory', 'Ignatia', 'Jerome', 'Lucian', 'Perpetua', 'Severin', 'Theodora', 'Ursula'],
  // Dominion Escarpment: dwarven names.
  ['Balin', 'Dagna', 'Durgan', 'Grima', 'Hargrim', 'Korra', 'Morgrim', 'Nala', 'Orsik', 'Thrain', 'Vonda', 'Brokk'],
  // Astral Highlands: star names.
  ['Altair', 'Bellatrix', 'Castor', 'Deneb', 'Electra', 'Lyra', 'Mira', 'Orion', 'Rigel', 'Sirius', 'Vega', 'Zosma'],
  // Dawnfire Basin: desert names.
  ['Amir', 'Darius', 'Farah', 'Hamza', 'Jalila', 'Karim', 'Layla', 'Nadir', 'Rashid', 'Samira', 'Tariq', 'Zahra'],
  // Twin Eclipse Range: draconic names.
  ['Ashvar', 'Cindra', 'Drakon', 'Embra', 'Kaelor', 'Morrow', 'Nyx', 'Pyria', 'Seraxa', 'Talon', 'Vesper', 'Zarek'],
  // World Summit: angelic names.
  ['Ariel', 'Cassiel', 'Ezekiel', 'Hadriel', 'Ithuriel', 'Jophiel', 'Muriel', 'Nathaniel', 'Raziel', 'Sariel', 'Uriel', 'Zadkiel'],
];

/** Rank titles an Officer is named with. */
export const OFFICER_TITLES: readonly string[] = ['Captain', 'Commander', 'Marshal', 'Warden'];

/**
 * The bare role an Officer's type line shows, for Officers whose unit name
 * carries a personal name (Sam, 2026-12-07: "Ranger Lysa" under "Marshal Tilda"
 * read as two people, so the line says region + role instead, e.g.
 * "Gilded Lowlands Ranger"). Units not listed use their unit name as the role.
 */
export const OFFICER_ROLES: Readonly<Record<string, string>> = {
  holt: 'Sergeant',
  lysa: 'Ranger',
  maren: 'High Priestess',
  brannoc: 'Knight',
  seris: "Queen's Blade",
  valen: 'Battlemage',
  ragnaFrostmantle: 'Thane',
  vesperThreeBells: 'Canoness',
  hildeBrassbeard: 'Master Gunner',
  orreryKeeperAldric: 'Orrery Keeper',
  sunCaptainAzhar: 'Sun-Captain',
  eclipseMarshalDaerys: 'Eclipse Marshal',
};
