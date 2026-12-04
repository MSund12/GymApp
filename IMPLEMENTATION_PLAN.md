# Gym App implementation plan

Steps 1–44 are complete. Start at step 45 to update Android workout logging, then run the shipping checks.

Target iOS and Android. Store app data on-device with native SQLite.

Follow the numbered steps in order. Each screen has a build step, and its data prerequisites come first. Run lint and typecheck after each slice and verify its main flow before moving on. Add navigation actions as their destinations become usable.

## 1. Split Home and Weight

1. Move the existing weight tracker into a dedicated **Weight** tab.
2. Move weigh-in history and CSV import under Weight. Preserve editing and deleting past entries.
3. Use the same inline **Log your weight** card on Home and Weight.
4. Prefill today’s saved weight when editing. Save by local date so an update replaces the same entry.
5. Show the latest value, date, and four-week change on Home above the weigh-in card.
6. Give Weight the full chart and recent weigh-ins. Show an empty state alongside the weigh-in card and show the first value and date before there’s enough data for a trend.

## 2. Build Workouts and the routine screens

7. Define a routine with a stable ID, name, weekdays, and an ordered list of exercise IDs, variant IDs, and working-set targets.
8. Add routine storage in native SQLite. Save and reload a routine to verify its exercise order, variants, and set targets.
9. Add a versioned SQLite migration. Run it against existing app data and verify that the data still loads.
10. **Build Workouts → Your routines.** Read routines from SQLite and verify the empty and populated lists.
11. **Build the Exercise picker screen.** Use the exercise catalog. Verify that the picker returns the selected exercise and any applicable variant.
12. **Build the Routine editor screen.** Connect **Create routine** as the first action in the Workouts empty state. Add exercises through the picker, set working-set targets, and require at least one exercise before saving. Save a routine and verify it appears in **Your routines**.
13. Reopen a saved routine in the **Routine editor** and verify that its values and exercise order load correctly.
14. Add **Remove exercises** and **Undo** to the **Routine editor**. Verify that removal can be undone, changes apply on **Save routine**, and a routine with no exercises cannot be saved.
15. Add multi-select weekday scheduling to the **Routine editor**. Save two routines on the same day and verify that the editor flags the overlap and keeps both.

## 3. Start, resume, and finish workouts

16. Add native SQLite storage for drafts and saved workout records with optional routine provenance. Preserve existing app data through the migration.
17. When starting a routine, copy its name, ordered exercises, variants, and set targets into the draft. Use that copy as the historical snapshot.
18. Populate blank working sets from the targets and autosave the draft.
19. Add a guard against duplicate starts. Verify that a second start leaves the existing draft intact.
20. **Build the Active workout screen.** Connect start and resume from Workouts. Offer **Resume workout** or **Cancel** if a draft is already open. Show the prefilled exercise list and support exercise additions and removals, warm-up and working sets, load, reps, and setup variants. Log a set, restart the app, and verify that the same draft resumes.
21. Add finish validation to **Active workout**. Explain incomplete entries and keep **Finish workout** disabled until there’s a valid set. Verify that edits in the workout leave the source routine intact.
22. **Add workout discard to Active workout.** Show **Discard** for routine and quick workouts. **Keep workout** closes the confirmation and preserves the draft and logged sets. **Discard workout** deletes the draft and its sets from SQLite and returns to **Workouts**. Verify that a fresh workout can start after restarting the app, the scheduled routine remains pending, and History shows only saved sessions. [Figma confirmation](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=185-3671)
23. **Build the Workout summary screen.** Connect **Finish workout** to the save transaction and open the summary by the returned workout ID. Verify that the exact saved session opens and that a failed save preserves the draft.

## 4. Build the Home workout states

24. On **Home**, resolve today’s scheduled routines using the device’s local date. Verify that the schedule refreshes when the app returns to the foreground and when the date changes.
25. Add the start states to **Home**. Show **Start workout** when the day is empty, **Start routine** when one is due, and a separate Start action for each routine when several are due. Test each state.
26. Make **Resume workout** the primary action on **Home** while a draft is open. Verify that it opens the existing draft.
27. Show today’s saved workouts alongside any pending routines on **Home**. Mark a routine complete only when a workout explicitly started from it is saved for that day. Verify that an unrelated workout leaves the routine pending.

## 5. Build History

