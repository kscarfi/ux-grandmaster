// Color parsing, alpha compositing, WCAG 2.2 contrast and APCA lightness contrast.
// No dependencies. Every constant below is documented with its source.

/** The CSS named colors (CSS Color 4, section 6.1), as rrggbb. */
export const NAMED = Object.fromEntries(
  (
    "aliceblue:f0f8ff antiquewhite:faebd7 aqua:00ffff aquamarine:7fffd4 azure:f0ffff beige:f5f5dc bisque:ffe4c4 " +
    "black:000000 blanchedalmond:ffebcd blue:0000ff blueviolet:8a2be2 brown:a52a2a burlywood:deb887 cadetblue:5f9ea0 " +
    "chartreuse:7fff00 chocolate:d2691e coral:ff7f50 cornflowerblue:6495ed cornsilk:fff8dc crimson:dc143c cyan:00ffff " +
    "darkblue:00008b darkcyan:008b8b darkgoldenrod:b8860b darkgray:a9a9a9 darkgreen:006400 darkgrey:a9a9a9 " +
    "darkkhaki:bdb76b darkmagenta:8b008b darkolivegreen:556b2f darkorange:ff8c00 darkorchid:9932cc darkred:8b0000 " +
    "darksalmon:e9967a darkseagreen:8fbc8f darkslateblue:483d8b darkslategray:2f4f4f darkslategrey:2f4f4f " +
    "darkturquoise:00ced1 darkviolet:9400d3 deeppink:ff1493 deepskyblue:00bfff dimgray:696969 dimgrey:696969 " +
    "dodgerblue:1e90ff firebrick:b22222 floralwhite:fffaf0 forestgreen:228b22 fuchsia:ff00ff gainsboro:dcdcdc " +
    "ghostwhite:f8f8ff gold:ffd700 goldenrod:daa520 gray:808080 green:008000 greenyellow:adff2f grey:808080 " +
    "honeydew:f0fff0 hotpink:ff69b4 indianred:cd5c5c indigo:4b0082 ivory:fffff0 khaki:f0e68c lavender:e6e6fa " +
    "lavenderblush:fff0f5 lawngreen:7cfc00 lemonchiffon:fffacd lightblue:add8e6 lightcoral:f08080 lightcyan:e0ffff " +
    "lightgoldenrodyellow:fafad2 lightgray:d3d3d3 lightgreen:90ee90 lightgrey:d3d3d3 lightpink:ffb6c1 " +
    "lightsalmon:ffa07a lightseagreen:20b2aa lightskyblue:87cefa lightslategray:778899 lightslategrey:778899 " +
    "lightsteelblue:b0c4de lightyellow:ffffe0 lime:00ff00 limegreen:32cd32 linen:faf0e6 magenta:ff00ff maroon:800000 " +
    "mediumaquamarine:66cdaa mediumblue:0000cd mediumorchid:ba55d3 mediumpurple:9370db mediumseagreen:3cb371 " +
    "mediumslateblue:7b68ee mediumspringgreen:00fa9a mediumturquoise:48d1cc mediumvioletred:c71585 " +
    "midnightblue:191970 mintcream:f5fffa mistyrose:ffe4e1 moccasin:ffe4b5 navajowhite:ffdead navy:000080 " +
    "oldlace:fdf5e6 olive:808000 olivedrab:6b8e23 orange:ffa500 orangered:ff4500 orchid:da70d6 palegoldenrod:eee8aa " +
    "palegreen:98fb98 paleturquoise:afeeee palevioletred:db7093 papayawhip:ffefd5 peachpuff:ffdab9 peru:cd853f " +
    "pink:ffc0cb plum:dda0dd powderblue:b0e0e6 purple:800080 rebeccapurple:663399 red:ff0000 rosybrown:bc8f8f " +
    "royalblue:4169e1 saddlebrown:8b4513 salmon:fa8072 sandybrown:f4a460 seagreen:2e8b57 seashell:fff5ee sienna:a0522d " +
    "silver:c0c0c0 skyblue:87ceeb slateblue:6a5acd slategray:708090 slategrey:708090 snow:fffafa springgreen:00ff7f " +
    "steelblue:4682b4 tan:d2b48c teal:008080 thistle:d8bfd8 tomato:ff6347 turquoise:40e0d0 violet:ee82ee wheat:f5deb3 " +
    "white:ffffff whitesmoke:f5f5f5 yellow:ffff00 yellowgreen:9acd32"
  )
    .split(" ")
    .map((x) => x.split(":")),
);

