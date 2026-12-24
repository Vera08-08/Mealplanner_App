// Data is saved on the device: a reload keeps the session, the plan and the ticks.
const { newEmail, sleep, waitFor } = require("./helpers");

module.exports = {
  name: "Saved on the device",
  async run({ page, check, click, has, freshStart, signUp, onboard }) {
    await freshStart();
    await signUp("Ama", newEmail());
    await onboard({ goal: "Lose weight" });
    check("reaches the planner after onboarding", await waitFor(() => has("Ama's plan")));

    await click("Add breakfast");
    await sleep(1000);
    await click("Spinach & Tomato Omelette, 280 calories");
    check("breakfast added", await waitFor(() => has("Spinach & Tomato Omelette")));

    await click("Grocery");
    check("grocery list built from the plan", await waitFor(() => has("Eggs")));
    await click("Eggs, 3");
    check("item ticked", await waitFor(() => has("1 of 4 items")));

    await sleep(1000); // saves are debounced
    await page.reload({ waitUntil: "networkidle0" });
    check("still signed in after reload", await waitFor(() => has("Grocery list")));
    check("tick survived reload", await waitFor(() => has("1 of 4 items")));
    await click("Planner");
    check("meal survived reload", await waitFor(() => has("Spinach & Tomato Omelette")));
  },
};
