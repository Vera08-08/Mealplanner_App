// Accounts and sync: sign-up, server-side storage, a second device, the offline queue.
const path = require("path");
const { newEmail, sleep, sql, waitFor } = require("./helpers");

module.exports = {
  name: "Accounts and sync",
  async run({ page, check, click, type, has, freshStart, logIn, signUp, onboard }) {
    const email = newEmail();
    await freshStart();

    await logIn(email);
    check("unknown account shows the server's message", await waitFor(() => has("Email or password is incorrect.")));

    await signUp("Efua", email);
    check("sign up reaches onboarding", await waitFor(() => has("Let's set up your")));
    check("account created in the database", sql(`SELECT count(*) FROM users WHERE email='${email}'`) === "1");
    const uid = sql(`SELECT id FROM users WHERE email='${email}'`);

    await onboard({ goal: "Build muscle", meals: "4" });
    check("planner shown", await waitFor(() => has("Efua's plan")));
    check(
      "profile saved on the server",
      await waitFor(() => sql(`SELECT goal||','||calorie_target FROM profiles WHERE user_id=${uid}`) === "muscle,2600"),
    );

    // Changes go up to the server
    await click("Add breakfast");
    await sleep(1000);
    await click("Spinach & Tomato Omelette, 280 calories");
    await sleep(800);
    await click("Grocery");
    await sleep(1000);
    await click("Eggs, 3");
    await type('input[placeholder="Add an item, e.g. Bread"]', "Bread");
    await click("Add item");
    check("meal synced", await waitFor(() => sql(`SELECT recipe_id FROM plan_entries WHERE user_id=${uid}`) === "spinach-omelette"));
    check("grocery tick synced", await waitFor(() => sql(`SELECT item_id FROM grocery_ticks WHERE user_id=${uid}`) === "gen:eggs"));
    check("own grocery item synced", await waitFor(() => sql(`SELECT name FROM grocery_items WHERE user_id=${uid}`) === "Bread"));

    // A new device: nothing local, everything comes from the server
    await freshStart();
    check("new device starts at login", await has("Welcome back"));
    await logIn(email.toUpperCase()); // emails are case-insensitive
    check("returning user skips onboarding", await waitFor(() => has("Efua's plan")));
    check("meal downloaded", await waitFor(() => has("Spinach & Tomato Omelette")));
    await click("Grocery");
    check("tick and own item downloaded", await waitFor(async () => (await has("Bread")) && (await has("1 of 5 items"))));

    // Offline: the change is kept and sent after reconnecting
    await page.setOfflineMode(true);
    await click("Planner");
    await click("Add lunch");
    await sleep(1000);
    await click("Tuna Avocado Wrap, 470 calories");
    check("offline change shows straight away", await waitFor(() => has("Tuna Avocado Wrap")));
    await click("Profile");
    check("profile shows the queued change", await waitFor(() => has("1 change will sync"), 8000));
    check("not on the server yet", sql(`SELECT count(*) FROM plan_entries WHERE user_id=${uid} AND meal='lunch'`) === "0");
    await page.setOfflineMode(false);
    check(
      "queued change syncs after reconnecting",
      await waitFor(() => sql(`SELECT recipe_id FROM plan_entries WHERE user_id=${uid} AND meal='lunch'`) === "tuna-wrap", 25_000),
    );
    check("status returns to saved", await waitFor(() => has("All changes saved"), 8000));
    await page.screenshot({ path: path.join(__dirname, "screenshots", "profile-synced.png") });

    await click("Sign out");
    await sleep(1000);
    await signUp("Efua", email);
    check("duplicate sign-up shows the server's message", await waitFor(() => has("An account with this email already exists.")));
  },
};
