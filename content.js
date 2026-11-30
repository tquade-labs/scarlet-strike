// One wrapper per text node keeps it a single flex/grid item; each M inside gets its own tag.
const WRAPPER_TAG = 'scarlet-strike';
const MARK_TAG = 'scarlet-m';
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'SVG', 'MATH']);
const M_PATTERN = /[mM]/;
const COLOR_VAR = '--scarlet-strike-color';

let observer = null;
let themeObserver = null;
const darkScheme = matchMedia('(prefers-color-scheme: dark)');

function shouldSkip(textNode) {
  const parent = textNode.parentElement;
  if (!parent || parent.closest(WRAPPER_TAG)) return true;
  if (parent.closest('[contenteditable=""], [contenteditable="true"]')) return true;
  for (let el = parent; el; el = el.parentElement) {
    if (SKIP_TAGS.has(el.tagName.toUpperCase())) return true;
  }
  return false;
}

function strikeTextNode(textNode, color) {
  const text = textNode.nodeValue;
  const wrapper = document.createElement(WRAPPER_TAG);
  wrapper.style.setProperty(COLOR_VAR, color);
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== 'm' && text[i] !== 'M') continue;
    if (i > start) wrapper.append(text.slice(start, i));
    const mark = document.createElement(MARK_TAG);
    mark.textContent = text[i];
    wrapper.append(mark);
    start = i + 1;
  }
  if (start < text.length) wrapper.append(text.slice(start));
  textNode.replaceWith(wrapper);
}

const isTarget = (node) => M_PATTERN.test(node.nodeValue) && !shouldSkip(node);

/** Picks a color per distinct element; read everything before any DOM write to avoid repeated style recalcs. */
function colorsByElement(elements) {
  const colors = new Map();
  for (const el of elements) if (!colors.has(el)) colors.set(el, strikeColorFor(el));
  return colors;
}

/** Wraps every m/M in text under `root` with a strikethrough tag colored for its surroundings. */
function strike(root) {
  const nodes = [];
  if (root.nodeType === Node.TEXT_NODE) {
    if (isTarget(root)) nodes.push(root);
  } else if (root.nodeType === Node.ELEMENT_NODE || root.nodeType === Node.DOCUMENT_NODE) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => (isTarget(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    while (walker.nextNode()) nodes.push(walker.currentNode);
  }
  const colors = colorsByElement(nodes.map((node) => node.parentElement));
  nodes.forEach((node) => strikeTextNode(node, colors.get(node.parentElement)));
}

/** Re-picks every strike color, e.g. after the page switches to dark mode. */
function recolorAll() {
  const wrappers = [...document.querySelectorAll(WRAPPER_TAG)];
  const colors = colorsByElement(wrappers.map((wrapper) => wrapper.parentElement));
  wrappers.forEach((wrapper) => wrapper.style.setProperty(COLOR_VAR, colors.get(wrapper.parentElement)));
}

// Mid-fade colors are wrong, so pick again once a theme fade settles.
function onTransitionEnd(event) {
  if (event.propertyName === 'background-color' || event.propertyName === 'color') recolorAll();
}

function unstrike() {
  const parents = new Set();
  document.querySelectorAll(WRAPPER_TAG).forEach((wrapper) => {
    parents.add(wrapper.parentNode);
    wrapper.replaceWith(wrapper.textContent);
  });
  parents.forEach((parent) => parent?.normalize());
}

function enable() {
  if (observer) return;
  strike(document.body);
  observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') strike(mutation.target);
      else mutation.addedNodes.forEach(strike);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });

  themeObserver = new MutationObserver(recolorAll);
  for (const el of [document.documentElement, document.body]) {
    themeObserver.observe(el, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] });
  }
  darkScheme.addEventListener('change', recolorAll);
  document.addEventListener('transitionend', onTransitionEnd, true);
}

function disable() {
  observer?.disconnect();
  themeObserver?.disconnect();
  observer = themeObserver = null;
  darkScheme.removeEventListener('change', recolorAll);
  document.removeEventListener('transitionend', onTransitionEnd, true);
  unstrike();
}

const apply = (enabled) => (enabled ? enable() : disable());

chrome.storage.sync.get({ enabled: true }, ({ enabled }) => apply(enabled));
chrome.storage.onChanged.addListener((changes) => {
  if (changes.enabled) apply(changes.enabled.newValue);
});
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message === 'count' && window === window.top) {
    sendResponse(document.querySelectorAll(MARK_TAG).length);
  }
});
