import { WORLD_CURSES } from '../../../../shared/game/worldCurses';
import { HERO_ANCHOR_ATTR, HERO_UID_ATTR, type Point } from '../../../hooks/useCardDrag';
import { InkCurseSeal } from '../menu/InkCurseSeal';
import './blackNoteSeal.css';

const DEATH_MARK = WORLD_CURSES.find(curse => curse.id === 'the-rotting-curse')!;
const DEATH_HUE = 269;

/** Read the same body anchor used when the Wait card flies to its target. */
export const blackNoteSealPoint = (view: HTMLElement, uid: number): Point | undefined => {
  const unit = view.querySelector(`[${HERO_UID_ATTR}="${uid}"]`);
  const anchor = unit?.querySelector(`[${HERO_ANCHOR_ATTR}]`) ?? unit;
  const box = anchor?.getBoundingClientRect();
  return box && { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

/** Print the Death-family skull inside the shared black ink rings. */
export const BlackNoteSeal = () => <InkCurseSeal stamp={DEATH_MARK.glyph} hue={DEATH_HUE} variation={1}/>;
