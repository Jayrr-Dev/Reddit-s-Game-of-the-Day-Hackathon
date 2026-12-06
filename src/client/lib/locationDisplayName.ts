// Keep the original site key for seeded encounters and saved Story runs.
export function locationDisplayName(name: string): string {
  return name === "Griffon's Watch" ? 'Winterfall' : name;
}
