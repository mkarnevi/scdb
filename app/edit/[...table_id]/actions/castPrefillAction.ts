"use server";

import { catchServiceErrors, getLoggedInUser } from "@/backend/actionHelper";
import { getRecurringSeriesCast } from "@/backend/edit/castPrefillService";

/** The default cast of a recurring series, for prefilling a segment's cast */
export default async function castPrefillAction(recurringSketchId: number) {
  return await catchServiceErrors(async () => {
    await getLoggedInUser();

    if (!Number.isInteger(recurringSketchId) || recurringSketchId <= 0) {
      throw new Error("Invalid recurring series ID");
    }

    return await getRecurringSeriesCast(recurringSketchId);
  });
}
