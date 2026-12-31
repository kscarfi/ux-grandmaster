// The checks behind the SwiftUI, Jetpack Compose and Flutter rules. They read calls with
// their arguments, trailing blocks and modifiers through blocks.mjs, so a label counts
// only for the element it belongs to.

import { callAt, ownerOf, viewAt } from "./blocks.mjs";

const at = (src, places) => src.findings([...places].sort((a, b) => a - b));

/** Every call of one of these names: Button( ... ) or Button { ... }, not a declaration or a longer name. */
function* callsOf(doc, names) {
  for (const m of doc.code.matchAll(new RegExp(`(?<![\\w.])(?:${names})(?=\\s*(?:<[\\w\\s,.?<>]{1,80}>\\s*)?[({.])`, "g"))) {
    const before = doc.code.slice(Math.max(0, m.index - 12), m.index);
    if (/\b(?:fun|func|class|struct|extends|new)\s+$/.test(before) && !/\bnew\s+$/.test(before)) continue;
    yield callAt(doc, m.index);
  }
}

const argument = (call, name) => call.args.find((a) => a.name === name);
const textOf = (doc, range) => doc.code.slice(range.start, range.end);
const has = (chain, name) => chain.some((m) => m.name === name);

// ---------------------------------------------------------------- SwiftUI

const CONTAINERS = new Set(["HStack", "VStack", "ZStack", "Group", "LazyHStack", "LazyVStack", "ViewThatFits", "GlassEffectContainer"]);
const SILENT_VIEWS = new Set(["Circle", "Rectangle", "RoundedRectangle", "Capsule", "Ellipse", "UnevenRoundedRectangle", "Color", "Spacer", "Divider", "EmptyView", "ProgressView", "LinearGradient", "Material"]);

/** The views at the top level of a view builder, through `if` and `switch`. */
function viewsIn(doc, start, end, budget = { left: 200 }) {
  const { code } = doc;
  const out = [];
  let i = start;
  while (i < end) {
    if (--budget.left < 0) return [...out, { name: "?", unknown: true }];
    const c = code[i];
    if (/\s|;/.test(c)) {
      i++;
      continue;
    }
    if (c === "}" || c === "{") {
      i++; // the blocks of if, else and switch
      continue;
    }
    const word = /^[A-Za-z_]\w*/.exec(code.slice(i, i + 80))?.[0];
    if (word && /^(?:if|else|switch|case|default)$/.test(word)) {
      if (word === "case" || word === "default") {
        const colon = code.indexOf(":", i);
        i = colon === -1 || colon > end ? end : colon + 1;
        continue;
      }
      const brace = conditionEnd(doc, i + word.length, end);
      i = brace === -1 ? end : brace + 1;
      continue;
    }
    if (!word || !/^[A-Z]/.test(word)) {
      out.push({ name: word ?? c, unknown: true });
      return out;
    }
    const call = callAt(doc, i);
    const view = viewAt(doc, call.end); // reads back to the start of the same view
    const chain = view.start === i ? view.chain : [];
    out.push({ ...call, chain });
    i = Math.max(chain.at(-1)?.end ?? call.end, i + word.length);
  }
  return out;
}

/** The brace that opens the block after a condition. */
function conditionEnd(doc, i, end) {
  while (i < end) {
    const c = doc.code[i];
    if (c === "{") return i;
    if (c === "(" || c === "[") {
      const close = doc.close(i);
      i = close === -1 ? i + 1 : close + 1;
    } else i++;
  }
  return -1;
}

/** { image, named, unknown } for the content of a button. */
function swiftContent(doc, views) {
  const out = { image: false, named: false, unknown: false };
  for (const v of views) {
    if (v.unknown) out.unknown = true;
    else if (v.chain.some((m) => /^accessibility(?:Label|Value|Hidden)$/.test(m.name))) out.named = true;
    else if (v.name === "Image") {
      if (argument(v, "systemName") || argument(v, "decorative")) out.image = true;
      else out.unknown = true; // Image("name") is read as the name of the asset
    } else if (CONTAINERS.has(v.name)) {
      const inner = swiftContent(doc, v.blocks.flatMap((b) => viewsIn(doc, b.start, b.end)));
      out.image ||= inner.image;
      out.named ||= inner.named;
      out.unknown ||= inner.unknown;
    } else if (SILENT_VIEWS.has(v.name.split(".")[0])) continue;
    else out.named = true; // Text, Label or a view that can bring its own text
  }
  return out;
}

