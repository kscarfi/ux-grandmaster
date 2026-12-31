// Static UX checks for source code. Each rule finds candidates, not verdicts:
// a person or agent confirms each finding by reading the code and the running UI.
//
// Severity is a starting point for triage:
//   high   likely blocks users or fails WCAG 2.2 AA
//   medium likely friction, confusion or a missing state
//   low    polish or a convention worth checking

import { Source } from "./source.mjs";
import * as web from "./web-checks.mjs";
import * as native from "./native-checks.mjs";

// Script files can hold JSX (.js) and inline Angular templates (.ts).
const WEB = [".html", ".htm", ".jsx", ".tsx", ".vue", ".svelte", ".astro", ".js", ".ts"];
const COMPONENTS = [".jsx", ".tsx", ".vue", ".svelte", ".js"];
const STYLE = [".css", ".scss", ".sass", ".less", ".html", ".vue", ".svelte", ".jsx", ".tsx", ".astro", ".js", ".ts"];

export const RULES = [
  // ---------------------------------------------------------------- web: accessibility
  {
    id: "img-missing-alt",
    severity: "high",
    title: "Image without alt text",
    principle: "WCAG 1.1.1 Non-text Content",
    fix: 'Add alt text that says what the image shows or does. Use alt="" only for decorative images.',
    exts: WEB,
    test: web.imageWithoutAlt,
  },
  {
    id: "icon-button-no-name",
    severity: "high",
    title: "Icon-only button without an accessible name",
    principle: "WCAG 4.1.2 Name, Role, Value",
    fix: "Add aria-label (or visible text) that says what the button does, such as aria-label=\"Close\".",
    exts: WEB,
    test: web.iconButtonWithoutName,
  },
  {
    id: "placeholder-as-label",
    severity: "high",
    title: "Input that seems to use its placeholder as the label",
    principle: "WCAG 3.3.2 Labels or Instructions; placeholders disappear when typing starts",
    fix: "Add a visible <label for> tied to the input, and keep the placeholder for an example at most.",
    exts: WEB,
    test: web.placeholderAsLabel,
  },
  {
    id: "clickable-non-button",
    severity: "high",
    title: "Click handler on a div or span",
    principle: "WCAG 2.1.1 Keyboard; WCAG 4.1.2 Name, Role, Value",
    fix: "Use a <button> (or <a> for navigation). If that is impossible, add role, tabIndex=0 and key handlers.",
    exts: WEB,
    test: web.clickOnPassiveElement,
  },
  {
    id: "focus-outline-removed",
    severity: "high",
    title: "Focus outline removed",
    principle: "WCAG 2.4.7 Focus Visible",
    fix: "Keep a visible focus style: replace outline: none with a :focus-visible ring that has 3:1 contrast. Exception: a container focused only by script (tabindex=-1), such as a page region after navigation.",
    exts: STYLE,
    test: web.outlineRemoved,
  },
  {
    id: "zoom-disabled",
    severity: "high",
    title: "Pinch zoom disabled in the viewport",
    principle: "WCAG 1.4.4 Resize Text",
    fix: "Remove user-scalable=no and maximum-scale=1 from the viewport meta tag.",
    exts: WEB,
    test: web.zoomDisabled,
  },
  {
    id: "positive-tabindex",
    severity: "medium",
    title: "Positive tabindex changes the focus order",
    principle: "WCAG 2.4.3 Focus Order",
    fix: "Use tabindex 0 or -1 only, and fix the order in the markup.",
    exts: WEB,
    test: web.positiveTabindex,
  },
  {
    id: "html-missing-lang",
    severity: "medium",
    title: "Page without a language",
    principle: "WCAG 3.1.1 Language of Page",
    fix: 'Add lang to the html element, for example <html lang="en">.',
    exts: WEB,
    test: web.pageWithoutLanguage,
  },
  {
    id: "autoplay-media",
    severity: "medium",
    title: "Media that plays automatically",
    principle: "WCAG 1.4.2 Audio Control; 2.2.2 Pause, Stop, Hide",
    fix: "Do not autoplay audio. Autoplaying video must be muted and have a visible pause control.",
    exts: WEB,
    test: web.autoplay,
  },
  {
    id: "heading-level-skip",
    severity: "low",
    title: "Heading level skipped",
    principle: "Good practice, not a WCAG failure: screen reader users move by heading, and a skipped level looks like a missing section (W3C WAI, Page Structure: Headings)",
    fix: "Use heading levels in order (h1, then h2, then h3). Style with CSS, not with the level.",
    exts: WEB,
    test: web.headingSkip,
  },

  // ---------------------------------------------------------------- web: interaction and copy
  {
    id: "native-blocking-dialog",
    severity: "medium",
    title: "Browser alert, confirm or prompt",
    principle: "Nielsen heuristic 4 Consistency and standards; blocking dialogs interrupt and cannot be styled or explained",
    fix: "Use an in-page dialog or inline message with clear actions, and undo where possible.",
    exts: WEB,
    test: web.blockingDialog,
  },
  {
    id: "raw-error-shown",
    severity: "medium",
    title: "Raw error message shown to users",
    principle: "Nielsen heuristic 9 Help users recognize, diagnose and recover from errors",
    fix: "Map errors to plain messages that say what happened and what to do. Log the technical detail instead.",
    exts: WEB,
    test: web.rawError,
  },
  {
    id: "vague-button-label",
    severity: "low",
    title: "Button label that does not say what happens",
    principle: "Clear labels: say the outcome (Nielsen heuristic 2 Match with the real world)",
    fix: 'Name the outcome: "Send ₺250", "Create account", "Save changes".',
    exts: WEB,
    test: web.vagueLabel,
  },
  {
    id: "disabled-submit",
    severity: "low",
    title: "Submit button disabled until the form is valid",
    principle: "Practical UI (Adham Dannaway): disabled buttons hide why the user cannot continue",
    fix: "Keep the button enabled, validate on submit, and show what to fix next to each field.",
    exts: WEB,
    test: web.disabledSubmit,
  },
  {
    id: "tiny-text",
    severity: "medium",
    title: "Text smaller than 12px",
    principle: "Readability; check the platform's type guidelines for its minimum sizes",
    fix: "Use at least 12px for any text and 16px for body text.",
    exts: STYLE,
    test: web.tinyText,
  },
  {
    id: "link-without-href",
    severity: "medium",
    title: 'Link used as a button (href="#" or no href)',
    principle: "WCAG 4.1.2 Name, Role, Value; links navigate, buttons act",
    fix: "Use <button> for actions and <a href> for navigation.",
    exts: WEB,
    test: web.linkAsButton,
  },

  // ---------------------------------------------------------------- web: missing states (file-level)
  {
    id: "data-without-loading-state",
    severity: "medium",
    title: "Data is fetched but no loading state is visible in this file",
    principle: "Nielsen heuristic 1 Visibility of system status",
    fix: "Show a skeleton or progress indicator while loading, and mark the region aria-busy.",
    exts: COMPONENTS,
    test: web.noLoadingState,
  },
  {
    id: "data-without-error-state",
    severity: "medium",
    title: "Data is fetched but failures are not handled in this file",
    principle: "Nielsen heuristic 9; designing all states",
    fix: "Handle the failure: say what went wrong in plain words, keep the user's input, offer retry.",
    exts: COMPONENTS,
    test: web.noErrorState,
  },
  {
    id: "list-without-empty-state",
    severity: "low",
    title: "A list is rendered but no empty state is visible in this file",
    principle: "Designing all states: an empty list needs an explanation and a next step",
    fix: "When the list is empty, explain what will appear and offer the first action.",
    exts: [...COMPONENTS, ".html", ".ts"],
    test: web.noEmptyState,
  },
  {
    id: "destructive-without-confirm",
    severity: "medium",
    title: "Destructive action without confirmation or undo in this file",
    principle: "Nielsen heuristic 5 Error prevention; heuristic 3 User control and freedom",
    fix: "Confirm destructive actions with a specific question, or offer undo right after.",
    exts: WEB,
    test: web.destructiveAction,
  },

  // ---------------------------------------------------------------- SwiftUI (Apple platforms)
  {
    id: "swiftui-fixed-font-size",
    severity: "medium",
    title: "Fixed font size ignores Dynamic Type",
    principle: "Apple HIG: Typography and Accessibility, support Dynamic Type",
    fix: "Use text styles (.font(.body), .font(.headline)) or a custom font with relativeTo:.",
    exts: [".swift"],
    test: native.swiftFixedFont,
  },
  {
    id: "swiftui-icon-button-no-label",
    severity: "high",
    title: "Image-only button without an accessibility label",
    principle: "Apple HIG: Accessibility; VoiceOver needs a label",
    fix: 'Use Button("Close", systemImage: "xmark") or add .accessibilityLabel("Close").',
    exts: [".swift"],
    test: native.swiftIconButton,
  },
  {
    id: "swiftui-tap-gesture-on-view",
    severity: "medium",
    title: "Tap gesture on a view instead of a Button",
    principle: "Apple HIG: Buttons; gestures on plain views lose button traits and focus behavior",
    fix: "Wrap the content in a Button, or add .accessibilityAddTraits(.isButton) and a label.",
    exts: [".swift"],
    test: native.swiftTapGesture,
  },
  {
    id: "swiftui-small-target",
    severity: "medium",
    title: "Tappable frame smaller than the platform's hit region",
    principle: "Apple HIG Buttons: a hit region of at least 44x44 pt, and 60x60 pt in visionOS",
    fix: "Make the hit area at least 44 by 44 pt (60 by 60 pt on visionOS) with .frame(minWidth:minHeight:) or .contentShape.",
    exts: [".swift"],
    test: native.swiftSmallTarget,
  },

  // ---------------------------------------------------------------- Jetpack Compose (Android, Wear OS, TV, XR)
  {
    id: "compose-icon-no-description",
    severity: "high",
    title: "Icon in a clickable element with no content description",
    principle: "Android accessibility: TalkBack needs a label for icon-only controls",
    fix: 'Give the icon a contentDescription such as "Close", or label the IconButton.',
    exts: [".kt"],
    test: native.composeIcon,
  },
  {
    id: "compose-small-target",
    severity: "medium",
    title: "Clickable size below 48 dp",
    principle: "Material Design and Android accessibility: touch targets of at least 48 by 48 dp",
    fix: "Keep visual size if needed, but give the target at least 48 dp (minimumInteractiveComponentSize).",
    exts: [".kt"],
    test: native.composeSmallTarget,
  },
  {
    id: "compose-clickable-no-role",
    severity: "low",
    title: "clickable without a role",
    principle: "Android accessibility: semantics tell TalkBack what an element does",
    fix: "Pass role = Role.Button (or the right role) and an onClickLabel to clickable.",
    exts: [".kt"],
    test: native.composeNoRole,
  },

  // ---------------------------------------------------------------- Flutter
  {
    id: "flutter-gesture-no-semantics",
    severity: "medium",
    title: "GestureDetector or InkWell without Semantics",
    principle: "Flutter accessibility: custom tap targets need a label and button semantics",
    fix: "Use a button widget, or wrap in Semantics(button: true, label: ...).",
    exts: [".dart"],
    test: native.flutterGesture,
  },
  {
    id: "flutter-iconbutton-no-tooltip",
    severity: "medium",
    title: "IconButton without a tooltip",
    principle: "Flutter accessibility: the tooltip is the screen reader label",
    fix: "Add tooltip: 'What it does' to the IconButton.",
    exts: [".dart"],
    test: native.flutterIconButton,
  },

  // ---------------------------------------------------------------- React Native
  {
    id: "rn-pressable-no-label",
    severity: "medium",
    title: "Touchable without an accessibility label",
    principle: "React Native accessibility: VoiceOver and TalkBack need a label and role",
    fix: "Add accessibilityRole=\"button\" and accessibilityLabel (or use a Button component).",
    exts: [".jsx", ".tsx", ".js", ".ts"],
    test: web.touchableWithoutLabel,
  },
];