28. **Build History → Sessions.** Show saved workouts newest first and open the **Workout summary** from a row. Give an empty history a **Start workout** action. Test the empty state and open a saved session from the list.
29. Add filters to **History → Sessions** for all sessions, a specific routine, and **No routine**. Add a **History** shortcut to each routine in Workouts and verify that it opens the matching filter.
30. **Add routine deletion to the Routine editor.** Show **Delete** for saved routines and ask for confirmation. In one SQLite transaction, remove the routine and its schedule and clear its association from saved workouts and any open draft. Preserve workout IDs, dates, logged sets, and original routine snapshots. Return to **Workouts** and verify that the former sessions appear under **No routine** in History and still open by ID. Verify that cancelling or failing to delete leaves the routine and its workouts intact. [Figma confirmation](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=195-3687)
31. **Build History → Calendar.** Tap a date to see every workout saved that day. Show the latest session in **Workouts** with shortcuts to its summary and the calendar. Test a date with multiple workouts and open the correct summary from each row and shortcut.
32. Connect saved workouts on **Home** to the shared **Workout summary** by ID. Verify that the same newly finished workout is immediately available from Home, Sessions, and Calendar.
33. Show the routine name, saved routine plan, and sets actually logged in **Workout summary**. Verify that editing the source routine preserves the original plan. If the routine is deleted, show **No routine** as the current classification and keep the original plan available as historical context.

## 6. Update weigh-ins and saved workouts

34. **Simplify Recent weigh-ins.** Remove the repeated “Weigh-in” subtitle from each logged row. Verify that the date and saved weight remain readable and the row still opens the entry for editing. [Figma Recent weigh-ins](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=39-1784)
35. **Edit saved weigh-ins on Weight.** Tap **Edit** in **Weight history** to return to **Weight** with the inline **Log your weight** card prefilled for the selected local date and saved weight. Tapping a recent row prefills the same card. Enable **Save weight** when the value changes. Verify on Android that saving updates the selected day and that reopening it shows the new weight. [Figma Weight history prototype](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=3-9173)
36. **Delete saved weigh-ins from Weight history.** Place **Delete** beside **Edit** on each row. Show the selected date and weight in the confirmation. **Cancel** returns to the list with the entry intact. Confirming removes the selected entry from SQLite and returns to the updated list. Verify on Android that the change survives a restart, that **Recent weigh-ins** and the chart reflect the deletion, and that deleting the last entry shows the empty state. [Figma confirmation](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=219-3710)
37. **Delete saved workouts from Workout summary.** Add **Delete** to the header. Show the workout name and date in the confirmation and explain that deletion also removes its logged sets. On confirmation, delete the saved workout and its logged sets by workout ID in one SQLite transaction. Preserve the source routine, day note, other sessions, and any active draft. Return to the originating **History → Sessions** filter or **History → Calendar** date. Open **History → Sessions** when there’s no originating History view. **Cancel** or a failed delete leaves the workout available. Verify on Android that deleting one of two workouts on the same date keeps the other, that deleting the last workout on a date clears its calendar marker, and that the deletion survives a restart. [Figma History prototype](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=95-2947) · [Figma confirmation](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=234-3732)

## 7. Build Progress

38. **Build the Progress tab screen.** Show guidance when there are no lift logs. Verify that the tab opens with an empty history.
39. **Build the Choose a lift screen.** Connect it to **Progress**. Select a lift and verify that the selection is shown when returning to Progress.
40. Add the top working-set chart to **Progress** using actual logs. Show guidance for a lift with one matching session. Compare sessions by exercise ID, variant, and load mode. Link exercises in **Workout summary** and the weight progression shortcut in **Exercise details** to the matching progress view. Link chart points back to the exact workout. Verify that returning to History restores the prior filter.

## 8. Build the remaining Figma screens

41. **Build the Rest timer screen.** Connect it to the workout log. Support presets, custom durations, countdown, pause and resume, 15-second adjustments, and skipping rest. Show elapsed workout time in the log. Verify that backgrounding and resuming the app preserves the countdown and draft.
42. **Build the Day note screen.** Open it from **History → Calendar** and save one note per local date in SQLite. Show **Delete** when editing a saved note. Confirm deletion with the selected date when tapping **Delete** or saving a blank edit. Canceling keeps the note. Confirming returns to that date in Calendar with **Add note** available. Verify on Android that notes can be edited on both training and rest days, and that deleting a note survives a restart and preserves workouts and other dates’ notes. [Figma Day note editor](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=3-9604) · [Figma deletion states](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=261-3703)
43. **Build Progress → Muscles.** Show weighted working sets for the selected period in the front and back muscle diagrams and group totals. Use contributions of 1 for each primary muscle, 0.5 for the second primary muscle, and 0.25 for each secondary muscle. Verify the totals from logged working sets and their variants.
44. **Build Progress → Skills matrix.** Show benchmark lifts by muscle group with the best working-set load and four-week change. Preserve compatible exercise variants and load modes in comparisons. Verify that each benchmark agrees with **Progress → Lifts**.

