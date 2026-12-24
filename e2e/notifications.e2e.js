// Toasts with Undo, the bell badge, the notification centre and profile editing.
const path = require("path");
const { newEmail, sleep, sql, waitFor } = require("./helpers");

module.exports = {
  name: "Notifications and profile editing",
  async run({ page, check, click, has, hasLabel, freshStart, signUp, onboard }) {
    const email = newEmail();
    await freshStart();
    await signUp("Kojo", email);
    await onboard({ goal: "Lose weight" });
    await waitFor(() => has("Kojo's plan"));
    const uid = sql(`SELECT id FROM users WHERE email='${email}'`);

    check("bell shows the welcome message as new", await waitFor(() => hasLabel("Notifications, 1 new")));

    await click("Add breakfast");
    await sleep(1000);
    await click("Boiled Eggs, 140 calories");
    check("toast after adding a meal", await waitFor(() => has("Breakfast added")));

    await sleep(4000); // let the first toast go
    await click("Remove breakfast");
    check("toast after removing, with Undo", await waitFor(async () => (await has("Breakfast removed")) && (await has("Undo"))));
    check("meal gone from the planner", !(await has("Boiled Eggs")));
    await click("Undo");
    check("Undo puts the meal back", await waitFor(() => has("Boiled Eggs")));
    check(
      "server ends with the meal restored",
      await waitFor(() => sql(`SELECT recipe_id FROM plan_entries WHERE user_id=${uid}`) === "boiled-eggs"),
    );

    await click("Notifications, 1 new");
    check("centre shows the welcome message", await waitFor(() => has("Welcome to NOURISH")));
    await click("Lunch reminder");
    check("turning a reminder on confirms with a toast", await waitFor(() => has("Lunch reminder set for 12:30 pm")));
    check("reminder time shown", await has("Every day at 12:30 pm"));
    await click("Lunch reminder 15 minutes later");
    check("time moves by 15 minutes", await waitFor(() => has("Every day at 12:45 pm")));
    check("opening the centre marks messages read", await waitFor(() => has("All caught up")));
    await click("Close");
    check("bell badge cleared", await waitFor(() => hasLabel("Notifications")));

    await click("Profile");
    check("profile shows the reminder count", await waitFor(() => has("1 on")));
    await click("Edit profile");
    await sleep(800);
    await click("Build muscle", { contains: true });
    check("changing goal moves the target to its suggestion", await waitFor(() => has("2,600 kcal")));
    await click("Increase daily calorie target");
    await click("Increase daily calorie target");
    check("target steps by 50", await has("2,700 kcal"));
    await click("Vegan");
    await click("Save changes");
    check("toast after saving", await waitFor(() => has("Profile saved")));
    check(
      "profile screen updated",
      await waitFor(async () => (await has("Build muscle")) && (await has("2,700 kcal")) && (await has("Vegan"))),
    );
    check(
      "profile change synced",
      await waitFor(() => sql(`SELECT goal||','||diet||','||calorie_target FROM profiles WHERE user_id=${uid}`) === "muscle,vegan,2700"),
    );
    await page.screenshot({ path: path.join(__dirname, "screenshots", "profile-edited.png") });
  },
};
