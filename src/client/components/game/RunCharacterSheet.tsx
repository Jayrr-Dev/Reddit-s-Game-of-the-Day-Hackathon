// --- RUN CHARACTER SHEET ---
import type { ReactNode } from 'react';
import type { CharacterState } from '../../../shared/game/character';
import type { RunAction } from '../../../shared/game/run';
import { CharacterSheet, type SheetVitals } from './CharacterSheet';
import type { RespecItem } from './RespecDialog';

/** Routes sheet controls through the active run or practice reducer. */
export const RunCharacterSheet = ({ character, vitals, onAction, onClose, onRespec, levelGuide, profile, deck, inventory, equipmentBelt, album, respecItem, skillRespec, allowFreeSkillRefund = false, initialPage, legacySkirmisher }: {
  legacySkirmisher?: boolean | undefined;
  initialPage?: 'deck' | 'profile' | 'traits' | undefined;
  profile?: ReactNode;
  deck?: ReactNode;
  inventory?: ReactNode;
  equipmentBelt?: Parameters<typeof CharacterSheet>[0]['equipmentBelt'];
  album?: ReactNode;
  respecItem?: RespecItem | undefined;
  skillRespec?: Parameters<typeof CharacterSheet>[0]['skillRespec'];
  allowFreeSkillRefund?: boolean | undefined;
  levelGuide?: "spend" | "close" | undefined;
  character: CharacterState;
  vitals?: SheetVitals | undefined;
  onRespec?: (() => void) | undefined;
  onAction: (action: RunAction) => void;
  onClose: () => void;
}) => (
  <CharacterSheet initialPage={initialPage} legacySkirmisher={legacySkirmisher} levelGuide={levelGuide} profile={profile} deck={deck} inventory={inventory} equipmentBelt={equipmentBelt} album={album} respecItem={respecItem}
    skillRespec={skillRespec} allowFreeSkillRefund={allowFreeSkillRefund}
    onSkill={(pick, rankUp) => onAction({ type: rankUp ? 'buySkill' : 'skillPath', pick })}
    onRespec={onRespec}
    character={character} vitals={vitals}
    onSetTraitNode={(trait, node, owned) => onAction({ type: 'setTraitNode', trait, node, owned })}
    onSaveTraits={() => onAction({ type: 'saveTraits' })}
    onEquip={(slot, itemId, ringIndex) => onAction({ type: 'equipItem', slot, itemId, ...(ringIndex !== undefined && { ringIndex }) })}
    onClose={onClose}
  />
);

