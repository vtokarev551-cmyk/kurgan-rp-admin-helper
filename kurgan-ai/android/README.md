# Kurgan AI for Android

Native Android floating overlay for phones and tablets (Android 8.0+).

## Features
- Separate movable floating panel using Android TYPE_APPLICATION_OVERLAY.
- Searches the public rules index hosted in this GitHub repository; no separate API address is required.
- Displays matched forum excerpts, highlights matching terms and opens the source message.
- Collapse and close controls. Closing stops the overlay service.
- Ongoing notification indicates that the user-started overlay service is active.
- Caches the latest downloaded index for temporary offline access.

## Build
Open this folder in Android Studio with Android Gradle Plugin 8.7.3 support, allow Gradle sync, then choose Build > Build APK(s). The debug APK is generated under app/build/outputs/apk/debug/. GitHub Actions also builds a debug APK on Android source changes and stores it as a workflow artifact.

## First run
1. Install the APK on an Android phone or tablet.
2. Open Kurgan AI.
3. Grant Android's Display over other apps permission.
4. Tap Open floating window; move it using the title area.
5. Ask a question. Tap a result's forum link to open its original message.

The app does not read or modify the game, its memory, files, network traffic, or process. It displays its own overlay and downloads a public JSON rules index over HTTPS.

## Status
Source code is committed. A device-tested APK and the current GitHub Actions build artifact are still pending verification. The rules index is seeded from the official public penalty-regulation topic; the scheduled sync workflow attempts to refresh it from the public forum every six hours. Some games or Android vendor builds may restrict overlays or keyboard focus.
