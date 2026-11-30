# MarginNotes

MarginNotes is a Chrome extension (currently displayed as **Line Notes** in Chrome) for comments and questions attached to your highlights, with a collapsible notes margin on the same HTML page. Select text → **Comment**, **Question**, or **Highlight**. Highlight immediately saves just that passage; Comment and Question open the writing box. Your thought autosaves in this browser after a short pause. The selection toolbar appears automatically on supported HTML pages; no activation click or right-click is needed.

![Notes margin and comment-location marks](preview-margin-and-rail.png)

![Automatic selection toolbar](preview-automatic-toolbar.png)

![Hover to read a saved comment](preview-hover-comment.png)

## Install or update

**Already loaded the earlier Margin extension from this folder?** Open `chrome://extensions`, click **Reload** on its card, and refresh any pages you were annotating. Version 2.4 replaces Both with a one-click Highlight action; version 2.3 added optional question connections; version 2.2 introduced automatic page access; approve Chrome’s updated site-access request if shown, and allow access on the sites where you want automatic annotations. It appears as **Line Notes**. Keep using this same folder to preserve the extension ID and stored notes. Existing questions remain questions; old notes appear as comments.

**New installation:** open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and choose the downloaded repository folder containing `manifest.json`. Pin **Line Notes** from Chrome’s Extensions menu. For local HTML files, enable **Allow access to file URLs** in the extension’s Details.

Official installation guide: https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked

The folder name and internal storage keys are retained for compatibility with the original version. You do not need to change them.

## While reading

1. Open a supported HTML page. Line Notes loads automatically with the notes column collapsed. Click the extension icon, page-edge button, or **Alt+Shift+M** to toggle the column.
2. Select a passage. A compact, icons-only toolbar appears beside the selection (hover over an icon for its label): **Comment**, **Question**, or **Highlight**. **Highlight** immediately colors only the selected passage, without an editor, hover note, or inline marker. It persists in the browser; use the notes column or Review to find or delete it. You can also right-click selected text → **Comment / question on this passage**.
3. Write your thought. It autosaves after an 800 ms pause; **Saved in this browser** confirms completion. **Done** saves immediately and closes the editor. A small marker appears just above the end of the highlighted line.
4. Hover over the highlighted text or its marker to preview the thought and its dates. Hover previews stay 260 px wide and at most 180 px tall, with internal scrolling for long notes; only very small windows constrain them further. Click to reopen it. **Answer** opens a focused answer box immediately, from a question’s card, hover preview, or the side panel. Type your answer and it autosaves; the question becomes **Answered** automatically. **Edit answer** updates it later. **Edit / reply** remains available for changing the question or adding a comment follow-up.
5. Close the popover with **Close**, ×, Escape, or a click outside. Saved changes are kept. Pending unsaved edits require an explicit discard, so an accidental click does not erase your writing.
6. Created and updated dates appear on saved notes. **Edit history** keeps the earlier version when you return to edit a note, including its answer and status. Autosaves within one editing session are grouped into a single revision.

The popover and marker follow the passage on scroll and resize. When the passage is off-screen, its popover hides and reappears when it returns. Notes on overlapping passages can be opened from the highlight; nearby markers combine into a count with previous/next controls. Highlights do not rewrite the original HTML.

![Answer a question directly](preview-quick-answer.png)

### Connect a thought to a question

When a page has at least two **Question** entries (earlier **Both** entries also count) (including the one you are writing), the editor offers a collapsed **Link to a question** control. Choose another question on that page, then **Relates to this question** or **Answers this question**. A comment can also link once the page has two questions.

There is one optional connection per note. It autosaves with your writing and appears on both notes; click the linked thought to revisit it. Select **No link** to remove it. Choosing **Answers this question** automatically marks the linked question answered; **Related** does not. Removing the last answer or answer link reopens it automatically, unless another answer remains. Older manually resolved questions keep their saved status. Existing connections stay editable if the question count drops. If a linked note is deleted, its saved question text remains as an unavailable reference. Links and link changes are included in backups and edit history.

![Linking a thought to a question](preview-question-link.png)

### The right-hand margin and location marks

- The page-edge button, extension icon, or keyboard shortcut toggles the notes margin. × collapses it. Small comment-location marks remain at the right edge on supported pages.
- The margin lists all notes for this page in passage order, with search and type/status filters. **Find passage** jumps to the highlighted line; **Edit / reply** opens its editor on the same page.
- Colored marks at the right edge show comment positions across the whole document, including notes outside the current viewport. Click a mark to jump to its passage. This only navigates: it does not open the notes column or a note popover, and leaves the column’s current open/closed state unchanged. Closely spaced marks combine. There is no added scrollbar track or viewport thumb; the space between marks stays clear.
- On desktop, opening the margin temporarily limits the page root’s width to make room for the column. Closing it restores the previous inline maximum width. Sites with fixed-width or fixed-position layouts may not fully reflow; collapse the column to read those areas. On narrow screens the column overlays the page.
- The margin is for the current page. **All pages / related ideas** opens the existing cross-page review and private grouping view.

On a later visit, reload, or browser restart, highlights and notes restore automatically at the same URL in this Chrome profile. If Chrome is configured to allow this extension only “On click,” change its site access to allow automatic loading on your chosen sites. The shortcut can be changed at `chrome://extensions/shortcuts`.

## Review related ideas locally

