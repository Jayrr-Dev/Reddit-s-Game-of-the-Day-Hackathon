// ===================================================================
// SECTION NAME SEARCH
// Narrows headed lists (training units by region) to entries whose
// name contains the typed text. Pure, so the picker stays declarative.
// ===================================================================

// --- TYPES ---
type NamedSection<Entry extends { name: string }> = {
  scenarios: readonly Entry[];
};

// --- FILTER ---
/**
 * Keeps entries whose name contains the query (case-insensitive) and
 * drops sections left empty. A blank query returns the input unchanged,
 * so the unfiltered list keeps its identity.
 */
export const filterSectionsByName = <
  Entry extends { name: string },
  Section extends NamedSection<Entry>,
>(
  sections: readonly Section[],
  query: string
): readonly Section[] => {
  const needle = query.trim().toLowerCase();
  if (!needle) return sections;
  return sections
    .map((section) => ({
      ...section,
      scenarios: section.scenarios.filter((entry) =>
        entry.name.toLowerCase().includes(needle)
      ),
    }))
    .filter((section) => section.scenarios.length > 0);
};
