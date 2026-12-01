import { DateTime } from "luxon";
import { afterEach, describe, expect, test } from "vitest";
import { toUtcDay } from "../shared/dateService";
import { toNiceDate } from "../shared/utilities";

const originalTz = process.env.TZ;
afterEach(() => {
  process.env.TZ = originalTz;
});

describe("toUtcDay", () => {
  test("keeps the picked day ahead of UTC (Stockholm)", () => {
    const picked = DateTime.fromObject(
      { year: 1994, month: 11, day: 1 },
      { zone: "Europe/Stockholm" },
    );
    // The old behaviour: local midnight is the previous day in UTC
    expect(picked.toJSDate().toISOString()).toBe("1994-10-31T23:00:00.000Z");
    expect(toUtcDay(picked).toISOString()).toBe("1994-11-01T00:00:00.000Z");
  });

  test("keeps the picked day behind UTC (Los Angeles)", () => {
    const picked = DateTime.fromObject(
      { year: 1994, month: 11, day: 1 },
      { zone: "America/Los_Angeles" },
    );
    expect(toUtcDay(picked).toISOString()).toBe("1994-11-01T00:00:00.000Z");
  });
});

describe("toNiceDate", () => {
  test.each(["Europe/Stockholm", "America/Los_Angeles", "UTC"])(
    "shows the stored day in %s",
    (tz) => {
      process.env.TZ = tz;
      expect(toNiceDate(new Date("1994-11-01T00:00:00.000Z"))).toContain("1");
      expect(toNiceDate(new Date("1994-11-01T00:00:00.000Z"))).toMatch(
        /November|Nov|11/,
      );
      expect(toNiceDate(new Date("1994-11-01T00:00:00.000Z"))).not.toMatch(
        /October|31/,
      );
    },
  );
});
