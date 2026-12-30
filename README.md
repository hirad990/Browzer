# Browzer

**Browzer** is a cross-platform web browser project for Windows and Android.

> Browse Beyond Limits.

## Platforms

- **Windows:** Electron + Chromium, React, TypeScript.
- **Android:** Native Android application using Kotlin and Android System WebView.

The two applications share product principles and visual language, while using the platform's native browser engine.

## Planned capabilities

- Multi-tab browsing and tab restoration
- Address bar with URL navigation and search
- Bookmarks and browsing history
- Downloads
- Private browsing sessions
- Site permissions and clearable browsing data
- Light and dark themes
- Accessible keyboard and touch interactions
- Optional encrypted sync (planned; not enabled in the initial scaffold)

## Repository layout

```
apps/
  desktop/       Windows desktop browser
  android/       Android browser
docs/            Architecture and development notes
```

## Status

Early development. This repository starts with the product architecture and project conventions. Features are added incrementally and must be tested on their target platforms before being described as production-ready.

## Security principles

- Never disable Chromium or WebView security features to make a site work.
- Keep Electron renderer processes sandboxed and enable context isolation.
- Do not expose Node.js APIs directly to web content.
- Validate navigation and external protocols.
- Treat downloads, permissions, and private sessions as security-sensitive.
- Do not claim private mode makes a user anonymous to websites or network operators.

See [Architecture](docs/ARCHITECTURE.md) and [Development](docs/DEVELOPMENT.md).
