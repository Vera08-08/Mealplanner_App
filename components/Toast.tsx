import { Ionicons } from "@expo/vector-icons";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors, MIN_TAP, Radius } from "@/constants/theme";

type IconName = keyof typeof Ionicons.glyphMap;

export type ToastOptions = {
  message: string;
  icon?: IconName;
  /** Optional button, e.g. "Undo". */
  action?: { label: string; onPress: () => void };
};

type Toast = ToastOptions & { id: number };

const ToastContext = createContext<((t: ToastOptions) => void) | null>(null);

const SHOW_MS = 3500;
const SHOW_WITH_ACTION_MS = 5500;

/** In-app toasts (proposal: notifications module). Shows one at a time at the top of the screen. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<Toast | null>(null);
  const anim = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(1);

  const hide = useCallback(() => {
    Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setToast(null));
  }, [anim]);

  const show = useCallback(
    (t: ToastOptions) => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setToast({ ...t, id: nextId.current++ });
      AccessibilityInfo.announceForAccessibility(t.message);
      Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
      hideTimer.current = setTimeout(hide, t.action ? SHOW_WITH_ACTION_MS : SHOW_MS);
    },
    [anim, hide],
  );

  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.wrap,
            {
              top: insets.top + 8,
              opacity: anim,
              transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }],
            },
          ]}
        >
          <View style={styles.toast} accessibilityRole="alert">
            <Ionicons name={toast.icon ?? "checkmark-circle"} size={20} color={Colors.brand} />
            <Text style={styles.text} numberOfLines={2}>
              {toast.message}
            </Text>
            {toast.action && (
              <TouchableOpacity
                style={styles.action}
                onPress={() => {
                  toast.action!.onPress();
                  hide();
                }}
                accessibilityRole="button"
              >
                <Text style={styles.actionText}>{toast.action.label}</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 16, right: 16, alignItems: "center", zIndex: 1000, elevation: 1000 },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    alignSelf: "stretch",
    minHeight: 54,
    paddingLeft: 16,
    paddingRight: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.ink,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  text: { flex: 1, color: Colors.onPrimary, fontSize: 15, fontWeight: "600", paddingVertical: 12 },
  action: { minHeight: MIN_TAP, paddingHorizontal: 14, justifyContent: "center" },
  actionText: { color: Colors.brand, fontSize: 15, fontWeight: "800" },
});
