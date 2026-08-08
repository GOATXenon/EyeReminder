# EyeReminder Development Instructions

## Project

EyeReminder is a Manifest V3 browser extension that provides configurable eye-rest reminders, break timers, fullscreen-aware scheduling, notifications/audio, settings, and usage statistics.

The existing architecture is established and must be preserved unless the requested feature genuinely requires a change.

## Core Development Rules

1. Inspect the existing implementation before modifying anything.
2. Understand the complete data flow and lifecycle relevant to the requested change before editing.
3. Modify only what is necessary to implement the requested feature or fix.
4. Do not rewrite, reformat, rename, migrate, or refactor unaffected code.
5. Preserve all existing functionality unless the request explicitly changes that behavior.
6. Do not introduce new frameworks, libraries, build systems, TypeScript migrations, or architectural layers unless the requested feature requires them.
7. Do not remove existing files, modules, functions, storage keys, message types, or permissions merely because they appear unnecessary. Verify all references and provide a strong reason before removal.
8. Do not invent APIs, files, behavior, or architecture that are not present in the repository.
9. Prefer the smallest safe change that solves the actual problem.
10. After making changes, inspect the final diff and verify that unrelated files were not modified.

## Architecture

The extension uses a Manifest V3 service worker centered around:

- background/background.js
- background/alarmManager.js
- background/reminderLifecycle.js
- background/fullscreenManager.js
- background/notificationManager.js
- background/statisticsManager.js
- background/storageManager.js
- background/constants.js
- shared/messages.js
- shared/runtime.js
- shared/uiConstants.js

The popup, settings page, and reminder window communicate with the background service worker through the existing messaging/runtime architecture.

Do not bypass the existing architecture unless there is a documented technical reason.

## Scheduling and Alarm Rules

The named Chrome alarm is the authoritative mechanism for actual reminder scheduling.

The persisted runtime scheduling metadata is used for UI state and recovery and must remain synchronized with the actual alarm.

Do not change the alarm name, scheduling semantics, recovery behavior, or alarm lifecycle without tracing:

settings
→ storage
→ alarm scheduling
→ alarm event
→ fullscreen handling
→ reminder creation
→ reminder completion
→ next alarm

Always consider service-worker restarts when changing scheduling code.

## Reminder Window Rules

The reminder lifecycle is sensitive.

The project maintains reminder-window state both in memory and in persisted runtime state.

Do not casually change:

- reminder window creation
- reminder window IDs
- focus behavior
- window-close handling
- completion handling
- automatic completion
- manual completion
- completion deduplication
- service-worker restoration logic

When modifying reminder lifecycle behavior, inspect the complete lifecycle rather than changing one handler in isolation.

## Fullscreen Rules

Fullscreen handling can delay reminders.

When modifying fullscreen behavior, preserve the existing relationship between:

- fullscreen detection
- pendingReminderAfterFullscreen
- alarm execution
- delayed reminder opening
- reminder scheduling

Do not assume a reminder that did not appear immediately is necessarily an alarm failure.

## Storage Rules

Treat existing storage keys and schema as compatibility-sensitive.

Do not rename, delete, or change the meaning of existing keys without considering existing installations and persisted user data.

Use the existing storage manager rather than accessing storage directly when the existing architecture provides a manager/API for the required operation.

## Messaging Rules

Treat shared message types and message routing as compatibility-sensitive.

Do not rename or remove existing message types without checking every sender and receiver.

When adding a new message, follow the existing messaging conventions.

## Settings Rules

Settings are persisted and consumed by multiple parts of the extension.

When changing a setting:

1. Define its default.
2. Validate it.
3. Persist it using the existing storage architecture.
4. Ensure all consumers read the same setting.
5. Preserve behavior for existing installations.
6. Check whether changing the setting requires rescheduling or runtime state updates.

## Statistics Rules

Statistics are user data and must remain consistent with reminder completion behavior.

Do not record duplicate completions.

Do not modify statistics semantics while fixing unrelated reminder behavior.

## UI Rules

Preserve the existing popup, settings, and reminder designs unless the requested change explicitly requires a UI change.

Do not make text larger, change layout dimensions, or introduce responsive behavior unrelated to the requested feature.

Avoid changing CSS structure unnecessarily.

## Audio Rules

Respect the existing settings controlling audio behavior.

When changing audio behavior, verify:

- the configured sound setting
- the correct audio event
- the correct lifecycle event
- timing relative to window closing
- browser autoplay restrictions

Do not introduce a new audio architecture unless necessary.

## Manifest Rules

Do not add permissions unless the requested feature requires them.

Do not remove permissions without verifying that no existing feature depends on them.

Treat manifest changes as potentially high-impact.

## Versioning

Follow Semantic Versioning.

- Patch release: x.x.y
  Use for minor bug fixes and small corrections that do not add substantial functionality.

- Minor release: x.y.x
  Use for larger feature updates or meaningful new functionality that remains backward compatible.

- Major release: x.0.0
  Use only for breaking changes or major architectural/API changes.

When a requested change is intended as a release, update the extension version consistently in the manifest and relevant project documentation/changelog.

Do not bump the version merely because files were edited.

## Git Safety

Before making changes:

1. Check git status.
2. Confirm the current branch and commit.
3. Do not discard existing user changes.
4. Do not reset or rewrite Git history unless explicitly instructed.

After making changes:

1. Run appropriate validation/tests.
2. Run git diff --stat.
3. Inspect git diff for unrelated changes.
4. Confirm the final working tree state.
5. Never commit or push unless explicitly instructed.

## Change Workflow

For every requested feature or bug fix:

### Phase 1: Inspect

Identify the smallest set of files involved.

### Phase 2: Trace

Trace the relevant data flow and lifecycle before editing.

### Phase 3: Plan

Explain:

- root cause
- files that need modification
- why each file needs modification
- expected behavior after the change
- possible browser limitations

### Phase 4: Implement

Make only the necessary changes.

### Phase 5: Validate

Test the affected behavior and inspect the final diff.

### Phase 6: Report

Summarize:

- what changed
- why it changed
- files modified
- validation performed
- any remaining limitations

## Important

Do not treat potential improvements as permission to refactor.

A technically cleaner implementation is not automatically a better change.

The priority is:

1. Correct behavior
2. Preserve existing functionality
3. Minimal safe change
4. Maintainability
5. Future extensibility

Never sacrifice existing behavior merely to make the architecture look cleaner.
