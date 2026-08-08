# EyeReminder AI Development Instructions

## 1. Project Rules

EyeReminder is a Manifest V3 browser extension.

The existing architecture is established and must be preserved unless the requested feature genuinely requires a change.

For every task:

1. Inspect the existing implementation before modifying anything.
2. Identify the smallest set of files relevant to the task.
3. Trace the relevant data flow and lifecycle before editing.
4. Determine the root cause before implementing a fix.
5. Modify only what is necessary.
6. Preserve all unaffected functionality.
7. Do not perform unrelated refactoring, formatting, renaming, migration, or cleanup.
8. Do not introduce new frameworks, libraries, build systems, or architectural layers unless the requested feature requires them.
9. Do not delete existing code or files simply because they appear unused. Verify all references first.
10. Never invent project behavior that is not supported by the actual source code.

Prefer the smallest safe change over a broad architectural rewrite.

## 2. Existing Architecture

The extension uses a Manifest V3 service worker with `background/background.js` acting as the main orchestrator.

Important background modules include:

- `background/alarmManager.js`
- `background/reminderLifecycle.js`
- `background/fullscreenManager.js`
- `background/notificationManager.js`
- `background/statisticsManager.js`
- `background/storageManager.js`
- `background/constants.js`

Shared infrastructure includes:

- `shared/messages.js`
- `shared/runtime.js`
- `shared/uiConstants.js`

UI components include:

- `popup/`
- `settings/`
- `reminder/`

Do not bypass the existing architecture without a concrete technical reason.

## 3. Scheduling and Alarm Lifecycle

The named Chrome alarm is the authoritative mechanism for actual reminder scheduling.

The persisted runtime scheduling metadata is used for UI state and recovery and must remain synchronized with the actual alarm.

When modifying scheduling, trace the complete lifecycle:

settings
→ storage
→ alarm scheduling
→ alarm event
→ fullscreen handling
→ reminder creation
→ reminder completion
→ next reminder

Consider Manifest V3 service-worker restarts whenever modifying scheduling or runtime state.

Do not casually change:

- the alarm name
- alarm scheduling semantics
- recovery behavior
- persisted scheduling metadata

## 4. Reminder Window Lifecycle

The reminder window is a sensitive subsystem.

Reminder-window state exists both in memory and in persisted runtime state.

When modifying reminder behavior, inspect the complete lifecycle:

reminder scheduled
→ reminder window created
→ window focused
→ break timer starts
→ timer completes
→ completion sound
→ automatic/manual completion
→ window closes or remains open
→ statistics recorded
→ next reminder scheduled

Do not modify only one part of this lifecycle without checking its related handlers.

Be especially careful with:

- reminder window IDs
- window creation
- window focus
- window-close events
- automatic completion
- manual completion
- completion deduplication
- service-worker restoration

## 5. Fullscreen Behavior

Fullscreen mode can delay reminders.

When modifying fullscreen behavior, preserve the relationship between:

- fullscreen detection
- pending reminder state
- alarm execution
- delayed reminder opening
- subsequent reminder scheduling

Do not assume a missing reminder is an alarm problem until fullscreen handling has been checked.

## 6. Storage

Existing storage keys and their meanings are compatibility-sensitive.

Do not rename, remove, or change existing keys without considering existing installations and persisted user data.

Use the existing storage manager and storage architecture where available.

When adding a setting:

1. Define its default.
2. Validate it.
3. Persist it.
4. Ensure all consumers use the same setting.
5. Preserve existing installations.
6. Determine whether the setting affects active scheduling or runtime state.

## 7. Messaging

`shared/messages.js` defines communication between extension components.

Treat existing message types as compatibility-sensitive.

Before changing a message type:

1. Find every sender.
2. Find every receiver.
3. Understand the current flow.
4. Update all required consumers consistently.

Do not rename or remove messages without verifying all references.

## 8. Statistics

Statistics must reflect actual reminder completion.

Do not record duplicate completions.

Do not change statistics behavior while fixing unrelated reminder problems.

## 9. UI

Preserve existing popup, settings, and reminder designs unless the requested task explicitly requires UI changes.

Do not alter unrelated:

- layout
- dimensions
- typography
- spacing
- responsive behavior
- CSS structure

Avoid changing multiple UI files when one file is sufficient.

## 10. Audio

Respect the existing sound settings and reminder lifecycle.

When changing audio behavior, verify:

- the configured sound setting
- the exact event that should trigger audio
- timer completion
- automatic/manual completion
- window closing
- browser autoplay restrictions

Do not introduce a new audio architecture unless necessary.

## 11. Manifest

Treat `manifest.json` as high-impact.

Do not add permissions unless the requested feature requires them.

Do not remove permissions without verifying that no existing feature depends on them.

Do not change the service-worker architecture casually.

## 12. Versioning

EyeReminder follows Semantic Versioning.

### Patch

`x.x.y`

Use for minor bug fixes and small corrections that do not add substantial functionality.

### Minor

`x.y.x`

Use for larger backward-compatible features or meaningful functionality updates.

### Major

`x.0.0`

Use only for breaking changes or major architectural changes.

When a requested change is intended to be released:

- update the extension version consistently
- update the manifest
- update the changelog when appropriate
- preserve consistency across project documentation

Do not bump the version merely because files were edited.

## 13. Git Safety

Before modifying files:

```text
git status
git branch --show-current
git log -1 --oneline