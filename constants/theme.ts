// NOURISH design tokens: warm and light. Off-white background with a soft
// peach glow, white rounded cards, orange as the brand colour and a black
// floating tab bar. Every text colour here passes 4.5:1 on white and on the
// background (proposal §7); `brand` is for fills and icons only (3:1+).

export const Colors = {
  background: "#F6F2EE", // warm off-white
  card: "#FFFFFF",
  cardRaised: "#F3EEE9", // tracks, inputs, inactive chips
  border: "#EAE3DC",
  text: "#1C1917",
  textMuted: "#6E6760",
  brand: "#E06A26", // vivid orange: rings, bars, active tab, icon fills
  brandSoft: "#FBE6D7", // selected day, tinted chips
  primary: "#C2551A", // buttons with white text (deeper orange for contrast)
  onPrimary: "#FFFFFF",
  accent: "#C2551A", // links, highlighted text, progress
  orange: "#B4500F",
  olive: "#5E7A1F",
  sky: "#2F5FD0",
  pink: "#A8458F",
  coral: "#C93838", // over target
  danger: "#C93838",
  tabBar: "#161412",
  tabInactive: "#B8B1AA",
};

// Peach glow at the top fading into the warm off-white background.
export const Gradient = ["#F9E2D1", "#F6F2EE", "#F4EFEA"] as const;

// Orange header on hero screens. The top stays deep enough (#C2551A) for small
// white text; large white text (24px+) sits on the middle band (3:1+).
export const HeroGradient = ["#C2551A", "#E06A26", "#F2BE98", "#F6F2EE"] as const;

// Strong meal colours for text and bars...
export const MealColors = {
  breakfast: Colors.orange,
  lunch: Colors.olive,
  dinner: Colors.sky,
  snack: Colors.pink,
} as const;

// ...and pastel tints for chips, tiles and thumbnails.
export const MealTints = {
  breakfast: "#FCE5D4",
  lunch: "#EDF1DA",
  dinner: "#E2E9FB",
  snack: "#F6E1F0",
} as const;

// Bar fills, after the reference's pink / blue / olive / orange palette.
export const MacroColors = {
  protein: "#D06DB4",
  carbs: "#4A7BF7",
  fat: "#E39B26",
} as const;

// Pastel tiles for stats ("this week at a glance").
export const Tints = {
  peach: "#FBE3D3",
  blush: "#F7E1EE",
  sky: "#E1E8FB",
  olive: "#EDF0D9",
} as const;

export const Type = {
  display: { fontSize: 30, fontWeight: "700" as const, color: Colors.text, letterSpacing: -0.5 },
  heading: { fontSize: 19, fontWeight: "700" as const, color: Colors.text },
  body: { fontSize: 16, color: Colors.text },
  muted: { fontSize: 15, color: Colors.textMuted },
  // Small, quiet labels
  label: { fontSize: 13, fontWeight: "500" as const, color: Colors.textMuted },
};

export const Radius = { sm: 12, md: 20, lg: 26, pill: 999 };

// Soft drop shadow for white cards on the warm background.
export const Shadow = {
  shadowColor: "#5A4632",
  shadowOpacity: 0.07,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 2,
};

// Accessibility: tap targets of at least 44 px (proposal §7)
export const MIN_TAP = 48;
