import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { BlurView } from "expo-blur";
import React from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { Colors } from "@/constants/theme";

type IconName = keyof typeof Ionicons.glyphMap;

export const TAB_ICONS: Record<string, IconName> = {
  planner: "calendar",
  nutrition: "pie-chart",
  recipes: "restaurant",
  grocery: "bag-handle",
  profile: "person",
};

const BAR_HEIGHT = 66;
const ITEM_SIZE = 50;

/**
 * Floating frosted-glass tab bar: icons in one evenly spaced row, the active
 * tab in a wider orange pill. Labels are hidden visually but read by screen readers.
 */
export function GlassTabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom - 6, 14) }]}
    >
      <View style={styles.shadow}>
        <BlurView
          intensity={Platform.OS === "ios" ? 45 : 60}
          tint="light"
          experimentalBlurMethod="dimezisBlurView" // real blur on Android
          style={styles.glass}
        >
          {/* Milky tint and a bright top edge give the glass its sheen. */}
          <View style={styles.tint} pointerEvents="none" />
          <View style={styles.row} accessibilityRole="tablist">
            {state.routes.map((route, index) => {
              const { options } = descriptors[route.key];
              const focused = state.index === index;
              const label = options.title ?? route.name;
              const icon = TAB_ICONS[route.name] ?? "ellipse";

              const onPress = () => {
                const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
              };
              const onLongPress = () => navigation.emit({ type: "tabLongPress", target: route.key });

              return (
                <Pressable
                  key={route.key}
                  onPress={onPress}
                  onLongPress={onLongPress}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: focused }}
                  accessibilityLabel={label}
                  style={({ pressed }) => [
                    styles.item,
                    focused && styles.itemActive,
                    pressed && !focused && styles.itemPressed,
                  ]}
                >
                  <Ionicons
                    name={focused ? icon : (`${icon}-outline` as IconName)}
                    size={23}
                    color={focused ? Colors.onPrimary : Colors.text}
                  />
                </Pressable>
              );
            })}
          </View>
        </BlurView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 20, right: 20, alignItems: "stretch" },
  shadow: {
    borderRadius: BAR_HEIGHT / 2,
    shadowColor: "#5A4632",
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
    backgroundColor: Platform.OS === "android" ? "rgba(255,255,255,0.35)" : "transparent",
  },
  glass: {
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.75)",
    justifyContent: "center",
  },
  tint: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(255,255,255,0.42)" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
  },
  item: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    borderRadius: ITEM_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  itemActive: {
    width: ITEM_SIZE + 22,
    backgroundColor: Colors.brand,
    shadowColor: Colors.brand,
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  itemPressed: { backgroundColor: "rgba(255,255,255,0.6)" },
});
