// The checks behind the web, Vue, Svelte, Angular and React Native rules. Each takes a
// Source and returns the places to report. When a value is only known at run time, or an
// attribute can come from a spread, a check stays silent: the list is for clear cases.

import { bracketEnd } from "./source.mjs";
import { selectorParts, specificity } from "./stylesheet.mjs";

/** Is one of these words in the file? See WORDS in source.mjs. */
const mentions = (src, ...words) => words.some((w) => src.words.has(w));

const answers = new WeakMap();
/** Look through the whole file once per question, however often a check asks it. */
function once(src, question, answer) {
  if (!answers.has(src)) answers.set(src, new Map());
  const known = answers.get(src);
  if (!known.has(question)) {
    known.set(question, undefined); // for a question that leads back to itself
    known.set(question, answer());
  }
  return known.get(question);
}

// ---------------------------------------------------------------- tags

/** The attribute, or undefined when it is missing or set to null or undefined. */
export const get = (tag, key) => tag.attrs.find((a) => a.key === key && !a.event && a.value !== null);
// aria-label="" gives no name.
const isBlank = (a) => a.value === null || (a.kind === "static" && typeof a.value === "string" && !a.value.trim());
const hasAny = (tag, keys) => tag.attrs.some((a) => !a.event && !isBlank(a) && keys.has(a.key));
const known = (tag, key) => {
  const a = get(tag, key);
  return a?.kind === "static" ? a.value : undefined;
};
const word = (tag, key) => {
  const v = known(tag, key);
  return typeof v === "string" ? v.trim().toLowerCase() : v;
};
const event = (tag, ...names) => tag.attrs.find((a) => a.event && names.includes(a.key));

