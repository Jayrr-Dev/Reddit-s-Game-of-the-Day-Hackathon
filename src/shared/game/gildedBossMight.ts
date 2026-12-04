// ===================================================================
// GILDED LOWLANDS BOSS MIGHT
// Encounter might for the Gilded Lowlands bosses before and after they
// were raised to their power bands (hero at full health ≈ 90 = 1.0).
// Runs issued before GILDED_BANDS_CONQUEST_VERSION keep `issued`, so
// their action logs replay the same fight; new runs get `banded`.
// ===================================================================

// --- MIGHT TABLE ---
export const GILDED_BOSS_MIGHT = {
  /** Holy King Arturus at Basilica Ward: City Hero band (power ≈ 90). */
  holyKing: { issued: 0.83, banded: 1.0 },
  /** Grandangel Cambiel at the capital: Region boss band (power ≈ 180). */
  grandangelCambiel: { issued: 0.73, banded: 0.98 },
  /** Greed in the Gilded Vault: secret boss, held to the Region boss band. */
  greed: { issued: 0.82, banded: 0.91 },
} as const;

export type GildedBossId = keyof typeof GILDED_BOSS_MIGHT;

// --- LOOKUP ---
/**
 * The might a new run gives a Gilded Lowlands boss that a reference
 * (pre-band) layout reported as `might`. Anything else is unchanged.
 */
export const bandedGildedMight = (
  id: string,
  region: number,
  might: number
): number => {
  const entry =
    region === 0 ? GILDED_BOSS_MIGHT[id as GildedBossId] : undefined;
  return entry && entry.issued === might ? entry.banded : might;
};
