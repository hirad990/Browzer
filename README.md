# Browzer

**Browse Beyond Limits.**

Browzer is an early-stage cross-platform browser project targeting Windows and Android.

## Applications

| Platform | Technology | Current scope |
| --- | --- | --- |
| Windows | Electron + Chromium, React, TypeScript | Browser shell, isolated web-content view, address/search navigation, back/forward/reload, local profile data clearing |
| Android | Kotlin + Android System WebView | Native browser screen, address/search navigation, back/forward/reload, WebView state restoration |

The applications share a product identity but use their platform's browser engine.

## Repository structure

```
apps/
  desktop/       Windows desktop application
  android/       Native Android application
docs/            Architecture and build instructions
.github/
  workflows/     Windows and Android build pipelines
```

## Development

See [Build instructions](docs/BUILDING.md), [Architecture](docs/ARCHITECTURE.md), and [Development notes](docs/DEVELOPMENT.md).

### Windows

```bash
npm install
npm run dev
npm run build
npm run dist:win
```

### Android

Open `apps/android` in Android Studio, sync Gradle, and run the `app` configuration.

## Status

This is an initial functional foundation, not a production-ready browser release. The desktop tab strip is currently a prototype over a single active browser view. Android currently uses one WebView session. Bookmarks, full multi-tab isolation, download management, private sessions, sync, release signing, and comprehensive automated tests remain to be implemented.

## Security

- Electron uses context isolation, disabled Node integration, sandboxed renderer processes, and a separate Chromium WebContentsView.
- Android disables file/content access and blocks mixed content.
- Non-HTTP(S) navigation is rejected by the initial navigation policy.
- Site permission prompts are denied by default on desktop.
- Private browsing is not implemented; normal browser activity should not be considered anonymous.

Contributions should include tests and must not weaken platform browser security defaults.
