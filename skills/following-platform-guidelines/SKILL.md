---
name: following-platform-guidelines
description: 'Applies the official platform guidelines: Apple HIG (iOS, iPadOS, macOS, watchOS, tvOS, visionOS), Material and Android, Meta Horizon OS, Windows, web. Use for any specific device or OS, when an app must feel native, for Flutter and React Native apps, and for watch, TV, car, Vision Pro, Android XR and Quest.'
license: MIT
metadata:
  author: Kemal Salih Carfi
---

# Following platform guidelines

People learn conventions from their device. An app that follows them feels obvious; one that fights them feels broken. Read the platform owner's current guidelines and cite them.

> **Measuring:** this edition has no helper scripts. Measure with a tool you have (a short script you write, a browser or design tool check) and say how each number was produced. Never state a number you did not measure.

## 1. Know the platform

Detect it from the project files (web, Apple, Android, Flutter or Unity projects), or ask. Many apps target several: a React Native app is iOS and Android; a Compose app may also run on large screens and Android XR.

## 2. Read the current guidance

Guidelines change every year. Read the official page for the topic at hand; do not rely on memory. [references/platforms.md](references/platforms.md) lists the entry points and the key numbers checked on the date shown there.

How to read them:

- **Apple HIG:** every page has a Markdown version: add a dot and the letters md to the end of the page's address. The normal page is empty without a full browser. Read the page for the component or pattern you are designing.
- **Android and Material:** read the design pages on Android's developer site; Material 3 pages need a full browser to render, so prefer the Android pages or a browser tool for them.
- **Meta Horizon OS:** start from the Horizon design index for agents on Meta's developer site.
- **No web access:** use the numbers in the reference file and say they were checked on its date.

Quote briefly and cite the page title and the date you read it. Paraphrase the rest.

## 3. What to check on every platform

| Topic | Question |
|---|---|
| Navigation | Does it use the platform's navigation pattern (tab bar, navigation stack, sidebar, ornaments, focus-based TV navigation)? Does back behave as people expect? |
| Targets and input | Are targets at least the platform minimum for its input (touch, pointer, eyes and pinch, controller, remote, crown)? |
| Type | Does text scale with the system text size (Dynamic Type, font scale)? Are sizes above the platform minimum? |
| Components | Are native or system-library components used where they exist, with their standard behavior? |
| Accessibility | Labels for VoiceOver, TalkBack or screen readers; contrast; reduced motion; focus order. |
| Platform features | Safe areas, dark mode, haptics, widgets, notifications, permissions asked in context. |
| Form factor | Large screens and foldables, watch glanceability, TV distance and focus, car driver distraction, XR comfort. |

## 4. Spatial and XR comfort

For visionOS, Android XR and Meta Horizon OS, also check: content placed in a comfortable field of view, no forced head movement, readable text at distance, stable motion that does not cause sickness, larger targets and spacing for eyes and hands, and passthrough respected. Test in the emulator or simulator, and on a device when possible.

## 5. When guidelines conflict

- Standards and platform requirements (store review rules, accessibility) win.
- A team's design system can deviate from platform style on purpose (brand, cross-platform consistency). Follow the system, but keep platform behavior: navigation, gestures, text scaling and accessibility.
- When iOS and Android expect different things, adapt behavior per platform even if the visual design is shared. This is the usual case in Flutter and React Native: check back navigation, date and time pickers, switches, dialogs, text scaling and target sizes on each system, not only on the one the team tests on.

Log deliberate deviations in the decision log.
