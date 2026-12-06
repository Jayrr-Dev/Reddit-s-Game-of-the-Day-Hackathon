import { EventOptionIcon } from './EventOptionIcon';

/** Share frameless option artwork between live inns and their Dev previews. */
export function RestSiteChoiceIcon({ choice }: { choice: 'rest' | 'explore' | 'stash' }) {
  return <EventOptionIcon label={choice}/>;
}
