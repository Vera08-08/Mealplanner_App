import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

import { Card, IconButton, Screen } from "@/components/Screen";
import { Colors, MIN_TAP, Radius, Shadow, Type } from "@/constants/theme";
import { useGrocery } from "@/context/GroceryContext";
import { usePlan } from "@/context/PlanContext";
import { GROCERY_CATEGORIES, GroceryCategory } from "@/data/recipes";
import { addDays, formatWeekRange, startOfWeek, toDateKey } from "@/lib/dates";
import { buildGroceryList, GroceryItem } from "@/lib/grocery";

type IconName = keyof typeof Ionicons.glyphMap;

const CATEGORY_STYLE: Record<GroceryCategory, { icon: IconName; fg: string; bg: string }> = {
  Produce: { icon: "leaf", fg: "#5E7A1F", bg: "#EDF1DA" },
  Protein: { icon: "fish", fg: "#A8458F", bg: "#F6E1F0" },
  Dairy: { icon: "water", fg: "#2F5FD0", bg: "#E2E9FB" },
  Grains: { icon: "nutrition", fg: "#B4500F", bg: "#FCE5D4" },
  Pantry: { icon: "cube", fg: "#8B5A1E", bg: "#F1E6D8" },
  Other: { icon: "ellipsis-horizontal", fg: Colors.text, bg: Colors.cardRaised },
};

