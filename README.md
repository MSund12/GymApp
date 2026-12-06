# Gym App

Gym App is an Android-focused fitness tracker for planning strength workouts, logging training sessions, and following progress over time. It is built with Expo, React Native, TypeScript, and Expo Router, with data stored locally on the device using SQLite.

## Features

- Create workout routines, choose exercises from a searchable catalog, and schedule routines on repeat days.
- Start a workout from a routine or from scratch, log sets and exercise variants, and use a rest timer between sets.
- Review completed workouts in a calendar and explore lift, muscle, and skill progress.
- Record weigh-ins, view weight trends in kilograms or pounds, and import past entries from CSV.

## Screenshots

Android screenshots of the routine editor and exercise catalog:

| Create a routine | Find exercises |
| :---: | :---: |
| <img src="docs/screenshots/routine-editor.png" alt="Create routine screen with weekly schedule and add exercise button" width="280" /> | <img src="docs/screenshots/exercise-catalog.png" alt="Searchable exercise catalog with muscle group filters" width="280" /> |

## Getting started

Install the project dependencies with Node.js and npm, then start Expo:

```bash
npm install
npx expo start
```

Open the app on an Android device or emulator using the instructions printed by Expo. To build and run the Android app locally with the Android development tools installed, use `npm run android`.

Run the project checks with:

```bash
npm run lint
npx tsc --noEmit
```

## Importing weight history

To import previous weigh-ins, open **Weight**, go to **Weight history**, and choose **Import CSV**. Use these columns:

```csv
Date,Weight (kg)
2025-01-01,80.5
2025-01-02,80.2
```

Dates must use `YYYY-MM-DD` and be today or earlier. Weights are always imported in kilograms, even when the app displays pounds. Matching dates are updated; the last row for a repeated date wins. Other history is preserved. If any row is invalid, the entire import is rejected with a line number so you can fix it and try again.
