// NOURISH design tokens: soft, light and airy. Pastel gradient backgrounds,
// white rounded cards, a charcoal primary button and pastel accent tiles.
// Every text colour here passes 4.5:1 on white cards (proposal §7).

export const Colors = {
  background: "#FBF6EF", // fallback behind the gradient
  card: "#FFFFFF",
  cardRaised: "#F3EFE8", // tracks, inputs, inactive chips
  border: "#ECE6DC",
  text: "#1E2A24", // deep green-charcoal
  textMuted: "#6B7069",
  primary: "#1E2A24", // main buttons, selected day
  onPrimary: "#FFFFFF",
  accent: "#2F7A4F", // links, progress, active tab
  accentSoft: "#DDEFE2",
  orange: "#B45309",
  sky: "#1D6FA3",
  pink: "#BE3A6E",
  coral: "#C2453D",
  danger: "#C2453D",
};

// Peach at the top fading to mint at the bottom, as in the reference design.
export const Gradient = ["#FCEFE3", "#F7F4EC", "#E6F2E8"] as const;

// Strong meal colours for text and bars...
export const MealColors = {
  breakfast: Colors.orange,
  lunch: Colors.accent,
  dinner: Colors.sky,
  snack: Colors.pink,
} as const;

// ...and pastel tints for chips, tiles and thumbnails.
export const MealTints = {
  breakfast: "#FDEBD6",
  lunch: "#E1F0E4",
  dinner: "#DDEBF7",
  snack: "#FBE2EB",
} as const;

export const MacroColors = {
  protein: "#D9534F",
  carbs: "#3B82C4",
  fat: "#E08A1E",
} as const;

// Pastel tiles for stats ("this week at a glance").
export const Tints = {
  mint: "#DDEFE2",
  butter: "#FBF0C9",
  peach: "#FBE0D2",
  sky: "#DCEBF7",
} as const;

export const Type = {
  display: { fontSize: 30, fontWeight: "800" as const, color: Colors.text, letterSpacing: -0.5 },
  heading: { fontSize: 20, fontWeight: "800" as const, color: Colors.text },
  body: { fontSize: 16, color: Colors.text },
  muted: { fontSize: 15, color: Colors.textMuted },
  // Small, quiet labels
  label: { fontSize: 13, fontWeight: "600" as const, color: Colors.textMuted },
};

export const Radius = { sm: 12, md: 18, lg: 24, pill: 999 };

// Soft drop shadow for white cards on the pastel background.
export const Shadow = {
  shadowColor: "#4A3F2F",
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
};

// Accessibility: tap targets of at least 44 px (proposal §7)
export const MIN_TAP = 48;
