// ===================================================================
// MECHANICS LIBRARY (DATA)
// The How to Play "Mechanics" library, grouped into tabs. Every card
// word comes from the shared GLOSSARY (describe.ts), and its tab is the
// entry's own `category`, so a new keyword or status lands in the
// right tab on its own with no second list to keep in step. The Run
// tab holds run rules that are not card words (runMechanics.ts).
// ===================================================================

import {
  GLOSSARY,
  STATUS_GROUP_LABEL,
  STATUS_GROUPS,
  type GlossaryCategory,
  type GlossaryEntry,
  type StatusInfo,
} from '../../shared/game/describe';
import { RUN_MECHANICS } from './runMechanics';

// --- TYPES ---
/** A run of entries under an optional heading ("Buffs"). */
export type MechanicsSection = { heading?: string; entries: readonly StatusInfo[] };
/** A library tab: a glossary category, or the Run rules. */
export type MechanicsTab = GlossaryCategory | 'run';

// --- TABS ---
export const MECHANICS_TABS: readonly MechanicsTab[] = ['keyword', 'condition', 'modifier', 'status', 'term', 'run'];

export const MECHANICS_TAB_LABEL: Readonly<Record<MechanicsTab, string>> = {
  keyword: 'Keywords',
  condition: 'Conditions',
  modifier: 'Modifiers',
  status: 'Statuses',
  term: 'Other',
  run: 'Run',
};

// --- LIBRARY ---
/** The entries of one tab, A to Z by printed name. */
const entriesIn = (category: GlossaryCategory): GlossaryEntry[] =>
  Object.values(GLOSSARY)
    .filter((entry) => entry.category === category)
    .sort((a, b) => a.label.localeCompare(b.label));

/** The Statuses tab, split into Buffs, Debuffs, Afflictions and Elemental. */
const statusSections = (): MechanicsSection[] =>
  STATUS_GROUPS.map((group) => ({
    heading: STATUS_GROUP_LABEL[group],
    entries: entriesIn('status').filter((entry) => entry.group === group),
  }));

/** Statuses are grouped; the other tabs use an A to Z list. */
export const MECHANICS_LIBRARY: Readonly<Record<MechanicsTab, MechanicsSection[]>> = {
  keyword: [{ entries: entriesIn('keyword') }],
  condition: [{ entries: entriesIn('condition') }],
  modifier: [{ entries: entriesIn('modifier') }],
  status: statusSections(),
  term: [{ entries: entriesIn('term') }],
  run: [{ entries: RUN_MECHANICS }],
};
