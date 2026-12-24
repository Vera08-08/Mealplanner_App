import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect } from "react";
import { Linking, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Backdrop, IconButton } from "@/components/Screen";
import { useToast } from "@/components/Toast";
import { Colors, MealColors, MealTints, MIN_TAP, Radius, Shadow, Type } from "@/constants/theme";
import { useNotifications } from "@/context/NotificationContext";
import { MEAL_TYPES } from "@/data/recipes";
import { formatTime, shiftTime } from "@/lib/reminders";

const MEAL_ICONS = { breakfast: "sunny", lunch: "restaurant", snack: "cafe", dinner: "moon" } as const;

function timeAgo(at: number): string {
  const mins = Math.round((Date.now() - at) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

// Notification centre: meal reminder settings and the inbox of past notifications.
export default function NotificationsScreen() {
  const router = useRouter();
  const toast = useToast();
  const { reminders, setReminder, inbox, unread, markAllRead, clearInbox, supported } = useNotifications();

  // Opening the centre counts as reading; give the unread dots a moment to be seen first.
  useEffect(() => {
    if (!unread) return;
    const t = setTimeout(markAllRead, 1500);
    return () => clearTimeout(t);
  }, [unread, markAllRead]);

  const toggle = async (meal: (typeof MEAL_TYPES)[number]) => {
    const on = !reminders[meal.key].enabled;
    const ok = await setReminder(meal.key, { enabled: on });
    if (!ok) {
      toast({
        message: "Notifications are blocked for NOURISH. Turn them on in Settings.",
        icon: "notifications-off",
        action: { label: "Settings", onPress: () => Linking.openSettings() },
      });
      return;
    }
    toast({
      message: on
        ? `${meal.label} reminder set for ${formatTime(reminders[meal.key].time)}`
        : `${meal.label} reminder turned off`,
      icon: on ? "notifications" : "notifications-off",
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <Backdrop />
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={Type.label}>{unread ? `${unread} new` : "All caught up"}</Text>
          <Text style={styles.title} accessibilityRole="header">Notifications</Text>
        </View>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Reminder settings */}
        <Text style={styles.section}>Meal reminders</Text>
        {!supported && (
          <Text style={[Type.label, { marginBottom: 10 }]}>
            Reminders work in the phone app. In the browser you can still set them up here.
          </Text>
        )}
        <View style={styles.card}>
          {MEAL_TYPES.map((meal, i) => {
            const r = reminders[meal.key];
            return (
              <View key={meal.key} style={[styles.reminder, i > 0 && styles.divider]}>
                <View style={styles.reminderTop}>
                  <View style={[styles.mealIcon, { backgroundColor: MealTints[meal.key] }]}>
                    <Ionicons name={MEAL_ICONS[meal.key]} size={18} color={MealColors[meal.key]} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.reminderName}>{meal.label}</Text>
                    <Text style={Type.label}>{r.enabled ? `Every day at ${formatTime(r.time)}` : "Off"}</Text>
                  </View>
                  <Switch
                    value={r.enabled}
                    onValueChange={() => toggle(meal)}
                    trackColor={{ false: Colors.border, true: Colors.brand }}
                    thumbColor={Colors.card}
                    ios_backgroundColor={Colors.border}
                    accessibilityLabel={`${meal.label} reminder`}
                  />
                </View>
                {r.enabled && (
                  <View style={styles.timeRow}>
                    <TouchableOpacity accessibilityRole="button"
                      style={styles.timeBtn}
                      onPress={() => setReminder(meal.key, { time: shiftTime(r.time, -15) })}
                      accessibilityLabel={`${meal.label} reminder 15 minutes earlier`}
                    >
                      <Ionicons name="remove" size={20} color={Colors.text} />
                    </TouchableOpacity>
                    <Text style={styles.time} accessibilityLiveRegion="polite">
                      {formatTime(r.time)}
                    </Text>
                    <TouchableOpacity accessibilityRole="button"
                      style={styles.timeBtn}
                      onPress={() => setReminder(meal.key, { time: shiftTime(r.time, 15) })}
                      accessibilityLabel={`${meal.label} reminder 15 minutes later`}
                    >
                      <Ionicons name="add" size={20} color={Colors.text} />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })}
        </View>
        <Text style={[Type.label, { marginTop: 8, paddingHorizontal: 4 }]}>
          Each reminder names the meal you planned for that slot.
        </Text>

        {/* Inbox */}
        <View style={styles.inboxHead}>
          <Text style={[styles.section, { marginTop: 0, marginBottom: 0, flex: 1 }]}>Recent</Text>
          {inbox.length > 0 && (
            <TouchableOpacity onPress={clearInbox} style={styles.clearBtn} accessibilityRole="button">
              <Text style={styles.clearText}>Clear all</Text>
            </TouchableOpacity>
          )}
        </View>
        {inbox.length === 0 ? (
          <View style={[styles.card, styles.empty]}>
            <Ionicons name="notifications-outline" size={32} color={Colors.textMuted} />
            <Text style={Type.muted}>No notifications yet.</Text>
          </View>
        ) : (
          <View style={styles.card}>
            {inbox.map((n, i) => (
              <View
                key={n.id}
                style={[styles.item, i > 0 && styles.divider]}
                accessible
                accessibilityLabel={`${n.read ? "" : "New. "}${n.title}. ${n.body}. ${timeAgo(n.at)}`}
              >
                <View style={[styles.itemIcon, { backgroundColor: n.kind === "reminder" ? Colors.brandSoft : Colors.cardRaised }]}>
                  <Ionicons
                    name={n.kind === "reminder" ? "alarm-outline" : "sparkles-outline"}
                    size={18}
                    color={n.kind === "reminder" ? Colors.accent : Colors.text}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{n.title}</Text>
                  <Text style={styles.itemBody}>{n.body}</Text>
                  <Text style={styles.itemTime}>{timeAgo(n.at)}</Text>
                </View>
                {!n.read && <View style={styles.unreadDot} />}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 20, paddingTop: 12, gap: 12 },
  title: { ...Type.display, fontSize: 28, marginTop: 2 },
  content: { padding: 20, paddingBottom: 40 },
  section: { ...Type.heading, fontSize: 17, marginTop: 8, marginBottom: 10 },
  card: { backgroundColor: Colors.card, borderRadius: Radius.md, paddingHorizontal: 14, ...Shadow },
  divider: { borderTopWidth: 1, borderTopColor: Colors.border },
  reminder: { paddingVertical: 12 },
  reminderTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  mealIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  reminderName: { fontSize: 16, fontWeight: "700", color: Colors.text },
  timeRow: { flexDirection: "row", alignItems: "center", marginTop: 10, marginLeft: 48, gap: 10 },
  timeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.cardRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  time: { fontSize: 18, fontWeight: "700", color: Colors.text, minWidth: 90, textAlign: "center" },
  inboxHead: { flexDirection: "row", alignItems: "center", marginTop: 28, marginBottom: 10 },
  clearBtn: { minHeight: MIN_TAP, paddingHorizontal: 8, justifyContent: "center" },
  clearText: { fontSize: 14, fontWeight: "700", color: Colors.accent },
  empty: { alignItems: "center", gap: 8, paddingVertical: 28 },
  item: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 14 },
  itemIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  itemTitle: { fontSize: 15, fontWeight: "700", color: Colors.text },
  itemBody: { fontSize: 14, color: Colors.textMuted, marginTop: 2, lineHeight: 20 },
  itemTime: { fontSize: 12, color: Colors.textMuted, marginTop: 4 },
  unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.brand, marginTop: 6 },
});
