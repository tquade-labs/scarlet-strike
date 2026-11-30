const checkbox = document.getElementById('enabled');
const status = document.getElementById('status');
const count = document.getElementById('count');
const plural = document.getElementById('plural');

function render(enabled) {
  checkbox.checked = enabled;
  status.textContent = enabled ? 'On' : 'Off';
}

async function refreshCount() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let total = 0;
  try {
    total = (await chrome.tabs.sendMessage(tab.id, 'count')) ?? 0;
  } catch {
    // No content script on this tab (chrome:// pages, the Web Store).
  }
  count.textContent = total;
  plural.hidden = total === 1;
}

chrome.storage.sync.get({ enabled: true }, ({ enabled }) => render(enabled));
refreshCount();

checkbox.addEventListener('change', async () => {
  render(checkbox.checked);
  await chrome.storage.sync.set({ enabled: checkbox.checked });
  setTimeout(refreshCount, 100);
});