/** The block that draws a button, or null when its title is a text. */
function buttonLabel(call) {
  const named = call.blocks.find((b) => b.name === "label");
  if (named) return named;
  const argumentLabel = argument(call, "label");
  if (argumentLabel) return { start: argumentLabel.start + 1, end: argumentLabel.end - 1 };
  if (call.args[0] && !call.args[0].name) return null; // Button("Save") { }
  const first = call.blocks[0];
  if (first && (argument(call, "action") || (call.name === "NavigationLink" && (argument(call, "destination") || argument(call, "value"))))) return first;
  return null;
}

const swiftButtons = (doc) =>
  [...callsOf(doc, "Button|Menu|NavigationLink")].map((call) => {
    const view = viewAt(doc, call.end);
    return { ...call, chain: view.start === call.start ? view.chain : [], label: buttonLabel(call) };
  });

export function swiftIconButton(src) {
  const doc = src.blocks;
  if (!/systemName|decorative/.test(doc.code)) return [];
  return at(
    src,
    swiftButtons(doc)
      .filter((b) => {
        if (!b.label || b.chain.some((m) => /^accessibility(?:Label|Hidden)$/.test(m.name))) return false;
        const content = swiftContent(doc, viewsIn(doc, b.label.start, b.label.end));
        return content.image && !content.named && !content.unknown;
      })
      .map((b) => b.start),
  );
}

export function swiftFixedFont(src) {
  const doc = src.blocks;
  const out = [];
  for (const m of doc.code.matchAll(/\.font\s*\(/g)) {
    const end = doc.close(m.index + m[0].length - 1);
    if (end === -1) continue;
    const value = doc.code.slice(m.index + m[0].length, end);
    const size = /(?:\.|\bFont\.)system\(\s*size\s*:\s*([^,)]+)/.exec(value) ?? /\bfixedSize\s*:\s*([^,)]+)/.exec(value);
    // A size in a variable can be a @ScaledMetric, which follows Dynamic Type.
    if (size && /^\d+(?:\.\d+)?\s*$/.test(size[1])) out.push(m.index);
  }
  return at(src, out);
}

/** The views with a tap gesture: { view, taps }. A chain of modifiers is read once, however many of them are taps. */
function* tappedViews(doc) {
  const seen = new Set();
  for (const m of doc.code.matchAll(/\.onTapGesture\b/g)) {
    if (seen.has(m.index)) continue;
    const view = viewAt(doc, m.index);
    const taps = view.chain.filter((x) => x.name === "onTapGesture");
    for (const tap of taps) seen.add(tap.start);
    yield { view, taps };
  }
}

export function swiftTapGesture(src) {
  const doc = src.blocks;
  const out = [];
  for (const { view, taps } of tappedViews(doc)) {
    if (/^Color\b/.test(view.name)) continue; // the area around a sheet or a keyboard
    if (view.chain.some((x) => x.name === "accessibilityHidden" || (x.name === "accessibilityAddTraits" && /\.isButton|\.isLink/.test(doc.code.slice(x.start, x.end))) || x.name === "accessibilityAction")) continue;
    for (const tap of taps) {
      const count = argument(tap, "count");
      if (count && textOf(doc, count).trim() !== "1") continue; // a double tap is a shortcut, not a button
      const body = doc.code.slice(tap.start, tap.end);
      if (!/focus\w*\s*=\s*(?:nil|false)|resignFirstResponder|endEditing|(?:hide|dismiss)Keyboard/i.test(body)) out.push(tap.start);
    }
  }
  return at(src, out);
}

