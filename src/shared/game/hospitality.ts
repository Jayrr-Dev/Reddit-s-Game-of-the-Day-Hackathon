/** Drinks and shrine exploration always open a quest or a themed Curio in newly issued Story runs. */
export const HOSPITALITY_CONQUEST_VERSION = 106;

export type HospitalityPlace = 'inn' | 'shrine';
/** Existing, optional encounters. Neither grants any material reward or instant healing. */
export const HOSPITALITY_CURIOS = {
  inn: 'curio-a-reluctant-wick',
  shrine: 'curio-the-cracked-censer',
} as const satisfies Record<HospitalityPlace, string>;
