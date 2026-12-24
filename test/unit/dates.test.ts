import { addDays, dayShort, formatLong, formatWeekRange, fromDateKey, startOfWeek, toDateKey } from "@/lib/dates";

describe("dates", () => {
  it("round-trips date keys in local time", () => {
    const d = new Date(2026, 11, 24);
    expect(toDateKey(d)).toBe("2026-12-24");
    expect(fromDateKey("2026-12-24").getTime()).toBe(d.getTime());
  });

  it("pads single-digit months and days", () => {
    expect(toDateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("adds days across month and year boundaries", () => {
    expect(toDateKey(addDays(new Date(2026, 11, 30), 3))).toBe("2027-01-02");
    expect(toDateKey(addDays(new Date(2026, 2, 1), -1))).toBe("2026-02-28");
  });

  it("starts weeks on Monday", () => {
    expect(toDateKey(startOfWeek(new Date(2026, 11, 24)))).toBe("2026-12-21"); // Thursday
    expect(toDateKey(startOfWeek(new Date(2026, 11, 21)))).toBe("2026-12-21"); // Monday itself
    expect(toDateKey(startOfWeek(new Date(2026, 11, 27)))).toBe("2026-12-21"); // Sunday belongs to the week before
  });

  it("formats labels", () => {
    const d = new Date(2026, 11, 24);
    expect(dayShort(d)).toBe("THU");
    expect(formatLong(d)).toBe("Thursday, 24 Dec");
    expect(formatWeekRange(new Date(2026, 11, 21))).toBe("21 – 27 Dec");
    expect(formatWeekRange(new Date(2026, 11, 28))).toBe("28 Dec – 3 Jan");
  });
});
