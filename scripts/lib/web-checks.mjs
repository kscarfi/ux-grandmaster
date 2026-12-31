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
const CONFIRM_PART = /AlertDialog|Popconfirm|[cC]onfirm(?:ation)?-?(?:[dD]ialog|[mM]odal|[pP]opover|[pP]opup|[sS]heet)|(?:[dD]elete|[rR]emove)\w*(?:Dialog|Modal)|(?:delete|remove)-(?:[\w-]+-)?(?:dialog|modal)|useConfirm|\b[uU]ndo\b|(?:cannot|can't|can\u2019t) be undone|\b(?:confirm|confirming|pending|isConfirming)(?:Delete|Remove|Removal|Deletion)\b|[dD]eleteTarget|(?:item|to|pending)ToDelete|[tT]oDelete\b/;
// What stands in a handler that asks first.
const ASKS = [
  /confirm|dialog|modal|swal|popup/i,
  /(?<![A-Za-z])(?:undo|sure(?![a-z])|sheet(?![a-z]))|Undo|UNDO|Sure(?![a-z])|Sheet(?![a-z])/, // ensureSession and deleteTimesheet ask nothing
  /\bAlert\.(?:alert|prompt)\b[^]{0,800}?\bonPress\b/, // React Native: an alert with buttons
  /(?<![\w$])(?:ask|prompt)\w*\s*\(|\bif\s*\(\s*!\s*(?:ok|yes|answer|proceed|agreed|accepted)\s*\)/,
];
// Opens something, or leaves the work to the parent: only a question when the handler deletes nothing itself.
const PASSES_ON = /(?<![\w$]|(?:[tT]oast|[bB]ar|[nN]otification|message)\.)(?:open|present|show(?!\w*(?:Toast|Success|Error|Snack|Notification|Message)))\w*\s*\(|(?<![\w$])on\w*(?:Open|Toggle)\w*\s*\(|(?<![\w$.])(?:(?:this\.)?props\.)?on\w*(?:Delete|Remove|Destroy|Clear|Discard|Reset)\w*\s*\(|\bemit\s*\(/;
// requestDelete(note), deleteToggle.on() and dispatch({ type: "OPEN_DELETE" }) hand the question to a hook or a reducer.
const HANDS_ON = /(?<![\w$])(?:request|ask|schedule|start|prompt|initiate)(?:Delete|Remove|Deletion|Removal)\w*\s*\(|(?:[dD]elete|[rR]emove)\w*\.on\s*\(/;
const HANDS_ON_TYPE = /\btype\s*:\s*["'`](?=[^"'`]*(?:delet|remov))[^"'`]*(?:open|ask|show|start|request)/i;
// The other way of a toggle, or of a handler that asks when there is something to lose.
const OTHER_WAY = /(?<![\w$])(?:open|present)\w*\s*\(|(?<![\w$]|classList\.)(?:add|append|insert|upsert|create|mute)\w*\s*\(/;
// Calls that choose what is shown next. Any other call can be the work itself.
const CHOOSES = /(?:^|\.)(?:set|set(?!Timeout|Interval|Immediate|Item)[A-Z]\w*|toggle\w*|preventDefault|stop\w*Propagation)$/;
const GOES_TO = /(?:^|\.)(?:(?:\$?\w*[rR]outer|history|nav\w*)\??\.\w+|navigate\w*|goto|redirect)$/;
const NO_CALL = /^(?:if|for|while|switch|catch|function|async|await|return|void|typeof)$|(?:^|\.)use[A-Z]\w*$/;
// setOpen(x), open.value = x, open.set(x) and open = x
const SETS_STATE = /\bset([A-Z]\w*)\s*\(|(?<!\b(?:const|let|var)\s+)(?<![\w$])([\w$]+)(?:\.value)?\s*(?:\.set\s*\(|=(?![=>]))/g;
const STATE_SETTER = /\bset(?!Timeout|Interval|Immediate)[A-Z]\w*\s*\(/g;
const NO_VALUE = /^\s*(?:null|undefined|false|""|\[\s*\]|new Set\(\s*\)|\))/;
const DIALOG = /Dialog|Modal|Drawer|Popover|Sheet|Popconfirm/;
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
  for (const doc of src.docs) {
    for (const t of doc.tags) {
      const a = event(t, "click", "press", "tap") ?? (/(?:Menu|Command)Item$/.test(t.name) ? event(t, "select") : undefined);
      if (!a || !a.expr || a.expr.length > 3000) continue;
      const found = destructive(a.expr, src);
      if (!found) continue;
      // Inside a dialog the question has been asked.
      if (inside(t, (p) => DIALOG.test(p.name) && !/(?:Trigger|MenuItem)$/.test(p.name)) || inside(t, (p) => /^(?:alert)?dialog$/.test(word(p, "role") ?? ""))) continue;
      out.push({ start: a.start, read: found === "read", tag: t, doc });
    }
  }
  if (!out.length || CONFIRM_PART.test(src.clean)) return [];
  // confirm() in another function says nothing about a handler that was read here.
  const sure = CONFIRM_CALL.test(src.clean) ? out.filter((o) => o.read) : out;
  return report(src, sure.filter((o) => !asksInPlace(o.tag, o.doc, src)));
}

const MAY_DESTROY = /delet|destroy|eras|wip|purg|remov|clear|reset/i;

/** "read" when the code that deletes was read, "named" when only the name says it, or false. */
function destructive(expr, src) {
  if (!MAY_DESTROY.test(expr)) return false;
  const calls = deletesIn(expr, src);
  if (!calls.length || asks(expr.replace(/\bconfirm(?:ed)?\b\s*[:,)]/g, blanked), calls, true)) return false;
  const found = calls.find((c) => !c.asks);
  return found ? (found.read ? "read" : "named") : false;
}

const blanked = (s) => " ".repeat(s.length);
const blankStrings = (text) => text.replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g, (s) => `"${" ".repeat(s.length - 2)}"`);
const withoutNames = (text, calls) => calls.reduce((t, c) => (c.verb ? t.replaceAll(c.verb, blanked) : t), text);

/**
 * What a handler deletes: [{ at, verb, read, asks }]. `read` is true when more than a name says
 * so, `asks` when the function behind the name asks first. `own` is the name of the handler.
 */
function deletesIn(text, src, own = "", depth = 0) {
  const code = blankStrings(text);
  const out = [];
  // What a setter takes is no delete: setNext(() => deleteNote(id)) keeps it for later.
  const kept = [...code.matchAll(STATE_SETTER)].map((m) => [m.index, bracketEnd(code, m.index + m[0].length - 1)]);
  const isKept = (i) => kept.some(([from, to]) => i > from && i < to);
  for (const m of text.matchAll(/\bmethod\s*:\s*["'`]DELETE["'`]/gi)) if (!isKept(m.index)) out.push({ at: m.index, verb: "", read: true, asks: false });
  // supabase.from("notes").delete().eq("id", id)
  for (const m of code.matchAll(/(?:\)\s*!?\s*\??\.\s*(?:delete|destroy)|\]\s*!?\s*\??\.\s*\$?delete)\s*\(/g)) {
    if (!isKept(m.index) && !/\bnew\s+(?:Set|Map|URLSearchParams|FormData|Headers)\b[^;]*$/.test(code.slice(Math.max(0, m.index - 200), m.index))) out.push({ at: m.index, verb: "", read: true, asks: false });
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
    // remove(index) and deleteOption(index) take a row out of a form that has not been sent yet.
    if (/^(?:remove|delete)/.test(verb) && /^\(\s*(?:i|idx|index|\w+Index)\s*\)/.test(code.slice(m.index + m[0].length))) continue;
    if (path.length > 1 && /^(?:classList|localStorage|sessionStorage|searchParams|params|url|map|set|cache|formData|headers|params?)$/i.test(path.at(-2))) continue;
    const read = path.length === 1 && Boolean(src.bodyOf(verb));
    if (read && /remove/i.test(verb) && once(src, `${verb} takes back`, () => onlyTakesBack(verb, src))) continue;
    // onDelete comes from the parent, which may ask first.
    if (path.length === 1 && /^on[A-Z]/.test(verb) && !read) continue;
    out.push({ at: m.index, verb, read, asks: read && depth < 5 && Boolean(once(src, `${verb} asks`, () => asksFirst(verb, src, depth))) });
  }
  return out;
}

/** Does this function only empty a state? onRemove = () => setEmbed(undefined) takes something out of a draft. */
function onlyTakesBack(name, src) {
  const body = src.bodyOf(name);
  const code = blankStrings(body.slice(body.search(/[=({]/) + 1));
  const calls = [...code.matchAll(/(?<![\w$.])([\w$]+(?:\??\.[\w$]+)*)\s*\(\s*([^)]{0,20})/g)].filter((m) => !NO_CALL.test(m[1]));
  const clears = (m) => (/^set[A-Z]/.test(m[1]) && /^(?:null|undefined|false|""|)$/.test(m[2].trim())) || /^clear[A-Z]/.test(m[1]);
  return calls.some(clears) && calls.every((m) => clears(m) || /\.(?:preventDefault|stopPropagation|configureNext|focus)$/.test(m[1]));
}

/** Does this function of the file ask before it deletes? */
function asksFirst(name, src, depth) {
  const body = src.bodyOf(name);
  const text = body.slice(body.search(/[=({]/) + 1);
  const calls = deletesIn(text, src, name, depth + 1);
  const deletes = calls.some((c) => !c.asks);
  return (calls.length > 0 && !deletes) || asks(text, calls, deletes, name);
}

/**
 * Is there a question in this code? `deletes` says that it also deletes. Then
 * setDeleting(true) is a busy flag; without a delete, setDeletingId(id) names what a
 * dialog asks about. A handler that only takes the name back is the one in that dialog.
 */
function asks(text, calls, deletes, own = "") {
  const named = withoutNames(text, [...calls, { verb: own }]);
  if (ASKS.some((question) => question.test(named))) return true;
  const code = blankStrings(named);
  const sets = statesSetIn(text, code);
  if (deletes ? needsTwoClicks(code, sets, calls) || hasOtherWay(code, calls) : PASSES_ON.test(code) || HANDS_ON.test(code) || HANDS_ON_TYPE.test(text) || onlyChooses(code, sets)) return true;
  const flags = new Map(); // name: does it ever get a value?
  for (const { name, value } of sets) {
    if (/open|show|visible/i.test(name)) return true;
    if (/target|pending|delet|remov/i.test(name)) flags.set(name, flags.get(name) || value !== "");
  }
  return flags.size > 0 && (!deletes || [...flags.values()].includes(false));
}

/** The states that get a value: [{ at, name, value }]. `value` is empty when the state is taken back. */
function statesSetIn(text, code = blankStrings(text)) {
  return [...code.matchAll(SETS_STATE)].map((m) => {
    const from = m.index + m[0].length;
    const name = m[1] ? m[1][0].toLowerCase() + m[1].slice(1) : m[2];
    if (NO_VALUE.test(code.slice(from, from + 40))) return { at: m.index, name, value: "" };
    const to = m[0].endsWith("(") ? bracketEnd(code, from - 1) - 1 : from + code.slice(from, from + 80).search(/[;,)}\n]|$/);
    return { at: m.index, name, value: text.slice(from, to).trim() || "?" };
  });
}

/**
 * Does this code only choose what comes next: another page, or a state that is switched on or
 * says delete? With any other call in it, the state can be a busy flag.
 */
function onlyChooses(code, sets) {
  const calls = [...code.matchAll(/(?<![\w$.])([\w$]+(?:\??\.[\w$]+)*)\s*\(/g)].map((m) => m[1]).filter((name) => !NO_CALL.test(name));
  if (!calls.every((name) => CHOOSES.test(name) || GOES_TO.test(name))) return false;
  return calls.some((name) => GOES_TO.test(name) || /toggle\w*$/.test(name)) || sets.some((s) => /^true\b|delet(?!ed)|remov(?!ed)/i.test(s.value));
}

/** isAdded(x) ? remove(x) : add(x), and if (hasText) prompt.open(); else removePost(id) */
function hasOtherWay(code, calls) {
  return choicesIn(code).some(({ yes, no }) =>
    [[yes, no], [no, yes]].some(([one, other]) => calls.some((c) => c.at >= one[0] && c.at < one[1]) && OTHER_WAY.test(code.slice(...other))),
  );
}

/** if (!armed) { setArmed(true); return; } deleteNote(id): the first click only sets the state that the second one needs. */
function needsTwoClicks(code, sets, calls) {
  const given = sets.filter((s) => s.value);
  if (!given.length) return false;
  const has = ([from, to], at) => at >= from && at < to;
  return choicesIn(code).some(({ condition, yes, no }) =>
    given.some((s) => namesOf(condition).has(s.name) && calls.some((c) => (has(yes, s.at) && has(no, c.at)) || (has(no, s.at) && has(yes, c.at)))),
  );
}

/** The two ways at each `if` and each `a ? b : c`: [{ condition, yes: [from, to], no: [from, to] }]. */
function choicesIn(code) {
  const out = [];
  const statement = (i) => {
    const from = i + code.slice(i).search(/\S|$/);
    return code[from] === "{" ? [from, bracketEnd(code, from)] : [i, levelEnd(code, from, ";\n")];
  };
  for (const m of code.matchAll(/\bif\s*\(/g)) {
    const open = m.index + m[0].length - 1;
    const yes = statement(bracketEnd(code, open));
    const other = /^\s*;?\s*else\b/.exec(code.slice(yes[1], yes[1] + 40));
    // After a branch that returns, the rest only runs in the other case.
    const no = other ? statement(yes[1] + other[0].length) : /\breturn\b/.test(code.slice(...yes)) ? [yes[1], code.length] : null;
    if (no) out.push({ condition: code.slice(open, yes[0]), yes, no });
  }
  for (const m of code.matchAll(/(?<!\?)\?(?![.?:])/g)) {
    const colon = levelEnd(code, m.index + 1, ":");
    const condition = code.slice(Math.max(0, m.index - 200), m.index).split(/[;{}]|=>|\breturn\b/).at(-1);
    out.push({ condition, yes: [m.index + 1, colon], no: [colon, levelEnd(code, colon, ";")] });
  }
  return out;
}

/** The next of the `stops` outside of brackets, or the end of the bracket that `i` is in. */
function levelEnd(code, i, stops) {
  for (let depth = 0; i < code.length; i++) {
    const c = code[i];
    if (c === "(" || c === "[" || c === "{") depth++;
    else if (c === ")" || c === "]" || c === "}") {
      if (--depth < 0) break;
    } else if (depth === 0 && stops.includes(c)) break;
  }
  return i;
}

const namesOf = (code) => new Set(code.match(/[A-Za-z_$][\w$]*/g));

// ---------------------------------------------------------------- questions without a dialog

const QUESTION = /\bare you sure\b|(?<![-\w])(?:delete|remove)\b(?:[^.?;!]|\.(?=\w)){0,150}\?(?![.?])/i;
// A condition that names a question, wherever its state comes from.
const ASKING = /confirm(?!ed)|\bsure\b|dialog|modal|popup/i;
const CANCEL = /^(?:cancel|no(?:,.*)?|no thanks|keep\b.*|don['\u2019]t\b.*|never ?mind|not now)[.!]?$/i;
const SAYS_DELETE = /delet|remov|destroy|eras|wipe|trash|confirm/i;
const SAYS_CLEAR = /clear|reset|discard/i; // setNotes(initial) of a Reset button asks nothing, setAsking(true) does
// "Edit or delete note" opens a menu.
const OTHER_ACTION = "(?:edit|rename|copy|duplicate|move|share|archive|manage)";
const NAMES_A_MENU = new RegExp(`\\b${OTHER_ACTION}\\b[^<>"'\`]{0,30}\\b(?:delete|remove)\\b|\\b(?:delete|remove)\\b[^<>"'\`]{0,30}\\b${OTHER_ACTION}\\b`, "i");
// setView("trash") opens a list, and setNotes(notes.filter(...)) deletes from one.
const NO_QUESTION = /trash|deleted|removed|\.(?:filter|slice|splice|toSpliced|map|concat)\s*\(|\[\s*\.\.\./i;
// Work with an end: what is set here is a busy flag.
const WORKS = /\bawait\b|\.(?:then|catch|finally)\s*\(|\bon(?:Success|Error|Settled)\b/;

/** Does the component ask before this button deletes, without a dialog element? */
function asksInPlace(t, doc, src) {
  if (hasQuestion(t, doc, src) || standsNextToCancel(t, doc, src)) return true;
  const { shown, used } = gatesOf(t, doc);
  if (ASKING.test(shown.join("\n"))) return true;
  let gates = [...shown, ...used].join("\n");
  for (const name of [...namesOf(gates)].slice(0, 40)) {
    const value = src.bodyOf(name); // const isArmed = armedId === note.id
    if (value && value.length < 200) gates += `\n${value}`;
  }
  return isSecondStep(t, gates, src) || waitsForField(t, gates, shown.join("\n"), src);
}

/** Is there a question in the text in front of the button or on it? The values in the text are left out. */
function hasQuestion(t, doc, src) {
  let group = t;
  for (const p of ancestors(t, 3)) group = p;
  const from = group === t ? t.start : Math.max(group.openEnd, t.start - 600);
  const to = Math.min(t.end, t.start + 600);
  const asked = (text) => QUESTION.test(decode(text).replace(/&#?\w+;/g, "").replace(/\s+/g, " "));
  const literals = (expr) => [...expr.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].some((m) => asked(m[2].replace(/\$\{[^{}]*\}/g, "")));
  const isAsked = (u) => {
    if (u.attrs.some((a) => !a.event && (typeof a.value === "string" ? asked(a.value) : literals(a.expr.slice(0, 600))))) return true;
    let text = "";
    for (let n = Math.max(0, startedBefore(u.kids, from) - 1); n < u.kids.length && u.kids[n].start < to; n++) {
      const kid = u.kids[n];
      if (kid.type === "text") text += src.text.slice(Math.max(from, kid.start), Math.min(to, kid.end));
      else if (kid.type === "expr" && !kid.tags.length && literals(src.clean.slice(kid.start, Math.min(to, kid.end)))) return true;
    }
    // <p>Delete <b>{name}</b>?</p>: what stands between the words belongs to the sentence.
    return asked(text);
  };
  if (group !== t && isAsked({ attrs: [], kids: group.kids })) return true;
  for (let n = startedBefore(doc.tags, from); n < doc.tags.length && doc.tags[n].start < to; n++) if (isAsked(doc.tags[n])) return true;
  return false;
}

/** The delete button and a Cancel button, with no other control near them in their group. */
function standsNextToCancel(t, { tags }, src) {
  if (!t.parent) return false;
  let found = false;
  const own = startedBefore(tags, t.start);
  for (let n = Math.max(own - 20, startedBefore(tags, t.parent.openEnd)); n < own + 20 && tags[n]?.start < t.parent.contentEnd; n++) {
    const c = tags[n];
    if (c === t || !(isButton(c, src) || CONTROL.test(elementOf(c, src)) || /^(?:a|A|select|\w*Link)$/.test(c.name) || c.attrs.some((a) => a.event))) continue;
    const label = contentOf(c, src);
    const says = label.unknown ? /\bcancel["'`]/i.test(src.clean.slice(c.start, c.end)) : CANCEL.test(label.text); // t("common.cancel")
    if (!says) return false;
    found = true;
  }
  return found;
}

/**
 * Is this button the second step of a question? Then another control says delete, only gives
 * a state a value, and that state decides whether this button is shown or can be used.
 */
function isSecondStep(t, gates, src) {
  const setters = once(src, "controls that set a state", () => controlsThatSet(src));
  if (!setters.size) return false;
  const label = contentOf(t, src).text.toLowerCase();
  return [...namesOf(gates)].some((name) =>
    setters.get(name)?.some((c) => {
      if (c.tag === t || (c.tag.start < t.start && c.tag.end > t.start)) return false;
      if (c.saysDelete) return true;
      // In any language: "Ja, l\u00f6schen" after "L\u00f6schen". setTab("all") chooses a view.
      const own = c.isText ? "" : contentOf(c.tag, src).text.toLowerCase();
      return own.length > 3 && label.includes(own);
    }),
  );
}

/** Map of a state to the controls that give it a value and do nothing else that takes time. */
function controlsThatSet(src) {
  const out = new Map();
  const given = (text) => (WORKS.test(text) ? [] : statesSetIn(text).filter((s) => s.value && !NO_QUESTION.test(`${s.name} ${s.value}`)));
  for (const { tags } of src.docs) {
    tags.forEach((tag, n) => {
      const handlers = tag.attrs.filter((a) => a.event && a.expr && a.expr.length < 3000);
      if (!handlers.length) return;
      let end = Math.min(tag.end, tag.start + 1000); // without the controls inside it
      for (let i = n + 1; i < n + 40 && tags[i]?.start < end; i++) if (tags[i].attrs.some((a) => a.event)) end = tags[i].start;
      const says = src.clean.slice(tag.start, end);
      for (const { expr } of handlers) {
        if (destructive(expr, src)) continue;
        const names = new Set([...blankStrings(expr).matchAll(/(?<![\w$.])(?:this\.)?([\w$]+)\s*(?:\(|$)/g)].map((m) => m[1]));
        const states = [given(expr), ...[...names].slice(0, 10).map((name) => once(src, `${name} sets`, () => given(src.bodyOf(name) ?? "")))].flat();
        for (const { name, value } of states) {
          if (!out.has(name)) out.set(name, []);
          const saysDelete = (SAYS_DELETE.test(says) && !NAMES_A_MENU.test(says)) || (SAYS_CLEAR.test(says) && /^true\b/.test(value));
          if (out.get(name).length < 20) out.get(name).push({ tag, saysDelete, isText: /^["'`]/.test(value) });
        }
      }
    });
  }
  return out;
}

/** A name or a password that has to be typed, or a box that has to be ticked, before this button deletes. */
function waitsForField(t, gates, shown, src) {
  const fields = once(src, "fields to fill in", () => fieldsIn(src));
  const handler = event(t, "click", "press", "tap", "select")?.expr ?? "";
  const all = plain([gates, ...conditionsOfDelete(handler, src)].join("\n"));
  for (const m of all.matchAll(/([\w$.]+)\s*[!=]==?\s*([\w$.]+|"[^"]+"|'[^']+'|`[^`]+`)/g)) {
    if (/^(?:\d|true$|false$|null$|undefined$)/.test(m[2])) continue;
    if (fields.typed.has(m[1]) || fields.typed.has(m[2])) return true;
  }
  const uses = (code) => [...code.matchAll(/!?\s*(?<![\w$.])([\w$.]+)/g)];
  if (uses(all).some((m) => fields.secret.has(m[1].replace(/\.length$/, "")))) return true;
  const unticked = [get(t, "disabled")?.expr ?? "", ...conditionsOfDelete(handler, src)].join("\n");
  for (const m of plain(unticked).matchAll(/!\s*([\w$.]+)|([\w$.]+)\s*={2,3}\s*false\b/g)) if (fields.ticked.has(m[1] ?? m[2])) return true;
  // A box can also hold a setting or a selected row, so the name has to say that it is a promise.
  return uses(plain(shown)).some((m) => fields.ticked.has(m[1]) && PROMISE.test(m[1]));
}

const PROMISE = /confirm|sure|under|agree|accept|ack|consent|certain|ready/i;
const plain = (code) => code.replace(/\bthis\.|\.value\b|\.(?:trim|to\w+Case)\(\)|\(\)/g, "");

/** The states that hold what is typed or ticked in this file, `secret` for a password. */
function fieldsIn(src) {
  const out = { typed: new Set(), ticked: new Set(), secret: new Set() };
  for (const tag of src.tags) {
    const isBox = /^(?:checkbox|radio)$/.test(word(tag, "type") ?? "") || /(?:[cC]heckbox|Switch|Toggle)$/.test(tag.name);
    const isField = !isBox && /input|text(?:area|field)/i.test(elementOf(tag, src)) && !get(tag, "select");
    if (!isBox && !isField && !get(tag, "checked")) continue;
    const model = get(tag, "v-model") ?? get(tag, "ngmodel");
    const value = isField ? (get(tag, "value") ?? model) : (get(tag, "checked") ?? model);
    const names = value ? [plain(value.expr)] : [];
    if (isField && get(tag, "ref")) names.push(`${get(tag, "ref").expr}.current`);
    // onChange={(e) => setTyped(e.target.value)}, onChangeText={setTyped}, onCheckedChange={(on) => setAgreed(on === true)}
    for (const a of tag.attrs.filter((x) => x.event && x.expr && x.expr.length < 500)) {
      const setter = /^\s*set([A-Z]\w*)\s*$/.exec(a.expr);
      if (setter) names.push(setter[1][0].toLowerCase() + setter[1].slice(1));
      else if (isField || /\.checked\b|[cC]hecked/.test(`${a.key} ${a.expr}`)) names.push(...statesSetIn(a.expr).filter((x) => x.value).map((x) => x.name));
    }
    for (const name of names) {
      (isField ? out.typed : out.ticked).add(name);
      if (isField && (word(tag, "type") === "password" || get(tag, "securetextentry"))) out.secret.add(name);
    }
  }
  // react-hook-form: const typed = watch("title")
  for (const m of src.code.matchAll(/\b(?:const|let)\s+([\w$]+)\s*=\s*(?:\w+\.)?(?:watch|useWatch)\s*\(/g)) out.typed.add(m[1]);
  return out;
}

/** The conditions in a handler, and in the functions it calls, that decide whether it deletes. */
function conditionsOfDelete(expr, src) {
  const names = new Set([...blankStrings(expr).matchAll(/(?<![\w$.])(?:this\.)?([\w$]+)\s*(?:\(|$)/g)].map((m) => m[1]));
  return [conditionsIn(expr, "", src), ...[...names].slice(0, 10).map((name) => once(src, `${name} waits`, () => conditionsIn(src.bodyOf(name) ?? "", name, src)))].flat();
}
function conditionsIn(body, name, src) {
  const text = name ? body.slice(body.search(/[=({]/) + 1) : body;
  if (!text || text.length > 5000 || !MAY_DESTROY.test(text)) return [];
  const calls = deletesIn(text, src, name, 1);
  if (!calls.length) return [];
  const has = ([from, to]) => calls.some((c) => c.at >= from && c.at < to);
  return choicesIn(blankStrings(text)).filter(({ yes, no }) => has(yes) !== has(no)).map((c) => c.condition);
}

/**
 * The code that decides whether a tag is there (`shown`), and the attributes of the tag and of
 * the elements around it (`used`), such as disabled={!armed} or <Collapse in={armed}>.
 */
function gatesOf(tag, doc) {
  const shown = doc.syntax === "svelte" ? blocksAround(doc, tag.start) : doc.syntax === "vue" ? [] : branchesAround(doc, tag.start);
  const used = [];
  for (let t = tag, up = 0; t && up < 12; t = t.parent ?? t.owner, up++) {
    for (const a of t.attrs) if (a.kind === "dynamic" && !a.event) (/^(?:[vx]-(?:if|show|else-if)|\*ngif)$/.test(a.key) ? shown : used).push(a.expr.slice(0, 300));
    if (!t.parent || !t.attrs.some((a) => a.key === "v-else" || a.key === "v-else-if")) continue;
    // The condition of v-else stands on an element before it.
    const { kids } = t.parent;
    for (let n = startedBefore(kids, t.start) - 1, last = n - 10; n >= 0 && n > last; n--) {
      const condition = kids[n].type === "tag" && kids[n].tag.attrs.find((a) => a.key === "v-if" || a.key === "v-else-if");
      if (condition) shown.push(condition.expr.slice(0, 300));
      if (condition?.key === "v-if") break;
    }
  }
  return { shown, used };
}

/** The conditions of the {#if} blocks around a position in Svelte. */
function blocksAround({ blocks, text }, at) {
  const out = [];
  let depth = 0;
  for (let n = startedBefore(blocks, at) - 1, last = n - 200; n >= 0 && n > last; n--) {
    const b = blocks[n];
    if (b.kind === "/if") depth++;
    else if (depth === 0 && (b.kind === "#if" || b.kind === ":else")) out.push(text.slice(b.exprStart, b.exprEnd));
    if (b.kind === "#if" && depth > 0) depth--;
  }
  return out;
}

/**
 * The conditions around a position in code with tags, read backwards from bracket to bracket:
 * {armed && (<b>, armed ? <b> : <i>, if (!armed) return <i>; return <b>, and @if (armed) { of Angular.
 */
function branchesAround(doc, at) {
  // In a template the conditions stand in the text between the tags.
  const code = doc.syntax === "html" ? doc.clean : doc.code;
  const out = [];
  /** Keep what stands in front of a ?, a : or an && of the last statement, before its first tag. */
  const add = (level) => {
    const condition = level.split(/;|=>|\breturn\b/).at(-1).split(/<(?=[A-Za-z>])/)[0];
    if (/(?:[?:]|&&|\|\|)\s*$/.test(condition)) out.push(condition.slice(-500));
  };
  let level = ""; // the code on this level, without what stands in brackets
  let to = at;
  let depth = 0;
  let close = 0;
  // The two brackets after the one that is read. The end of one around the position is not known.
  let next = { from: at, to: at };
  let second = next;
  const floor = Math.max(doc.from, at - 4000);
  for (let i = at - 1; i >= floor; i--) {
    const c = code[i];
    if (c === ")" || c === "]" || c === "}") {
      if (depth++ > 0) continue;
      close = i;
      level = ` ${code.slice(i + 1, to)}${level}`;
    } else if (c === "(" || c === "[" || c === "{") {
      if (depth === 0) {
        add(code.slice(i + 1, to) + level);
        level = "";
        [next, second] = [{ from: i, to: Infinity }, next];
      } else if (--depth > 0) continue;
      else {
        if (c === "(" && /\bif\s*$/.test(code.slice(Math.max(0, i - 12), i))) {
          // It counts when the position stands in the block, in its else, or after a return.
          const block = /^\s*$/.test(code.slice(close + 1, next.from)) && code[next.from] === "{";
          const counts = !block ? /^\s*return\b/.test(code.slice(close + 1, close + 40))
            : next.to === Infinity || (second.to === Infinity && /^\s*@?else\s*$/.test(code.slice(next.to, second.from))) || /\breturn\b/.test(code.slice(next.from, next.to));
          if (counts) out.push(code.slice(i + 1, close));
        }
        [next, second] = [{ from: i, to: close + 1 }, next];
      }
      to = i;
    }
  }
  add(code.slice(floor, to) + level);
  return out;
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
// The text is only looked at: err.message.includes("network") ? "You are offline." : "Could not save."
const TESTED = /^(?:\??\.(?:trim|to\w+Case)\(\))*\s*(?:\??\.(?:includes|startsWith|endsWith)\s*\(|\??\.length\b|[=!]==?|&&|\?(?![.?])|\??\.(?:match|search|indexOf)\s*\([^()]*\)\s*(?:\?(?![.?])|[=!<>]))/;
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
    const end = m[0].endsWith("(") ? bracketEnd(code, start + m[0].length - 1, 300) : start + m[0].length;
    if (TESTED.test(code.slice(end, end + 200))) continue;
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
// A rule with one of these opens something.
const OPENS = /^(?:display|visibility|max-height|pointer-events)$/;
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
  const opened = new Set(css.filter((rule) => rule.declarations.some((d) => OPENS.test(d.name))).flatMap((rule) => rule.selectors));
  css.forEach((rule, order) => {
    const shown = rule.declarations.filter(showsFocus);
    if (!shown.length) return;
    const onlyOutline = shown.every((d) => d.name.startsWith("outline"));
    const important = shown.some((d) => d.important);
    const hasOutline = shown.some((d) => d.name.startsWith("outline"));
    const hasEdge = shown.some((d) => /^(?:box-shadow|border)/.test(d.name));
    for (const s of rule.selectors) {
      if (!FOCUS.test(s) || /:not\([^)]*:focus/.test(s)) continue;
      const drawsRing = hasOutline || (hasEdge && !opened.has(s)); // an opened menu has an edge of its own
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
      continue; // .dropdown:focus-within .menu opens a menu; a ring on a part that is always there, such as the active tab, shows the focus
    }
    // input:focus-visible + .box { outline: ... } draws the ring of the input on the element next to it.
    const own = f.within ? -1 : f.parts.findIndex((p) => p.states.some((s) => /^:focus(?:-visible)?$/.test(s)));
    if (own >= 0 && own < f.parts.length - 1 && f.drawsRing) {
      f.parts = f.parts.slice(0, own + 1);
      f.onlyOutline = false;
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
