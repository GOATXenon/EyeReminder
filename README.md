# EyeReminder

A lightweight, privacy-friendly browser extension that helps reduce eye strain by reminding you to take regular breaks while using your computer.

EyeReminder runs quietly in the background, schedules reminders at your chosen interval, displays a distraction-free break window, and tracks your daily reminder statistics. All settings and statistics are stored locally on your device.

---

## Features

- ⏰ Custom reminder intervals
- 👁️ Fullscreen-aware reminders
- 🪟 Dedicated break reminder window
- 🔔 Desktop notifications with quick actions
- 😴 5-minute and 10-minute snooze options
- ⏭️ Skip reminders when needed
- 📊 Daily reminder statistics
- 🎨 Light, Dark, and System themes
- 💾 Automatic settings persistence
- 🔄 Restores reminder state after browser restart
- 🔒 100% local storage with no cloud synchronization
- ⚡ Built using Manifest V3

---

## Browser Support

EyeReminder is designed for modern Chromium-based browsers and Firefox.

Supported browsers:

- Google Chrome
- Microsoft Edge
- Mozilla Firefox (Manifest V3)

---

## Installation

### Install from a Browser Store

Once published, EyeReminder can be installed directly from:

- Chrome Web Store
- Microsoft Edge Add-ons
- Firefox Add-ons

---

### Load as an Unpacked Extension

1. Download or clone this repository.
2. Open your browser's Extensions page.
3. Enable **Developer Mode**.
4. Choose **Load unpacked**.
5. Select the project folder.

The extension is now ready to use.

---

## How It Works

1. EyeReminder starts automatically when the browser launches.
2. A reminder alarm is scheduled using your selected reminder interval.
3. When the interval expires:
   - A reminder notification appears.
   - A dedicated reminder window opens.
4. You may:
   - Complete the break
   - Snooze for 5 minutes
   - Snooze for 10 minutes
   - Skip the reminder
5. Your daily statistics are updated automatically.
6. The next reminder is scheduled.

If fullscreen pause is enabled, reminders are delayed until fullscreen mode ends.

---

## Settings

The extension allows you to configure:

- Reminder interval
- Break duration
- Enable or disable sounds
- Automatic startup
- Pause reminders during fullscreen mode
- Theme selection

All settings are saved automatically.

---

## Statistics

EyeReminder tracks daily statistics including:

- Total reminders
- Completed reminders
- Skipped reminders
- Snoozed reminders

Statistics are stored locally and reset automatically each day.

---

## Privacy

EyeReminder is designed with privacy as a priority.

The extension:

- Does not collect personal information.
- Does not send data to external servers.
- Does not use analytics.
- Does not require user accounts.
- Does not track browsing history.

All settings and statistics remain on your device.

See **PRIVACY.md** for complete details.

---

## Permissions

| Permission | Purpose |
|------------|---------|
| `alarms` | Schedule reminder intervals |
| `notifications` | Display reminder notifications |
| `storage` | Save settings, runtime state, and statistics |
| `windows` | Open and manage the reminder window |

No optional permissions are requested.

---

## Project Structure

```
EyeReminder/
│
├── background/
│   ├── alarmManager.js
│   ├── fullscreenManager.js
│   ├── notificationManager.js
│   ├── reminderLifecycle.js
│   ├── statisticsManager.js
│   ├── storageManager.js
│   └── background.js
│
├── popup/
│
├── reminder/
│
├── settings/
│
├── shared/
│
├── icons/
│
├── manifest.json
│
├── README.md
├── LICENSE
├── PRIVACY.md
├── CHANGELOG.md
└── CONTRIBUTING.md
```

---

## Screenshots

The repository includes example screenshots demonstrating:

- Popup
- Reminder window
- Settings page
- Statistics
- Notification

---

## Development

EyeReminder follows a modular architecture.

Each manager has a single responsibility.

Examples include:

- Alarm management
- Reminder lifecycle
- Statistics management
- Notification handling
- Fullscreen handling
- Storage management

This architecture improves maintainability and makes future enhancements easier.

---

## License

This project is licensed under the MIT License.

See the **LICENSE** file for details.

---

## Contributing

Contributions, bug reports, feature suggestions, and pull requests are welcome.

Please read **CONTRIBUTING.md** before submitting changes.

---

## Changelog

Project history is available in **CHANGELOG.md**.

---

## Version

Current release:

**Version 1.1.0**

---

## Acknowledgements

Thank you for using EyeReminder.

Taking regular breaks is a simple habit that can help reduce digital eye strain and encourage healthier computer use.
