(() => {
  if (globalThis.Margin) return;
  const prefix = 'margin-note:';
  function pageKey(url) {
    const parsed = new URL(url);
    if (!['http:', 'https:', 'file:'].includes(parsed.protocol)) throw new Error('Unsupported page URL.');
    // Keep fragments: hash routers may represent entirely different articles.
    return parsed.href;
  }
  function link(value, ownerId) {
    if (value == null) return null;
    if (typeof value !== 'object' || typeof value.questionId !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(value.questionId) || value.questionId === ownerId || !['answers', 'related'].includes(value.relation) || typeof value.questionText !== 'string' || !value.questionText.trim() || value.questionText.length > 100000) throw new Error('Invalid question link.');
    return { questionId: value.questionId, relation: value.relation, questionText: value.questionText };
  }
  function revision(value) {
    if (!value || typeof value !== 'object' || !['text', 'answer', 'updatedAt'].every(k => typeof value[k] === 'string' && value[k].length <= 100000) || (!value.text.trim() && value.kind !== 'highlight') || !Number.isFinite(Date.parse(value.updatedAt)) || !['comment', 'note', 'question', 'both', 'highlight'].includes(value.kind) || !['open', 'answered'].includes(value.status)) throw new Error('Invalid saved revision.');
    return { text: value.text, answer: value.answer, kind: value.kind === 'note' ? 'comment' : value.kind, status: value.status, updatedAt: value.updatedAt, link: link(value.link) };
  }
  function validate(note) {
    if (!note || typeof note !== 'object') throw new Error('Invalid note.');
    for (const key of ['id', 'url', 'title', 'text', 'answer', 'createdAt', 'updatedAt']) {
      if (typeof note[key] !== 'string' || note[key].length > 100000) throw new Error(`Invalid ${key}.`);
    }
    if (!/^[a-zA-Z0-9-]{1,80}$/.test(note.id) || (!note.text.trim() && note.kind !== 'highlight')) throw new Error('Invalid note ID or empty note.');
    if (!['question', 'note', 'comment', 'both', 'highlight'].includes(note.kind) || !['open', 'answered'].includes(note.status)) throw new Error('Invalid note type or status.');
    if (!Number.isFinite(Date.parse(note.createdAt)) || !Number.isFinite(Date.parse(note.updatedAt))) throw new Error('Invalid note date.');
    if (note.anchor !== null) {
      if (!note.anchor || !['exact', 'prefix', 'suffix'].every(k => typeof note.anchor[k] === 'string' && note.anchor[k].length <= 20000) || !Number.isInteger(note.anchor.start) || note.anchor.start < 0 || !note.anchor.exact) throw new Error('Invalid passage anchor.');
    }
    if (note.kind === 'highlight' && (!note.anchor || note.text || note.answer || note.link || note.status !== 'open')) throw new Error('A highlight must contain only a passage.');
    if (note.statusMode !== undefined && note.statusMode !== 'auto') throw new Error('Invalid answer status mode.');
    if (note.history !== undefined && !Array.isArray(note.history)) throw new Error('Invalid revision history.');
    if (note.editSession !== undefined && (typeof note.editSession !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(note.editSession))) throw new Error('Invalid edit session.');
    return { id: note.id, url: pageKey(note.url), title: note.title, text: note.text, answer: note.answer, link: link(note.link, note.id),
      history: (note.history || []).map(revision), ...(note.statusMode ? { statusMode: note.statusMode } : {}), ...(note.editSession ? { editSession: note.editSession } : {}),
      createdAt: note.createdAt, updatedAt: note.updatedAt, kind: note.kind === 'note' ? 'comment' : note.kind, status: note.status,
      anchor: note.anchor ? { exact: note.anchor.exact, prefix: note.anchor.prefix, suffix: note.anchor.suffix, start: note.anchor.start } : null };
  }
  async function all() {
    const data = await chrome.storage.local.get(null);
    const notes = Object.entries(data).filter(([k]) => k.startsWith(prefix)).flatMap(([, v]) => {
      try { return [validate(v)]; } catch { return []; }
    });
    const linkedAnswers = new Set(notes.filter(n => n.link?.relation === 'answers').map(n => n.link.questionId));
    return notes.map(note => ['question', 'both'].includes(note.kind) ? { ...note,
      ...(!note.statusMode && !(note.status === 'answered' && !note.answer.trim()) ? { statusMode: 'auto' } : {}),
      status: note.answer.trim() || linkedAnswers.has(note.id) || (note.statusMode !== 'auto' && note.status === 'answered') ? 'answered' : 'open'
    } : note).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  async function save(note, { editSession } = {}) {
    let clean = validate(note);
    const previous = (await chrome.storage.local.get(prefix + clean.id))[prefix + clean.id];
    const old = previous ? validate(previous) : null;
    // Old manual resolutions are preserved until their answer or type is edited.
    if (!old || clean.statusMode === 'auto' || clean.answer !== old.answer || clean.kind !== old.kind) {
      clean.statusMode = 'auto';
      clean.status = ['question', 'both'].includes(clean.kind) && clean.answer.trim() ? 'answered' : 'open';
    } else clean.status = old.status;
    if (old) {
      const changed = ['text', 'answer', 'kind', 'status'].some(k => old[k] !== clean[k]) || JSON.stringify(old.link) !== JSON.stringify(clean.link);
      // Repeated autosaves from one editor session are one revision, not keystroke history.
      const history = changed && (!editSession || old.editSession !== editSession) ? [...old.history, revision(old)] : old.history;
      clean = { ...clean, createdAt: old.createdAt, updatedAt: changed ? new Date().toISOString() : old.updatedAt, history };
    }
    if (editSession) clean.editSession = editSession;
    else delete clean.editSession;
    clean = validate(clean);
    await chrome.storage.local.set({ [prefix + clean.id]: clean });
    return clean;
  }
  function fresh(url, title, anchor = null) {
    const now = new Date().toISOString();
    return { id: crypto.randomUUID(), url: pageKey(url), title, anchor, text: '', answer: '', kind: 'comment', status: 'open', createdAt: now, updatedAt: now };
  }
  function matches(note, query, filter) {
    return (filter === 'all' || (['note', 'comment'].includes(filter) ? ['note', 'comment', 'both'].includes(note.kind) : ['both', 'highlight'].includes(filter) ? note.kind === filter : ['question', 'both'].includes(note.kind) && note.status === filter)) &&
      [note.title, note.url, note.text, note.answer, note.anchor?.exact].join(' ').toLowerCase().includes(query.toLowerCase().trim());
  }
  function locate(text, anchor) {
    const candidates = [];
    for (let p = text.indexOf(anchor.exact); p !== -1; p = text.indexOf(anchor.exact, p + 1)) {
      const before = text.slice(Math.max(0, p - anchor.prefix.length), p);
      const after = text.slice(p + anchor.exact.length, p + anchor.exact.length + anchor.suffix.length);
      const score = (anchor.prefix && before === anchor.prefix ? 2 : 0) + (anchor.suffix && after === anchor.suffix ? 2 : 0);
      candidates.push({ start: p, score, distance: Math.abs(p - anchor.start) });
    }
    candidates.sort((a, b) => b.score - a.score || a.distance - b.distance);
    return candidates[0]?.start ?? -1;
  }
  globalThis.Margin = { pageKey, validate, all, save, fresh, matches, locate,
    remove: id => chrome.storage.local.remove(prefix + id) };
})();