// FR6: grocery list built from the week's planned recipes, grouped by category,
// with ticks and the user's own items.
export default function GroceryScreen() {
  const router = useRouter();
  const { plan } = usePlan();
  const { isChecked, toggle, clearChecked, customItems, addCustom, removeCustom, viewWeek } = useGrocery();

  const thisWeek = startOfWeek(new Date());
  const [weekStart, setWeekStart] = useState(thisWeek);
  const weekKey = toDateKey(weekStart);
  useEffect(() => {
    viewWeek(weekKey);
  }, [weekKey, viewWeek]);
  const weekOffset = Math.round((weekStart.getTime() - thisWeek.getTime()) / (7 * 86400000));
  const weekName = weekOffset === 0 ? "This week" : weekOffset === 1 ? "Next week" : weekOffset === -1 ? "Last week" : formatWeekRange(weekStart);

  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<GroceryCategory>("Other");

  const { items: generated, mealCount } = buildGroceryList(plan, weekStart);
  const mine: GroceryItem[] = customItems(weekKey).map((c) => ({
    id: c.id,
    name: c.name,
    category: c.category,
    quantity: c.quantity,
    usedIn: [],
    custom: true,
  }));
  const all = [...generated, ...mine];
  const done = all.filter((i) => isChecked(weekKey, i.id)).length;

  const sections = GROCERY_CATEGORIES.map((cat) => ({
    cat,
    items: all
      .filter((i) => i.category === cat)
      // Unticked first, then alphabetical.
      .sort((a, b) => Number(isChecked(weekKey, a.id)) - Number(isChecked(weekKey, b.id)) || a.name.localeCompare(b.name)),
  })).filter((s) => s.items.length > 0);

  const submit = () => {
    const name = newName.trim();
    if (!name) return;
    addCustom(weekKey, name, newCategory);
    setNewName("");
    setNewCategory("Other");
  };

  return (
    <Screen kicker={formatWeekRange(weekStart)} title="Grocery list">
      {/* Week navigation */}
      <View style={styles.weekNav}>
        <IconButton icon="chevron-back" label="Previous week" onPress={() => setWeekStart(addDays(weekStart, -7))} />
        <Text style={styles.weekName}>{weekName}</Text>
        <IconButton icon="chevron-forward" label="Next week" onPress={() => setWeekStart(addDays(weekStart, 7))} />
      </View>

      {/* Progress */}
      {all.length > 0 && (
        <Card style={styles.progress}>
          <View style={styles.rowBetween}>
            <Text style={styles.progressBig}>
              {done}
              <Text style={styles.progressOf}> of {all.length} items</Text>
            </Text>
            {done > 0 && (
              <TouchableOpacity style={styles.smallBtn} onPress={() => clearChecked(weekKey)} accessibilityRole="button">
                <Text style={styles.smallBtnText}>Untick all</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.track} accessible accessibilityLabel={`${done} of ${all.length} items ticked`}>
            <View style={[styles.fill, { width: `${(done / all.length) * 100}%` }]} />
          </View>
          <Text style={Type.label}>
            {done === all.length
              ? "All done. Enjoy your week of cooking!"
              : `From ${mealCount} planned ${mealCount === 1 ? "recipe" : "recipes"}${mine.length ? ` and ${mine.length} of your own` : ""}`}
          </Text>
        </Card>
      )}

      {/* Add your own item */}
      <View style={styles.addRow}>
        <TextInput
          style={styles.addInput}
          placeholder="Add an item, e.g. Bread"
          placeholderTextColor={Colors.textMuted}
          value={newName}
          onChangeText={setNewName}
          onSubmitEditing={submit}
          returnKeyType="done"
          accessibilityLabel="New grocery item"
        />
        <TouchableOpacity
          style={[styles.addBtn, !newName.trim() && { opacity: 0.45 }]}
          onPress={submit}
          disabled={!newName.trim()}
          accessibilityRole="button"
          accessibilityLabel="Add item"
        >
          <Ionicons name="add" size={26} color={Colors.onPrimary} />
        </TouchableOpacity>
      </View>
      {!!newName.trim() && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.catScroll}
          contentContainerStyle={styles.catRow}
          keyboardShouldPersistTaps="handled"
        >
          {GROCERY_CATEGORIES.map((c) => {
            const active = c === newCategory;
            return (
              <TouchableOpacity
                key={c}
                style={[styles.catChip, active && styles.catChipActive]}
                onPress={() => setNewCategory(c)}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
              >
                <Ionicons name={CATEGORY_STYLE[c].icon} size={14} color={active ? Colors.onPrimary : CATEGORY_STYLE[c].fg} />
                <Text style={[styles.catChipText, active && { color: Colors.onPrimary }]}>{c}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* List */}
      {all.length === 0 ? (
        <Card style={styles.empty}>
          <Text style={styles.emptyEmoji}>🛒</Text>
          <Text style={Type.heading}>Your list is empty</Text>
          <Text style={[Type.muted, { textAlign: "center", lineHeight: 22 }]}>
            Plan some recipes for {weekName.toLowerCase()} and their ingredients will appear here, grouped by aisle.
          </Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => router.navigate("/recipes")} accessibilityRole="button">
            <Text style={Type.button}>Browse recipes</Text>
          </TouchableOpacity>
        </Card>
      ) : (
        sections.map(({ cat, items }) => {
          const style = CATEGORY_STYLE[cat];
          const ticked = items.filter((i) => isChecked(weekKey, i.id)).length;
          return (
            <View key={cat} style={styles.section}>
              <View style={styles.sectionHead}>
                <View style={[styles.catIcon, { backgroundColor: style.bg }]}>
                  <Ionicons name={style.icon} size={16} color={style.fg} />
                </View>
                <Text style={styles.sectionTitle} accessibilityRole="header">{cat}</Text>
                <Text style={Type.label}>{ticked}/{items.length}</Text>
              </View>
              <Card style={styles.list}>
                {items.map((item, i) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    first={i === 0}
                    checked={isChecked(weekKey, item.id)}
                    onToggle={() => toggle(weekKey, item.id)}
                    onRemove={item.custom ? () => removeCustom(item.id) : undefined}
                  />
                ))}
              </Card>
            </View>
          );
        })
      )}
    </Screen>
  );
}

function ItemRow({
  item,
  first,
  checked,
  onToggle,
  onRemove,
}: {
  item: GroceryItem;
  first: boolean;
  checked: boolean;
  onToggle: () => void;
  onRemove?: () => void;
}) {
  const detail = item.custom ? "Added by you" : item.usedIn.join(", ");
  return (
    <View style={[styles.row, !first && styles.divider]}>
      <Pressable
        style={styles.rowMain}
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={`${item.name}${item.quantity ? `, ${item.quantity}` : ""}`}
      >
        <View style={[styles.check, checked && styles.checkOn]}>
          {checked && <Ionicons name="checkmark" size={16} color={Colors.onPrimary} />}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.itemName, checked && styles.itemDone]}>{item.name}</Text>
          {!!detail && <Text style={styles.itemDetail} numberOfLines={1}>{detail}</Text>}
        </View>
        {!!item.quantity && <Text style={[styles.qty, checked && { opacity: 0.6 }]}>{item.quantity}</Text>}
      </Pressable>
      {onRemove && (
        <TouchableOpacity accessibilityRole="button" style={styles.remove} onPress={onRemove} accessibilityLabel={`Remove ${item.name}`}>
          <Ionicons name="close" size={18} color={Colors.textMuted} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  weekNav: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  weekName: { fontSize: 16, fontWeight: "700", color: Colors.text },
  progress: { gap: 12, marginBottom: 16 },
  progressBig: { fontSize: 32, fontWeight: "700", color: Colors.text, letterSpacing: -1 },
  progressOf: { fontSize: 16, fontWeight: "600", color: Colors.textMuted, letterSpacing: 0 },
  smallBtn: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: Colors.cardRaised,
    justifyContent: "center",
  },
  smallBtnText: { fontSize: 13, fontWeight: "700", color: Colors.text },
  track: { height: 10, borderRadius: 5, backgroundColor: Colors.cardRaised, overflow: "hidden" },
  fill: { height: 10, borderRadius: 5, backgroundColor: Colors.brand },
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: Radius.pill,
    paddingLeft: 18,
    paddingRight: 5,
    minHeight: 56,
    ...Shadow,
  },
  addInput: { flex: 1, fontSize: 16, color: Colors.text, minHeight: 52 },
  addBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  catScroll: { marginHorizontal: -20, marginTop: 10 },
  catRow: { gap: 8, paddingHorizontal: 20 },
  catChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  catChipActive: { backgroundColor: Colors.ink, borderColor: Colors.ink },
  catChipText: { fontSize: 14, fontWeight: "600", color: Colors.text },
  empty: { alignItems: "center", gap: 10, paddingVertical: 28, marginTop: 20 },
  emptyEmoji: { fontSize: 48 },
  emptyBtn: {
    marginTop: 8,
    minHeight: 54,
    paddingHorizontal: 28,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    justifyContent: "center",
  },
  section: { marginTop: 22 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  catIcon: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  sectionTitle: { flex: 1, fontSize: 17, fontWeight: "700", color: Colors.text },
  list: { paddingVertical: 2, paddingHorizontal: 0 },
  row: { flexDirection: "row", alignItems: "center", paddingLeft: 14, paddingRight: 6 },
  divider: { borderTopWidth: 1, borderTopColor: Colors.border },
  rowMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingVertical: 8, paddingRight: 8 },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkOn: { backgroundColor: Colors.brand, borderColor: Colors.brand },
  itemName: { fontSize: 16, fontWeight: "600", color: Colors.text },
  itemDone: { color: Colors.textMuted, textDecorationLine: "line-through" },
  itemDetail: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  qty: { fontSize: 14, fontWeight: "600", color: Colors.textMuted, maxWidth: 120, textAlign: "right" },
  remove: { width: 44, height: MIN_TAP, alignItems: "center", justifyContent: "center" },
});