const FUNCTIONS = "rgb rgba hsl hsla hwb lab lch oklab oklch color".split(" ");

/**
 * Parse a CSS color string into { r, g, b, a } with r, g, b in 0..255 and a in 0..1.
 * Supports hex, the named colors, transparent, rgb(), hsl(), hwb(), lab(), lch(),
 * oklab(), oklch() and color() with the CSS Color 4 color spaces. A color outside
 * sRGB is clipped to sRGB, which is what a standard screen shows, and carries
 * `clipped: true`. Throws an Error with a readable message for anything else.
 */
export function parseColor(input) {
  if (typeof input !== "string") throw new Error(`Color must be a string, got ${typeof input}`);
  const s = input.trim().toLowerCase();

  if (s === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  if (Object.hasOwn(NAMED, s)) return parseHex(`#${NAMED[s]}`, input);
  if (s.startsWith("#")) return parseHex(s, input);

  const fn = s.match(/^([a-z]+)\(([^()]*)\)$/);
  if (!fn || !FUNCTIONS.includes(fn[1])) {
    throw new Error(
      `Cannot read color "${input}". Use hex (#1a2b3c), a CSS color name, rgb(), hsl(), hwb(), lab(), lch(), oklab(), oklch() or color().`,
    );
  }

  const name = fn[1];
  const parts = fn[2].replace(/\s*\/\s*/, " / ").split(/[\s,]+/).filter(Boolean);
  const space = name === "color" ? parts.shift() : null;
  const slash = parts.indexOf("/");
  let alphaPart;
  let channels = parts;
  if (slash !== -1) {
    alphaPart = parts[slash + 1];
    channels = parts.slice(0, slash);
  } else if (parts.length === 4) {
    alphaPart = parts[3];
    channels = parts.slice(0, 3);
  }
  if (channels.length !== 3) throw new Error(`Cannot read color "${input}": expected 3 channels`);
  const a = alphaPart === undefined ? 1 : parseAlpha(alphaPart, input);

  if (name.startsWith("rgb")) {
    const [r, g, b] = channels.map((c) => parseRgbChannel(c, input));
    return { r, g, b, a };
  }
  if (name.startsWith("hsl")) {
    return { ...hslToRgb(hue(channels[0], input), parsePercent(channels[1], input), parsePercent(channels[2], input)), a };
  }
  if (name === "hwb") {
    let w = parsePercent(channels[1], input);
    let k = parsePercent(channels[2], input);
    if (w + k > 1) [w, k] = [w / (w + k), k / (w + k)];
    const pure = hslToRgb(hue(channels[0], input), 1, 0.5);
    const mix = (v) => v * (1 - w - k) + w * 255;
    return { r: mix(pure.r), g: mix(pure.g), b: mix(pure.b), a };
  }

  // The spaces below can hold colors that sRGB cannot show.
  const n = (i, full) => number(channels[i], full, input);
  const polar = (i, full) => {
    const c = Math.max(0, n(i, full));
    const h = (hue(channels[i + 1], input) * Math.PI) / 180;
    return [c * Math.cos(h), c * Math.sin(h)];
  };
  let xyz; // CIE XYZ, D65
  if (name === "oklab") xyz = oklabToXyz(clamp(n(0, 1), 0, 1), n(1, 0.4), n(2, 0.4));
  else if (name === "oklch") xyz = oklabToXyz(clamp(n(0, 1), 0, 1), ...polar(1, 0.4));
  else if (name === "lab") xyz = labToXyz(clamp(n(0, 100), 0, 100), n(1, 125), n(2, 125));
  else if (name === "lch") xyz = labToXyz(clamp(n(0, 100), 0, 100), ...polar(1, 150));
  else {
    const convert = SPACES[space];
    if (!convert) throw new Error(`Cannot read color "${input}": unknown color space "${space}". Use ${Object.keys(SPACES).join(", ")}.`);
    xyz = convert([n(0, 1), n(1, 1), n(2, 1)]);
  }
  return { ...xyzToSrgb(xyz), a };
}

/**
 * The channels of an HSL color, as shadcn/ui and similar setups store them in a token
 * ("222.2 84% 4.9%"), as an hsl() color. Null for anything else: three bare numbers can
 * be RGB, OKLCH or HSL, so they are not read as a color.
 */
export function hslChannels(text) {
  const m = /^(\d+(?:\.\d+)?)(\s+|\s*,\s*)(\d+(?:\.\d+)?)%(\s+|\s*,\s*)(\d+(?:\.\d+)?)%$/.exec(text.trim());
  if (!m || m[2].includes(",") !== m[4].includes(",")) return null;
  const [h, s, l] = [m[1], m[3], m[5]].map(Number);
  return h <= 360 && s <= 100 && l <= 100 ? `hsl(${h} ${s}% ${l}%)` : null;
}

// ---------------------------------------------------------------------------
// Color space conversion
// Source: CSS Color Module Level 4, "Sample code for color conversions"
// https://www.w3.org/TR/css-color-4/#color-conversion-code
// The Oklab matrices are Bjorn Ottosson's, as given there. The tests compare
// every space with colorjs.io.
// ---------------------------------------------------------------------------

const dot = (m, v) => m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]);
const signed = (f) => (v) => Math.sign(v) * f(Math.abs(v));

