import React from "react";

import { ComingSoon, Screen } from "@/components/Screen";
import { useApp } from "@/context/AppContext";

export default function PlannerScreen() {
  const { user } = useApp();
  return (
    <Screen kicker={`Hi, ${user?.name ?? "there"}`} title="This week">
      <ComingSoon
        icon="calendar"
        text="Day selector and breakfast, lunch, dinner and snack slots will live here."
      />
    </Screen>
  );
}
