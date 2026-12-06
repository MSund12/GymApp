This is an Android app built with Expo and React Native. Prioritize mobile-first patterns and performance.

## Implementation plan

Read [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) when working on or discussing the Gym App implementation plan. Its numbered steps are the reference for implementation slices and verification.

## Design and user flows

Target Android for all UI changes and Figma verification. Do not adjust the UI for web.

When designing or implementing app screens, interactions, or navigation, follow the designs and user flows in [Gym App Design in Figma](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=0-1&p=f&t=kfnjZUXo4xTUB70p-0).

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Exercise catalog and future workout logging

- When calculating muscle contributions, apply a weight of 1 to each primary muscle, 0.5 to the second primary muscle, and 0.25 to each secondary muscle.
- Give each equipment type its own catalog entry. Store grip and cable fly direction as variants of one exercise. When implementing workout logging, show the available variants and save the selected variant ID for each set alongside the exercise ID.
- Hide the weight selector for entries with `equipment: 'bodyweight'` or whose only load mode is `bodyweight`. Reserve the Bodyweight equipment label for exercises with no configurable load.
- Use the catalog's `loadModes` for exercises with configurable bodyweight resistance. A bodyweight set needs no weight entry. For added weight, record the amount added. For machine assistance, record the amount of bodyweight offset. Save the mode and amount per set so assistance can be interpreted as a reduction in resistance.
- Preserve exercise IDs and variant IDs when changing display names.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