Open the notes margin and click **All pages / related ideas**, or right-click the extension icon → **Review your thoughts**. Individual notes also have a **Page notes** button to open the margin without leaving the page.

- **All thoughts** searches your comments, questions, highlighted passages, and follow-ups across pages. Earlier **Both** notes still appear in comment and question filters. Use **Highlights** to review plain highlighted passages; these are excluded from thought grouping.
- **Related ideas** suggests groups using shared words in your thoughts, follow-ups, and highlighted passages. Same-passage notes stay together, even if they disagree.
- Each group includes representative excerpts, open questions, and later follow-ups. **View note** opens the corresponding source note. All original notes remain accessible.
- Use **Closer matches**, **Balanced grouping**, or **Broader connections** to adjust grouping. Search and filters define the current grouping scope.

This is **local text-similarity grouping and an extractive recap**, not an LLM summary. There are no API calls, model downloads, or invented answers. It works best with English wording and can miss semantic connections, synonyms, and nuance. A group indicates possible relatedness, not agreement. Optional LLM support is a future extension; no API key or remote service is configured now.

Implementation: Unicode word segmentation, stop-word filtering, weighted TF–IDF features, cosine similarity, and incremental centroid groups run in a background web worker. Passages get less weight than your own writing. At least two shared terms are required for a topic match, except when notes refer to the same passage. The worker returns original note IDs with every excerpt; the UI quotes the original text. The pure grouping function is isolated in `clusters.js` so a future opt-in semantic provider can be added without changing stored notes.

## Storage, backups, and limits

Everything stays in `chrome.storage.local` in this Chrome profile: URLs, page titles, selected passages, your writing, answers, timestamps, and earlier edit versions. The original webpage or HTML file is not modified. There is no automatic Google or GitHub sync. **Export backup** creates a JSON file; **Import backup** accepts current version 2 and original Margin version 1 backups. Import validates the entire file before writing and keeps the newer copy of each ID. Export before uninstalling or changing browser profiles; uninstalling removes local extension storage. Save failures leave the editor open with an error.

Permissions: static content scripts load on HTTP, HTTPS, and permitted local-file pages so selection controls and saved highlights work automatically. Chrome may describe this as reading and changing website data. `activeTab` and `scripting` also support toolbar activation; `storage` persists notes; `contextMenus` provides optional right-click commands. No browsing-history API or external service is used. User text is inserted as text, never executable HTML.

Unsupported: Chrome settings pages, Chrome Web Store pages, built-in PDF viewers, iframe text, canvas text, editable fields, and shadow-root text. A changed or removed passage may no longer match; its original quote and note remain in Review. Exact quotes plus surrounding context help distinguish repeated passages. URLs include query strings and fragments, so different hash routes are separate pages. Moving a local file changes its page identity. Dynamic content is re-anchored after DOM changes. Wait for **Saved in this browser** before closing or reloading a tab; changes made within the short autosave delay can still be lost on a full reload or closure. Saved notes survive reloads and browser restarts. Unsaved drafts survive in-page route changes while this script is running. Very long selected passages are limited to 20,000 characters.

## GitHub / distribution

This repository contains the standalone extension source. Download or clone it, then load the folder containing `manifest.json` as an unpacked Chrome extension. No build step, account, API key, backend, or third-party runtime dependency is needed. GitHub hosts the code; it does not sync your notes. Chrome Web Store publication remains a separate developer-account and submission step. This extension has not been published there.

## Development and validation

Run the storage, migration, filtering, anchoring, and grouping tests:

```sh
node --test tests/*.test.cjs
```

Optional browser workflow test:

```sh
PLAYWRIGHT_PATH=/path/to/playwright CHROME_PATH=/path/to/chrome node tests/browser.cjs
```

This needs Playwright as a development tool only. On macOS, Chrome defaults to `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`. The test starts a temporary localhost fixture server and a clean headless browser, exercises real DOM and web-worker behavior with simulated extension storage/messaging, and writes screenshots to this folder. It checks margin toggle messages, restoring page width, off-screen rail navigation, sidebar filtering and passage jumps, the floating toolbar, inline editing, reload persistence, scrolling, repeated-passage reattachment, direct highlight clicks, unsaved-draft protection, narrow-screen layout, cross-element selection, type/status filters, local grouping and source links, backup validation, deletion, and no external requests.

The real unpacked-extension test uses Chrome’s extension storage and content-script installation directly:

```sh
PLAYWRIGHT_PATH=/path/to/playwright CHROME_PATH=/path/to/chrome node tests/extension.cjs
```

It also verifies plain highlights without an editor or hover note, persistence and deletion, the two-question threshold, related/answer links, navigation in both directions, review links, and removing a connection. It verifies automatic startup without icon activation, an actual drag selection, autosave without clicking Done, hover previews, dated edit history, local HTML, and restoring saved notes after restarting Chrome with the same temporary profile. Development extensions loaded through CDP are registered again on the second launch with the same ID. It requires a Chrome build supporting the Extensions CDP domain.

**Validation boundary:** Chrome’s visible installation/site-access prompts and browser-toolbar button still require manual verification. Reload the extension and refresh existing pages after code changes.

Files: `background.js` activates the extension; `core.js` validates and stores notes; `ui.js` provides safe shared DOM components; `content.js` handles highlights and passage-attached UI; `notebook.*` provides review/backups; `clusters.js` and `cluster-worker.js` perform local grouping.
