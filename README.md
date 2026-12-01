## Gym App

To import previous weigh-ins, open **Weight**, go to **Weight history**, and choose **Import CSV**. Use these columns:

```csv
Date,Weight (kg)
2025-01-01,80.5
2025-01-02,80.2
```

Dates must use `YYYY-MM-DD` and be today or earlier. Weights are always imported
in kilograms, even when the app displays pounds. Matching dates are updated;
the last row for a repeated date wins. Other history is preserved. If any row
is invalid, the entire import is rejected with a line number so you can fix it
and try again.
