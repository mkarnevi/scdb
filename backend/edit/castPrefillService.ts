import prisma from "@/database/prisma";
import { CastPrefillRow } from "@/shared/castPrefill";
import { contentResponse } from "@/shared/serviceResponse";

/** A recurring series' default cast, in order, ready to copy into a segment */
export async function getRecurringSeriesCast(recurringSketchId: number) {
  const rows = await prisma.recurring_sketch_cast.findMany({
    where: { recurring_sketch_id: recurringSketchId },
    orderBy: { sequence: "asc" },
    select: {
      character_name: true,
      character_id: true,
      character: { select: { name: true } },
      person_id: true,
      person: { select: { name: true } },
      role: true,
      minor_role: true,
    },
  });

  return contentResponse(
    rows.map(
      (row): CastPrefillRow => ({
        character_name: row.character_name,
        character_id: row.character_id,
        character_label: row.character?.name ?? null,
        person_id: row.person_id,
        person_label: row.person?.name ?? null,
        role: row.role,
        minor_role: row.minor_role,
      }),
    ),
  );
}
