// Local notifications via expo-notifications. Scheduled on the device, so
// reminders arrive on time even when the app is closed or offline.
// (Server push via FCM needs a development build; Expo Go supports local ones.)

import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import type { ScheduledReminder } from "@/lib/reminders";

export const SUPPORTED = Platform.OS !== "web";
const CHANNEL_ID = "meal-reminders";

let configured = false;

/** Show reminders as banners even while the app is open; set up the Android channel. */
export async function configureNotifications() {
  if (!SUPPORTED || configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Meal reminders",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

/** Ask for permission if needed. Returns whether notifications are allowed. */
export async function ensurePermission(): Promise<boolean> {
  if (!SUPPORTED) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

export async function hasPermission(): Promise<boolean> {
  if (!SUPPORTED) return false;
  return (await Notifications.getPermissionsAsync()).granted;
}

/** Replace all of the app's scheduled notifications with `items`. */
export async function applySchedule(items: ScheduledReminder[]) {
  if (!SUPPORTED) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const r of items) {
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: r.title, body: r.body, data: { route: "/planner", dateKey: r.dateKey, meal: r.meal } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(r.at), channelId: CHANNEL_ID },
    });
  }
}

export { Notifications };
