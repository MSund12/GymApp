# Gym App implementation plan

Build this in small, testable slices. The app already has weigh-in storage, an exercise catalog, a workout editor, draft autosave, and saved workouts. The plan reuses those and adds routines, scheduling, a Home dashboard, and the connections between History and Progress. Baseline lint and typecheck pass.

Target iOS and Android. Store app data on-device with native SQLite.

## 1. Split Home and Weight

1. Move the existing weight tracker into a dedicated **Weight** tab.
2. Move weigh-in history and CSV import under Weight. Preserve editing and deleting past entries.
3. Extract one weigh-in form that Home and Weight can both open.
4. Prefill today’s saved weight when editing. Save by local date so an update replaces the same entry.
5. Build Home’s compact weight card with the latest value, date, four-week trend, and quick entry action.
6. Give Weight the full chart and recent weigh-ins. Show **Log first weigh-in** when empty and show the first value and date before there’s enough data for a trend.

## 2. Add routines and weekly schedules

7. Define a routine with a stable ID, name, weekdays, and an ordered list of exercise IDs, variant IDs, and working-set targets.
8. Add routine storage in native SQLite.
9. Add a versioned SQLite migration that preserves existing data.
10. Add **Your routines** to Workouts, with **Create routine** as the empty state’s first action.
11. Build the blank routine form and reuse the exercise picker to add ordered exercises.
12. Add working-set target controls and save the routine.
13. Reopen a saved routine in the same editor with its existing values.
14. Add **Remove exercises** and **Undo**. Apply changes on **Save routine**, and require at least one exercise.
15. Add multi-select weekday scheduling. If two routines share a day, flag the overlap and keep both.

## 3. Start, resume, and finish workouts

16. Extend draft and saved workout records with optional routine provenance. Existing workouts and drafts should still load. [Native storage](/home/lukasz/Github/GymApp/src/data/workout-storage.ts)
17. When starting a routine, copy its name, ordered exercises, variants, and set targets into the draft. Use that copy as the historical snapshot.
18. Populate blank working sets from the targets and keep the existing draft autosave.
19. Guard against duplicate starts. If a workout is already open, offer **Resume workout** or **Cancel**.
20. Show the prefilled exercise list. Reuse the workout editor for exercise additions and removals, warm-up and working sets, load, reps, and setup variants.
21. Keep session edits scoped to the workout. Keep **Finish workout** disabled until there’s a valid set, and use the existing validation to explain incomplete entries.
22. Return the exact saved workout ID from the save transaction and open its summary. Preserve the draft if saving fails.

## 4. Build the Home workout states

23. Resolve today’s scheduled routines using the device’s local date. Refresh when the app returns to the foreground and when the date changes.
24. Show **Start workout** when the day is empty, **Start routine** when one is due, and a separate Start action for each routine when several are due.
25. Make **Resume workout** the primary action while a draft is open.
26. Show today’s saved workouts alongside any pending routines. Mark a routine complete only when a workout explicitly started from that routine is saved for that day.

## 5. Connect History, routines, and Progress

27. Move workout history into **History → Sessions**, newest first. Give an empty history a **Start workout** action.
28. Add filters for all sessions, a specific routine, and **No routine**. Add a **History** shortcut to each routine in Workouts.
29. Add **Calendar** browsing. Tap a date to see every workout saved that day.
30. Open workout details by saved ID from Home, Sessions, and Calendar. Make a newly finished workout available immediately.
31. Show the routine used and its saved plan separately from the sets actually logged. Preserve the snapshot when a routine is edited later.
32. Add the **Progress** tab and a lift picker. Give zero-data and one-session states clear guidance.
33. Build the top working-set trend from actual logs. Keep exercise IDs, variants, and load modes separate so the chart compares like with like.
34. Link each exercise in workout details to its progress view. Link each dated chart entry back to the exact workout and preserve the prior History filter on return.

## 6. Verify before shipping

35. Test an upgrade with existing weigh-ins, saved workouts, and an open draft on iOS and Android.
36. Walk through the first-use flow end to end. Log and update a weigh-in, create and schedule a routine, start it from Home, log a set, finish, and find that exact workout in History.
37. Check overlapping routines, an unrelated workout with a routine still pending, app restart during a draft, and a save failure.
38. Check the five-tab layout, long exercise names, larger text, screen readers, and the keyboard on small iOS and Android screens.
39. Run `npx expo lint` and `npx tsc --noEmit` after each slice. Use the project’s SDK 57 docs for navigation and storage changes. [Expo Router Native Tabs](https://docs.expo.dev/versions/v57.0.0/sdk/router/native-tabs/) · [Expo SQLite](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/)