const XYZ_TO_LINEAR_SRGB = [
  [12831 / 3959, -329 / 214, -1974 / 3959],
  [-851781 / 878810, 1648619 / 878810, 36519 / 878810],
  [705 / 12673, -2585 / 12673, 705 / 667],
];
const LINEAR_SRGB_TO_XYZ = [
  [506752 / 1228815, 87881 / 245763, 12673 / 70218],
  [87098 / 409605, 175762 / 245763, 12673 / 175545],
  [7918 / 409605, 87881 / 737289, 1001167 / 1053270],
];
const D50_TO_D65 = [
  [0.9554734527042182, -0.023098536874261423, 0.0632593086610217],
  [-0.028369706963208136, 1.0099954580058226, 0.021041398966943008],
  [0.012314001688319899, -0.020507696433477912, 1.3303659366080753],
];
const D50_WHITE = [0.3457 / 0.3585, 1, (1 - 0.3457 - 0.3585) / 0.3585];

const srgbToLinear = signed((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const linearToSrgb = signed((v) => (v > 0.0031308 ? 1.055 * v ** (1 / 2.4) - 0.055 : 12.92 * v));

const DISPLAY_P3 = [
  [608311 / 1250200, 189793 / 714400, 198249 / 1000160],
  [35783 / 156275, 247089 / 357200, 198249 / 2500400],
  [0, 32229 / 714400, 5220557 / 5000800],
];
const A98 = [
  [573536 / 994567, 263643 / 1420810, 187206 / 994567],
  [591459 / 1989134, 6239551 / 9945670, 374412 / 4972835],
  [53769 / 1989134, 351524 / 4972835, 4929758 / 4972835],
];
const PROPHOTO = [
  [0.7977666449006423, 0.13518129740053308, 0.0313477341283922],
  [0.2880748288194013, 0.711835234241873, 0.00008993693872564],
  [0, 0, 0.8251046025104602],
];
const REC2020 = [
  [63426534 / 99577255, 20160776 / 139408157, 47086771 / 278816314],
  [26158966 / 99577255, 472592308 / 697040785, 8267143 / 139408157],
  [0, 19567812 / 697040785, 295819943 / 278816314],
];

/** color() spaces: channel values (0..1) to XYZ D65. */
const SPACES = {
  srgb: (v) => dot(LINEAR_SRGB_TO_XYZ, v.map(srgbToLinear)),
  "srgb-linear": (v) => dot(LINEAR_SRGB_TO_XYZ, v),
  "display-p3": (v) => dot(DISPLAY_P3, v.map(srgbToLinear)),
  "display-p3-linear": (v) => dot(DISPLAY_P3, v),
  "a98-rgb": (v) => dot(A98, v.map(signed((x) => x ** (563 / 256)))),
  "prophoto-rgb": (v) => dot(D50_TO_D65, dot(PROPHOTO, v.map(signed((x) => (x <= 16 / 512 ? x / 16 : x ** 1.8))))),
  rec2020: (v) => dot(REC2020, v.map(signed((x) => x ** 2.4))),
  xyz: (v) => v,
  "xyz-d65": (v) => v,
  "xyz-d50": (v) => dot(D50_TO_D65, v),
};

function oklabToXyz(l, a, b) {
  const lms = [
    l + 0.3963377773761749 * a + 0.2158037573099136 * b,
    l - 0.1055613458156586 * a - 0.0638541728258133 * b,
    l - 0.0894841775298119 * a - 1.2914855480194092 * b,
  ].map((v) => v ** 3);
  return dot(
    [
      [1.2268798758459243, -0.5578149944602171, 0.2813910456659647],
      [-0.0405757452148008, 1.112286803280317, -0.0717110580655164],
      [-0.0763729366746601, -0.4214933324022432, 1.5869240198367816],
    ],
    lms,
  );
}

function labToXyz(l, a, b) {
  const kappa = 24389 / 27;
  const epsilon = 216 / 24389;
  const fy = (l + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;
  const inv = (f) => (f ** 3 > epsilon ? f ** 3 : (116 * f - 16) / kappa);
  const y = l > kappa * epsilon ? fy ** 3 : l / kappa;
  return dot(D50_TO_D65, [inv(fx) * D50_WHITE[0], y, inv(fz) * D50_WHITE[2]]);
}

function xyzToSrgb(xyz) {
  const rgb = dot(XYZ_TO_LINEAR_SRGB, xyz).map(linearToSrgb);
  // Rounding noise at the edge of the gamut is not clipping.
  const clipped = rgb.some((v) => v < -0.0005 || v > 1.0005);
  const [r, g, b] = rgb.map((v) => clamp(v, 0, 1) * 255);
  return clipped ? { r, g, b, clipped } : { r, g, b };
}

/** A number or percentage channel. `full` is the value of 100%. `none` is 0. */
function number(c, full, original) {
  if (c === "none") return 0;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?%?$/.test(c)) throw new Error(`Cannot read channel "${c}" in "${original}"`);
  const v = parseFloat(c);
  return c.endsWith("%") ? (v / 100) * full : v;
}

const ANGLE = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };

/** A hue in degrees. Accepts a bare number, deg, grad, rad, turn and none. */
function hue(c, original) {
  if (c === "none") return 0;
  const m = c.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(deg|grad|rad|turn)?$/);
  if (!m) throw new Error(`Cannot read hue in "${original}"`);
  return Number(m[1]) * ANGLE[m[2] ?? "deg"];
}

