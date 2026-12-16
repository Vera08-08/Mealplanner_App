// NOURISH design tokens — bold and colourful on a dark base (proposal §9).

export const Colors = {
  background: "#0B0B0C", // near-black base
  card: "#1A1A1D", // dark grey cards
  cardRaised: "#242428",
  border: "#2E2E33",
  text: "#FFFFFF",
  textMuted: "#A1A1AA", // ~7:1 on card, passes 4.5:1
  lime: "#C6F432", // primary actions and progress
  onLime: "#0B0B0C", // text on lime buttons
  orange: "#FF9F1C",
  sky: "#38BDF8",
  pink: "#FF5FA2",
  coral: "#FF6B6B",
  danger: "#FF5C5C",
};

export const MealColors = {
  breakfast: Colors.orange,
  lunch: Colors.lime,
  dinner: Colors.sky,
  snack: Colors.pink,
} as const;

export const MacroColors = {
  protein: Colors.coral,
  carbs: Colors.sky,
  fat: Colors.orange,
} as const;

export const Type = {
  // Heavy, high-contrast headings
  display: { fontSize: 34, fontWeight: "900" as const, color: Colors.text },
  heading: { fontSize: 24, fontWeight: "800" as const, color: Colors.text },
  body: { fontSize: 16, color: Colors.text },
  muted: { fontSize: 15, color: Colors.textMuted },
  // Compact uppercase labels
  label: {
    fontSize: 12,
    fontWeight: "800" as const,
    letterSpacing: 1.2,
    textTransform: "uppercase" as const,
    color: Colors.textMuted,
  },
};

export const Radius = { sm: 10, md: 16, lg: 24, pill: 999 };

// Accessibility: tap targets of at least 44 px (proposal §7)
export const MIN_TAP = 48;
