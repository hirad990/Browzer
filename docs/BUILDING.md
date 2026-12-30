# Building Browzer

## Windows desktop

1. Install Node.js LTS.
2. From the repository root run `npm install`.
3. Run `npm run dev` for the desktop development build.
4. Run `npm run build` to compile the renderer and Electron main/preload processes.
5. On Windows, run `npm run dist:win` to create the NSIS installer.

The desktop shell uses an isolated Chromium WebContentsView. Web content is not rendered inside the privileged React renderer.

## Android

1. Open `apps/android` in Android Studio.
2. Allow Gradle sync to complete.
3. Run the `app` configuration on an emulator or device.

Android uses the platform System WebView. Use a current Android System WebView/Chrome provider on test devices.

## Current implementation scope

This first implementation includes URL/search navigation, back/forward/reload and a desktop tab-strip prototype. Android currently uses one WebView session. Bookmarks, robust multi-tab isolation, download management, private sessions, sync, and release signing are not yet implemented.
