import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

import { Screen } from "@/components/Screen";
import { TagChip } from "@/components/TagChip";
import { Colors, MealTints, MIN_TAP, Radius, Shadow, Type } from "@/constants/theme";
import { useApp } from "@/context/AppContext";
import { fitsDiet, matchesQuery, Recipe, RECIPES, Tag, TAGS } from "@/data/recipes";

const DIET_NAME = { none: "", vegetarian: "Vegetarian", vegan: "Vegan", lowcarb: "Low carb" };

// FR5: recipe library with search and High Protein / Low Carb / Vegan / Quick filters.
export default function RecipesScreen() {
  const router = useRouter();
  const { profile } = useApp();
  const diet = profile?.diet ?? "none";
  const hasDiet = diet === "vegetarian" || diet === "vegan";

  const [query, setQuery] = useState("");
  const [tags, setTags] = useState<Tag[]>([]);
  const [dietOnly, setDietOnly] = useState(hasDiet);

  const toggleTag = (t: Tag) => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));

  const results = RECIPES.filter(
    (r) =>
      matchesQuery(r, query) &&
      tags.every((t) => r.tags.includes(t)) &&
      (!dietOnly || fitsDiet(r, diet)),
  );
  if (diet === "lowcarb") results.sort((a, b) => a.carbs - b.carbs);

  const clear = () => {
    setQuery("");
    setTags([]);
    setDietOnly(false);
  };

  return (
    <Screen kicker={`${RECIPES.length} recipes`} title="Recipes">
      {/* Search */}
      <View style={styles.search}>
        <Ionicons name="search" size={18} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search recipes or ingredients"
          placeholderTextColor={Colors.textMuted}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          accessibilityLabel="Search recipes or ingredients"
        />
        {!!query && (
          <TouchableOpacity accessibilityRole="button" onPress={() => setQuery("")} style={styles.clearBtn} accessibilityLabel="Clear search">
            <Ionicons name="close-circle" size={20} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
        style={styles.filtersScroll}
      >
        {hasDiet && (
          <FilterChip label={DIET_NAME[diet]} icon="leaf" active={dietOnly} onPress={() => setDietOnly(!dietOnly)} />
        )}
        {TAGS.map((t) => (
          <FilterChip key={t} label={t} active={tags.includes(t)} onPress={() => toggleTag(t)} />
        ))}
      </ScrollView>

      <Text style={[Type.label, { marginBottom: 12 }]} accessibilityLiveRegion="polite">
        {results.length === RECIPES.length ? "All recipes" : `${results.length} of ${RECIPES.length} recipes`}
      </Text>

      {results.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>🥄</Text>
          <Text style={Type.heading}>No recipes match</Text>
          <Text style={[Type.muted, { textAlign: "center" }]}>Try fewer filters or a different search.</Text>
          <TouchableOpacity style={styles.clearAll} onPress={clear} accessibilityRole="button">
            <Text style={styles.clearAllText}>Clear filters</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.grid}>
          {results.map((r) => (
            <RecipeCard key={r.id} recipe={r} onPress={() => router.push({ pathname: "/recipe/[id]", params: { id: r.id } })} />
          ))}
        </View>
      )}
    </Screen>
  );
}

function FilterChip({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: active }}
    >
      {icon && <Ionicons name={icon} size={14} color={active ? Colors.onPrimary : Colors.text} />}
      <Text style={[styles.chipText, active && { color: Colors.onPrimary }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function RecipeCard({ recipe, onPress }: { recipe: Recipe; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${recipe.name}, ${recipe.calories} calories, ${recipe.minutes} minutes`}
    >
      <View style={[styles.thumb, { backgroundColor: MealTints[recipe.mealTypes[0]] }]}>
        <Text style={styles.emoji}>{recipe.emoji}</Text>
        <View style={styles.kcalBadge}>
          <Ionicons name="flame" size={12} color={Colors.brand} />
          <Text style={styles.kcalText}>{recipe.calories} kcal</Text>
        </View>
      </View>
      <Text style={styles.cardTitle} numberOfLines={2}>{recipe.name}</Text>
      <View style={styles.meta}>
        <Ionicons name="time-outline" size={13} color={Colors.textMuted} />
        <Text style={styles.metaText}>{recipe.minutes} min · P {recipe.protein}g</Text>
      </View>
      {recipe.tags.length > 0 && (
        <View style={styles.tags}>
          {recipe.tags.slice(0, 2).map((t) => <TagChip key={t} tag={t} small />)}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.card,
    borderRadius: Radius.pill,
    paddingLeft: 18,
    paddingRight: 6,
    minHeight: 52,
    ...Shadow,
  },
  searchInput: { flex: 1, color: Colors.text, fontSize: 16, minHeight: 52 },
  clearBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  filtersScroll: { marginHorizontal: -20, marginTop: 14, marginBottom: 16 },
  filters: { gap: 8, paddingHorizontal: 20 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.ink, borderColor: Colors.ink },
  chipText: { fontSize: 14, fontWeight: "600", color: Colors.text },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 14 },
  card: {
    width: "48%",
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: 10,
    ...Shadow,
  },
  thumb: { height: 116, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  emoji: { fontSize: 52 },
  kcalBadge: {
    position: "absolute",
    left: 8,
    bottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.card,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
  },
  kcalText: { fontSize: 11, fontWeight: "700", color: Colors.text },
  cardTitle: { fontSize: 15, fontWeight: "700", color: Colors.text, minHeight: 38, paddingHorizontal: 2 },
  meta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4, paddingHorizontal: 2 },
  metaText: { fontSize: 12, color: Colors.textMuted },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 8 },
  empty: { alignItems: "center", gap: 8, paddingVertical: 32 },
  emptyEmoji: { fontSize: 44 },
  clearAll: {
    marginTop: 8,
    minHeight: MIN_TAP,
    paddingHorizontal: 22,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: "center",
  },
  clearAllText: { fontSize: 15, fontWeight: "700", color: Colors.text },
});