## 9. Simplify workout logging

45. **Show every exercise’s set-entry card in Workout log.** Render the cards inline and in draft order when starting a scheduled routine, resuming a draft, or adding an exercise. Show the exercise name in the card heading and remove equipment and muscle-group subtitles. Let users adjust warm-up and working set counts, enter load and reps, and choose applicable load modes and variants. Hide load entry for bodyweight-only exercises. Remove the **Log** column and individual set submission buttons across the workout flow. Autosave field edits to the draft. A set counts as complete when its required values are valid. Keep incomplete entries in the draft and save only complete sets when the user taps **Finish workout**. Replace **Edit** and the separate **Edit exercise** screen with a **Delete** button on each card. Show the selected exercise name in the confirmation. **Cancel** keeps the exercise and its sets. Confirming removes the exercise and its sets from the current draft. Both actions return to the same workout log. Verify on Android by starting a multi-exercise routine from Home, entering a partial set and a complete set on a later card, adding an exercise, cancelling a deletion, and then confirming it. Restart the app and verify that the deletion and both entries persist. Finish the workout and verify that only the complete set appears in History and the original routine targets are intact. Repeat the set-entry and delete checks in a quick workout. [Figma Push day start](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=72-2527) · [Figma Pull day start](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=72-2592) · [Figma active workout](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=3-9333) · [Figma quick workout](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=53-2180) · [Figma delete confirmation](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=72-2657)

    **Adding exercises.** Give each exercise in the workout picker a single **Add** button. For exercises with one setup, add immediately and return to the same **Workout log** with the new card. When the catalog offers multiple variants or load modes, show the available choices in a popup over the picker. Selecting a choice adds the exercise with the selected setup and returns to the log. Cancelling restores the same search and filters. Remove the standalone **Exercise details** screens and the **Targets** shortcuts that opened them. Use **Progress → Lifts** and **Workout summary** to open lift history. Use the same picker flow to choose the first exercise in a quick workout. Verify straight-through adding for Barbell Bench Press and check both Lat Pulldown grips and all Cable Fly directions on Android. [Figma workout picker](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=3-9252) · [Figma grip popup](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=3-9304) · [Figma direction popup](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=309-4609)

    **Exercise load modes.** When an exercise offers multiple load modes, tapping **Add** opens a popup with the modes supported by its catalog entry. Choosing a mode adds an inline card with the mode in its title, such as **Pull-Up (Bodyweight)**, **Pull-Up (Assisted)**, or **Pull-Up (Weighted)**. Allow separate cards for distinct exercise, variant, and load-mode combinations while preserving their catalog IDs. Apply the selected mode to each set on the card and persist it on the draft card and each saved set. Bodyweight needs reps only. Assisted needs reps and the amount of bodyweight offset by the machine in kg. Weighted needs reps and the added weight in kg, stored under the existing `added-weight` mode ID. Verify on Android that Pull-Up and Dips offer all three modes and Back Extension (Glutes) offers Bodyweight and Weighted. Verify that each choice returns to the same workout, preserves other sets, and appears correctly after restarting and in History. [Figma Add Pull-Up example](https://www.figma.com/design/uHHCm8SXp7VKCsy5htFwvP/Gym-App-Design?node-id=331-4742)

## 10. Verify before shipping

46. Test an upgrade with existing weigh-ins, saved workouts, and an open draft on iOS and Android.
47. Walk through the first-use flow end to end. Log and update a weigh-in, create and schedule a routine, start it from Home, log a set, finish, and find that exact workout in History.
48. Check overlapping routines, an unrelated workout with a routine still pending, app restart during a draft, and a save failure.
49. Check the five-tab layout, long exercise names, larger text, screen readers, and the keyboard on small iOS and Android screens.
50. Run `npx expo lint` and `npx tsc --noEmit` after each slice. Use the project’s SDK 57 docs for navigation and storage changes. [Expo Router tabs](https://docs.expo.dev/router/advanced/tabs/) · [Expo SQLite](https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/)
