import type { HellArtifactId } from '../../../shared/game/hellArtifacts';

type GiftArt = readonly [name: string, outline: string, detail: string];

/** Display names and bespoke engravings belong to the offer, not to its inventory item or cards. */
export const hellGiftArt = {
  'ember-heart': ['Ember Heart', 'M12 21 3 12C-1 5 7 2 12 7c5-5 13-2 9 5z', 'm12 9-2 5h4l-2 4'],
  'bone-sigil': ['Bone Sigil', 'M4 4h16v10l-8 7-8-7z', 'm8 8 8 8m0-8-8 8'],
  'ashen-vial': ['Ashen Vial', 'M8 3h8m-7 0v7l-5 7 2 4h12l2-4-5-7V3', 'M7 16h10m-6 2 2 1'],

  'pride-edge-medal': ['Pride’s Edge', 'M5 4h14v13l-7 5-7-5z', 'm8 15 8-8m-7 2 6 6m0-1 2 2'],
  'pride-cleareye': ['Crownwatch Seal', 'm12 2 9 5v10l-9 5-9-5V7z', 'M6 12q6-7 12 0-6 7-12 0zm6-3v6'],
  'pride-longshot': ['King’s Farshot', 'M4 18q-2-9 10-14l6 6Q16 22 4 18z', 'M6 17 18 6m-5 0h5v5'],
  'pride-champion': ['Champion’s Bearing', 'M3 13l3-5 3 3 3-7 3 7 3-3 3 5-2 5H5z', 'M6 21h12m-8-6 2-2 2 2'],
  'pride-parade': ['The Royal Volley', 'M5 20V4h14v16l-7-4z', 'm8 12 4-5 4 5m-4-5v7'],
  'pride-watch': ['Sovereign’s Gaze', 'M2 12q10-12 20 0-10 12-20 0z', 'm12 8 3 4-3 4-3-4zM12 2v2m0 16v2'],
  'pride-duelist': ['The Crown’s Duel', 'M5 5h14v14H5z', 'm7 15 8-8m-6-1 8 8m-9-1 3 3m5-4-3 3'],
  'pride-sundering': ['Pride’s Sundering', 'M4 5h16v10l-8 6-8-6z', 'm13 6-5 6h5l-2 7'],
  'pride-volley': ['The King’s Broadside', 'm3 14 4-7 11 2 3 6-4 5-11-1z', 'M8 10v6m4-5v6m4-5 1 5m2-9 2-3'],

  'greed-hoard-ember': ['Hoardfire', 'm12 2 8 5 1 9-9 6-9-6 1-9z', 'M12 6c4 5 6 8 0 12-6-4-2-7 0-12z'],
  'greed-open-scripture': ['Gilt Scripture', 'M3 5h6l3 3 3-3h6v14h-6l-3 2-3-2H3z', 'M12 8v11m3-9h3m-3 4h3M6 11h3'],
  'greed-fateweaver': ['The Gilded Weave', 'm12 2 9 5v10l-9 5-9-5V7z', 'm12 6 6 6-6 6-6-6zm-3 3 6 6m0-6-6 6'],
  'greed-purse': ['The Vault’s Purse', 'M7 3h10l-2 5q7 8 5 12H4q-2-4 5-12z', 'M9 8h6m-3 3 3 3-3 3-3-3z'],
  'greed-deep-pockets': ['The Hidden Hoard', 'M4 5h16v11l-8 5-8-5z', 'M8 9h8v6H8zm3 2h2v2h-2z'],
  'greed-credit': ['The Vault’s Ledger', 'M5 3h14v18H5z', 'M8 7h8m-8 4h8m-8 5 2 2 5-4'],
  'greed-rations': ['The Miser’s Ration', 'm5 8 7-4 7 4v11H5z', 'M5 11h14m-7-7v15m-3-5h6'],
  'greed-hand': ['The Coin Counter', 'M6 4h12l4 8-4 8H6l-4-8z', 'M8 8h8v8H8zm4-4v2m0 12v2'],
  'greed-stock': ['Vaultkeeper’s Arsenal', 'M3 6h18v14H3z', 'M3 11h18m-12 0v4h6v-4M7 6V4h10v2'],
  'greed-collector-eye': ['Collector’s Eye', 'm12 2 9 10-9 10-9-10z', 'M6 12q6-6 12 0-6 6-12 0zm6-2v4'],
  'greed-gilded-dividend': ['Gilded Dividend', 'M3 16h11v5H3zm7-6h11v5H10z', 'm15 8 3-4 3 4M6 18h5m2-6h5'],
  'greed-house-advantage': ['House Advantage', 'M3 6l8-2 2 14-8 2zm10-2h8v16h-6', 'm16 10 2-2 2 2-2 3z'],

  'lust-blood-band': ['Roseblood Band', 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z', 'M12 8c-4-4-6 3 0 7 6-4 4-11 0-7z'],
  'lust-scarlet-vow': ['The Thorned Vow', 'm12 3 8 5-1 8-7 5-7-5-1-8z', 'M7 10l4 2-1 4 7-8m-3 3 3 3'],
  'lust-blood-toll': ['The Rose’s Toll', 'M12 5C8 1 3 4 3 9c0 5 9 10 9 12 0-2 9-7 9-12 0-5-5-8-9-4z', 'm13 8-3 5h4l-2 4'],
  'lust-pulse': ['Pulse of the Red Court', 'M12 2c-2 5-6 8-6 13a6 6 0 0 0 12 0c0-5-4-8-6-13z', 'm8 14 2-2 2 4 2-3h2'],
  'lust-vow': ['The Scarlet Kiss', 'M3 11q6-6 9-2 3-4 9 2-9 12-18 0z', 'M5 11q7 3 14 0m-7 5v4'],
  'lust-heart': ['Heart of Desire', 'M12 6C8 1 3 4 3 9c0 5 6 9 9 12 3-3 9-7 9-12 0-5-5-8-9-3z', 'M12 9v7m-3-3h6'],
  'lust-ledger': ['The Crimson Pact', 'M5 3h14v18H5z', 'M8 7h8m-8 3h8m-4 2c-5 5 5 5 0 0z'],
  'lust-burst': ['Bloom of the Blade', 'M12 2 8 8l-6 4 6 4 4 6 4-6 6-4-6-4z', 'm8 16 8-8m-5 6 3 3'],
  'lust-debt': ['Debt in Roses', 'm12 2 7 4 2 7-4 7H7l-4-7 2-7z', 'M8 13c0-7 8-7 8 0-2 4-6 4-8 0zm4-3v6'],

  'envy-venom-ring': ['The Covetous Coil', 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z', 'M7 15c0-7 10-7 10-2l-3 1 2 2'],
  'envy-malice-bead': ['Coveter’s Bead', 'm12 2 7 5 2 6-4 6-5 3-5-3-4-6 2-6z', 'M6 12q6-7 12 0-6 7-12 0zm6-2v4'],
  'envy-black-censer': ['Censer of Grudges', 'M4 13h16l-3 6H7zm4 7h8', 'M8 10c-4-4 4-4 2-7m4 8c4-4-4-4-1-8m4 9 3-4'],
  'envy-jealousy': ['Venom of Want', 'M8 3h8m-7 0v6l-5 7 2 5h12l2-5-5-7V3', 'M6 16q3-3 6 0t6 0'],
  'envy-stolen-look': ['Covetous Gaze', 'M2 12q10-12 20 0-10 12-20 0z', 'M12 8v8M4 6l2 2m14-2-2 2M4 18l2-2m14 2-2-2'],
  'envy-borrowed-edge': ['The Stolen Edge', 'm4 17 2-4 7-1 4-8 4-1-3 10-7 6-5 2z', 'm6 15 4 4m2-7 4 2'],
  'envy-street-venom': ['The Viper’s Chorus', 'm3 13 4-5 4 2 5-6 5 5-4 4-3-2-4 7-5 2z', 'M16 7h1M7 13l3 2'],
  'envy-orchard': ['The Poisoned Orchard', 'M12 21V5M5 8l7 5 7-5M4 12l8 6 8-6', 'm12 2 2 3-2 2-2-2zM3 6l2 2-2 2m18-4-2 2 2 2'],
  'envy-nightshade': ['The Jealous Night', 'M19 15C10 18 5 12 9 4 2 7 2 17 9 20c5 2 9-1 10-5z', 'm16 3 1 3 3 1-3 1-1 3-1-3-3-1 3-1z'],

  'gluttony-heartstone': ['The Hungry Heartstone', 'm12 3 7 4 2 7-4 5-5 2-5-2-4-5 2-7z', 'm7 10 3 5 2-5 2 5 3-5'],
  'gluttony-black-censer': ['The Devouring Censer', 'M4 12h16l-3 7H7zm4 8h8', 'm7 14 3 3 2-3 2 3 3-3M12 3c4 4-5 4 0 7'],
  'gluttony-mercy': ['A Maw’s Mercy', 'M4 7q8-7 16 0l-2 10-6 4-6-4z', 'M12 8v8m-4-4h8'],
  'gluttony-appetite': ['The Ravenous Curse', 'M3 9l4-4 5 2 5-2 4 4-1 6-4 4H8l-4-4z', 'M4 12h16M8 11l2 4 2-4 2 4 2-4'],
  'gluttony-feast': ['The Bottomless Feast', 'M3 9h18l-4 9H7zm5 10h8', 'M12 7c1-3 5-4 6-2m-6 2C9 4 6 4 5 6'],
  'gluttony-flesh': ['Feast of Flesh', 'M4 9c2-7 11-8 15-2l-2 9-9 5-5-4z', 'M8 9q4 4 7 0m-8 6 5 2 3-3'],
  'gluttony-lure': ['The Maw’s Invitation', 'M4 5h16v14H4z', 'm4 6 8 7 8-7m-12 4 2 5 2-2 2 2 2-5'],
  'gluttony-match': ['The Last Bite', 'm4 20 9-9m-5 3 3 3m2-6c-3-3 0-5 3-9 1 3 5 5 4 8-1 3-5 4-7 1z', 'm16 7 1 3'],
  'gluttony-doom': ['The Final Hunger', 'M4 7l4-4h8l4 4v9l-4 5H8l-4-5z', 'm6 10 3 5 3-4 3 4 3-5m-8 7h4'],

  'sloth-shieldseal': ['Seal of Stillstone', 'm4 5 8-3 8 3v9l-3 5-5 3-5-3-3-5z', 'M8 10h8m-4-4v12'],
  'sloth-stone': ['Sloth’s Warding Stone', 'm7 4 8-1 5 5-1 11-11 2-4-5z', 'm13 4-3 7 5 2-3 7'],
  'sloth-oath': ['Oath of Stillness', 'm5 5 7-2 7 2v8l-2 5-5 3-5-3-2-5z', 'm12 4-2 6 3 3-1 7'],
  'sloth-stillness': ['The Stillstone Mantle', 'M4 20V9l5-5h6l5 5v11z', 'M8 17v-5l4-4 4 4v5'],
  'sloth-slowblood': ['The Sleeper’s Blood', 'M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13z', 'M8 15h8m-4-3v6'],
  'sloth-patience': ['The Patient Ember', 'M6 3h12v3l-4 6 4 6v3H6v-3l4-6-4-6z', 'M9 17q3-5 6 0z'],
  'sloth-benny': ['The Frozen Gate', 'M4 20V9l5-5h6l5 5v11z', 'M9 20v-7l3-3 3 3v7M4 10h16'],
  'sloth-bastion': ['Stillstone Detonation', 'M12 2v20M3 7l18 10M3 17 21 7', 'm12 7 4 2v6l-4 2-4-2V9z'],
  'sloth-cloak': ['The Stonebound Oath', 'm8 3-5 7 3 10 6 1 6-1 3-10-5-7z', 'm8 3 4 7 4-7m-4 7v9'],
} satisfies Record<HellArtifactId, GiftArt>;

/** Keep edges readable at inventory size; the filled facets use the host color. */
export function HellGiftSeal({ gift }: { gift: HellArtifactId }) {
  const [, outline, detail] = hellGiftArt[gift];
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"
    stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
    <path d={outline} fill="currentColor" fillOpacity=".20" />
    <path d={detail} fill="none" />
  </svg>;
}