function parseHex(s, original) {
  const hex = s.slice(1);
  if (!/^[0-9a-f]+$/.test(hex) || ![3, 4, 6, 8].includes(hex.length)) {
    throw new Error(`Cannot read hex color "${original}"`);
  }
  const full = hex.length <= 4 ? [...hex].map((c) => c + c).join("") : hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const a = full.length === 8 ? parseInt(full.slice(6, 8), 16) / 255 : 1;
  return { r, g, b, a };
}

function parseRgbChannel(c, original) {
  if (c === "none") return 0;
  if (c.endsWith("%")) return clamp((parseFloat(c) / 100) * 255, 0, 255);
  const v = parseFloat(c);
  if (Number.isNaN(v)) throw new Error(`Cannot read channel "${c}" in "${original}"`);
  return clamp(v, 0, 255);
}

function parseAlpha(c, original) {
  if (c === "none") return 0;
  const v = c.endsWith("%") ? parseFloat(c) / 100 : parseFloat(c);
  if (Number.isNaN(v)) throw new Error(`Cannot read alpha "${c}" in "${original}"`);
  return clamp(v, 0, 1);
}

function parsePercent(c, original) {
  if (c === "none") return 0;
  const v = parseFloat(c);
  if (Number.isNaN(v)) throw new Error(`Cannot read percentage "${c}" in "${original}"`);
  return clamp(v / 100, 0, 1);
}

