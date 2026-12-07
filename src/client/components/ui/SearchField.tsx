// ===================================================================
// SEARCH FIELD (ATOM)
// The one parchment search box used by training pickers (test cards,
// training units), so every search looks and behaves the same.
// ===================================================================

import type { Ref } from 'react';
import './searchField.css';

// --- TYPES ---
export type SearchFieldProps = {
  /** Spoken name, e.g. "Search cards". */
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  /** Lets a dialog focus the box when it opens. */
  ref?: Ref<HTMLInputElement>;
  className?: string;
};

// --- COMPONENT ---
/** Controlled search input; reports the typed text, not the event. */
export const SearchField = ({
  label,
  placeholder,
  value,
  onChange,
  ref,
  className,
}: SearchFieldProps) => (
  <input
    ref={ref}
    type="search"
    className={className ? `search-field ${className}` : 'search-field'}
    aria-label={label}
    placeholder={placeholder}
    value={value}
    onChange={(event) => onChange(event.currentTarget.value)}
  />
);
