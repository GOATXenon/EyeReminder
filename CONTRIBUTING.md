# Contributing to EyeReminder

Thank you for your interest in contributing to EyeReminder.

Whether you are reporting a bug, suggesting an improvement, improving documentation, or contributing code, your help is greatly appreciated.

Please read this document before contributing.

---

# Project Philosophy

EyeReminder is designed around a few core principles:

- Keep the extension lightweight.
- Respect user privacy.
- Store all data locally.
- Maintain a clean and modular architecture.
- Prefer simplicity over unnecessary complexity.
- Avoid feature bloat.
- Keep the user experience distraction-free.

Every contribution should align with these principles.

---

# Before You Contribute

Before opening an issue or submitting changes:

- Make sure the issue has not already been reported.
- Test using the latest version of the project.
- Read the README.md and project documentation.
- Keep changes focused on a single improvement whenever possible.

---

# Reporting Bugs

When reporting a bug, please include:

- Browser name and version
- Operating system
- Steps to reproduce
- Expected behavior
- Actual behavior
- Screenshots (if applicable)
- Console errors (if available)

Providing detailed information makes issues easier to reproduce and resolve.

---

# Suggesting Features

Feature requests are welcome.

When suggesting a new feature, explain:

- The problem it solves
- Why it would benefit users
- Any potential drawbacks
- How it fits within the project's goals

Not every suggestion will be accepted, especially if it adds unnecessary complexity or conflicts with the project's philosophy.

---

# Development Guidelines

When modifying the project:

- Preserve the existing architecture.
- Do not redesign working features without a clear reason.
- Keep functions focused on a single responsibility.
- Reuse existing managers whenever appropriate.
- Avoid duplicate code.
- Prefer readability over clever implementations.
- Follow the existing coding style.

---

# Project Structure

```
background/
    alarmManager.js
    background.js
    fullscreenManager.js
    notificationManager.js
    reminderLifecycle.js
    statisticsManager.js
    storageManager.js

popup/

reminder/

settings/

shared/

icons/

manifest.json
```

Each manager is responsible for one area of the extension.

Avoid moving responsibilities between managers unless there is a compelling architectural reason.

---

# Coding Style

Please follow the existing style used throughout the project.

General guidelines:

- Use descriptive names.
- Keep functions small.
- Use async/await instead of chained promises where appropriate.
- Avoid magic strings.
- Use shared constants whenever possible.
- Keep comments meaningful and concise.
- Do not introduce unnecessary dependencies.

Consistency is more important than personal preference.

---

# Testing

Before submitting changes, verify:

- Extension installs successfully.
- Reminder alarms function correctly.
- Reminder window opens as expected.
- Snooze actions work.
- Skip actions work.
- Notifications behave correctly.
- Fullscreen pause works.
- Statistics update correctly.
- Settings persist after browser restart.

Test on all supported browsers whenever possible.

---

# Pull Requests

When creating a pull request:

- Keep the scope focused.
- Describe the purpose of the change.
- Explain why the change is needed.
- Update documentation if necessary.
- Ensure existing functionality is not broken.

Large changes should be discussed before implementation whenever possible.

---

# Versioning

EyeReminder follows a simple incremental versioning scheme.

Every public release receives the next sequential version number.

Examples:

```
1.0.0
1.0.1
1.0.2
...
1.0.9
1.1.0
1.1.1
...
1.1.9
1.2.0
```

Every release should include a corresponding entry in `CHANGELOG.md`.

---

# Code of Conduct

Please be respectful and constructive.

Healthy discussion is encouraged.

Personal attacks, harassment, discrimination, or abusive behavior will not be tolerated.

The goal is to build useful software through respectful collaboration.

---

# License

By contributing to EyeReminder, you agree that your contributions will be licensed under the same MIT License as the project.

---

Thank you for helping improve EyeReminder.