# NOURISH

A meal planner for people with a fitness or diet goal. You set your goal, diet and meals per day, plan the week from a recipe library, track calories and macros, and get a grocery list built from your plan. It works offline and syncs to your account when you're back online.

Runs on Android, iOS and the web from one codebase.

## Features

- **Onboarding:** goal (lose weight, build muscle, eat healthy), diet (none, vegetarian, vegan, low carb), meals per day, with a suggested daily calorie target.
- **Weekly planner:** breakfast, lunch, dinner and snack slots per day, filled from recipes or your own meals. Swap, remove (with Undo) and step through the weeks.
- **Nutrition:** calories left today, protein, carbs and fat against your targets, by meal, and a chart of the week.
- **Recipes:** search, filter by tag (High Protein, Low Carb, Vegan, Quick), see the ingredients and steps, add to any day.
- **Grocery list:** built from the week's plan, with amounts combined and grouped by aisle. Tick items off and add your own.
- **Profile:** weekly stats and streak, editing your goal and targets, sync status.
- **Reminders and notifications:** a reminder for each meal at a time you choose, plus a notification centre with an unread badge.
- **Accounts and sync:** every change is saved on the device first and sent to the server when there's a connection, so sign in on another device and your plan is there.

## How it's built

| Part | Stack | Folder |
|---|---|---|
| App | React Native with Expo SDK 54, expo-router, TypeScript | `app/`, `components/`, `context/`, `lib/`, `data/` |
| API | Node.js, Express 5, Zod validation, JWT auth, bcrypt passwords | `server/` |
| Database | PostgreSQL 18 (Docker locally) | `server/src/migrations/` |

**App folders:**
- `app/` holds the screens. File names are routes, e.g. `app/(tabs)/planner.tsx` is the Planner tab.
- `context/` holds app state: the account (`AppContext`), the sync queue (`SyncContext`), plan, grocery list and notifications.
- `lib/` holds the logic with no UI: nutrition maths, grocery list building, reminder scheduling, storage, and the API client.
- `data/recipes.ts` is the recipe library.
- `constants/theme.ts` holds the colours, type sizes and spacing.

**Offline sync:** every change is applied on the device and added to a queue saved on the device, which survives restarts. The queue is sent in order whenever the API can be reached, retrying every 15 seconds and when the app comes back to the foreground. When several changes are waiting for the same item, only the latest is sent. Data is only downloaded from the server when nothing is waiting to upload, so a download can never overwrite a change you haven't synced yet.

## Running it locally

You need Node.js 20 or later and Docker Desktop.

1. Set up and start the API. The first time, follow [server/README.md](server/README.md) to create `server/.env` and start the database. After that:

   ```bash
   npm --prefix server run dev
   ```

2. In another terminal, start the app:

   ```bash
   npm install
   npx expo start
   ```

   Press `w` for the web version, or scan the QR code with Expo Go on a phone that's on the same Wi-Fi. The app finds the API on port 4000 of the same computer. To use a different API, set `EXPO_PUBLIC_API_URL`, e.g. `EXPO_PUBLIC_API_URL=https://nourish-api-740f.onrender.com/api npx expo start`.

Meal reminders are local notifications, so they need a phone (Expo Go or an installed build). The web version shows them only in the in-app notification centre.

## Testing

| Command | What it checks | Needs |
| --- | --- | --- |
| `npm test` | Unit tests in `test/unit/`: dates, nutrition maths, grocery list building, reminder scheduling, recipe data, the API client and the offline sync queue | Nothing |
| `npm run test:server` | API tests in `server/test/`, run against an in-memory Postgres | Nothing |
| `npm run test:e2e` | Browser tests in `e2e/` that click through the web app against the real API and database: sign-up, sync, second device, offline queue, reminders, toasts, profile editing | The three services below, plus Google Chrome |
| `npm run test:all` | All three in turn | As above |

To run the browser tests, start these first, each in its own terminal:

```bash
server/scripts/start-db.sh     # Postgres in Docker
npm --prefix server run dev    # API on :4000
npx expo start --web           # app on :8081
```

- `npm run test:e2e -- sync` runs only the files whose names contain "sync".
- If Chrome isn't in the usual place, set `CHROME_PATH`.
- Test accounts use `e2e-…@example.com` and are deleted after each run.
- When a test fails, a screenshot is saved in `e2e/screenshots/`.

## Deploying

The API, the database and the web version deploy to Render from `render.yaml`. Android and iOS builds are made with EAS Build from `eas.json`. Step by step: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