/** Width and height that a chain of modifiers gives a view, as far as the source says. */
function swiftSize(doc, chain) {
  const size = { width: null, height: null, frame: -1, unknown: false };
  const number = (a) => (a && /^\d+(?:\.\d+)?$/.test(textOf(doc, a).trim()) ? Number(textOf(doc, a)) : null);
  const grow = (key, n) => {
    if (size[key] !== null) size[key] += n;
  };
  for (const m of chain) {
    if (m.name === "frame") {
      const width = number(argument(m, "width"));
      const height = number(argument(m, "height"));
      if (width !== null) size.width = width;
      if (height !== null) size.height = height;
      if (width !== null && height !== null) size.frame = m.start;
      if (m.args.some((a) => /^(?:min|max|ideal)/.test(a.name)) || (width === null && height === null)) {
        for (const key of ["width", "height"]) {
          const min = argument(m, `min${key[0].toUpperCase()}${key.slice(1)}`);
          if (min && number(min) !== null) size[key] = Math.max(size[key] ?? 0, number(min));
          else if (min || argument(m, `max${key[0].toUpperCase()}${key.slice(1)}`)) size[key] = null;
        }
        if (argument(m, "width") || argument(m, "height")) size.unknown = true;
      }
    } else if (m.name === "padding") {
      const first = m.args[0];
      const last = m.args.at(-1);
      const value = first ? textOf(doc, first).trim() : "";
      const amount = last ? (number(last) ?? (m.args.length === 1 && value.startsWith(".") ? 16 : null)) : 16;
      if (amount === null) size.unknown = true;
      else {
        const edge = value.startsWith(".") || value.startsWith("[") ? value : ".all";
        if (/all|horizontal/.test(edge)) grow("width", 2 * amount);
        else if (/leading|trailing/.test(edge)) grow("width", amount);
        if (/all|vertical/.test(edge)) grow("height", 2 * amount);
        else if (/top|bottom/.test(edge)) grow("height", amount);
      }
    } else if (/^(?:scaleEffect|buttonStyle|controlSize|containerRelativeFrame|fixedSize)$/.test(m.name) || (m.name === "contentShape" && /inset/.test(doc.code.slice(m.start, m.end)))) size.unknown = true;
  }
  return size;
}

