import { LinearGradient } from "expo-linear-gradient";
import React, { createContext, useContext } from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";

import { Colors } from "@/constants/theme";

/** Widest the app gets. NOURISH is designed for phones; on a desktop browser it sits in a phone-sized column. */
export const FRAME_MAX_WIDTH = 440;
/** Window width from which the column gets its shadow and rounded corners. */
const FRAMED_FROM = FRAME_MAX_WIDTH + 80;
/** Window height from which the column also gets space above and below. */
const FLOATING_FROM_HEIGHT = 760;

const FrameWidth = createContext<number | null>(null);

/**
 * Keeps the app phone-width on wide (web) screens. The view tree is the same
 * at every size, so resizing the window never resets navigation.
 */
export function AppFrame({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const framed = Platform.OS === "web" && width >= FRAMED_FROM;
  const floating = framed && height >= FLOATING_FROM_HEIGHT;

  return (
    <View style={styles.outer}>
      {framed && (
        <LinearGradient
          colors={["#F7DCC6", "#F1E9E2", "#ECE5DF"]}
          locations={[0, 0.5, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      )}
      <View style={[styles.frame, framed && styles.framed, floating && styles.floating]}>
        <FrameWidth.Provider value={Math.min(width, FRAME_MAX_WIDTH)}>{children}</FrameWidth.Provider>
      </View>
    </View>
  );
}

/** Width the app's content actually has: the window on phones, the column on desktop. */
export function useFrameWidth() {
  const fromFrame = useContext(FrameWidth);
  const { width } = useWindowDimensions();
  return fromFrame ?? width;
}

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: Colors.background, alignItems: "center" },
  frame: { flex: 1, width: "100%", maxWidth: FRAME_MAX_WIDTH, backgroundColor: Colors.background },
  framed: {
    overflow: "hidden",
    boxShadow: "0 12px 48px rgba(90, 50, 20, 0.16), 0 0 0 1px rgba(90, 50, 20, 0.06)",
  },
  floating: { marginVertical: 24, borderRadius: 32 },
});
