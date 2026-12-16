import React from "react";

import { ComingSoon, Screen } from "@/components/Screen";
import { Colors } from "@/constants/theme";

export default function RecipesScreen() {
  return (
    <Screen kicker="Library" title="Recipes">
      <ComingSoon
        icon="book"
        color={Colors.sky}
        text="Recipes with High Protein, Low Carb, Vegan and Quick filters."
      />
    </Screen>
  );
}
