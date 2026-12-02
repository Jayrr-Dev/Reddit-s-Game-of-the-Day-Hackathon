import type { HeroId } from '../../../../shared/game/heroes';
import type { HeroActionStyle } from '../../../content/heroLooks';

export type GlacierPart = { outline: string; pivot: string; motion: string; backing?: readonly [outline: string, color: string][] };
type GlacierParts = { width: number; height: number; parts: readonly GlacierPart[] };

export const GLACIER_ACTIONS = {
  frostbornSpearman: 'spear',
  glacierWarden: 'warden',
  mammothRider: 'mammoth',
  frostTrapper: 'trapper',
  snowRanger: 'bow',
  harpoonWhaler: 'harpoon',
  rimeWitch: 'witch',
  hearthPriest: 'censer',
} satisfies Partial<Record<HeroId, string>>;

export function glacierActionOf(id: HeroId, style: HeroActionStyle | undefined) {
  if (!style || !Object.hasOwn(GLACIER_ACTIONS, id)) return undefined;
  const profile = GLACIER_ACTIONS[id as keyof typeof GLACIER_ACTIONS];
  return style === 'support' && profile !== 'witch' && profile !== 'censer'
    ? 'brace' : profile;
}

// Masks use coordinates of the approved sprite, so all paint and proportions survive the rig.
export const GLACIER_PARTS: Partial<Record<HeroId, GlacierParts>> = {
  glacierWarden: { width: 380, height: 480, parts: [
    { outline: 'M57 203 88 194 115 215 111 248 104 279 90 313 89 400 5 404 6 319 54 294 56 271 67 249 51 223Z', pivot: '22% 44%', motion: 'mace', backing: [['M68 201 91 196 115 209 112 242 102 253 77 242 57 225Z','#526070'],['M63 211 83 207 100 222 100 242 77 242 57 225Z','#7b8290']] },
  ] },
  mammothRider: { width: 373, height: 513, parts: [
    { outline: 'M74 9 132 10 131 94 151 106 147 128 125 126 107 133 93 118 97 89 76 62Z', pivot: '34% 23%', motion: 'rider-mace' },
  ] },
  frostTrapper: { width: 411, height: 469, parts: [
    { outline: 'M90 217 133 214 139 244 128 279 128 307 84 315 32 334 6 286 35 223 76 234Z', pivot: '27% 47%', motion: 'hatchet-first', backing: [['M95 211 131 213 138 232 125 249 107 241 88 227Z','#586470']] },
    { outline: 'M287 218 316 214 324 232 341 243 360 223 409 224 411 330 350 328 328 306 296 313 289 294 298 277 281 249Z', pivot: '74% 47%', motion: 'hatchet-second', backing: [['M283 210 306 210 325 228 313 243 295 248 285 237Z','#59616e']] },
  ] },
  snowRanger: { width: 280, height: 491, parts: [
    { outline: 'M185 0H280V444H207L200 403 216 346 216 253 205 244 206 214 220 181 211 135 184 75Z', pivot: '84% 44%', motion: 'bow-limb' },
  ] },
  harpoonWhaler: { width: 405, height: 484, parts: [
    { outline: 'M260 105 282 114 309 144 312 159 390 148 405 159 406 196 352 200 317 204 310 242 280 269 253 273 252 254 274 221 275 194 261 190 259 167 278 154 267 132 246 128Z', pivot: '65% 38%', motion: 'harpoon-prod' },
  ] },
  hearthPriest: { width: 342, height: 490, parts: [
    { outline: 'M65 207 86 204 98 224 94 243 118 270 125 345 41 345 38 274 66 241Z', pivot: '23% 45%', motion: 'censer-lantern', backing: [['M55 240 87 235 112 255 111 329 105 343 48 342 55 307 46 273Z','#552d2b'],['M85 246 113 253 111 329 104 342 88 325Z','#694039']] },
  ] },
};
