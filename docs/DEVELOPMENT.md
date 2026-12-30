# Development

## Prerequisites

### Windows desktop
- A supported Node.js LTS release
- npm
- Windows 10 or newer for packaging and runtime testing

### Android
- Android Studio
- A supported JDK and Android SDK
- An Android emulator or physical test device

## Development policy

- Keep desktop and Android implementations separate where platform APIs differ.
- Prefer small, reviewable changes.
- Add tests for navigation policy, URL parsing, persistence, and tab lifecycle.
- Never store credentials, signing keys, or API secrets in source control.
- Test external links, file downloads, permission prompts, and malformed URLs.
- Do not mark a feature complete until it has been exercised on its target platform.

## Current status

This repository is at the architecture/scaffolding stage. Build scripts and platform shells will be introduced in subsequent commits.
