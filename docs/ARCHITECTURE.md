# Browzer Architecture

## Product targets

Browzer targets Windows desktop and Android mobile. It does not attempt to force one browser engine across both platforms.

## Windows desktop

- Electron provides the desktop shell and Chromium runtime.
- React + TypeScript provide the application interface.
- Browser content is hosted in isolated Electron web contents.
- The main process owns privileged operations: window lifecycle, downloads, persistent settings, and validated navigation.
- The renderer must not receive unrestricted Node.js access.

### Required Electron defaults

- `contextIsolation: true`
- `nodeIntegration: false`
- `sandbox: true` where compatible with the chosen architecture
- A narrowly scoped, validated preload API
- Strict navigation and window-opening policies

## Android

- Native Kotlin application.
- Android System WebView provides web rendering.
- WebView JavaScript bridges must not be exposed to arbitrary websites.
- Use Android's download and permission APIs with explicit user consent.
- Use platform lifecycle and storage APIs for session handling.

## Shared product behavior

The platforms should share terminology, interaction principles, icons, and product requirements. Engine-specific behavior remains native to each platform.

## Data and privacy

- Keep browsing data local by default.
- Make history, cookies, cache, and downloads independently manageable.
- Private sessions must not write their browsing history into the normal profile.
- Clearly explain that private browsing does not hide activity from websites, employers, schools, ISPs, or network administrators.
- Any future sync feature must be opt-in and use a reviewed encryption and account design.

## Delivery phases

1. Foundation: repository structure, build configuration, app shells.
2. Core browsing: navigation, tabs, address/search bar, back/forward/reload.
3. User data: bookmarks, history, downloads, settings.
4. Privacy and security review.
5. Accessibility, automated tests, release packaging, and signing.
