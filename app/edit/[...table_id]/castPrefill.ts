import { MappingTableCms } from "@/backend/cms/cmsTypes";
import {
  CastIdentity,
  CastPrefillRow,
  castRowsToAdd,
} from "@/shared/castPrefill";
import { fillHolesWithNullInPlace } from "@/shared/utilities";

function columnValues(mappingTable: MappingTableCms, column: string) {
  return mappingTable.fields.find((f) => f.column == column)?.values ?? [];
}

/** Who each row already in the cast table is */
export function existingCast(mappingTable: MappingTableCms): CastIdentity[] {
  const people = columnValues(mappingTable, "person_id");
  const characters = columnValues(mappingTable, "character_id");
  const names = columnValues(mappingTable, "character_name");

  return (mappingTable.ids ?? []).map((_, i) => ({
    person_id: (people[i] as number | null | undefined) ?? null,
    character_id: (characters[i] as number | null | undefined) ?? null,
    character_name: (names[i] as string | null | undefined) ?? null,
  }));
}

/**
 * Append the default rows that aren't already in the cast table, as new
 * unsaved rows. Columns the defaults don't have (the thumbnail) stay empty.
 * Returns how many rows were added.
 */
export function appendCastRows(
  mappingTable: MappingTableCms,
  defaults: CastPrefillRow[],
): number {
  const rows = castRowsToAdd(existingCast(mappingTable), defaults);
  mappingTable.ids ||= [];

  for (const row of rows) {
    // New rows have negative IDs, as when adding a row by hand
    mappingTable.ids.push(Math.min(...mappingTable.ids, 0) - 1);
    const index = mappingTable.ids.length - 1;

    for (const field of mappingTable.fields) {
      const column = field.column ?? "";
      const value = column in row ? row[column as keyof CastPrefillRow] : null;

      field.values ||= [];
      field.values[index] = value as never;
      field.modified ||= [];
      field.modified[index] = true;

      if (field.type == "lookup") {
        field.lookup.labelValues ||= [];
        field.lookup.labelValues[index] =
          column == "person_id"
            ? row.person_label
            : column == "character_id"
              ? row.character_label
              : null;
        fillHolesWithNullInPlace(field.lookup.labelValues);
      }

      // @ts-expect-error - Values is a union of many types and TS can't figure it out
      fillHolesWithNullInPlace(field.values);
      fillHolesWithNullInPlace(field.modified);
    }
  }

  return rows.length;
}
