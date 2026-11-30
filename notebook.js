const M = globalThis.Margin, U = globalThis.MarginUI;
const style = U.el('style'); style.textContent = U.css; document.head.prepend(style);
const app = document.querySelector('#app');
const header = U.el('header', 'top'); header.append(U.el('p', 'eyebrow', 'Line Notes / Review'), U.el('h1', '', 'Your thoughts, connected.'), U.el('p', 'muted subtitle intro', 'Revisit a passage. Follow a question. See ideas you keep coming back to.'));
const stats = U.el('div', 'row stats'); header.append(stats);
const tools = U.el('section', 'tools'); const filter = U.filters(render); const actions = U.el('div', 'row');
const message = U.el('div', 'message'); message.setAttribute('role', 'status');
const editor = U.el('section', 'editor'); editor.hidden = true;
const list = U.el('div', 'list'), groupsView = U.el('div', 'groups'); groupsView.hidden = true;
let notes = [], mode = 'notes', draft = null, groupingRequest = 0, worker;
const views = U.el('div', 'row between'), tabs = U.el('div', 'segments'); tabs.setAttribute('aria-label', 'Review view');
const notesTab = U.button('All thoughts', () => { mode = 'notes'; render(); });
const groupsTab = U.button('Related ideas', () => { mode = 'groups'; render(); }); tabs.append(notesTab, groupsTab);
const tightness = U.el('select'); tightness.setAttribute('aria-label', 'Grouping strength');
for (const [value, label] of [['.32', 'Closer matches'], ['.22', 'Balanced grouping'], ['.14', 'Broader connections']]) { const option = U.el('option', '', label); option.value = value; tightness.append(option); }
 tightness.value = '.22'; tightness.addEventListener('change', render); tightness.hidden = true; views.append(tabs, tightness);
