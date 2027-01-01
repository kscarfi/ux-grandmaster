# Platform guideline sources

Checked on 2026-11-20. Numbers are quoted from the official page named next to them. Read the live page before relying on them: guidelines change.

## Apple

Entry point: the Human Interface Guidelines on Apple's developer site. Each page has a Markdown version: add a dot and the letters md to the end of its address.

Pages to read on the official site, by name:

- iOS
- iPadOS
- macOS
- watchOS
- tvOS
- visionOS
- CarPlay
- Games

Key numbers (HIG Accessibility and Buttons pages):

| Platform | Default control size | Minimum control size | Default text | Minimum text |
|---|---|---|---|---|
| iOS, iPadOS | 44x44 pt | 28x28 pt | 17 pt | 11 pt |
| macOS | 28x28 pt | 20x20 pt | 13 pt | 10 pt |
| tvOS | 66x66 pt | 56x56 pt | 29 pt | 23 pt |
| visionOS | 60x60 pt | 28x28 pt | 17 pt | 12 pt |
| watchOS | 44x44 pt | 28x28 pt | 16 pt | 12 pt |

- Buttons: a hit region of at least 44x44 pt, and 60x60 pt in visionOS (HIG Buttons, read again 2026-12-31). Use this number for anything people tap. The smaller minimum in the table is the size of the control itself: when a control must look smaller than 44 pt, make its hit region larger than its shape.
- visionOS: place buttons so their centers are at least 60 pt apart (HIG Buttons).
- Contrast: HIG Accessibility uses WCAG AA values: 4.5:1 for text up to 17 pt, 3:1 for 18 pt and up.

## Android and Material Design

Pages to read on the official site, by name:

- Material Design 3
- Android design hub
- Phones
- Large screens and foldables
- Wear OS
- TV
- Cars
- Android XR
- AI glasses
- Widgets
- Accessibility

Key numbers:

- Touch targets: at least 48dp by 48dp; larger is better (Android: Make apps more accessible).
- Text contrast: 4.5:1 for text under 18sp (or bold under 14sp), 3:1 otherwise (same page).
- Android XR targets: 56dp recommended, 48dp visual affordance, 8dp minimum between targets (Android XR: Scale, sizes, and visual design).
- Android XR text: 14dp or larger, normal weight or heavier; primary content within a 41 degree field of view; apps launch 1.75 m from the user (same page).
- Android XR glasses: black renders as transparent on additive displays; brighter colors look more solid (same page).

## Meta Horizon OS (Quest)

Pages to read on the official site, by name:

- Design hub
- Design index for agents
- Android app design requirements

Key numbers (Android app design requirements):

- Hit targets at least 48dp by 48dp; at least 60dp by 60dp for primary controls.
- Readable text at least 14px; 18px or larger for comfortable reading.
- Hand tracking: at least 16dp between the visually dominant parts of adjacent interactive elements.

## Windows

Pages to read on the official site, by name:

- Windows app design
- Fluent 2

## Web

Pages to read on the official site, by name:

- WCAG 2.2
- WCAG at a glance
- WAI-ARIA Authoring Practices (patterns for menus, dialogs, tabs)
- MDN Accessibility
- Learn Accessibility, Google's web course

## Cross-platform frameworks

Pages to read on the official site, by name:

- Flutter accessibility
- React Native accessibility

A cross-platform app still follows each platform's conventions for navigation, gestures, text scaling and accessibility.
