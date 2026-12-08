/** Timeline shared by the cinematic and the final line of Rio’s existing voice. */
export const RIO_PROUD_CRY = 'Proud Cry';
export const RIO_INTRO_SCREECH = 'Rio Intro Screech';
export const RIO_INTRO_VOICE_MS = 450;
export const RIO_INTRO_LAST_LINE_MS = 6500;
export const RIO_INTRO_SCREECH_MS = RIO_INTRO_VOICE_MS + RIO_INTRO_LAST_LINE_MS;
export const RIO_INTRO_LANDING_MS = RIO_INTRO_SCREECH_MS - 310;
/** Brief grounded wing-settle between touchdown and the original idle. */
export const RIO_INTRO_CROUCH_MS = 96;
export const RIO_INTRO_SCREECH_HOLDS = [30, 44, 55, 81, 115, 79, 65, 51] as const;
export const RIO_INTRO_SCREECH_DURATION_MS = RIO_INTRO_SCREECH_HOLDS.reduce<number>((a, b) => a + b, 0);
