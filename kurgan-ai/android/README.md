# Kurgan AI for Android

Native Android overlay source for phones and tablets (Android 8.0+).

## Features
- Separate movable floating panel using Android TYPE_APPLICATION_OVERLAY.
- Text input and search through the Kurgan AI FastAPI /chat endpoint.
- Displays matched forum excerpts, highlights matched words and opens the source message.
- Collapse and close controls. Closing stops the overlay service.
- Ongoing notification indicates the user-started overlay service is active.

## Build
Open this folder in Android Studio with Android Gradle Plugin 8.7.3 support, allow Gradle sync, then choose Build > Build APK(s). The debug APK is generated under app/build/outputs/apk/debug/.

## First run
1. Install the APK on an Android phone or tablet.
2. Open Kurgan AI and enter the HTTPS address of the deployed FastAPI backend.
3. Save the address.
4. Grant Android's Display over other apps permission.
5. Tap Open floating window; the panel can then be moved over another app/game.
6. Tap the dash to collapse, or X to close.

The app does not read or modify the game, its memory, files, network traffic, or process. It only displays its own overlay and makes HTTPS requests to the configured backend.

## Status
This is source code, not a built or device-tested APK. The backend must be deployed and its rules index populated first. The overlay needs the user to grant Android system permission explicitly. Some games may restrict overlays or keyboard focus; Android vendor battery settings can also stop background services.
