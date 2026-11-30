// Picks the strikethrough color with the best contrast for the text's background and color.

// Reds always win when one is visible; grays only for red text or red backgrounds.
const REDS = ['#bb0000', '#ff4d4d'];
const GRAYS = ['#666666', '#d0d0d0'];
// WCAG's minimum for non-text graphics such as lines.
const MIN_BG_CONTRAST = 3;
const MIN_TEXT_DISTANCE = 120;
const PAGE_CANVAS = [255, 255, 255, 1];

const parseCache = new Map();
const pixel = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });

/** Resolves any CSS color string (rgb, hex, oklch, ...) to [r, g, b, a] with a in 0..1. */
function parseColor(css) {
  if (!parseCache.has(css)) {
    pixel.clearRect(0, 0, 1, 1);
    pixel.fillStyle = css;
    pixel.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = pixel.getImageData(0, 0, 1, 1).data;
    parseCache.set(css, [r, g, b, a / 255]);
  }
  return parseCache.get(css);
}

function blend(top, bottom) {
  const a = top[3];
  return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)).concat(1);
}

/** The opaque color painted behind `el`, compositing translucent ancestor backgrounds. */
function backgroundOf(el) {
  const layers = [];
  for (let node = el; node; node = node.parentElement) {
    const color = parseColor(getComputedStyle(node).backgroundColor);
    if (color[3] > 0) layers.push(color);
    if (color[3] >= 1) break;
  }
  return layers.reduceRight((below, layer) => blend(layer, below), PAGE_CANVAS);
}

function luminance([r, g, b]) {
  const [R, G, B] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const highestContrast = (colors) => colors.reduce((best, c) => (c.bgContrast > best.bgContrast ? c : best), colors[0]);

/** Strike color for text in `el`: the most visible red, else the most visible gray, else whatever contrasts most. */
function strikeColorFor(el) {
  const bg = backgroundOf(el);
  const text = blend(parseColor(getComputedStyle(el).color), bg);
  const score = (hex) => {
    const rgb = parseColor(hex);
    return { hex, bgContrast: contrast(rgb, bg), textDistance: distance(rgb, text) };
  };
  const visible = (colors) =>
    colors.map(score).filter((c) => c.bgContrast >= MIN_BG_CONTRAST && c.textDistance >= MIN_TEXT_DISTANCE);
  const pick =
    highestContrast(visible(REDS)) ?? highestContrast(visible(GRAYS)) ?? highestContrast([...REDS, ...GRAYS].map(score));
  return pick.hex;
}
