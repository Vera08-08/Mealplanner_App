import { useRouter } from "expo-router";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef } from "react";
import { AppState } from "react-native";

import { usePlan } from "@/context/PlanContext";
import { MealType } from "@/data/recipes";
import { applySchedule, configureNotifications, ensurePermission, hasPermission, Notifications, SUPPORTED } from "@/lib/notifications";
import {
  buildReminderSchedule,
  DEFAULT_REMINDERS,
  dueSince,
  ReminderSetting,
  ReminderSettings,
  ScheduledReminder,
} from "@/lib/reminders";
import { usePersistentState } from "@/lib/storage";

export type InboxItem = {
  id: string;
  title: string;
  body: string;
  at: number;
  read: boolean;
  kind: "reminder" | "info";
};

type NotificationState = {
  reminders: ReminderSettings;
  /** Returns false if the user has blocked notifications. */
  setReminder: (meal: MealType, patch: Partial<ReminderSetting>) => Promise<boolean>;
  inbox: InboxItem[];
  unread: number;
  markAllRead: () => void;
  clearInbox: () => void;
  supported: boolean;
};

const NotificationContext = createContext<NotificationState | null>(null);

const INBOX_LIMIT = 50;
const RESCHEDULE_DELAY_MS = 800;

// Proposal notifications module: per-meal reminders scheduled on the device,
// and an in-app notification centre (inbox) with an unread count.
export function NotificationProvider({ account, children }: { account: string; children: React.ReactNode }) {
  const router = useRouter();
  const { plan } = usePlan();
  const [reminders, setReminders, remindersReady] = usePersistentState<ReminderSettings>(`reminders:${account}`, DEFAULT_REMINDERS);
  const [inbox, setInbox, inboxReady] = usePersistentState<InboxItem[]>(`inbox:${account}`, []);
  const [schedule, setSchedule, scheduleReady] = usePersistentState<ScheduledReminder[]>(`reminder-schedule:${account}`, []);
  const [lastCheck, setLastCheck, lastCheckReady] = usePersistentState<number>(`inbox-checked:${account}`, 0);
  const ready = remindersReady && inboxReady && scheduleReady && lastCheckReady;

  useEffect(() => {
    configureNotifications();
  }, []);

  const addToInbox = useCallback(
    (items: Omit<InboxItem, "read">[]) => {
      if (!items.length) return;
      setInbox((list) => {
        const seen = new Set(list.map((i) => i.id));
        const fresh = items.filter((i) => !seen.has(i.id)).map((i) => ({ ...i, read: false }));
        return [...fresh.sort((a, b) => b.at - a.at), ...list].slice(0, INBOX_LIMIT);
      });
    },
    [setInbox],
  );

  // Move reminders that have gone off into the inbox (on open, on return to the app, on arrival).
  const scheduleRef = useRef(schedule);
  scheduleRef.current = schedule;
  const lastCheckRef = useRef(lastCheck);
  lastCheckRef.current = lastCheck;
  const catchUp = useCallback(() => {
    const now = Date.now();
    const since = lastCheckRef.current;
    if (since === 0) {
      // First run for this account on this device.
      addToInbox([
        {
          id: "welcome",
          kind: "info",
          at: now,
          title: "Welcome to NOURISH 👋",
          body: "Turn on meal reminders here and we'll nudge you when it's time to eat.",
        },
      ]);
    } else {
      addToInbox(
        dueSince(scheduleRef.current, since, now).map((r) => ({
          id: `reminder:${r.id}`,
          kind: "reminder" as const,
          at: r.at,
          title: r.title,
          body: r.body,
        })),
      );
    }
    setLastCheck(now);
  }, [addToInbox, setLastCheck]);

  useEffect(() => {
    if (!ready) return;
    catchUp();
    const appSub = AppState.addEventListener("change", (s) => s === "active" && catchUp());
    if (!SUPPORTED) return () => appSub.remove();
    const received = Notifications.addNotificationReceivedListener(() => catchUp());
    // Tapping a reminder opens the planner.
    const tapped = Notifications.addNotificationResponseReceivedListener(() => {
      catchUp();
      router.navigate("/planner");
    });
    return () => {
      appSub.remove();
      received.remove();
      tapped.remove();
    };
  }, [ready, catchUp, router]);

  // Re-schedule whenever reminder settings or the plan change (reminders name the planned meal).
  useEffect(() => {
    if (!ready || !SUPPORTED) return;
    const anyOn = Object.values(reminders).some((r) => r.enabled);
    const t = setTimeout(async () => {
      if (anyOn && !(await hasPermission())) return;
      const items = anyOn ? buildReminderSchedule(plan, reminders, new Date()) : [];
      // Keep past reminders that haven't reached the inbox yet.
      setSchedule((old) => [...old.filter((r) => r.at > lastCheckRef.current && r.at <= Date.now()), ...items]);
      await applySchedule(items);
    }, RESCHEDULE_DELAY_MS);
    return () => clearTimeout(t);
  }, [ready, reminders, plan, setSchedule]);

  const setReminder = useCallback(
    async (meal: MealType, patch: Partial<ReminderSetting>) => {
      // Browsers can't schedule these; just save the setting there.
      if (patch.enabled && SUPPORTED && !(await ensurePermission())) return false;
      setReminders((r) => ({ ...r, [meal]: { ...r[meal], ...patch } }));
      return true;
    },
    [setReminders],
  );

  const value = useMemo<NotificationState>(
    () => ({
      reminders,
      setReminder,
      inbox,
      unread: inbox.filter((i) => !i.read).length,
      markAllRead: () => setInbox((list) => (list.some((i) => !i.read) ? list.map((i) => ({ ...i, read: true })) : list)),
      clearInbox: () => setInbox([]),
      supported: SUPPORTED,
    }),
    [reminders, setReminder, inbox, setInbox],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error("useNotifications must be used inside <NotificationProvider>");
  return ctx;
}
