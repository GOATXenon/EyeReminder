# Discrepancy-Resolution Report

This report documents the verification findings for each of the nine discrepancies requested.

## 1. REMINDER_ALARM_NAME
- **File**: `background/constants.js:3`
- **Definition**: `export const REMINDER_ALARM_NAME = "eye-reminder-alarm";`
- **Status**: Verified. Confirmed as the authoritative named alarm across all system modules.

## 2. DEFAULT_STORAGE Settings
- **File**: `background/constants.js:5-17`
- **Finding**: All expected settings present. `notificationsEnabled` does **not** exist in `DEFAULT_STORAGE`. 
- **Existing settings confirmed**:
  - `remindersEnabled` (default: true)
  - `reminderInterval` (default: 20)
  - `breakDuration` (default: 20)
  - `enableSounds` (default: true)
  - `autoCloseReminder` (default: true)
  - `autoStart` (default: false)
  - `pauseFullscreen` (default: true)
  - `theme` (default: "system")

## 3. Runtime Fields
- **File**: `background/constants.js:29-37`
- **Finding**: All runtime fields confirmed present:
  - `nextReminderAt` (line 31)
  - `reminderScheduleKind` (line 32)
  - `lastAlarm` (line 35)
  - `pendingReminderAfterFullscreen` (line 33)
  - `activeReminderWindowId` (line 34)
  - `paused` (line 30)

## 4. Statistics Schema
- **File**: `shared/uiConstants.js:89-116`
- **Finding**: Complete schema with all daily and lifetime counters:
  - **Daily**: `currentDay`, `remindersToday`, `completedBreaksToday`, `skippedBreaksToday`, `snoozedBreaksToday`
  - **Lifetime**: `totalReminders`, `totalCompletedBreaks`, `totalSkippedBreaks`, `totalSnoozedBreaks`
  - `lastReminder: null` and `history: {}` fields present in storage initialization.

## 5. Statistics Update Mapping
- **File**: `background/statisticsManager.js:46-194`
- **Mapping confirmed**:
  - `recordReminder()` → increments `remindersToday` + `totalReminders`
  - `recordCompleted()` → increments `completedBreaksToday` + `totalCompletedBreaks` + sets `lastCompletedBreak`
  - `recordSkipped()` → increments `skippedBreaksToday` + `totalSkippedBreaks`
  - `recordSnoozed()` → increments `snoozedBreaksToday` + `totalSnoozedBreaks`

## 6. `initializeBackground()` Execution
- **File**: `background/background.js:675-763`
- **Characteristics**:
  - Executes on `chrome.runtime.onInstalled` and `chrome.runtime.onStartup`
  - Also runs during normal service worker initialization
  - Full sequence: storage init → statistics manager → notification manager → reminder lifecycle → fullscreen manager → statistics fetch → window restoration → alarm initialization

## 7. Volatile Variable Reconstruction
- **File**: `background/reminderLifecycle.js:6-250`
- **Status**: Fully clarified. All volatile flags reconstructed:
  - `activeReminderWindowId` → reconstructed from `chrome.storage.local.runtime.activeReminderWindowId` + window enumeration (`resolveReminderWindowId()`)
  - `reminderWindowId` → in-memory variable, not directly persisted but reconstructible
  - `suppressWindowClosedScheduling` → volatile, not persisted
  - `closingReminderWindowId` → volatile, not persisted
  - `reminderCompletionInFlight` → volatile lock, not persisted
  - `reminderCompletionPromise` → volatile reference, not persisted
  - `reminderWindowFocused` → volatile focus state, not persisted

## 8. Fullscreen Startup Recovery
- **Files**: `background/fullscreenManager.js` + `background/background.js:118-134`
- **Mechanism**:
  - `delayReminderUntilFullscreenEnds()` sets `pendingReminderAfterFullscreen = true`
  - On fullscreen exit: `openReminderIfEnabled()` is called
  - `resetFullscreenState()` clears all fullscreen flags
  - On startup: `initializeBackground()` checks `pendingReminderAfterFullscreen` and restores if not currently in fullscreen

## 9. Minimum Reminder Interval
- **Files**: `shared/uiConstants.js:35` vs Chrome API constraint
- **Finding**:
  - Chrome API minimum: 1 minute (enforced by browser)
  - Application validation: `TIMER.MIN_REMINDER_INTERVAL: 2` (2 minutes)
  - Application-level enforcement through `applySettingsUpdate()` (background.js:475-481)
  - This ensures the app never sets an interval below 2 minutes, staying comfortably above Chrome's 1-minute floor.

## Unknowns
No unresolvable unknowns found. All nine discrepancies have been verified against the actual source code.