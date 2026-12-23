# EyeReminder — Claude Code Project Configuration

## Overview

EyeReminder is a Manifest V3 Chrome extension.

## Required Reading

- `AGENTS.md` — Contains the shared development rules for EyeReminder and **must be followed** for every task.
- `eye-reminder-architecture-document.md` — Detailed architecture source covering storage schema, alarm lifecycle, statistics tracking, service worker recovery, and all critical subsystem interactions.
- `discrepancy-resolution-report.md` — Verified implementation details resolved during the architecture audit, including exact file/function references for alarm naming, storage defaults, statistics mappings, `initializeBackground()` execution context, volatile variable reconstruction, fullscreen recovery, and minimum interval constraints.

## Development Requirements

1. **Inspect before modifying** — Trace the existing implementation and relevant data flows before making any change.
2. **Minimal, targeted modifications** — Preserve existing behavior; change only what is necessary.
3. **Critical invariants** — Protect:
   - Alarm synchronization (`eye-reminder-alarm` remains authoritative)
   - Reminder window recovery (`activeReminderWindowId` reconstructed from storage)
   - Fullscreen deferral (`pendingReminderAfterFullscreen` handled on entry/exit)
   - Completion deduplication (`reminderCompletionInFlight` lock)
   - Manual-close statistics (no stats recorded on manual window closure)
   - Storage and message compatibility (existing keys and message types are compatibility-sensitive)
4. **Review final diff** — Check for unintended changes before committing.
5. **No unnecessary refactoring** — Do not introduce new frameworks, libraries, build systems, or architectural migrations unless the requested feature genuinely requires them.

## Not Applicable

- `.claude/rules/` — Not needed; `AGENTS.md` already covers all shared development rules comprehensively.
- `.claude/skills/` — Not needed; no reusable custom skills are required for this project's scope.