/** A spread can bring any attribute. register() of react-hook-form brings no label, alt or role. */
const spreads = (tag) => tag.attrs.some((a) => a.kind === "spread" && !/^(?:\.\.\.\s*(?:\w+\.)?register\(|@attach\b)/.test(a.expr));

const elementOf = (tag, src) => {
  const name = src.aliases.get(tag.name) ?? tag.name;
  return name.slice(name.lastIndexOf(".") + 1);
};
const isNative = (tag) => /^[a-z]/.test(tag.name) && !tag.name.includes(".");

function* ancestors(tag, max = 60) {
  for (let t = tag.parent ?? tag.owner; t && max-- > 0; t = t.parent ?? t.owner) yield t;
}
const inside = (tag, test, max) => {
  for (const t of ancestors(tag, max)) if (test(t)) return true;
  return false;
};

const LABELS = new Set([
  "aria-label", "aria-labelledby", "title", "label", "tooltip", "text", "accessibilitylabel", "accessibilitylabelledby",
  "v-text", "v-html", "innerhtml", "innertext", "textcontent", "dangerouslysetinnerhtml", "i18n-aria-label", "set:html", "set:text",
]);
const ICON_NAME = /(?:^|\.)(?:\w*Icon|Icon[A-Z]?\w*|icon|\w*Svg|Svg\w+|\w*Spinner|Loader\w*)$/;
const ICON_ELEMENT = /^(?:svg|i|use|(?:mat|ion|iconify|fa|font-awesome|v|q|b|nuxt|el|n|van|uni)-icon|icon-[\w-]+|[\w-]+-icon)$/;
const ICON_CLASS = /(?:^|[\s"'`])(?:fa|fas|far|fab|fa-\w[\w-]*|bi|bi-[\w-]+|material-icons[\w-]*|material-symbols[\w-]*|glyphicon|ti|ti-[\w-]+|ri-[\w-]+|mdi|mdi-[\w-]+|ph|ph-[\w-]+|icon|icon-[\w-]+|[\w-]+-icon|feather|lucide|i-[\w-]+[:-][\w-]+)(?=$|[\s"'`])/;
// Signs that draw an icon but are read aloud as something else, such as "multiplication sign".
const GLYPHS = /^[\u00d7\u2715\u2716\u2717\u2718\u2573\u2a2f\u2630\u2261\u22ee\u22ef\u2026\s]+$/;
const ENTITIES = { nbsp: " ", times: "\u00d7", hellip: "\u2026", amp: "&", lt: "<", gt: ">", quot: '"', "#10005": "\u2715", "#x2715": "\u2715", "#215": "\u00d7", "#xd7": "\u00d7", "#9776": "\u2630", "#x2630": "\u2630" };
const decode = (s) => s.replace(/&(#?\w+);/g, (m, name) => ENTITIES[name.toLowerCase()] ?? m);

function isIcon(tag, src) {
  if (src.icons.has(tag.name) || src.icons.has(tag.name.split(".")[0])) return true;
  if (!isNative(tag)) return ICON_NAME.test(tag.name);
  if (tag.name === "i") return true;
  return ICON_ELEMENT.test(tag.name) || ICON_CLASS.test(classText(tag));
}

const classText = (tag) => {
  const a = tag.attrs.find((x) => x.key === "class" && !x.event);
  return a ? String(a.kind === "static" ? a.value : a.expr) : "";
};

/**
 * What an element shows: { text, unknown, icons, empty, options }. `unknown` is true when
 * a part of the content is only known at run time. `options` are the strings of a choice
 * such as {saving ? "Saving" : "Save"}.
 */
function contentOf(tag, src) {
  const out = { text: "", unknown: false, icons: 0, empty: 0, options: [] };
  let budget = 300;
  const walk = (t, depth) => {
    if (depth > 30) {
      out.unknown = true;
      return;
    }
    for (const kid of t.kids) {
      if (--budget < 0) out.unknown = true;
      if (out.unknown) return;
      if (kid.type === "text") out.text += decode(src.text.slice(kid.start, kid.end)).replace(/\s+/g, " ");
      else if (kid.type === "tag") element(kid.tag, depth);
      else expression(kid, depth);
    }
  };
  const expression = (kid, depth) => {
    const parts = choices(kid, src);
    for (const p of parts) {
      if (typeof p === "string") {
        if (p.trim()) out.options.push(p.trim());
        out.text += p;
      } else if (p === null) out.unknown = true;
      else element(p, depth);
    }
  };
  const element = (t, depth) => {
    const label = t.attrs.find((a) => LABELS.has(a.key) && !isBlank(a));
    if (label) {
      if (label.kind === "static" && typeof label.value === "string") out.text += ` ${label.value} `;
      else out.unknown = true;
      return;
    }
    if (t.name === "img" || t.name === "Image") {
      const alt = get(t, "alt");
      if (alt?.kind === "static" && String(alt.value).trim() && alt.value !== true) out.text += ` ${alt.value} `;
      else if (alt?.kind === "dynamic" || spreads(t)) out.unknown = true;
      else out.icons++;
      return;
    }
    if (isIcon(t, src)) {
      const own = isNative(t) && t.name !== "svg" ? null : t;
      if (spreads(t) && !isNative(t)) out.unknown = true;
      else if (t.name === "i" && !ICON_CLASS.test(classText(t)) && t.kids.length) walk(t, depth + 1);
      else if (own && t.kids.some((k) => k.type === "tag" && k.tag.name === "title")) out.unknown = true;
      else out.icons++;
      return;
    }
    if (known(t, "aria-hidden") === "true" || known(t, "aria-hidden") === true) return;
    if (t.name === "slot" || t.name === "Slot" || (spreads(t) && t.kids.length === 0)) {
      out.unknown = true;
      return;
    }
    if (/^(br|hr|wbr|style|script)$/.test(t.name)) return;
    const before = out.text.length + out.icons + out.empty;
    walk(t, depth + 1);
    if (out.text.length + out.icons + out.empty === before && !out.unknown) {
      // A component without readable content can show anything; an empty element with an id is filled later.
      if (!isNative(t) || t.name.includes("-") || get(t, "id")) out.unknown = true;
      else out.empty++;
    }
  };
  walk(tag, 0);
  out.text = out.text.replace(/\s+/g, " ").trim();
  return out;
}

/** The results an expression can have: strings, tags, or null for anything else. */
function choices(kid, src) {
  const raw = src.clean.slice(kid.start, kid.end);
  if (!raw.trim()) return [];
  const tags = kid.tags;
  let s = "";
  let at = kid.start;
  for (const t of tags) {
    s += src.clean.slice(at, t.start) + "\u0001";
    at = Math.max(at, Math.min(t.end, kid.end));
  }
  s += src.clean.slice(at, kid.end);
  if (s.length > 2000) return [null];
  // Split at ? : && || ?? outside strings; what stands before ? and && is a condition.
  const out = [];
  let n = 0;
  for (const m of `${s} `.matchAll(/((?:"[^"\n]*"|'[^'\n]*'|`[^`$]*`|\?\.|[^?:&|"'`]|[&|](?![&|]))*)(\?\??|:|&&|\|\||$)/g)) {
    if (!m[0]) continue;
    const part = m[1].trim().replace(/^[(\s]+|[)\s]+$/g, "");
    if (m[2] === "?" || m[2] === "&&") continue;
    if (part === "\u0001") out.push(tags[n++]);
    else if (/^(null|undefined|false|)$/.test(part)) continue;
    else if (/^(["'`])[^"'`]*\1$/.test(part)) out.push(part.slice(1, -1));
    else return [null];
  }
  return out;
}

const report = (src, places) => src.findings(places.map((p) => (typeof p === "number" ? p : p.start)));

// ---------------------------------------------------------------- names and labels

export function imageWithoutAlt(src) {
  const nextImage = mentions(src, "next/") && /from\s*["']next\/(?:legacy\/)?image["']/.test(src.clean);
  return report(
    src,
    src.tags.filter((t) => {
      if (t.name.toLowerCase() !== "img" && !(nextImage && t.name === "Image")) return false;
      if (t.name === "Img") return false;
      if (t.attrs.some((a) => /^(alt|aria-label|aria-labelledby|title)$/.test(a.key) && a.value !== null) || spreads(t)) return false;
      const role = get(t, "role");
      return !(role && role.kind === "dynamic") && !/^(none|presentation)$/.test(role?.value ?? "") && !isTrue(get(t, "aria-hidden"));
    }),
  );
}

const isTrue = (a) => Boolean(a) && (a.kind !== "static" || a.value === true || a.value === "true");

const BUTTON = /(?:^|\.)(?:button|[\w$]*Button|[\w-]+-(?:btn|button))$|^Btn$/;
// DialogClose, Dialog.Close and DialogPrimitive.Close
const RADIX_BUTTON = /(?:^|\.)\w*(?:Dialog|Sheet|Drawer|Popover|(?<!Context)Menu|Collapsible|Toast)\w*\.?\w*(?:Trigger|Close)$/;

// The same few tag names come back in every file.
const buttonNames = new Map();
function namesButton(name) {
  let is = buttonNames.get(name);
  if (is === undefined) {
    is = BUTTON.test(name);
    if (buttonNames.size < 5000) buttonNames.set(name, is);
  }
  return is;
}

function isButton(tag, src) {
  if (namesButton(elementOf(tag, src)) || namesButton(tag.name)) return !/(?:Radio|Tab)\w*Button$/.test(tag.name);
  if (RADIX_BUTTON.test(tag.name)) return !get(tag, "aschild");
  return isNative(tag) && word(tag, "role") === "button";
}

export function iconButtonWithoutName(src) {
  return report(
    src,
    src.tags.filter((t) => {
      if (!isButton(t, src) || hasAny(t, LABELS) || spreads(t) || isTrue(get(t, "aria-hidden"))) return false;
      // Base UI and Ariakit draw the element in `render`, which can have the name.
      if (get(t, "render")) return false;
      // MUI gives the title of its Tooltip to the button inside.
      if (inside(t, (p) => /Tooltip$/.test(p.name) && Boolean(get(p, "title")), 3)) return false;
      const icon = get(t, "icon");
      if (icon && !t.kids.length) return /IconButton$/.test(t.name) && !get(t, "children");
      const c = contentOf(t, src);
      if (c.unknown) return false;
      return c.text ? GLYPHS.test(c.text) : c.icons > 0 || c.empty > 1;
    }),
  );
}

const CONTROL = /^(input|textarea|Input|Textarea|TextArea)$/;
const LABEL = /(?:^|\.)(?:\w*Label|label|mat-label|legend)$/;
const NOT_TEXT = /^(hidden|submit|button|checkbox|radio|search|file|range|image|reset|color)$/;

export function placeholderAsLabel(src) {
  const targets = new Set();
  const ids = new Set();
  for (const t of src.tags) {
    for (const a of t.attrs) {
      if (a.key === "for" && a.value !== null) targets.add(a.kind === "static" ? a.value : `{${a.expr}}`);
      if (a.key === "id" && a.kind === "static") ids.add(a.value);
    }
  }
  const out = [];
  for (const doc of src.docs) {
    doc.tags.forEach((t, index) => {
      if (!CONTROL.test(elementOf(t, src))) return;
      const placeholder = get(t, "placeholder");
      if (!placeholder || (placeholder.kind === "static" && !String(placeholder.value).trim())) return;
      if (hasAny(t, LABELS) || spreads(t) || NOT_TEXT.test(word(t, "type") ?? "")) return;
      const id = get(t, "id");
      if (id && targets.has(id.kind === "static" ? id.value : `{${id.expr}}`)) return;
      if (id?.kind === "dynamic") return; // the label can be in another component
      if (inside(t, (p) => LABEL.test(p.name) || Boolean(get(p, "label")))) return;
      if (!labelBefore(doc, index, ids, src)) out.push(t);
    });
  }
  return report(src, out);
}

/** A label that stands before the field in the same group and belongs to no other field. */
function labelBefore({ tags, syntax }, index, ids, src) {
  const field = tags[index];
  let group = field.parent;
  if (!group && syntax === "jsx") return false;
  for (let up = 0; up < 2 && group?.parent; up++) group = group.parent;
  for (let n = index - 1; n >= 0 && n > index - 40; n--) {
    const t = tags[n];
    if (group && t.start < group.start) return false;
    if (/^(input|textarea|select|Input|Textarea|Select)$/.test(elementOf(t, src))) return false;
    if (!LABEL.test(t.name)) continue;
    const target = known(t, "for");
    if (typeof target === "string" && ids.has(target)) return false;
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- structure and behavior

const PASSIVE = /^(div|span|li|td|th|tr|p|img|svg|em|strong|b|small|h[1-6]|article|figure|figcaption|dt|dd)$/;
const BACKDROP = /overlay|backdrop|scrim|modal-bg|[-_]mask\b|(?:^|[\s"'`])fixed(?=[\s"'`])[^"'`]*(?:^|[\s"'`])inset-0(?=$|[\s"'`])/i;
// Handlers that only stop the event or move the focus are not controls.
const HELPER_CALL = /^\s*(?:\(?\s*[\w$]*(?:\s*:\s*[\w.<>]+)?\s*\)?\s*=>)?\s*\{?\s*(?:(?:return\s+)?[\w$.?!()]*\b(?:stopPropagation|preventDefault|stopImmediatePropagation|focus)\s*\([^()]*\)\s*;?\s*)+\}?\s*$/;

export function clickOnPassiveElement(src) {
  return report(
    src,
    src.tags.filter((t) => {
      if (!PASSIVE.test(t.name)) return false;
      const click = event(t, "click");
      if (!click || click.modifiers.includes("self") || click.value === null) return false;
      if (get(t, "role") || spreads(t) || isTrue(get(t, "aria-hidden"))) return false;
      const handler = click.expr?.slice(0, 2000) ?? "";
      if (click.value === true || HELPER_CALL.test(handler) || /ContainerClick\b/.test(handler)) return false;
      // An Angular directive such as ngListbox can set the role, and the keys are handled.
      if (t.attrs.some((a) => a.event && a.key.startsWith("key")) && t.attrs.some((a) => /^(?:ng|cdk)[a-z]{3}/.test(a.key) && !/^ng(?:class|style|if|for)/.test(a.key))) return false;
      return !BACKDROP.test(classText(t)) && !/target\s*===?\s*(?:\w+\.)?currentTarget/.test(handler);
    }),
  );
}

export function positiveTabindex(src) {
  const out = [];
  for (const t of src.tags) for (const a of t.attrs) if (a.key === "tabindex" && a.kind === "static" && Number(a.value) > 0) out.push(a);
  return report(src, out);
}

export function pageWithoutLanguage(src) {
  return report(src, src.tags.filter((t) => t.name.toLowerCase() === "html" && t.name !== "Html" && !get(t, "lang") && !spreads(t)));
}

export function autoplay(src) {
  return report(
    src,
    src.tags.filter((t) => {
      if (t.name !== "video" && t.name !== "audio") return false;
      const auto = get(t, "autoplay");
      if (!auto || auto.kind !== "static" || auto.value === "false" || spreads(t)) return false;
      const muted = get(t, "muted");
      return t.name === "audio" || !muted || (muted.kind === "static" && muted.value === "false");
    }),
  );
}

export function headingSkip(src) {
  const out = [];
  if (!src.tags.some((t) => t.name.length === 2 && /^h[3-6]$/i.test(t.name))) return out;
  for (const doc of src.docs) {
    // In a script file each returned tree is a page or a part of one; order only means something inside it.
    const roots = new Map();
    const last = new Map();
    for (const t of doc.tags) {
      const root = t.parent ? roots.get(t.parent) : t;
      roots.set(t, root);
      const m = /^h([1-6])$/i.exec(t.name);
      if (!m) continue;
      const key = doc.syntax === "jsx" ? root : doc;
      const level = Number(m[1]);
      const previous = last.get(key);
      if (previous && level > previous + 1) out.push(t);
      last.set(key, level);
    }
  }
  return report(src, out);
}

export function linkAsButton(src) {
  return report(
    src,
    src.tags.filter((t) => {
      if (t.name !== "a" && t.name !== "Link" && t.name !== "NextLink" && t.name !== "A") return false;
      const href = get(t, "href") ?? get(t, "to");
      if (href) return href.kind === "static" && (/^#!?$/.test(String(href.value).trim()) || /^\s*javascript:/i.test(String(href.value)));
      if (t.name !== "a" || spreads(t) || get(t, "routerlink") || get(t, "aschild") || get(t, "ui-sref")) return false;
      if (inside(t, (p) => /Link$/.test(p.name), 2)) return false;
      const click = event(t, "click");
      return Boolean(click) && click.value !== true;
    }),
  );
}

const VAGUE = /^(submit|ok|okay|click here|click|go|send|yes|no|continue|here)$/i;

export function vagueLabel(src) {
  const vague = (s) => VAGUE.test(s.replace(/[\s\u2192\u203a\u00bb>.!]+$/u, "").trim());
  return report(
    src,
    src.tags.filter((t) => {
      if (t.name === "input") return word(t, "type") === "submit" && typeof known(t, "value") === "string" && vague(known(t, "value"));
      if (!(t.name === "a" || /(?:^|\.)Link$/.test(t.name) || namesButton(t.name) || /DialogAction$/.test(t.name))) return false;
      if (hasAny(t, LABELS)) return false;
      const c = contentOf(t, src);
      if (c.unknown) return false;
      if (!c.options.length) return vague(c.text);
      const squash = (s) => s.replace(/\s+/g, "");
      return squash(c.text) === squash(c.options.join("")) && c.options.some(vague);
    }),
  );
}

const INVALID = /!\s*(?:[\w$]+\??\.)*(?:isValid|valid|formValid|isFormValid|formIsValid|canSubmit)\b|\b(?:[\w$]+\??\.)+\$?invalid\b|(?<![\w$.!])(?:isInvalid|hasErrors|invalid)\b|\b(?:isValid|isFormValid)\s*===?\s*false|Object\.(?:keys|values)\(\s*(?:\w+\.)*errors\s*\)\.length/;

export function disabledSubmit(src) {
  return report(
    src,
    src.tags
      .map((t) => {
        const a = get(t, "disabled");
        if (!a || a.kind !== "dynamic") return null;
        if (INVALID.test(a.expr)) return a;
        // disabled={!email || !password}: two or more fields of this file must be filled first.
        const empty = new Set();
        for (const m of a.expr.matchAll(/!\s*([\w$.]+?)(?:\.trim\(\))?(?=$|[\s|&)])|([\w$.]+?)(?:\.trim\(\))?(?:\.length)?\s*===?\s*(?:0|""|'')/g)) {
          const name = m[1] ?? m[2];
          if (src.fields.has(name)) empty.add(name);
        }
        return empty.size > 1 ? a : null;
      })
      .filter(Boolean),
  );
}

// ---------------------------------------------------------------- destructive actions

const CONFIRM_CALL = /\bconfirm\w*\s*\(|\$confirm|areYouSure|are you sure|Alert\.alert|\bswal\b|\bSwal\b/;
const CONFIRM_PART = /AlertDialog|Popconfirm|[cC]onfirm(?:ation)?(?:Dialog|Modal|Popover|Sheet)|(?:[dD]elete|[rR]emove)\w*(?:Dialog|Modal)|useConfirm|\b[uU]ndo\b|(?:cannot|can't|can\u2019t) be undone|\b(?:confirm|confirming|pending|isConfirming)(?:Delete|Remove|Removal|Deletion)\b|[dD]eleteTarget|(?:item|to|pending)ToDelete|[tT]oDelete\b/;
// What stands in a handler that asks first.
const ASKS = [
  /confirm|dialog|modal|swal|popup/i,
  /(?<![A-Za-z])(?:undo|sure(?![a-z])|sheet(?![a-z]))|Undo|UNDO|Sure(?![a-z])|Sheet(?![a-z])/, // ensureSession and deleteTimesheet ask nothing
  /\bAlert\.(?:alert|prompt)\b[^]{0,800}?\bonPress\b/, // React Native: an alert with buttons
  /(?<![\w$])(?:ask|prompt)\w*\s*\(|\bif\s*\(\s*!\s*(?:ok|yes|answer|proceed|agreed|accepted)\s*\)/,
];
// Opens something, or leaves the work to the parent: only a question when the handler deletes nothing itself.
const PASSES_ON = /(?<![\w$]|(?:[tT]oast|[bB]ar|[nN]otification|message)\.)(?:open|present|show(?!\w*(?:Toast|Success|Error|Snack|Notification|Message)))\w*\s*\(|(?<![\w$.])(?:(?:this\.)?props\.)?on\w*(?:Open|Delete|Remove|Destroy|Clear|Discard|Reset)\w*\s*\(|\bemit\s*\(/;
// setOpen(x), open.value = x, open.set(x) and open = x
const SETS_STATE = /\bset([A-Z]\w*)\s*\(|(?<!\b(?:const|let|var)\s+)(?<![\w$])([\w$]+)(?:\.value)?\s*(?:\.set\s*\(|=(?![=>]))/g;
const STATE_SETTER = /\bset(?!Timeout|Interval|Immediate)[A-Z]\w*\s*\(/g;
const NO_VALUE = /^\s*(?:null|undefined|false|""|\[\s*\]|new Set\(\s*\)|\))/;
const DIALOG = /Dialog|Modal|Drawer|Popover|Sheet|Popconfirm/;
// The text in front of the button that says yes, in a panel without a dialog element.
const QUESTION = /\bare you sure\b|(?<![-\w])(?:delete|remove)\b[^<>{}.?;"'`]{0,60}\?(?![.?])/i;
const LEAD = /^(?:handle|on|do|perform|execute|bulk|batch|force|submit|run|try)$/;
const VERBS = /^(?:delete|destroy|erase|wipe|purge|remove)$/;
const HARMLESS = /^(?:filter|filters|tag|tags|chip|toast|notification|highlight|quote|embed|media|gif|emoji|value|selection|selected|cart|basket|wishlist|favorite|favourite|bookmark|row|column|field|fields|file|files|attachment|image|photo|avatar|preview|class|listener|query|search|sort|alert|banner|error|errors|option|step|item\s?from|token|query|param|focus|hover|input|line|breakpoint|badge|option|overlay)$/;
const RESET_ALL = /^(?:clearAll|resetAll|clearEverything|clearData|clearDatabase|clearHistory|clearAllData|resetData|resetDatabase|resetEverything|resetProgress|resetAccount|resetWorkspace)$/;

const wordsOf = (name) => name.replace(/([a-z\d])([A-Z])/g, "$1 $2").split(/[\s_$]+/).filter(Boolean).map((w) => w.toLowerCase());

/** Does this name say that something is deleted right away? */
function isDestructiveName(name, src) {
  if (RESET_ALL.test(name)) return true;
  const words = wordsOf(name);
  if (LEAD.test(words[0]) && words.length > 1) words.shift();
  if (!VERBS.test(words[0])) return false;
  const rest = words.slice(1).filter((w) => !/^(?:by|id|mutation|action|request|handler|fn|async|click|press|all)$/.test(w));
  if (rest.some((w) => /^(?:dialog|modal|confirm|confirmation|open|visible|target|state|label|text|icon|error|button)$/.test(w))) return false;
  if (words[0] === "remove") {
    if (rest.some((w) => HARMLESS.test(w))) return false;
    if (/useFieldArray/.test(src.code)) return false;
    if ((!rest.length || rest[0] === "item" || rest[0] === "from") && /cart|basket|wishlist|playlist|compare/i.test(src.code)) return false;
  }
  return true;
}

export function destructiveAction(src) {
  const out = [];
  for (const t of src.tags) {
    const a = event(t, "click", "press", "tap") ?? (/(?:Menu|Command)Item$/.test(t.name) ? event(t, "select") : undefined);
    if (!a || !a.expr || a.expr.length > 3000) continue;
    const found = destructive(a.expr, src);
    if (!found) continue;
    // Inside a dialog the question has been asked.
    if (inside(t, (p) => DIALOG.test(p.name) && !/(?:Trigger|MenuItem)$/.test(p.name)) || inside(t, (p) => /^(?:alert)?dialog$/.test(word(p, "role") ?? ""))) continue;
    if (inside(t, (p) => QUESTION.test(src.clean.slice(Math.max(p.openEnd, t.start - 600), t.start)), 3)) continue;
    out.push({ start: a.start, read: found === "read" });
  }
  if (!out.length || CONFIRM_PART.test(src.clean)) return [];
  // confirm() in another function says nothing about a handler that was read here.
  return report(src, CONFIRM_CALL.test(src.clean) ? out.filter((o) => o.read) : out);
}

const MAY_DESTROY = /delet|destroy|eras|wip|purg|remov|clear|reset/i;

/** "read" when the code that deletes was read, "named" when only the name says it, or false. */
function destructive(expr, src) {
  if (!MAY_DESTROY.test(expr)) return false;
  const calls = deletesIn(expr, src);
  if (!calls.length || asks(withoutNames(expr.replace(/\bconfirm(?:ed)?\b\s*[:,)]/g, ""), calls), true)) return false;
  const found = calls.find((c) => !c.asks);
  return found ? (found.read ? "read" : "named") : false;
}

const blankStrings = (text) => text.replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g, (s) => `"${" ".repeat(s.length - 2)}"`);
const withoutNames = (text, calls) => calls.reduce((t, c) => (c.verb ? t.replaceAll(c.verb, "") : t), text);

/**
 * What a handler deletes: [{ verb, read, asks }]. `read` is true when more than a name says
 * so, `asks` when the function behind the name asks first. `own` is the name of the handler.
 */
function deletesIn(text, src, own = "", depth = 0) {
  const code = blankStrings(text);
  const out = [];
  // What a setter takes is no delete: setNext(() => deleteNote(id)) keeps it for later.
  const kept = [...code.matchAll(STATE_SETTER)].map((m) => [m.index, bracketEnd(code, m.index + m[0].length - 1)]);
  const isKept = (i) => kept.some(([from, to]) => i > from && i < to);
  for (const m of text.matchAll(/\bmethod\s*:\s*["'`]DELETE["'`]/gi)) if (!isKept(m.index)) out.push({ verb: "", read: true, asks: false });
  // supabase.from("notes").delete().eq("id", id)
  for (const m of code.matchAll(/(?:\)\s*!?\s*\??\.\s*(?:delete|destroy)|\]\s*!?\s*\??\.\s*\$?delete)\s*\(/g)) {
    if (!isKept(m.index) && !/\bnew\s+(?:Set|Map|URLSearchParams|FormData|Headers)\b[^;]*$/.test(code.slice(Math.max(0, m.index - 200), m.index))) out.push({ verb: "", read: true, asks: false });
  }
  const collections = new Set([...code.matchAll(/([\w$]+)\s*=\s*new\s+(?:Set|Map|URLSearchParams|FormData|Headers)\b/g)].map((m) => m[1]));
  const whole = /^\s*[\w$.?]+\s*$/.test(code);
  for (const m of code.matchAll(/(?<![\w$.])[A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)*/g)) {
    const called = whole || /^\s*(?:<[^()]*>)?\(/.test(code.slice(m.index + m[0].length));
    if (!called) continue;
    const path = m[0].replace(/^this\./, "").split(/\??\./);
    if (/^(?:props|emit|\$emit)$/.test(path[0])) continue;
    const verb = path.length > 1 && /^(?:mutate|mutateAsync|run|execute|trigger|submit|call)$/.test(path.at(-1)) ? path.at(-2) : path.at(-1);
    if (!once(src, `destroys ${verb}`, () => isDestructiveName(verb, src))) continue;
    if ((path.length === 1 && verb === own) || collections.has(path[0]) || isKept(m.index)) continue;
    // remove(index) takes a row out of a form that has not been sent yet.
    if (/^remove/.test(verb) && /^\(\s*(?:i|idx|index|\w+Index)\s*\)/.test(code.slice(m.index + m[0].length))) continue;
    if (path.length > 1 && /^(?:classList|localStorage|sessionStorage|searchParams|params|url|map|set|cache|formData|headers|params?)$/i.test(path.at(-2))) continue;
    const read = path.length === 1 && Boolean(src.bodyOf(verb));
    // onDelete comes from the parent, which may ask first.
    if (path.length === 1 && /^on[A-Z]/.test(verb) && !read) continue;
    out.push({ verb, read, asks: read && depth < 5 && Boolean(once(src, `${verb} asks`, () => asksFirst(verb, src, depth))) });
  }
  return out;
}

/** Does this function of the file ask before it deletes? */
function asksFirst(name, src, depth) {
  const body = src.bodyOf(name);
  const text = body.slice(body.search(/[=({]/) + 1);
  const calls = deletesIn(text, src, name, depth + 1);
  const deletes = calls.some((c) => !c.asks);
  return (calls.length > 0 && !deletes) || asks(withoutNames(text, [...calls, { verb: name }]), deletes);
}

/**
 * Is there a question in this code? `deletes` says that it also deletes. Then
 * setDeleting(true) is a busy flag; without a delete, setDeletingId(id) names what a
 * dialog asks about. A handler that only takes the name back is the one in that dialog.
 */
function asks(text, deletes) {
  if (ASKS.some((question) => question.test(text))) return true;
  const code = blankStrings(text);
  if (!deletes && PASSES_ON.test(code)) return true;
  const flags = new Map(); // name: does it ever get a value?
  for (const m of code.matchAll(SETS_STATE)) {
    const name = m[1] ?? m[2];
    if (/open|show|visible/i.test(name)) return true;
    if (/target|pending|delet|remov/i.test(name)) flags.set(name, flags.get(name) || !NO_VALUE.test(code.slice(m.index + m[0].length, m.index + m[0].length + 40)));
  }
  return flags.size > 0 && (!deletes || [...flags.values()].includes(false));
}

// ---------------------------------------------------------------- scripts

export function blockingDialog(src) {
  if (!mentions(src, "alert", "confirm", "prompt")) return [];
  const { code } = src;
  const out = [];
  for (const m of code.matchAll(/(?<![\w$.])(?:(window|globalThis|self)\s*\.\s*)?(alert|confirm|prompt)\s*\(/g)) {
    const open = m.index + m[0].length - 1;
    if (/[#@](?:snippet|render)\s+$/.test(code.slice(Math.max(0, m.index - 12), m.index))) continue; // a Svelte snippet
    if (!m[1]) {
      if (/\bfunction\s*\*?\s*$/.test(code.slice(Math.max(0, m.index - 20), m.index))) continue;
      if (once(src, `declares ${m[2]}`, () => declares(src, m[2]))) continue;
      // A method or a type signature with this name.
      const before = code.slice(Math.max(0, m.index - 40), m.index).trimEnd().at(-1) ?? "";
      const after = code.slice(bracketEnd(code, open)).slice(0, 40).trimStart();
      if (after.startsWith("{") || (after.startsWith(":") && before !== "?" && before !== "&" && before !== "|")) continue;
    }
    out.push(m.index);
  }
  return report(src, out);
}

function declares(src, name) {
  return (
    new RegExp(`\\b(?:const|let|var|function|import)\\s+(?:[\\w$*\\s,]{0,200}?|[^;=()]{0,400}[{,\\s])${name}\\b(?!\\s*\\()`).test(src.code) ||
    new RegExp(`\\bfunction\\s+${name}\\b|[{,]\\s*${name}\\s*[,}][^;\\n]{0,200}[)=]`).test(src.code)
  );
}

// error.message, (err as Error).message, e?.toString(), String(error), JSON.stringify(err)
const RAW_END = /\??\.(?:message|stack)\b|\??\.toString\(\)|\b(?:String|JSON\.stringify)\(/g;
const ERROR_VALUE = /(?:^|[^\w$.])((?:[\w$]+!?\??\.)*(?:e|err|error|ex|exception)(?:\.value)?!?|\(\s*(?:[\w$]+\??\.)*(?:e|err|error|ex|exception)\s+as\s+[^()]{1,60}\))$/;
const ERROR_ARGUMENT = /^\s*(?:[\w$]+\??\.)*(?:e|err|error|ex|exception)\s*[,)]/;
const SHOWS = /(?:^|[^\w$.])(?:(?:[\w$]+\.)*\$?(?:[tT]oast(?:Android)?|notify|message|notification|_?[sS]nack(?:[bB]ar)?|Alert)(?:\.\w+)?|(?:window\.)?alert|set\w*(?:Error|Message|Err|Failed|Failure)\w*|enqueueSnackbar|show(?:Toast|Error|Snackbar|Notification|Message)|openSnackbar|addToast|createToast)$/;
// t("failed", { reason: e.message }), _(msg`Failed: ${e.message}`) and t`Failed: ${e.message}` put the error into a text.
const TRANSLATES = /(?:^|[^\w$.])(?:[\w$]+\.)*(?:_|__|\$?tc?|l|gettext|translate|formatMessage)$/;
const TAGGED = /(?:^|[^\w$])(?:t|msg|l|plural)$/;
// setState({ message: e.message }) and setForm((f) => ({ ...f, error: e.message }))
const SETS_OBJECT = /(?:^|[^\w$.])(?:this\.)?set(?!Timeout|Interval)[A-Z]\w*$/;
const ERROR_KEY = /^(?:message|msg|err|\w*[eE]rror\w*)$/;
const ERROR_TARGET = /(?:^|[^\w$.])(?:this\.)?(?:[\w$]*(?:[eE]rror|[fF]ailed|[fF]ailure|[mM]essage)[\w$]*(?:\.value)?|[\w$.()[\]]+\.(?:textContent|innerText|innerHTML))$/;
const MESSAGE_ATTRIBUTE = /^(?:message|description|error|errormessage|title|text|content|helpertext|label|children|body|details|subtitle|caption|reason)$/;

export function rawError(src) {
  if (!mentions(src, ".message", ".stack", "String(", "tringify(")) return [];
  const { code } = src;
  const found = [];
  let validation;
  for (const m of code.matchAll(RAW_END)) {
    let start = m.index;
    if (m[0].endsWith("(")) {
      if (!ERROR_ARGUMENT.test(code.slice(start + m[0].length, start + m[0].length + 80))) continue;
    } else {
      const value = ERROR_VALUE.exec(code.slice(Math.max(0, start - 100), start))?.[1];
      if (!value || /errors|fieldState|formState|validat|issue/i.test(value)) continue;
      // In react-hook-form `error` of a field holds a validation message.
      validation ??= /fieldState\s*:\s*\{[^}]*\berror\b|\{[^}]*\berror\b[^}]*\}\s*=\s*(?:\w+\.)?(?:fieldState|getFieldState|useFormField|useController)/.test(code);
      if (validation && value === "error") continue;
      start -= value.length;
    }
    if (reachesUser(src, start)) found.push(start);
  }
  return report(src, found);
}

const LOOK_BACK = 700;
/** Follow a value outwards to the text, attribute, call or variable that takes it. */
function reachesUser(src, at) {
  const { code } = src;
  const { floor, shown } = holderOf(src, at);
  const stop = Math.max(floor, at - LOOK_BACK);
  let depth = 0;
  let key = null; // the first name in front of the value: { message: e.message }
  let inText = false; // the value fills a gap in a text
  for (let i = at - 1; i >= stop; i--) {
    const c = code[i];
    if (c === ")" || c === "]" || c === "}") depth++;
    else if (c === "(" || c === "[" || c === "{") {
      if (depth > 0) {
        depth--;
        continue;
      }
      const before = code.slice(Math.max(0, i - 80), i).trimEnd();
      if (c === "(" && before.endsWith("=>")) continue; // (s) => ({ ...s, error: e.message })
      if (c === "[" && /[\w$)\]]$/.test(before)) return false; // a look-up: MESSAGES[error.message]
      if (c === "(" && /[\w$)>]$/.test(before) && !/\b(?:return|if|await|typeof|in|of|case)$/.test(before)) {
        const name = before.replace(/<[^<>()]*>$/, "");
        if (TRANSLATES.test(name)) {
          if (key === null && !inText) return false; // t(e.message) looks up a text
          continue;
        }
        if (key !== null && ERROR_KEY.test(key) && SETS_OBJECT.test(name)) return src.tags.length > 0;
        return SHOWS.test(name) && !/\bfunction\s+\w+$/.test(name) && !/console\.\w+$/.test(name);
      }
      if (c === "{" && /(?:\)|=>|\b(?:else|try|finally|do))$/.test(before)) return false; // the body of a function
    } else if (depth === 0 && c === "`") inText ||= TAGGED.test(code.slice(Math.max(0, i - 20), i));
    else if (depth === 0 && c === ":") key ??= /[{,]\s*([\w$]+)\s*$/.exec(code.slice(Math.max(0, i - 60), i))?.[1] ?? null;
    else if (depth === 0 && c === ";") return false;
    else if (depth === 0 && c === "=" && code[i + 1] !== "=" && code[i + 1] !== ">" && !/[=!<>]/.test(code[i - 1])) {
      const left = code.slice(Math.max(0, i - 80), i).trimEnd();
      const own = /\b(?:const|let|var)\s+([\w$]+)$/.exec(left)?.[1];
      if (own) return isShownNext(src, own, at);
      // Without tags in the file, a plain variable says nothing about the screen.
      if (!src.tags.length && !/(?:\.value|\.textContent|\.innerText|\.innerHTML)$/.test(left)) return false;
      return ERROR_TARGET.test(left);
    }
  }
  return stop === floor && shown;
}

/** const message = err.message; toast(message) */
function isShownNext(src, name, from) {
  for (const m of src.code.slice(from, from + 400).matchAll(/([\w$.]+)\s*\(\s*([\w$]+)\s*[,)]/g)) {
    if (m[2] === name && SHOWS.test(m[1])) return true;
  }
  return false;
}

/** The number of entries of a list in the order of the source that start before a position. */
function startedBefore(list, at) {
  let low = 0;
  let high = list.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (list[mid].start < at) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** The tags with a position between their name and their ">", the inner one first. */
function* openTagsAt(src, at) {
  for (const doc of src.docs) {
    const last = doc.tags[startedBefore(doc.tags, at) - 1];
    if (last && at < last.openEnd) yield last;
    if (last) for (const t of ancestors(last)) if (at < t.openEnd) yield t;
  }
}
const isInTag = (src, at) => !openTagsAt(src, at).next().done;

/** The expression between tags or the attribute around a position, and whether its value is shown. */
function holderOf(src, at) {
  let floor = 0;
  let shown = false;
  for (const doc of src.docs) {
    // An expression that starts further back than reachesUser() looks makes no difference.
    for (let n = startedBefore(doc.exprs, at + 1) - 1; n >= 0 && doc.exprs[n].start >= at - LOOK_BACK; n--) {
      if (at >= doc.exprs[n].end) continue;
      if (doc.exprs[n].start >= floor) [floor, shown] = [doc.exprs[n].start, true];
      break;
    }
  }
  for (const t of openTagsAt(src, at)) {
    for (const a of t.attrs) {
      if (a.kind !== "dynamic" || at < a.exprStart || at >= a.end || a.exprStart < floor) continue;
      floor = a.exprStart;
      shown = !a.event && MESSAGE_ATTRIBUTE.test(a.key);
    }
  }
  return { floor, shown };
}

export function zoomDisabled(src) {
  if (!mentions(src, "calable", "aximum")) return [];
  const out = [];
  for (const m of src.clean.matchAll(/user-scalable\s*=\s*(?:no\b|0\b|false\b)|maximum-scale\s*=\s*(\d+(?:\.\d+)?)/gi)) if (m[1] === undefined || Number(m[1]) < 2) out.push(m.index);
  if (/viewport/i.test(src.clean)) {
    for (const m of src.clean.matchAll(/\buserScalable\s*:\s*(?:false|0|["']no["'])|\bmaximumScale\s*:\s*(\d+(?:\.\d+)?)/g)) if (m[1] === undefined || Number(m[1]) < 2) out.push(m.index);
  }
  return report(src, out.sort((a, b) => a - b));
}

// ---------------------------------------------------------------- styles

/** The text without comments and without the parts that are read as CSS. */
function withoutCss(src) {
  if (!src.styleRanges.length) return src.clean;
  let out = "";
  let at = 0;
  for (const r of [...src.styleRanges].sort((a, b) => a.start - b.start)) {
    if (r.start < at) continue;
    out += src.clean.slice(at, r.start) + src.text.slice(r.start, r.end).replace(/[^\n]/g, " ");
    at = r.end;
  }
  return out + src.clean.slice(at);
}

/** Pixels of a CSS length at the browser's default size, or undefined. */
function pixels(value) {
  const m = /^(\d*\.?\d+)(px|rem|pt)$/i.exec(value);
  if (!m) return undefined;
  const n = Number(m[1]);
  return m[2].toLowerCase() === "px" ? n : m[2].toLowerCase() === "rem" ? n * 16 : (n * 4) / 3;
}
const isTiny = (px) => px !== undefined && px > 0 && px < 12;

export function tinyText(src) {
  const out = [];
  for (const rule of src.css) {
    if (rule.print) continue;
    for (const d of rule.declarations) {
      if (d.name === "font-size" && isTiny(pixels(d.value))) out.push(d.start);
      else if (d.name === "font" && isTiny(pixels(/(?:^|\s)(\d*\.?\d+(?:px|rem|pt))(?=\/|\s)/i.exec(d.value)?.[1] ?? ""))) out.push(d.start);
      else if (d.name === "@apply" && TINY_CLASS.test(d.value)) out.push(d.start);
    }
  }
  if (src.main && mentions(src, "font-size", "text-[", "fontSize", "fontsize", "font-Size")) {
    const text = withoutCss(src);
    const script = src.ext === ".ts" || src.ext === ".js";
    for (const m of text.matchAll(/(?<![\w-])(?:font-size\s*:\s*(\d*\.?\d+(?:px|rem|pt))|text-\[(\d*\.?\d+(?:px|rem))\])/gi)) {
      if (!isTiny(pixels(m[1] ?? m[2])) || text.slice(Math.max(0, m.index - 6), m.index) === "print:") continue;
      if (!script || isInTag(src, m.index)) out.push(m.index);
    }
    if (!script) {
      for (const m of text.matchAll(/\bfontSize\s*:\s*(?:(\d+(?:\.\d+)?)\b(?!\s*[*/%])|["'](\d*\.?\d+(?:px|rem|pt))["'])/g)) {
        if (isTiny(m[1] !== undefined ? Number(m[1]) : pixels(m[2]))) out.push(m.index);
      }
    }
  } else if (src.ext === ".sass") {
    for (const m of src.text.matchAll(/^\s*font-size\s*:\s*(\d*\.?\d+(?:px|rem|pt))/gim)) if (isTiny(pixels(m[1]))) out.push(m.index + m[0].search(/\S/));
  }
  return report(src, out.sort((a, b) => a - b));
}
const TINY_CLASS = /(?<![\w-])text-\[(?:\d|1[01])(?:\.\d+)?px\]/;

const FOCUS = /:focus(?:-visible|-within)?\b/;
// A style that can show the focus when it stands in a :focus rule.
const INDICATOR = /^(?:outline(?:-(?:width|style|color))?|box-shadow|border(?:-[\w-]+)?|background(?:-color|-image)?|text-decoration(?:-[\w-]+)?|color|fill|stroke|filter|transform|scale|opacity|--[\w-]+|@include)$/;
const NOTHING = /^(?:none|0|0px|0 none|none 0|transparent|unset|initial|0 solid transparent)$/i;
const removesOutline = (d) => (d.name === "outline" && /^(?:none|0|0px|0 none|none 0|0 solid transparent)$/i.test(d.value)) || (d.name === "outline-style" && /^none$/i.test(d.value)) || (d.name === "outline-width" && /^0(?:px)?$/.test(d.value));
const showsFocus = (d) => (INDICATOR.test(d.name) && !NOTHING.test(d.value) && !/^border-radius|^transition/.test(d.name)) || (d.name === "@apply" && FOCUS_STYLE.test(` ${d.value.replace(/(^|\s)(?=[a-z])/g, "$1focus:")} `));
// Focused by a script, not by the user.
const SCRIPT_FOCUS = /\[tabindex=["']?-1["']?\]/;
const REGION = /^(?:main|h[1-6]|body|html|section|article|#main|#content|#root|#app|[.#][\w-]*(?:content|panel|dialog|modal|popover|popup|overlay|viewport|container|wrapper|body))$/i;

const covers = (names, by) => by.every((n) => names.includes(n));
const FIELD = /input|textarea|field|control|editor|search/i;
const FIELD_WRAPPER = /input|textarea|field|control|label/i;
const SOME_WRAPPER = /editor|search|form/i;
/** The words of class names, without the ones that say nothing about the subject. */
const stems = (names) => names.flatMap((n) => wordsOf(n.replace(/[^\w$]+/g, " "))).filter((w) => w.length > 2 && !/^(?:box|wrap|wrapper|container|group|item|row|inner|outer|main|root|base)$/.test(w));

/**
 * The rules that show the focus, from all of a style sheet. `find` gives the ones whose
 * names all stand in a selector, so not every rule is compared with every selector.
 * `wraps` and `stems` tell which elements change while something inside them has the
 * focus: the wrapper of a field can stand in another selector than the field.
 */
function focusRulesOf(css) {
  const rules = new Map(); // one for each selector
  css.forEach((rule, order) => {
    const shown = rule.declarations.filter(showsFocus);
    if (!shown.length) return;
    const onlyOutline = shown.every((d) => d.name.startsWith("outline"));
    const important = shown.some((d) => d.important);
    const drawsRing = shown.some((d) => /^(?:outline|box-shadow|border)/.test(d.name));
    for (const s of rule.selectors) {
      if (!FOCUS.test(s) || /:not\([^)]*:focus/.test(s)) continue;
      const known = rules.get(s);
      if (!known) {
        const parts = selectorParts(s);
        rules.set(s, { parts, weight: specificity(parts), order, onlyOutline, important, drawsRing });
        continue;
      }
      // The same selector again: the later outline wins, unless only the first one is important.
      if (onlyOutline && (important || !known.important)) Object.assign(known, { order, important });
      known.onlyOutline &&= onlyOutline;
      known.drawsRing ||= drawsRing;
    }
  });

  const out = { wraps: { any: false, some: false }, stems: new Set() };
  const kept = [];
  const count = new Map();
  for (const f of rules.values()) {
    const target = f.parts.at(-1);
    f.within = f.parts.find((p) => p.states.some((s) => /^:(?:focus-within|has\([^]*:focus)/.test(s)));
    if (f.within === target) {
      out.wraps.any ||= target.names.some((n) => FIELD_WRAPPER.test(n));
      out.wraps.some ||= target.names.some((n) => SOME_WRAPPER.test(n));
      for (const w of stems(target.names)) out.stems.add(w);
    } else if (f.within && !(f.drawsRing && f.within.names.length)) {
      continue; // .dropdown:focus-within .menu opens a menu; a ring on a part, such as the active tab, shows the focus
    }
    f.names = f.within ? f.within.names : f.parts.flatMap((p) => p.names);
    for (const n of f.names) count.set(n, (count.get(n) ?? 0) + 1);
    kept.push(f);
  }
  // Each rule stands under its rarest name.
  const byName = new Map();
  for (const f of kept) {
    const key = f.names.length ? f.names.reduce((a, b) => (count.get(b) < count.get(a) ? b : a)) : "";
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(f);
  }
  out.find = (names) => ["", ...new Set(names)].flatMap((n) => byName.get(n) ?? []).filter((f) => covers(names, f.names));
  return out;
}

/** Does a rule give the elements of `selector` a visible focus style? */
function hasFocusStyle(selector, lost, order, focusRules) {
  const parts = selectorParts(selector);
  const last = parts.at(-1);
  if (!last) return true;
  const all = parts.flatMap((p) => p.names);
  // .field:focus-within can hold any field, .search:focus-within one that is called .search-input or just input.
  const { wraps } = focusRules;
  if (FIELD.test(selector) && (wraps.any || (wraps.some && !all.some((n) => /^[.#[]/.test(n))) || stems(all).some((w) => focusRules.stems.has(w)))) return true;
  const weight = specificity(parts);
  for (const f of focusRules.find(all)) {
    if (f.within) return true;
    if (!covers(last.names, f.parts.at(-1).names)) continue;
    // Another property shows in any case; an outline has to win over the rule that removes it.
    if (!f.onlyOutline) return true;
    const w = f.weight + (f.important ? 1e9 : 0);
    const l = weight + (lost.important ? 1e9 : 0);
    if (w > l || (w === l && f.order > order)) return true;
  }
  return false;
}

export function outlineRemoved(src) {
  if (!mentions(src, "outline")) return [];
  const out = [];
  const { css } = src;
  if (css.length) {
    const focusRules = focusRulesOf(css);
    css.forEach((rule, order) => {
      for (const d of rule.declarations) {
        if (d.name === "@apply") {
          if (OUTLINE_CLASS.test(` ${d.value} `) && !FOCUS_STYLE.test(` ${d.value} `) && !rule.selectors.every((s) => hasFocusStyle(s, d, order, focusRules))) out.push(d.start);
          continue;
        }
        if (!removesOutline(d)) continue;
        const lost = rule.selectors.some((s) => {
          if (/:not\([^)]*:focus-visible/.test(s) || SCRIPT_FOCUS.test(s) || /::-moz-focus-inner|:(?:hover|active|disabled)\b/.test(s)) return false;
          const last = selectorParts(s).at(-1);
          if (last && last.names.length === 1 && REGION.test(last.names[0])) return false;
          if (rule.element && !/^(?:a|button|input|textarea|select|summary|Link|\w*(?:Button|Input|Field|Link))$/.test(rule.element) && s === rule.selectors[0] && s.startsWith("%") && !/[\s:]/.test(s)) return false;
          if (FOCUS.test(s) && rule.declarations.some((x) => x !== d && showsFocus(x))) return false;
          return !hasFocusStyle(s, d, order, focusRules);
        });
        if (lost) out.push(d.start);
      }
    });
  }
  if (src.ext === ".sass") {
    const text = src.text.replace(/\/\/.*$/gm, (c) => " ".repeat(c.length));
    if (!/:focus(?:-visible|-within)?[^\n]*\n\s+(?:outline|box-shadow|border)(?!\s*:\s*(?:none|0))/.test(text)) for (const m of text.matchAll(/outline\s*:\s*(?:none|0)\b/g)) out.push(m.index);
  }
  if (src.main) {
    outlineInAttributes(src, out);
    outlineInStrings(src, out);
  }
  return report(src, [...new Set(out)].sort((a, b) => a - b));
}

const OUTLINE_CLASS = /(?:^|[\s"'`])(?:(?:[\w[\]&=()*>.-]+:)*(?:focus|focus-visible):)?!?outline-(?:none|hidden|0)!?(?=$|[\s"'`])/;
const FOCUS_STYLE = /(?:^|[\s"'`])(?:[^\s"'`]*:)?(?:focus|focus-visible|focus-within|focus-ring|(?:peer|group|has)-focus(?:-visible|-within)?(?:\/\w+)?|has-\[[^\]]*focus[^\]]*\]|in-focus|data-\[?(?:focus|focused|focus-visible|highlighted|selected|active|state=active)[^:\s]*|aria-selected|ui-active|ui-focus-visible):(?!outline-(?:none|hidden|0)(?:$|[\s"'`])|ring-0\b|shadow-none\b|border-(?:0|none)\b|z-|relative\b|not-sr-only)!?-?(?:ring|outline|border|shadow|bg|text|underline|decoration|scale|opacity|brightness|fill|stroke|inset-ring|from|to)\b/;
const FOCUS_RING = /(?:^|[\s"'`])focus-ring(?=$|[\s"'`])/;
// Parts of a widget that a script focuses, such as the panel of a dialog or a menu.
const CONTAINER = /(?:Content|Popup|Panel|Viewport|Overlay|Positioner|List|Listbox|Options|Items|Menu|Popover|Dialog|Tooltip)$/;

function canHaveFocus(tag, src) {
  const tabindex = get(tag, "tabindex");
  if (tabindex) return !(tabindex.kind === "static" && Number(tabindex.value) < 0);
  if (!isNative(tag) || tag.name.includes("-")) {
    const name = elementOf(tag, src);
    return !(/^[a-z]/.test(name) && !/^(?:a|button|input|textarea|select|summary)$/.test(name)) && !CONTAINER.test(name);
  }
  return /^(?:a|button|input|textarea|select|summary|iframe|video|audio)$/.test(tag.name) || Boolean(get(tag, "contenteditable")) || /^(?:button|link|textbox|switch|checkbox|tab|menuitem|option|slider|combobox|searchbox)$/.test(word(tag, "role") ?? "");
}

function outlineInAttributes(src, out) {
  for (const t of src.tags) {
    for (const a of t.attrs) {
      if (a.event || a.kind === "spread" || (a.value !== undefined && typeof a.value !== "string")) continue;
      const raw = src.clean.slice(a.start, a.end);
      if (!raw.includes("outline")) continue;
      const isStyle = a.key === "style" || a.key === "sx" || a.key === "css";
      const m = isStyle ? /outline(?:Style|Width|-style|-width)?["']?\s*:\s*["']?(?:none|0(?:px)?)\b/.exec(raw) : OUTLINE_CLASS.exec(raw);
      if (!m || !canHaveFocus(t, src)) continue;
      const around = isStyle ? raw + classText(t) : raw;
      if (FOCUS_STYLE.test(around) || FOCUS_RING.test(around) || /focus-within:/.test(raw)) continue;
      if (isStyle && /boxShadow|box-shadow|&:focus|:focus-visible|_focus/.test(raw.replace(m[0], ""))) continue;
      if (inside(t, (p) => /focus-within:|has-\[[^\]]*focus/.test(classText(p)), 6)) continue;
      const siblings = t.parent && /(?:^|[\s"'`])peer(?=$|[\s"'`/])/.test(raw) ? src.clean.slice(t.end, Math.min(t.parent.end, t.end + 3000)) : "";
      if (/peer-focus/.test(siblings)) continue;
      if (/(?:^|[\s"'`])group(?=$|[\s"'`/])/.test(raw) && /group-focus/.test(src.clean.slice(t.contentStart, Math.min(t.contentEnd, t.contentStart + 3000)))) continue;
      out.push(a.start + m.index + m[0].search(/\S*outline/));
    }
  }
}

/** The "(" of the call that a position stands in, within the same block, or -1. */
function openParen(code, at) {
  let depth = 0;
  for (let i = at - 1; i >= 0 && i > at - 8000; i--) {
    const c = code.charCodeAt(i);
    if (c === 41 || c === 93 || c === 125) depth++;
    else if (c === 40 || c === 91 || c === 123) {
      if (depth > 0) depth--;
      else if (c === 40) return i;
    }
  }
  return -1;
}

/** Class names in cva(), cn() and constants, and style objects outside of tags. */
function outlineInStrings(src, out) {
  const { main, text } = src;
  const styled = src.styleRanges;
  for (const s of main.strings) {
    if (s.inAttribute || s.end - s.start < 9) continue;
    const value = text.slice(s.start, s.end);
    if (!value.includes("outline")) continue;
    const m = OUTLINE_CLASS.exec(value);
    if (!m || styled.some((r) => s.start >= r.start && s.end <= r.end)) continue;
    const before = text.slice(Math.max(0, s.start - 80), s.start);
    if (/(?:content|panel|popover|dialog|menu|popup|overlay|viewport|container|list|card|wrapper)\w*["']?\s*[:=]\s*(?:\w*\(\s*)?["'`]$/i.test(before)) continue;
    const call = openParen(src.code, s.start);
    const around = call === -1 ? value : src.clean.slice(call, bracketEnd(src.code, call, 8000));
    if (FOCUS_STYLE.test(around) || FOCUS_STYLE.test(` ${value}`) || FOCUS_RING.test(around)) continue;
    out.push(s.start + m.index + m[0].search(/\S*outline/));
  }
  if (main.syntax !== "jsx") return;
  const focusStyle = () => /(?:focus(?:-visible)?|_focus(?:Visible)?)["']?\s*\]?\s*:\s*\{[^}]*(?:boxShadow|border|background|outline\w*\s*:\s*(?!["']?(?:none|0)))/i.test(src.clean);
  for (const m of src.clean.matchAll(/\boutline(?:Style|Width)?\s*:\s*(?:["'](?:none|0(?:px)?)["']|0\b)/g)) {
    if (isInTag(src, m.index)) continue;
    const before = src.clean.slice(Math.max(0, m.index - 2000), m.index);
    const object = before.slice(before.lastIndexOf("{") + 1) + src.clean.slice(m.index, m.index + 2000).split("}", 1)[0];
    if (/boxShadow|border|background|ring/i.test(object)) continue;
    if (once(src, "focus style in an object", focusStyle)) return;
    out.push(m.index);
  }
}

// ---------------------------------------------------------------- states

const FETCH = /(?<![\w$])(?:(?:window\.)?fetch\s*\(|axios(?:\.(?:get|post|put|patch|delete|request))?(?:<[^()]{0,200}>)?\s*\(|(?:useQuery|useInfiniteQuery|useSWR|useFetch|useLazyFetch|useAsyncData|\$fetch|createResource)(?:<[^()]{0,200}>)?\s*\()/g;
const SERVER_FUNCTION = /^(?:loader|action|getServerSideProps|getStaticProps|getStaticPaths|getInitialProps|generateMetadata|generateStaticParams|GET|POST|PUT|PATCH|DELETE)$/;

/** The first request that this file has to show the state of, or null. */
const firstRequest = (src) => once(src, "request", () => findRequest(src));

function findRequest(src) {
  if (!mentions(src, "etch", "axios", "Query", "useSWR", "AsyncData", "createResource")) return null;
  if (src.code.search(FETCH) === -1) return null;
  if (/^\s*(?:"use server"|'use server')/m.test(src.clean)) return null;
  // An async server component waits before it renders; loading.tsx and error.tsx show its states.
  if (/\bexport\s+default\s+async\s+function\b/.test(src.code) && !/^\s*["']use client["']/.test(src.clean)) return null;
  for (const m of src.code.matchAll(FETCH)) {
    if (/\bfunction\s+$/.test(src.code.slice(Math.max(0, m.index - 12), m.index))) continue;
    // A hook that returns the query: the component that uses it shows the states.
    if (/^use/.test(m[0]) && /(?:\breturn|=>)\s*(?:[\w$]+\.)*$/.test(src.code.slice(Math.max(0, m.index - 120), m.index))) continue;
    const end = bracketEnd(src.code, m.index + m[0].length - 1);
    if (/^\s*(?::[^{;\n]{0,80})?\{/.test(src.code.slice(end, end + 100))) continue; // a method with this name
    const before = src.code.slice(Math.max(0, m.index - 2000), m.index);
    const owner = [...before.matchAll(/\n(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|const)\s+(\w+)/g)].at(-1);
    if (owner && SERVER_FUNCTION.test(owner[1])) continue;
    const args = src.clean.slice(m.index, bracketEnd(src.code, m.index + m[0].length - 1, 1500));
    if (/keepalive\s*:\s*true|\/(?:track|analytics|beacon|telemetry|log)\b/.test(args)) continue;
    return { index: m.index, sends: /\bmethod\s*:\s*["'`](?!GET)|^axios\.(?:post|put|patch|delete)/i.test(m[0] + args) };
  }
  return null;
}

// Shows that something is sent, such as "saving" or "paying = true". It says nothing about
// data that is still on its way.
const SENDING = /[sS]ubmitting|[sS]aving|[sS]ending|[uU]ploading|ing(?:\.value)?\s*[=(]\s*true\b/;
const LOADING = /[lL]oad(?:ing|er|ed)|LOADING|isPending|[pP]ending|[sS]keleton|[sS]pinner|aria-busy|Suspense|fallback|[fF]etching|[bB]usy|[pP]rocessing|<[pP]rogress|status\s*===?/;

export function noLoadingState(src) {
  const request = firstRequest(src);
  if (!request) return [];
  const rest = src.clean.replace(/\bloading\s*=\s*\{?\s*["'](?:lazy|eager)["']/g, "");
  if (LOADING.test(rest)) return [];
  if (request.sends && SENDING.test(rest)) return [];
  return report(src, [request.index]);
}

// What a catch block can do without telling the user anything.
const SILENT = /console\s*\.\s*\w+|\breturn\b\s*(?:null|undefined)?|\bset\w*(?:Loading|Pending|Submitting|Fetching|Busy|Saving)\w*\s*\(\s*(?:true|false)\s*\)|[\w$.]*(?:oading|ending|usy|aving)[\w$]*(?:\.value)?\s*=\s*(?:true|false)|[;{}\s]/g;

function tellsUser(code, from, to) {
  let body = code.slice(from, to);
  for (let n = 0; n < 20; n++) {
    const m = /console\s*\.\s*\w+\s*\(/.exec(body);
    if (!m) break;
    body = body.slice(0, m.index) + body.slice(bracketEnd(body, m.index + m[0].length - 1));
  }
  return body.replace(SILENT, "") !== "";
}

export function noErrorState(src) {
  const request = firstRequest(src);
  if (!request) return [];
  const { code } = src;
  if (/\b(?:isError|onError|errorElement|ErrorBoundary|errorComponent|failureReason|setError|setFailed|createError)\b|status\s*===?\s*["']error["']/.test(code)) return [];
  if (/\{[^{}()]*\berror\b[^{}()]*\}\s*=/.test(code) || /\.\s*error\b(?!\s*\()/.test(code) || /[#:]else if [^}]*error|:catch\b/.test(code)) return [];
  if (/!\s*[\w$]+\??\.ok\s*\)\s*\{?\s*(?!throw|return\s*;|return\s*null|\{|console)\S/.test(code)) return [];
  for (const m of code.matchAll(/\bcatch\s*(?:\([^()]*\)\s*)?\{/g)) if (tellsUser(code, m.index + m[0].length, bracketEnd(code, m.index + m[0].length - 1) - 1)) return [];
  for (const m of code.matchAll(/\.\s*catch\s*\(/g)) {
    const open = m.index + m[0].length - 1;
    const body = code.slice(open + 1, bracketEnd(code, open) - 1).replace(/^\s*(?:async\s*)?(?:\([^()]*\)|[\w$]+)\s*=>\s*/, "");
    if (!/^\s*(?:console\.\w+|noop)\s*$/.test(body) && tellsUser(body, 0, body.length)) return [];
  }
  return report(src, [request.index]);
}

const EMPTY = /!\s*[\w$.?]+\.length\b|isEmpty|[eE]mpty|\bNo \w+|\b[Nn]othing\b|\.size\s*===?\s*0/;
const FIXED_LIST = /^(?:options|headings|nav\w*|menuItems|stars|breadcrumbs|crumbs|weeks|children|faqs|pagination|pageNumbers|(?!filtered|visible|search|found|matching|results)\w*(?:tabs|sections|columns|cols|headers|steps|links|languages|locales|days|months|weekdays|sizes|colors|palette|features|plans|badges|chips|slots|triggers|shortcuts|permissions))$/i;
const FIXED_ITEM = /^(?:option|mat-(?:option|tab|step|button-toggle|radio-button|grid-tile)|ng-option|th|col|SelectItem|TableHead|TabsTrigger|Tab|Skeleton|MenuItem|[Pp]ath|[Cc]ircle|[Ll]ine|[Rr]ect|stop)$/;
const isFixedItem = (tag) => Boolean(tag) && (FIXED_ITEM.test(tag.name) || tag.attrs.some((a) => /^(?:ng|cdk)(?:option|tab|treeitem)$/.test(a.key)) || /^(?:option|tab)$/.test(word(tag, "role") ?? ""));

/** Is this list written in the file, or known to have entries? */
function isFixedList(expr, src) {
  const e = expr.trim().replace(/^\(+/, "");
  return once(src, `fixed ${e}`, () => looksFixed(e, src));
}

function looksFixed(e, src) {
  if (/^\[\s*(?!\.\.\.)[^\]\s]/.test(e) || /^\d/.test(e)) return true;
  if (/^(?:\[\s*\.\.\.\s*)?(?:new\s+)?Array\b(?!\.isArray)/.test(e) || /\{\s*length\s*:/.test(e)) return true;
  if (/^Object\.(?:keys|values|entries)\(/.test(e)) return true; // the entries of a setting, more often than data
  if (/\.slice\s*\(\s*1\s*\)$/.test(e)) return true; // the first one is shown somewhere else
  if (/\.(?:split|match)\s*\(/.test(e) || /^(?:React\.)?Children\b/.test(e)) return true;
  const inner = /^\[\s*\.\.\.\s*([\w$.]+)/.exec(e);
  const path = (inner ? inner[1] : (/^(?:this\.|props\.)?([\w$]+(?:\??\.[\w$]+)*)/.exec(e)?.[1] ?? "")).split(/\??\./);
  const root = path[0];
  if (!root) return false;
  if (/^[A-Z][A-Z\d_]+$/.test(root) || FIXED_LIST.test(path.filter((p) => !/^(?:map|filter|slice|sort|value)$/.test(p)).at(-1) ?? "")) return true;
  for (const [before, , after] of src.places(root)) {
    if (!/(?:\b(?:const|let|var|readonly|public|private|protected)|[;{}\n])\s+$/.test(before)) continue;
    if (/^\s*(?::[^=\n]{0,120})?=\s*(?:signal(?:<[^()]{0,80}>)?\(\s*)?(?:\[\s*[^\]\s]|\{\s*[^}\s]|Array\b)/.test(after)) return true;
  }
  return false;
}

export function noEmptyState(src) {
  if (!(src.main.syntax === "jsx" ? ["map(", "Map("] : ["map(", "Map(", "v-for", "ngFor", "#each", "@for"]).some((w) => src.text.includes(w))) return [];
  const place = firstOpenList(src);
  if (place === null) return [];
  if (EMPTY.test(src.clean)) return [];
  for (const m of src.code.matchAll(/([\w$.]+)\??\.length\s*(?:===?|<=?|>=?|!==?|\?(?!\.)|&&|\|\|)/g)) {
    // The length of a text that is being typed says nothing about the list.
    if (!src.fields.has(m[1].replace(/^this\./, ""))) return [];
  }
  return report(src, [place]);
}

/** A plain field in an Angular template file: only the class in the other file tells whether it is fixed. */
const isFieldElsewhere = (expr, src) => src.ext === ".html" && /^\s*[\w$.]+\s*$/.test(expr);

function firstOpenList(src) {
  const { code } = src;
  const found = [];
  if (src.main.syntax === "jsx") {
    const { tags } = src.main;
    let n = 0;
    for (const m of code.matchAll(/\.(?:map|flatMap)\s*(?=\()/g)) {
      const call = m.index + m[0].length;
      while (n < tags.length && tags[n].start < call) n++;
      if (n >= tags.length) break;
      if (isFixedItem(tags[n]) || tags[n].start >= bracketEnd(code, call, tags[n].start - call + 1)) continue;
      if (isFixedList(receiver(src, m.index), src)) continue;
      found.push(m.index);
      break;
    }
  }
  for (const t of src.tags) {
    for (const a of t.attrs) {
      const m = a.key === "v-for" ? /\s(?:in|of)\s+([^]+)$/.exec(a.expr) : a.key === "*ngfor" ? /\bof\s+([^;]+)/.exec(a.expr) : null;
      if (!m || isFixedItem(t) || isFixedList(m[1], src) || hasElseBranch(t, src)) continue;
      if (a.key === "*ngfor" && isFieldElsewhere(m[1], src)) continue;
      found.push(a.start);
    }
  }
  for (const doc of src.docs) {
    const open = [];
    for (const b of doc.blocks) {
      if (b.kind.startsWith("#")) open.push(b);
      else if (b.kind === ":else") {
        const top = open.at(-1);
        if (top) top.hasElse = true;
      } else if (b.kind.startsWith("/")) open.pop();
    }
    const fixedItem = (from) => isFixedItem(doc.tags[startedBefore(doc.tags, from)]);
    for (const b of doc.blocks) if (b.kind === "#each" && !b.hasElse && !fixedItem(b.end) && !isFixedList(code.slice(b.exprStart, b.exprEnd).split(/\sas\s/)[0], src)) found.push(b.start);
    if (doc.syntax === "html") {
      const text = doc.clean.slice(doc.from, doc.to);
      const lastEmpty = text.lastIndexOf("@empty");
      for (const m of text.matchAll(/@for\s*\(\s*(?:const\s+)?[\w$]+\s+of\s+([^;)]+)/g)) {
        if (m.index < lastEmpty || isFixedList(m[1], src) || isFieldElsewhere(m[1], src) || fixedItem(doc.from + m.index)) continue;
        found.push(doc.from + m.index);
      }
    }
  }
  return found.length ? Math.min(...found) : null;
}

/** v-else right after the list, or after an element around it whose condition looks at the length. */
function hasElseBranch(tag, src) {
  for (let t = tag, up = 0; t && up < 6; t = t.parent, up++) {
    const condition = t.attrs.find((a) => a.key === "v-if" || a.key === "v-else-if" || a.key === "*ngif");
    if (t !== tag && !(condition && /length|size|any|has/i.test(condition.expr))) continue;
    if (/^\s*<[\w-]+[^>]*\sv-else(?:-if)?\b/.test(src.clean.slice(t.end, t.end + 500))) return true;
  }
  return false;
}

/** The expression before a dot, read backwards: items.filter((i) => i.ok) in items.filter((i) => i.ok).map. */
function receiver(src, dot) {
  const { code } = src;
  let i = dot;
  const stop = Math.max(0, dot - 3000);
  while (i > stop) {
    const c = code[i - 1];
    if (c === ")" || c === "]") {
      let depth = 0;
      while (i > stop) {
        const x = code[--i];
        if (x === ")" || x === "]" || x === "}") depth++;
        else if ((x === "(" || x === "[" || x === "{") && --depth === 0) break;
      }
    } else if (/[\w$.?!]/.test(c)) i--;
    else if (/\s/.test(c)) {
      const s = code.slice(stop, i).trimEnd();
      if (/^\s*\??\./.test(code.slice(i, i + 10)) || code[i] === "." || s.endsWith(".")) i = stop + s.length;
      else break;
    } else break;
  }
  return src.clean.slice(i, dot);
}

// ---------------------------------------------------------------- React Native

const TOUCHABLE = /^(?:\w+\.)?(?:Pressable|TouchableOpacity|TouchableHighlight|TouchableWithoutFeedback|TouchableNativeFeedback)$/;
const NATIVE_LABELS = new Set(["accessibilitylabel", "accessibilitylabelledby", "aria-label", "aria-labelledby", "alt"]);

export function touchableWithoutLabel(src) {
  if (!mentions(src, "react-native")) return [];
  if (!/from\s+["'](?:react-native|react-native-gesture-handler)["']/.test(src.clean)) return [];
  return report(
    src,
    src.tags.filter((t) => {
      if (!TOUCHABLE.test(t.name) || hasAny(t, NATIVE_LABELS) || spreads(t)) return false;
      if (word(t, "accessible") === "false" || word(t, "importantforaccessibility")?.startsWith?.("no") || isTrue(get(t, "aria-hidden")) || get(t, "accessibilityelementshidden")) return false;
      const press = event(t, "press");
      if (press && /Keyboard\.dismiss|^\s*\(\)\s*=>\s*\{\s*\}\s*$/.test(press.expr)) return false;
      return !showsText(t, src);
    }),
  );
}

/** Can a screen reader find a text inside? Unknown components count as text. */
function showsText(tag, src) {
  let budget = 200;
  const stack = [...tag.kids];
  while (stack.length) {
    if (--budget < 0) return true;
    const kid = stack.pop();
    if (kid.type === "text") {
      if (src.text.slice(kid.start, kid.end).trim()) return true;
      continue;
    }
    if (kid.type === "expr") {
      if (!kid.tags.length && src.code.slice(kid.start, kid.end).trim()) return true;
      for (const t of kid.tags) stack.push({ type: "tag", tag: t });
      continue;
    }
    const t = kid.tag;
    if (hasAny(t, NATIVE_LABELS)) return true;
    const name = t.name.slice(t.name.lastIndexOf(".") + 1);
    if (/^(?:View|SafeAreaView|LinearGradient|BlurView|Svg|Path|Circle|G|Rect|Fragment|)$/.test(name)) stack.push(...t.kids);
    else if (/^(?:Image|ImageBackground|FastImage|ActivityIndicator)$/.test(name) || isIcon(t, src)) {
      if (spreads(t)) return true;
      stack.push(...t.kids);
    } else return true;
  }
  return false;
}