export function swiftSmallTarget(src, ctx = {}) {
  const doc = src.blocks;
  if (!/\.frame\s*\(\s*width/.test(doc.code)) return [];
  const min = ctx.platforms?.includes("visionos") ? 60 : 44;
  const out = [];
  const check = (chain) => {
    const size = swiftSize(doc, chain);
    if (!size.unknown && size.frame !== -1 && ((size.width !== null && size.width < min) || (size.height !== null && size.height < min))) out.push(size.frame);
  };
  for (const b of swiftButtons(doc)) {
    // The label is the hit area. A frame around the button counts too: it says what was meant.
    const views = b.label ? viewsIn(doc, b.label.start, b.label.end) : [];
    const own = views.length === 1 && views[0].chain ? views[0].chain : [];
    check([...own, ...b.chain]);
  }
  for (const { view, taps } of tappedViews(doc)) {
    // More than a few taps in one chain come from a generator, and each one means reading the chain again.
    for (const tap of taps.slice(0, 5)) {
      const before = view.chain.slice(0, view.chain.indexOf(tap));
      check(has(before, "frame") ? before : view.chain);
    }
  }
  return at(src, out);
}

// ---------------------------------------------------------------- Jetpack Compose

const CLICKS = /\.(?:clickable|combinedClickable|toggleable|selectable)\b/;
const PLAIN = /^(?:Icon|Image|Box|Row|Column|Spacer|Modifier|CircularProgressIndicator|Divider|HorizontalDivider|VerticalDivider|AnimatedVisibility|AnimatedContent|Crossfade|BoxWithConstraints|Canvas|Alignment|Arrangement|Icons|R|Color|CircleShape|RoundedCornerShape|MaterialTheme|PaddingValues|ButtonDefaults|IconButtonDefaults|FloatingActionButtonDefaults|CardDefaults|Role|ContentScale|MutableInteractionSource|LocalContentColor|LocalContext|Surface|Card|ElevatedCard|OutlinedCard|IconButton|FilledIconButton|FilledTonalIconButton|OutlinedIconButton|FloatingActionButton|SmallFloatingActionButton|LargeFloatingActionButton|Button|TextButton|OutlinedButton|FilledTonalButton|ElevatedButton|IconToggleButton)$/;

/** Is this the call of a control: onClick =, or a clickable modifier? */
const isClickable = (doc, call) => Boolean(argument(call, "onClick") ?? argument(call, "onCheckedChange")) || call.args.some((a) => /^[Mm]odifier\b/.test(textOf(doc, a)) && CLICKS.test(textOf(doc, a)));

export function composeIcon(src) {
  const doc = src.blocks;
  if (!/\bIcon\s*\(|\bImage\s*\(/.test(doc.code)) return [];
  const out = [];
  for (const icon of callsOf(doc, "Icon|Image|AsyncImage")) {
    const description = argument(icon, "contentDescription") ?? (icon.args[1] && !icon.args[1].name ? icon.args[1] : undefined);
    if (!description || textOf(doc, description).trim() !== "null") continue;
    let control = isClickable(doc, icon) ? icon : null;
    let open = doc.around(icon.start);
    for (let up = 0; !control && open !== -1 && up < 12; up++) {
      const owner = ownerOf(doc, open);
      if (owner?.keyword === "fun") break;
      if (owner && /^[A-Z]/.test(owner.name)) {
        const call = callAt(doc, owner.start);
        if (isClickable(doc, call)) control = call;
      }
      open = doc.around(open);
    }
    if (!control || isNamed(doc, control)) continue;
    out.push(control.start);
  }
  return at(src, out);
}

/** Does the control show a text or have a description somewhere? Unknown composables may. */
function isNamed(doc, control) {
  const code = doc.code.slice(control.start, control.end);
  if (/\bText\s*\(|onClickLabel|\bsemantics\b|\btooltip\b/.test(code)) return true;
  for (const m of code.matchAll(/\bcontentDescription\s*=\s*([^\s,)]+)/g)) if (m[1] !== "null") return true;
  for (const m of code.matchAll(/(?<![\w.])([A-Z]\w*)\s*[({]/g)) if (!PLAIN.test(m[1])) return true;
  return !PLAIN.test(control.name);
}

/** The modifier chains of a file: [{ start, end, chain }]. */
function* modifierChains(doc) {
  let from = 0;
  for (const m of doc.code.matchAll(/(?<![\w.])[Mm]odifier(?=\s*\.)/g)) {
    if (m.index < from) continue;
    const dot = doc.code.indexOf(".", m.index);
    const { chain } = viewAt(doc, dot);
    if (!chain.length) continue;
    from = m.index + 1;
    yield { start: m.index, chain };
  }
}

const dp = (doc, range) => {
  const m = range && /^(\d+(?:\.\d+)?)\.dp$/.exec(textOf(doc, range).trim());
  return m ? Number(m[1]) : null;
};

export function composeSmallTarget(src) {
  const doc = src.blocks;
  const out = [];
  const sizeOf = (m) => {
    if (/^(?:required)?[sS]ize$/.test(m.name)) {
      const width = argument(m, "width");
      const height = argument(m, "height");
      const one = m.args.length === 1 && !m.args[0].name ? dp(doc, m.args[0]) : null;
      const values = (width || height ? [dp(doc, width), dp(doc, height)] : [one, m.args.length === 2 && !m.args[1].name ? dp(doc, m.args[1]) : null]).filter((n) => n !== null);
      if (m.args.length === 2 && !width && !height) values.push(...[dp(doc, m.args[0])].filter((n) => n !== null));
      return values.length ? Math.min(...values) : null;
    }
    if (/^(?:required)?[hH]eight$/.test(m.name) || /^(?:required)?[wW]idth$/.test(m.name)) return m.args.length === 1 ? dp(doc, m.args[0]) : null;
    return null;
  };
  for (const { chain } of modifierChains(doc)) {
    const click = chain.findIndex((m) => /^(?:clickable|combinedClickable|toggleable|selectable)$/.test(m.name));
    if (click === -1 || chain.some((m) => /^(?:minimumInteractiveComponentSize|minimumTouchTargetSize|then|defaultMinSize|sizeIn|heightIn)$/.test(m.name))) continue;
    // Outer sizes come first. What stands after clickable is inside the target and adds to it.
    const outer = chain.slice(0, click).filter((m) => sizeOf(m) !== null);
    let size = null;
    let place = null;
    if (outer.length) {
      place = outer.reduce((a, b) => (sizeOf(b) < sizeOf(a) ? b : a));
      size = sizeOf(place);
    } else {
      let padding = 0;
      for (const m of chain.slice(click + 1)) {
        if (m.name === "padding") {
          const all = m.args.length === 1 && (!m.args[0].name || m.args[0].name === "all") ? dp(doc, m.args[0]) : null;
          if (all === null) break;
          padding += 2 * all;
        } else if (sizeOf(m) !== null) {
          place = m;
          size = sizeOf(m) + padding;
          break;
        }
      }
    }
    if (size !== null && size < 48) out.push(place.start);
  }
  for (const call of callsOf(doc, "(?:Filled|FilledTonal|Outlined)?Icon(?:Toggle)?Button")) {
    const modifier = argument(call, "modifier");
    if (!modifier || !/^[Mm]odifier\s*\./.test(textOf(doc, modifier))) continue;
    const { chain } = viewAt(doc, doc.code.indexOf(".", modifier.start));
    const place = chain.find((m) => sizeOf(m) !== null);
    if (place && sizeOf(place) < 48 && !chain.some((m) => m.name === "clickable")) out.push(place.start);
  }
  return at(src, out);
}

export function composeNoRole(src) {
  const doc = src.blocks;
  const out = [];
  for (const { chain } of modifierChains(doc)) {
    if (chain.some((x) => /semantics$/i.test(x.name) && /\brole\s*=/.test(doc.code.slice(x.start, x.end)))) continue;
    const fillsScreen = has(chain, "fillMaxSize") || has(chain, "matchParentSize");
    for (const m of chain) {
      if (m.name !== "clickable" && m.name !== "combinedClickable") continue;
      if (argument(m, "role")) continue;
      const action = argument(m, "onClick");
      const body = m.blocks.length ? textOf(doc, m.blocks[0]) : action ? textOf(doc, action) : "";
      // An empty handler or one that closes the keyboard is not a control.
      if (/^[\s{}]*$/.test(body) || /clearFocus|hideSoftwareKeyboard|keyboardController\??\.hide/.test(body)) continue;
      // The dark layer behind a sheet: it fills the screen and shows no press.
      const indication = argument(m, "indication");
      if (indication && textOf(doc, indication).trim() === "null" && fillsScreen) continue;
      out.push(m.start);
    }
  }
  return at(src, out);
}

// ---------------------------------------------------------------- Flutter

/** Is one of these widgets around the call, up to the method that builds it? */
function insideWidget(doc, start, names) {
  let open = doc.around(start);
  for (let up = 0; open !== -1 && up < 24; up++) {
    if (doc.code[open] === "(") {
      const owner = ownerOf(doc, open);
      if (owner && names.test(owner.name)) return true;
    }
    open = doc.around(open);
  }
  return false;
}

export function flutterGesture(src) {
  const doc = src.blocks;
  const out = [];
  for (const call of callsOf(doc, "GestureDetector|InkWell|InkResponse")) {
    const tap = argument(call, "onTap");
    if (!tap) continue;
    const action = textOf(doc, tap).trim();
    if (action === "null" || /^\(\s*\w*\s*\)\s*(?:\{\s*\}|=>\s*null)$/.test(action) || /\bunfocus\(|FocusNode\(\)|TextInput\.hide/.test(action)) continue;
    const code = doc.code.slice(call.start, call.end);
    if (/\bSemantics\s*\(|\bsemantic(?:s)?Label\s*:/.test(code) || /excludeFromSemantics\s*:\s*true/.test(code)) continue;
    if (insideWidget(doc, call.start, /^(?:Semantics|MergeSemantics|ExcludeSemantics|Tooltip)$/)) continue;
    out.push(call.start);
  }
  return at(src, out);
}

export function flutterIconButton(src) {
  const doc = src.blocks;
  const out = [];
  for (const call of callsOf(doc, "IconButton")) {
    if (!call.args.length || argument(call, "tooltip") || !(argument(call, "icon") || argument(call, "onPressed"))) continue;
    if (/\bsemanticLabel\s*:|\bSemantics\s*\(/.test(doc.code.slice(call.start, call.end))) continue;
    if (insideWidget(doc, call.start, /^(?:Semantics|Tooltip|ExcludeSemantics)$/)) continue;
    out.push(call.start);
  }
  return at(src, out);
}
