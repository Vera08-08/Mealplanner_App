import React from "react";

import { ComingSoon, Screen } from "@/components/Screen";
import { Colors } from "@/constants/theme";

export default function GroceryScreen() {
  return (
    <Screen kicker="This week" title="Grocery list">
      <ComingSoon
        icon="cart"
        color={Colors.orange}
        text="Items from your weekly plan, grouped by category, ready to tick off."
      />
    </Screen>
  );
}
