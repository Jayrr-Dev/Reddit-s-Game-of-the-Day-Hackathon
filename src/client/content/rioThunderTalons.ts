/** Grounded Thunder Talons only, using a 3-column, 3-row atlas with the original idle at both ends. */
export const RIO_THUNDER_TALONS_ROWS = 3;
export const RIO_THUNDER_TALONS_HOLDS = [36, 76, 65, 95, 65, 95, 52, 46, 30] as const;
const CONTACT_CELS = [2, 4, 6] as const;
export const RIO_THUNDER_TALONS_CONTACTS_MS = CONTACT_CELS.map(cel =>
  RIO_THUNDER_TALONS_HOLDS.slice(0, cel).reduce<number>((total, hold) => total + hold, 0));
export const RIO_THUNDER_TALONS_FIRST_CONTACT_MS = RIO_THUNDER_TALONS_CONTACTS_MS[0]!;
export const RIO_THUNDER_TALONS_DURATION_MS =
  RIO_THUNDER_TALONS_HOLDS.reduce<number>((total, hold) => total + hold, 0);
