import { buildReminderSchedule, DEFAULT_REMINDERS, dueSince, formatTime, shiftTime } from "@/lib/reminders";

describe("formatTime / shiftTime", () => {
  it.each([
    ["08:00", "8:00 am"],
    ["12:30", "12:30 pm"],
    ["00:15", "12:15 am"],
    ["19:05", "7:05 pm"],
  ])("formats %s as %s", (input, out) => expect(formatTime(input)).toBe(out));

  it("shifts in either direction and wraps around midnight", () => {
    expect(shiftTime("12:30", 15)).toBe("12:45");
    expect(shiftTime("23:50", 15)).toBe("00:05");
    expect(shiftTime("00:05", -15)).toBe("23:50");
  });
});

describe("buildReminderSchedule", () => {
  const now = new Date(2026, 11, 24, 13, 0); // Thursday 1 pm
  const plan = { "2026-12-24": { dinner: { kind: "recipe" as const, recipeId: "red-red" } } };
  const settings = {
    ...DEFAULT_REMINDERS,
    lunch: { enabled: true, time: "12:30" },
    dinner: { enabled: true, time: "19:00" },
  };
  const schedule = buildReminderSchedule(plan, settings, now, 2);

  it("skips times already past today and orders the rest", () => {
    expect(schedule.map((r) => r.id)).toEqual(["2026-12-24:dinner", "2026-12-25:lunch", "2026-12-25:dinner"]);
    expect(new Date(schedule[0].at).getHours()).toBe(19);
  });

  it("names the planned meal", () => {
    expect(schedule[0].title).toBe("Dinner time 🫘");
    expect(schedule[0].body).toBe("Red Red with Plantain · 560 kcal");
  });

  it("nudges to plan when the slot is empty", () => {
    expect(schedule[1].body).toBe("Nothing planned for lunch yet. Tap to add something.");
  });

  it("schedules nothing when all reminders are off", () => {
    expect(buildReminderSchedule(plan, DEFAULT_REMINDERS, now)).toEqual([]);
  });

  it("stays within iOS's 64 pending notifications with everything on", () => {
    const allOn = Object.fromEntries(
      Object.entries(DEFAULT_REMINDERS).map(([k, v]) => [k, { ...v, enabled: true }]),
    ) as typeof DEFAULT_REMINDERS;
    expect(buildReminderSchedule({}, allOn, new Date(2026, 11, 24, 0, 0)).length).toBeLessThanOrEqual(64);
  });
});

describe("dueSince", () => {
  const now = new Date(2026, 11, 24, 13, 0);
  const schedule = buildReminderSchedule({}, { ...DEFAULT_REMINDERS, lunch: { enabled: true, time: "12:30" }, dinner: { enabled: true, time: "19:00" } }, now, 2);
  const later = new Date(2026, 11, 25, 13, 0).getTime();

  it("returns reminders that fired while the app was away", () => {
    expect(dueSince(schedule, now.getTime(), later).map((r) => r.id)).toEqual(["2026-12-24:dinner", "2026-12-25:lunch"]);
  });

  it("does not return ones already seen", () => {
    expect(dueSince(schedule, new Date(2026, 11, 24, 20, 0).getTime(), later).map((r) => r.id)).toEqual(["2026-12-25:lunch"]);
  });
});
