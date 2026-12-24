import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { Radius, TagColors } from "@/constants/theme";
import { Tag } from "@/data/recipes";

/** Coloured recipe tag, e.g. "High Protein". */
export function TagChip({ tag, small = false }: { tag: Tag; small?: boolean }) {
  const c = TagColors[tag];
  return (
    <View style={[styles.chip, small && styles.small, { backgroundColor: c.bg }]}>
      <Text style={[styles.text, small && styles.smallText, { color: c.fg }]}>{tag}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill },
  small: { paddingHorizontal: 7, paddingVertical: 2 },
  text: { fontSize: 13, fontWeight: "700" },
  smallText: { fontSize: 11 },
});