const STYLE_SHEET = /^\.(?:css|scss|sass|less)$/;
const contains = (text, words) => words.some((w) => text.includes(w));

// A .ts file, or a .js file without tags: a dialog, styles, a template or an error that is shown.
const SCRIPT_WORDS = /\b(?:template|styles)\s*:|styled|css`|[uU]ser-?[sS]calable|[mM]aximum-?[sS]cale|\b(?:alert|confirm|prompt)\s*\(/;
const ERROR_TEXT = [".message", ".stack", "String(", "tringify("];
const SHOWN_ERROR = /(?:oast(?:Android)?|lert|otif\w*|nack[bB]ar|snack|[mM]essage|(?:set|show)\w*(?:Err|Fail)\w*)(?:\.\w+)?\s*\(|(?:rror|ailed|ailure|essage)\w*\.value\s*=|(?:textContent|innerText|innerHTML)\s*=/;
// Every check in web-checks.mjs needs one of these; scan.test.mjs shows when a word is missing.
const MARKUP_WORDS = /<(?:img|image|a|h[1-6]|html|input|textarea|video|audio)\b|button|btn|trigger|close|placeholder|click|press|touchable|select|tap|tabindex|outline|scal|alert|confirm|prompt|message|\.stack|tostring|stringify|string\(|disabled|font|text-\[|map\s*\(|v-for|ngfor|#each|@for|fetch|axios|usequery|infinitequery|useswr|asyncdata|createresource|link/i;
const STYLE_WORDS = ["font", "outline", "@apply"];
const NATIVE_WORDS = {
  ".swift": ["Button", "NavigationLink", "Menu", "onTapGesture", ".font("],
  ".kt": ["contentDescription", "Icon(", "Image(", "clickable", "Clickable", "IconButton", "IconToggleButton"],
  ".dart": ["GestureDetector", "InkWell", "InkResponse", "IconButton"],
};

/** Most files hold nothing for the rules. This tells quickly, before the file is read in full. */
function isWorthReading(text, ext) {
  if (NATIVE_WORDS[ext]) return contains(text, NATIVE_WORDS[ext]);
  if (STYLE_SHEET.test(ext)) return contains(text, STYLE_WORDS);
  if (ext !== ".js" && ext !== ".ts") return MARKUP_WORDS.test(text);
  return (ext === ".js" && contains(text, ["</", "/>"])) || SCRIPT_WORDS.test(text) || (contains(text, ERROR_TEXT) && SHOWN_ERROR.test(text));
}

/** Run every rule that applies to a file. */
export function scanText(text, ext, ctx = {}) {
  const out = [];
  if (!isWorthReading(text, ext)) return out;
  const source = new Source(text, ext);
  for (const rule of RULES) {
    if (!rule.exts.includes(ext)) continue;
    let hits = [];
    try {
      hits = rule.test(source, ctx);
    } catch {
      hits = [];
    }
    for (const h of hits) out.push({ rule: rule.id, severity: rule.severity, title: rule.title, principle: rule.principle, fix: rule.fix, ...h });
  }
  return out;
}
