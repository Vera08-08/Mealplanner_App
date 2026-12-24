// Meal reminder schedule (proposal: per-meal reminders). Pure functions so
// they can be unit-tested (proposal §11); lib/notifications.ts hands the
// result to the OS.

import type { WeekPlan } from "@/context/PlanContext";
import { MEAL_TYPES, MealType } from "@/data/recipes";
import { addDays, toDateKey } from "@/lib/dates";
import { entryInfo } from "@/lib/nutrition";

export type ReminderSetting = { enabled: boolean; time: string /* "HH:MM", 24-hour */ };
export type ReminderSettings = Record<MealType, ReminderSetting>;

export const DEFAULT_REMINDERS: ReminderSettings = {
  breakfast: { enabled: false, time: "08:00" },
  lunch: { enabled: false, time: "12:30" },
  snack: { enabled: false, time: "16:00" },
  dinner: { enabled: false, time: "19:00" },
};

export type ScheduledReminder = {
  id: string; // "2026-12-24:lunch"
  at: number; // epoch ms
  meal: MealType;
  dateKey: string;
  title: string;
  body: string;
};

/** Days ahead to schedule. 4 meals × 14 days = 56, under iOS's 64 pending-notification limit. */
export const SCHEDULE_DAYS = 14;

/** "19:00" → "7:00 pm" */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** Move "HH:MM" by `minutes`, wrapping around midnight. */
export function shiftTime(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Every enabled reminder from `now` for the next SCHEDULE_DAYS days, soonest first. */
export function buildReminderSchedule(
  plan: WeekPlan,
  settings: ReminderSettings,
  now: Date,
  days = SCHEDULE_DAYS,
): ScheduledReminder[] {
  const out: ScheduledReminder[] = [];
  for (let i = 0; i < days; i++) {
    const day = addDays(now, i);
    const dateKey = toDateKey(day);
    for (const { key: meal, label } of MEAL_TYPES) {
      const s = settings[meal];
      if (!s?.enabled) continue;
      const [h, m] = s.time.split(":").map(Number);
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m).getTime();
      if (at <= now.getTime()) continue;

      const entry = plan[dateKey]?.[meal];
      const info = entry ? entryInfo(entry) : null;
      out.push({
        id: `${dateKey}:${meal}`,
        at,
        meal,
        dateKey,
        title: info ? `${label} time ${info.emoji}` : `${label} time`,
        body: info
          ? `${info.name} · ${info.calories} kcal`
          : `Nothing planned for ${label.toLowerCase()} yet. Tap to add something.`,
      });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

/** Reminders that went off after `since` and up to `now` (for the in-app notification centre). */
export function dueSince(schedule: ScheduledReminder[], since: number, now: number): ScheduledReminder[] {
  return schedule.filter((r) => r.at > since && r.at <= now);
}