function hslToRgb(h, s, l) {
  const deg = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((deg / 60) % 2) - 1));
  const m = l - c / 2;
  const [r1, g1, b1] =
    deg < 60 ? [c, x, 0] :
    deg < 120 ? [x, c, 0] :
    deg < 180 ? [0, c, x] :
    deg < 240 ? [0, x, c] :
    deg < 300 ? [x, 0, c] : [c, 0, x];
  return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255 };
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

/** Composite a color with alpha over an opaque backdrop (simple source-over in sRGB). */
export function composite(fg, backdrop) {
  if (backdrop.a < 1) {
    throw new Error("The backdrop must be opaque. Composite it over its own background first.");
  }
  const a = fg.a;
  return {
    r: fg.r * a + backdrop.r * (1 - a),
    g: fg.g * a + backdrop.g * (1 - a),
    b: fg.b * a + backdrop.b * (1 - a),
    a: 1,
  };
}

/** Format an opaque color as #rrggbb. */
export function toHex({ r, g, b }) {
  return "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
}

// ---------------------------------------------------------------------------
// WCAG 2.2 contrast ratio
// Source: WCAG 2.2, definitions of "relative luminance" and "contrast ratio"
// https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
// The linearization threshold 0.04045 is the value in the current sRGB definition
// that WCAG 2.2 links to (the older 0.03928 gives the same result for 8-bit colors).
// ---------------------------------------------------------------------------

const WCAG_LINEAR_THRESHOLD = 0.04045;
const WCAG_R = 0.2126;
const WCAG_G = 0.7152;
const WCAG_B = 0.0722;

