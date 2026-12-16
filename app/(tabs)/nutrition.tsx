import React from "react";

import { ComingSoon, Screen } from "@/components/Screen";
import { Colors } from "@/constants/theme";
import { useApp } from "@/context/AppContext";

export default function NutritionScreen() {
  const { profile } = useApp();
  return (
    <Screen kicker="Today" title="Nutrition">
      <ComingSoon
        icon="pie-chart"
        color={Colors.coral}
        text={`Calorie ring and macro bars against your ${profile?.calorieTarget.toLocaleString()} kcal target.`}
      />
    </Screen>
  );
}
