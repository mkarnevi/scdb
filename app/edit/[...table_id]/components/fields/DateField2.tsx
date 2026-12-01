import { DateFieldCms, FieldCms } from "@/backend/cms/cmsTypes";
import { toUtcDay } from "@/shared/dateService";
import { DateField, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterLuxon } from "@mui/x-date-pickers/AdapterLuxon";
import { DateTime } from "luxon";
import { useState } from "react";

interface DateField2Props {
  field: DateFieldCms;
  index: number;
  inTable: boolean;
  loading: boolean;
  setFieldValue: (field: FieldCms, index: number, value: Date | null) => void;
}

/** '2' because DateField is used by MUI already */
export default function DateField2({
  field,
  index,
  inTable,
  loading,
  setFieldValue,
}: DateField2Props) {
  // Hooks
  const [localValue, setLocalValue] = useState<DateTime | null>(
    getInitialFieldValue(),
  );

  // Event Handlers
  function handleChange(newValue: DateTime | null) {
    setLocalValue(newValue);

    if (newValue?.isValid) {
      // Save the day as typed, whatever the browser's timezone
      setFieldValue(field, index, toUtcDay(newValue));
    } else if (newValue === null) {
      setFieldValue(field, index, null);
    } else {
      // Partial date, don't set the backing field yet
    }
  }

  // Helpers
  function getInitialFieldValue() {
    const indexValue = field.values?.[index];

    if (indexValue) {
      return DateTime.fromJSDate(indexValue, {
        zone: "utc",
      });
    } else {
      return null;
    }
  }

  // Rendering
  return (
    // en-GB for day/month/year order
    <LocalizationProvider dateAdapter={AdapterLuxon} adapterLocale="en-GB">
      <DateField
        // Stored dates are UTC midnight, so show and edit them in UTC too
        timezone="UTC"
        disabled={loading}
        label={inTable ? "" : field.label}
        onChange={handleChange}
        size="small"
        value={localValue}
      />
    </LocalizationProvider>
  );
}
