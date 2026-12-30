# Browzer

**Browse Beyond Limits.**

Browzer is a cross-platform browser project for Windows and Android, built around each platform's native Chromium-based engine.

## Implemented features

| Feature | Windows | Android |
| --- | --- | --- |
| Multi-tab browsing | Independent WebContentsView per tab | Multiple independent WebView instances |
| Address bar and web search | Yes | Yes |
| Back / forward / reload | Yes | Yes |
| Bookmarks | Persistent local profile | Persistent local preferences |
| Browsing history | Persistent local profile, clearable | Persistent local preferences, clearable |
| Downloads | Download manager with progress and open-file action | Android DownloadManager integration |
| Privacy controls | Clear cookies, site storage and cache | WebView defaults; no dedicated clear-data UI yet |
| Site permissions | Denied by default | WebView/platform defaults |
| Browser sync | Not implemented | Not implemented |
| Private / incognito mode | Not implemented | Not implemented |

## Applications

- **Windows:** Electron + Chromium, React and TypeScript.
- **Android:** Kotlin + Android System WebView.

The apps share a product identity but use their platform's browser engine and independent local storage.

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

Open `apps/android` in Android Studio, sync Gradle, and run the `app` configuration. CI also builds a debug APK.

## Security and release status

- Electron uses context isolation, disabled Node integration, sandboxed renderer processes, and isolated browser content views.
- Android disables file/content access, blocks mixed content, and enables Safe Browsing where supported.
- Non-HTTP(S) page navigation is rejected.
- Desktop site permission requests are denied by default.
- Downloads are saved to the user's normal Downloads folder.
- Private browsing, cross-device sync, signed production releases, and comprehensive automated browser tests are not yet implemented.

Browzer is an actively developed project. A successful CI build verifies compilation and packaging, but does not replace real-device testing or a full security review.
