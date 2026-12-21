# Attendance leave period labels

The dashboard shows a recorded leave period alongside the attendance code for HR users. A half day without a confirmed session stays unspecified. This is display-only: no leave balance, attendance code, approval, or scan summary is written.

## Private sync must be updated first

Compare the currently scheduled private Apps Script with the repository reference before editing it. The spreadsheet-bound HR Leave Workbench is **not** the scheduled importer and should not be changed.

1. In the confirmed private importer, add the helpers in `leave-session-helpers.gs` in the same project as `hrValidDay_`. They are written for the existing 14-column tracker layout.
2. Use `hrRequestPeriodLabel_(row)` to set the imported Note/Time value. Use `hrIsNewerRequest_(record, previous)` in the existing staff/date deduplication. Keep source identity, access rules, overrides, and destination unchanged.
3. Verify that a later full-day extension wins even if the morning timestamp has an unpadded hour. Confirm the scheduled function and the live HR Note/Time record before deploying this UI. Do not assume a resync repairs explicit manual overrides.

## Verify

Run `npm test`. Then with an approved HR account, verify Morning and Afternoon half-days and a synced Full Day extension in Scan Activity and Daily Attendance. Check that a mismatched or unconfirmed period is not guessed in Scan Activity, and that sign-out removes the protected label. Do not submit real test requests or use real employee information in the repository.
