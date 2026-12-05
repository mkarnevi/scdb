/** Copying a recurring series' default cast into a segment's cast. */

/** A default cast row, with the labels the editor shows for its lookups */
export interface CastPrefillRow {
  character_name: string | null;
  character_id: number | null;
  character_label: string | null;
  person_id: number | null;
  person_label: string | null;
  role: string;
  minor_role: boolean;
}

/** The parts of a cast row that say who it is */
export interface CastIdentity {
  person_id: number | null;
  character_id: number | null;
  character_name: string | null;
}

function characterKey(row: CastIdentity): string {
  if (row.character_id != null) return `id:${row.character_id}`;
  return (row.character_name ?? "").trim().toLowerCase();
}

/**
 * Whether two cast rows are the same part. The same person counts as a match
 * unless both rows name different characters, so an actor who plays two
 * characters can appear twice. Rows without a person match on character.
 */
export function isSameCast(a: CastIdentity, b: CastIdentity): boolean {
  const aChar = characterKey(a);
  const bChar = characterKey(b);

  if (a.person_id != null && b.person_id != null) {
    return a.person_id == b.person_id && (!aChar || !bChar || aChar == bChar);
  }
  if (a.person_id == null && b.person_id == null) {
    return aChar != "" && aChar == bChar;
  }
  return false;
}

/** The default rows that aren't already in the segment's cast, in order */
export function castRowsToAdd(
  existing: CastIdentity[],
  defaults: CastPrefillRow[],
): CastPrefillRow[] {
  const kept: CastPrefillRow[] = [];
  for (const row of defaults) {
    const seen = [...existing, ...kept].some((other) => isSameCast(row, other));
    if (!seen) kept.push(row);
  }
  return kept;
}
