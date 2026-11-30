# Scarlet Strike

Ohio State themed Chrome extension that crosses out every M on every page (scarlet strikethrough). Toggle it and see the page's M count from the toolbar popup.

## Install

1. Open `chrome://extensions` and turn on Developer mode.
2. Click **Load unpacked** and pick this folder.

## Notes

- Skips inputs, text areas, editable areas, scripts, and styles so typing is not affected.
- Picks the strike color per text run from the text and the background behind it (`color.js`): always the most visible red (scarlet, or bright scarlet on dark pages); gray only for red text or red backgrounds. Recolors when the page switches theme.
- Watches the page for new content, so M's added later get struck too.
- Turning it off restores the original text on open tabs.
- Icons are generated: `python3 scripts/make-icons.py` (needs Pillow).
