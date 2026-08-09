# Changelog

All notable changes to this project will be documented in this file.

The format is based on the principles of **Keep a Changelog**, and this project follows **Semantic Versioning (SemVer)**.

---

## [1.1.2] - 2026-08-09

### Fixed

- Fixed automatic completion not recording a "Completed" statistic when reminders auto-closed (service-worker cold start race).

---

## [1.1.1] - 2026-08-09

### Fixed

- Fixed reminder windows failing to close after a reminder was delayed by fullscreen mode.
- Fixed automatic and manual break completion for fullscreen-delayed reminders.

---

## [1.1.0]

### Fixed

- Fixed reminder lifecycle after window focus changes.
- Fixed reminder remaining open after countdown completion.
- Fixed Complete Break occasionally failing.
- Fixed reminder completion becoming stuck.

### Improved

- Improved reminder visibility while active.
- Improved reminder lifecycle reliability.
- Added reminder lifecycle diagnostic logging.

---

## [1.0.9]

### Added

- Added Auto Close Reminder setting.
- Reminder window can now close automatically after the break timer finishes.

### Changed

- Reminder no longer plays a sound when it opens.
- Completion sound now plays when the break timer ends.
- Complete Break button is shown only when Auto Close Reminder is disabled.
- Automatic and manual completion now share the same reminder lifecycle.

---

## [1.0.7] - 2026-08-06

### Fixed

- Fixed unreliable reminder scheduling.
- Fixed reminder window occasionally failing to appear.
- Fixed countdown becoming stuck at 00:00.
- Fixed reminder interval not always respecting Settings.
- Fixed break duration not always respecting Settings.
- Fixed reminder sound not playing when enabled.
- Improved reminder lifecycle reliability.
- Improved alarm synchronization.
- Improved reminder restoration after browser restart.
- Added additional scheduling diagnostics and error handling.

---

## [1.0.6] - 2026-08-06

- Redesigned popup layout.
- Merged reminder toggle into countdown section.
- Removed unnecessary vertical space.
- Eliminated popup scrolling.
- Improved use of horizontal space.
- Maintained existing visual identity.

---

## [1.0.5] - 2026-08-06

### Improved

- Refined popup spacing and removed unnecessary whitespace.
- Removed popup scrolling and improved layout efficiency.
- Improved utilization of popup width while preserving the original popup design.

---

## [1.0.4] - 2026-08-06

### Improved

- Refined popup layout and optimized spacing throughout the interface.
- Removed popup scrolling and reduced the statistics section footprint.
- Reduced header height and improved responsive popup layout.
- Improved utilization of popup width.

---

## [1.0.3] - 2026-08-06

### Improved

- Improved popup layout and overall presentation.
- Removed unnecessary popup scrolling.
- Reduced the statistics section footprint.
- Improved responsive sizing and utilization of popup width.

---

## [1.0.2] - 2026-08-05

### Added

- Added a global reminder enable/disable toggle in the popup.

### Changed

- Reminder scheduling pauses while reminders are disabled and automatically resumes when re-enabled.
- The reminder countdown now reflects the disabled state.

---

## [1.0.1] - 2026-08-05

### Fixed

- Added action icon declarations for improved icon compatibility in Microsoft Edge, Google Chrome, and other Chromium-based browsers.
- Ensured toolbar and extension management surfaces use the official application icons.

---

## [1.0.0] - 2026-08-05

### Initial Public Release

This is the first stable public release of **EyeReminder**.

---

### Added

- Reminder scheduling using Manifest V3 alarms.
- Dedicated reminder window for eye breaks.
- Desktop notification support.
- Snooze reminder functionality (5 minutes).
- Snooze reminder functionality (10 minutes).
- Skip reminder functionality.
- Daily reminder statistics.
- Automatic statistics reset each day.
- Configurable reminder interval.
- Configurable break duration.
- Theme support (System, Light, Dark).
- Fullscreen-aware reminder pausing.
- Automatic reminder restoration after browser restart.
- Local settings persistence.
- Runtime state persistence.

---

### Changed

- Reorganized the project into a modular architecture.
- Converted the background service worker into an orchestration layer.
- Centralized reminder lifecycle management.
- Centralized alarm management.
- Centralized notification management.
- Centralized fullscreen management.
- Centralized statistics management.
- Centralized storage management.
- Centralized shared constants and message definitions.
- Improved project structure for easier maintenance and future expansion.

---

### Improved

- Reduced duplicate code throughout the project.
- Improved project maintainability.
- Improved readability of background modules.
- Improved separation of responsibilities.
- Improved initialization flow.
- Improved reminder ownership model.
- Improved notification handling.
- Improved alarm lifecycle management.
- Improved fullscreen handling.
- Improved overall code organization.

---

### Fixed

- Eliminated duplicate reminder ownership.
- Resolved reminder lifecycle inconsistencies.
- Improved background initialization reliability.
- Prevented duplicate notification listener registration.
- Improved reminder scheduling consistency.
- Improved restoration behavior after browser restart.
- Various stability improvements discovered during architectural refactoring.

---

### Security

- No user accounts required.
- No analytics.
- No telemetry.
- No remote servers.
- No external data transmission.
- All data stored locally using browser extension storage.

---

### Browser Support

Supported browsers:

- Google Chrome (Manifest V3)
- Microsoft Edge (Manifest V3)
- Mozilla Firefox (Manifest V3)

---

## Versioning Scheme

EyeReminder follows a simple incremental versioning scheme.

Version numbers increase with every public release, regardless of the size of the changes.

Example progression:

```text
1.0.0
1.0.1
1.0.2
...
1.0.8
1.0.9
1.1.0
1.1.1
1.1.2
...
1.1.8
1.1.9
1.2.0
1.2.1
...
```

Every public release receives the next available version number.

Each release will include its own changelog entry documenting the additions, improvements, fixes, and other noteworthy changes introduced in that version.

For complete project information, see:

- README.md
- PRIVACY.md
- LICENSE
- CONTRIBUTING.md
