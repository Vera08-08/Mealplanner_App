# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Testing

| Command | What it checks | Needs |
| --- | --- | --- |
| `npm test` | Unit tests in `test/unit/`: dates, nutrition maths, grocery list building, reminder scheduling, recipe data, and the offline sync queue | Nothing |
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

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