/** WCAG relative luminance of an opaque color, 0..1. */
export function relativeLuminance({ r, g, b }) {
  const lin = (v) => {
    const c = v / 255;
    return c <= WCAG_LINEAR_THRESHOLD ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return WCAG_R * lin(r) + WCAG_G * lin(g) + WCAG_B * lin(b);
}

/** WCAG contrast ratio between two opaque colors, 1..21. Order does not matter. */
export function wcagRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * WCAG 2.2 thresholds.
 * 1.4.3 Contrast (Minimum), AA: 4.5:1 for text, 3:1 for large text.
 * 1.4.6 Contrast (Enhanced), AAA: 7:1 for text, 4.5:1 for large text.
 * 1.4.11 Non-text Contrast, AA: 3:1 for UI components and graphical objects.
 * Large text: at least 18pt (24 CSS px), or at least 14pt (about 18.66 CSS px) and bold.
 */
export const WCAG_THRESHOLDS = {
  text: { AA: 4.5, AAA: 7 },
  large: { AA: 3, AAA: 4.5 },
  ui: { AA: 3 },
};

/** Whether text of this size and weight counts as large text under WCAG. */
export function isLargeText(px, weight = 400) {
  if (px >= 24) return true;
  return weight >= 700 && px >= 18.66;
}

// ---------------------------------------------------------------------------
// APCA lightness contrast (Lc)
// Source: APCA-W3 0.0.98G-4g constants, published by Myndex Research in the
// apca-w3 reference implementation (https://github.com/Myndex/apca-w3).
// APCA is a candidate method for WCAG 3. It is informational here: WCAG 2.2
// is the pass bar. Output is signed: positive for dark text on a light
// background, negative for light text on a dark background.
// ---------------------------------------------------------------------------

const APCA = {
  mainTRC: 2.4,
  sRco: 0.2126729,
  sGco: 0.7151522,
  sBco: 0.072175,
  normBG: 0.56,
  normTXT: 0.57,
  revTXT: 0.62,
  revBG: 0.65,
  blkThrs: 0.022,
  blkClmp: 1.414,
  scaleBoW: 1.14,
  scaleWoB: 1.14,
  loBoWoffset: 0.027,
  loWoBoffset: 0.027,
  deltaYmin: 0.0005,
  loClip: 0.1,
};

function apcaY({ r, g, b }) {
  return (
    APCA.sRco * (r / 255) ** APCA.mainTRC +
    APCA.sGco * (g / 255) ** APCA.mainTRC +
    APCA.sBco * (b / 255) ** APCA.mainTRC
  );
}

/** APCA Lc for text color on background color, both opaque. Roughly -108..106. */
export function apcaLc(text, background) {
  let yTxt = apcaY(text);
  let yBg = apcaY(background);
  const softClamp = (y) => (y > APCA.blkThrs ? y : y + (APCA.blkThrs - y) ** APCA.blkClmp);
  yTxt = softClamp(yTxt);
  yBg = softClamp(yBg);

  if (Math.abs(yBg - yTxt) < APCA.deltaYmin) return 0;

  let out;
  if (yBg > yTxt) {
    const sapc = (yBg ** APCA.normBG - yTxt ** APCA.normTXT) * APCA.scaleBoW;
    out = sapc < APCA.loClip ? 0 : sapc - APCA.loBoWoffset;
  } else {
    const sapc = (yBg ** APCA.revBG - yTxt ** APCA.revTXT) * APCA.scaleWoB;
    out = sapc > -APCA.loClip ? 0 : sapc + APCA.loWoBoffset;
  }
  return out * 100;
}

/**
 * Evaluate one foreground and background pair.
 * kind: "text" (normal text), "large" (large text) or "ui" (non-text: borders, icons, focus rings).
 * Background may not be translucent unless a backdrop is given.
 */
export function evaluatePair(fgInput, bgInput, { kind = "text", backdrop = "#ffffff" } = {}) {
  if (!WCAG_THRESHOLDS[kind]) throw new Error(`Unknown kind "${kind}". Use text, large or ui.`);
  const base = parseColor(backdrop);
  if (base.a < 1) throw new Error("The backdrop must be an opaque color.");
  let bg = parseColor(bgInput);
  const bgClipped = bg.clipped;
  const bgWasTranslucent = bg.a < 1;
  if (bgWasTranslucent) bg = composite(bg, base);
  let fg = parseColor(fgInput);
  const fgClipped = fg.clipped;
  const fgWasTranslucent = fg.a < 1;
  if (fgWasTranslucent) fg = composite(fg, bg);

  const ratio = wcagRatio(fg, bg);
  const thresholds = WCAG_THRESHOLDS[kind];
  return {
    foreground: fgInput,
    background: bgInput,
    kind,
    resolvedForeground: toHex(fg),
    resolvedBackground: toHex(bg),
    composited: fgWasTranslucent || bgWasTranslucent,
    clipped: Boolean(fgClipped || bgClipped),
    ratio,
    passAA: ratio >= thresholds.AA,
    passAAA: thresholds.AAA === undefined ? null : ratio >= thresholds.AAA,
    requiredAA: thresholds.AA,
    apcaLc: apcaLc(fg, bg),
  };
}

/**
 * Format a ratio for display without ever rounding a failure up into a pass.
 * 4.4999 shows as 4.49, not 4.50.
 */
export function formatRatio(ratio) {
  return (Math.floor(ratio * 100) / 100).toFixed(2);
}
