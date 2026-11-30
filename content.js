const MARK_CLASS = 'scarlet-strike-m';
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'SVG', 'MATH']);
const M_PATTERN = /[mM]/;

let observer = null;

function shouldSkip(textNode) {
  const parent = textNode.parentElement;
  if (!parent || parent.classList.contains(MARK_CLASS)) return true;
  if (parent.closest('[contenteditable=""], [contenteditable="true"]')) return true;
  for (let el = parent; el; el = el.parentElement) {
    if (SKIP_TAGS.has(el.tagName.toUpperCase())) return true;
  }
  return false;
}

function strikeTextNode(textNode) {
  const text = textNode.nodeValue;
  const fragment = document.createDocumentFragment();
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== 'm' && text[i] !== 'M') continue;
    if (i > start) fragment.append(text.slice(start, i));
    const span = document.createElement('span');
    span.className = MARK_CLASS;
    span.textContent = text[i];
    fragment.append(span);
    start = i + 1;
  }
  if (start < text.length) fragment.append(text.slice(start));
  textNode.replaceWith(fragment);
}

/** Wraps every m/M in text under `root` with a strikethrough span. */
function strike(root) {
  if (root.nodeType === Node.TEXT_NODE) {
    if (M_PATTERN.test(root.nodeValue) && !shouldSkip(root)) strikeTextNode(root);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      M_PATTERN.test(node.nodeValue) && !shouldSkip(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(strikeTextNode);
}

function unstrike() {
  const parents = new Set();
  document.querySelectorAll(`.${MARK_CLASS}`).forEach((span) => {
    parents.add(span.parentNode);
    span.replaceWith(span.textContent);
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
}

function disable() {
  observer?.disconnect();
  observer = null;
  unstrike();
}

const apply = (enabled) => (enabled ? enable() : disable());

chrome.storage.sync.get({ enabled: true }, ({ enabled }) => apply(enabled));
chrome.storage.onChanged.addListener((changes) => {
  if (changes.enabled) apply(changes.enabled.newValue);
});
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message === 'count' && window === window.top) {
    sendResponse(document.querySelectorAll(`.${MARK_CLASS}`).length);
  }
});