function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type })); const a = U.el('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
actions.append(U.button('Export backup ↓', async () => {
  try { const latest = await M.all(); download('line-notes-backup.json', JSON.stringify({ app: 'margin', version: 2, exportedAt: new Date().toISOString(), notes: latest }, null, 2), 'application/json'); message.textContent = `Exported ${latest.length} thoughts.`; }
  catch (err) { message.textContent = `Export failed: ${err.message}`; }
}));
const file = U.el('input'); file.type = 'file'; file.accept = '.json,application/json'; file.hidden = true;
actions.append(U.button('Import backup ↑', () => file.click()), file, U.button('How it works', () => { help.hidden = !help.hidden; }));
file.addEventListener('change', async () => {
  try {
    const selectedFile = file.files[0]; if (!selectedFile) return;
    if (selectedFile.size > 9 * 1024 * 1024) throw new Error('Backup exceeds the 9 MB import limit.');
    const data = JSON.parse(await selectedFile.text());
    if (data.app !== 'margin' || ![1, 2].includes(data.version) || !Array.isArray(data.notes)) throw new Error('Choose a Line Notes or original Margin backup.');
    const incoming = data.notes.map(M.validate);
    if (new Set(incoming.map(n => n.id)).size !== incoming.length) throw new Error('Backup contains duplicate note IDs.');
    const existing = new Map((await M.all()).map(n => [n.id, n])); const changes = {};
    for (const note of incoming) { const old = existing.get(note.id); if (!old || Date.parse(note.updatedAt) > Date.parse(old.updatedAt)) changes['margin-note:' + note.id] = note; }
    await chrome.storage.local.set(changes); await refresh(); message.textContent = `Imported ${Object.keys(changes).length} new or newer thoughts. Existing newer notes were kept.`;
  } catch (err) { message.textContent = `Import failed: ${err.message}`; }
  finally { file.value = ''; }
});
const help = U.el('div', 'help'); help.hidden = !new URLSearchParams(location.search).has('help');
help.append(U.el('h2', '', 'Right where the thought begins.'), U.el('p', '', 'Click the extension icon (or Alt+Shift+M) to toggle the page’s notes margin. Select a passage and use the floating Comment, Question, or Highlight toolbar—no right-click needed. Highlight saves only the selected passage. Comment and Question open a note beside that line. Thoughts autosave after a short pause. Hover over a saved highlight to preview it; click to revisit it. Use Answer on a question to start typing an answer immediately. Answers autosave and update the question’s status automatically; Edit answer lets you revise it. Created and updated dates and edit history help you review how your thinking changed. With two Question/Both notes on a page, “Link to a question” connects a note as related or as an answer. Connections appear on both notes; linking an answer marks the question answered automatically, and “No link” removes the connection. Small marks on the right show comment locations across the page; click a mark to jump there. Collapse the notes column with × or the page-edge button. Escape closes a note; unsaved edits are protected.'), U.el('p', '', 'Highlights restore automatically when you return in this Chrome profile. Wait for “Saved in this browser” before closing the tab. For local HTML files, enable “Allow access to file URLs” in the extension’s Details at chrome://extensions. Browser settings pages, the Chrome Web Store, PDFs, and embedded frames are not supported.'), U.el('p', '', 'Related ideas uses shared words in your comments, answers, and highlighted passages to suggest groups. Same-passage notes stay together. It works best with English text and cannot reliably understand synonyms, nuance, or contradictions. Each recap quotes your own writing; it does not invent an answer. Search and filters determine which notes are grouped.'), U.el('p', '', 'Everything runs on this device. No LLM, API key, external requests, or automatic Google/GitHub sync. Export a backup before uninstalling. Original Margin notes and backups are supported.'));
tools.append(views, filter.row, actions, help); app.append(header, tools, editor, message, list, groupsView, U.el('footer', 'footer', 'Stored on this device · Grouped locally · Your words stay yours'));
function edit(note, { answerMode = false } = {}) {
  if (draft?.isDirty()) { message.textContent = 'Finish or close your current edit before opening another thought.'; editor.scrollIntoView({ block: 'center' }); return; }
  draft?.dispose();
  draft = U.editor(editor, note, async updated => { await M.save(updated); draft = null; editor.hidden = true; message.textContent = 'Thought updated.'; await refresh(); }, closeEditor, { notes, answerMode });
  function closeEditor() {
    const editing = draft;
    if (editing?.isSaving()) { editing.settled().then(() => { if (draft === editing) closeEditor(); }); return; }
    if (editing?.isDirty()) {
      const prompt = U.el('div', 'row'); prompt.append(U.el('span', '', 'Discard your unsaved changes?'), U.button('Keep writing', () => { message.replaceChildren(); }), U.button('Discard', () => { draft?.dispose(); draft = null; editor.hidden = true; message.replaceChildren(); })); message.replaceChildren(prompt);
    } else { draft?.dispose(); draft = null; editor.hidden = true; }
  }
  editor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function revealNote(note) {
  mode = 'notes'; filter.search.value = ''; filter.filter.value = 'all'; render();
  const card = [...list.children].find(item => item.dataset.noteId === note.id);
  if (card) { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); card.tabIndex = -1; card.focus({ preventScroll: true }); }
}
function noteCard(note) { return U.card(note, { notes, openNote: revealNote, source: true, edit, remove: async n => { await M.remove(n.id); await refresh(); } }); }
function focusNote(id) {
  const found = [...groupsView.querySelectorAll('article')].find(a => a.dataset.noteId === id);
  if (found) {
    const details = found.closest('details'); if (details) details.open = true;
    found.scrollIntoView({ behavior: 'smooth', block: 'center' }); found.tabIndex = -1; found.focus({ preventScroll: true });
  }
}
function quoteList(container, label, excerpts, limit = 3) {
  if (!excerpts.length) return;
  container.append(U.el('h3', 'digest-label', label));
  for (const excerpt of excerpts.slice(0, limit)) {
    const quote = U.el('blockquote', 'digest-quote'); quote.append(U.el('p', '', excerpt.text), U.button('View note ↗', () => focusNote(excerpt.id), 'text-button')); container.append(quote);
  }
  if (excerpts.length > limit) container.append(U.el('p', 'muted', `+ ${excerpts.length - limit} more in the source notes below`));
}
function renderGroups(groups, visible) {
  groupsView.replaceChildren();
  const explain = U.el('p', 'group-explain', 'A local recap in your own words. Suggested groups use shared wording and passages; they may miss connections.'); groupsView.append(explain);
  if (!groups.length) { groupsView.append(U.el('div', 'empty', 'Add a few thoughts, or try a different filter, to see connections.')); return; }
  const notesById = new Map(visible.map(n => [n.id, n]));
  for (const group of groups) {
    const section = U.el('section', 'idea-group');
    const top = U.el('div', 'row between'); top.append(U.el('h2', '', group.title), U.el('span', 'muted', `${group.noteIds.length} thought${group.noteIds.length === 1 ? '' : 's'} · ${group.pageCount} page${group.pageCount === 1 ? '' : 's'}`));
    section.append(top, U.el('p', 'muted subtitle', group.reason));
    const digest = U.el('div', 'digest'); quoteList(digest, 'Your thinking — excerpts', group.excerpts.filter(e => !group.questions.some(q => q.id === e.id)));
    quoteList(digest, `${group.questions.length} open question${group.questions.length === 1 ? '' : 's'}`, group.questions, 2);
    quoteList(digest, 'What you added later', group.answers, 2); section.append(digest);
    const details = U.el('details', 'group-sources'); details.append(U.el('summary', '', `Read ${group.noteIds.length} source note${group.noteIds.length === 1 ? '' : 's'}`));
    const cards = U.el('div', 'source-grid');
    for (const id of group.noteIds) if (notesById.has(id)) cards.append(noteCard(notesById.get(id))); details.append(cards); section.append(details); groupsView.append(section);
  }
}
function groupNotes(visible) {
  const requestId = ++groupingRequest; groupsView.replaceChildren(U.el('p', 'group-explain', 'Connecting your thoughts on this device…'));
  try {
    if (!worker) {
      worker = new Worker('cluster-worker.js');
      worker.onerror = () => { worker.terminate(); worker = null; groupsView.replaceChildren(U.el('p', 'group-explain', 'Grouping could not start. Reload this review page to try again. Your notes are still available in All thoughts.')); };
    }
    worker.onmessage = ({ data }) => {
      if (data.requestId !== groupingRequest || mode !== 'groups') return;
      if (data.error) { groupsView.replaceChildren(U.el('p', 'group-explain', `Could not group thoughts: ${data.error}`)); return; }
      renderGroups(data.groups, visible);
    };
    worker.postMessage({ requestId, notes: visible, threshold: Number(tightness.value) });
  } catch (err) { groupsView.replaceChildren(U.el('p', 'group-explain', `Could not start local grouping: ${err.message}`)); }
}
function render() {
  stats.replaceChildren();
  for (const [count, label] of [[notes.length, 'thoughts'], [notes.filter(n => U.hasQuestion(n) && n.status === 'open').length, 'open questions'], [notes.filter(n => U.hasQuestion(n) && n.status === 'answered').length, 'answered']]) {
    const stat = U.el('div', 'stat'); stat.append(U.el('strong', '', String(count)), U.el('span', '', label)); stats.append(stat);
  }
  notesTab.setAttribute('aria-pressed', String(mode === 'notes')); groupsTab.setAttribute('aria-pressed', String(mode === 'groups'));
  list.hidden = mode !== 'notes'; groupsView.hidden = mode !== 'groups'; tightness.hidden = mode !== 'groups';
  const visible = notes.filter(n => M.matches(n, filter.search.value, filter.filter.value));
  if (mode === 'groups') { list.replaceChildren(); groupNotes(visible.filter(n => n.kind !== 'highlight')); return; }
  groupingRequest++; groupsView.replaceChildren(); list.replaceChildren();
  for (const note of visible) list.append(noteCard(note));
  if (!visible.length) { const empty = U.el('div', 'empty'); empty.append(U.el('h2', '', notes.length ? 'No matching thoughts.' : 'Start with a line that stays with you.'), U.el('p', '', notes.length ? 'Try a different search or filter.' : 'Highlight a passage, then leave a comment or question.')); list.append(empty); }
}
async function refresh() { try { notes = await M.all(); render(); } catch (err) { message.textContent = `Could not load thoughts: ${err.message}`; } }
chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && Object.keys(changes).some(k => k.startsWith('margin-note:'))) refresh(); });
refresh();
