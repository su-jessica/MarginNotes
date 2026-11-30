(() => {
  if (globalThis.MarginUI) return;
  const css = `
    :host{all:initial;color-scheme:light}*{box-sizing:border-box}[hidden]{display:none!important}
    .margin{font:13px/1.5 system-ui,sans-serif;color:#292d27;background:#fffefb;text-align:left;letter-spacing:normal}
    button,input,select,textarea{font:inherit;color:inherit}button,a,input,select,textarea,summary{outline-offset:3px}
    button{cursor:pointer;border:1px solid #dedfd7;background:#fffefb;border-radius:7px;padding:7px 11px}button:hover{background:#eff1e8}button:disabled{opacity:.5;cursor:wait}
    .primary{background:#344a3b;color:white;border-color:#344a3b}.primary:hover{background:#25382b}
    h1,h2,h3,p{margin:0}h1{font:38px/1.15 Georgia,serif;letter-spacing:-1px}h2{font:23px/1.3 Georgia,serif}h3{font-size:15px}
    .eyebrow{font-size:10px;text-transform:uppercase;letter-spacing:1.5px;color:#64715e;font-weight:650}
    .top{padding:24px;border-bottom:1px solid #e5e6de}.row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.between{justify-content:space-between}
    .muted{color:#72766c;font-size:12px}.subtitle{margin-top:8px}.tools{padding:18px 24px;border-bottom:1px solid #e5e6de;display:grid;gap:12px}
    input,select,textarea{width:100%;border:1px solid #d7d9cf;border-radius:7px;padding:9px;background:white}textarea{resize:vertical;min-height:80px}
    label{display:block;font-size:12px;font-weight:500;margin:10px 0 5px}select{width:auto;max-width:100%}.list{padding:20px 24px;display:grid;gap:14px;align-content:start}
    .card{background:#fffefb;border:1px solid #e0e2d8;border-radius:10px;padding:16px;overflow-wrap:anywhere}
    .badge{display:inline-block;padding:2px 7px;border-radius:5px;background:#f7edce;color:#796323;font-size:10px;font-weight:600}
    .answered{background:#e5efdf;color:#3f5e40}.comment,.note{background:#e9edf6;color:#4b5c7d}.highlight{background:#fff0a6;color:#76631e}.both{background:#eee7f6;color:#6a4c80}
    .quote{border-left:2px solid #cebc8c;margin:12px 0;padding:0 0 0 10px;color:#73796a;font:italic 14px/1.5 Georgia,serif;white-space:pre-wrap}
    .body{white-space:pre-wrap;font-size:14px;margin:12px 0}.answer{padding:10px;background:#f0f4eb;border-radius:6px;white-space:pre-wrap;margin:12px 0}.actions{margin-top:12px}.actions button{font-size:12px;padding:5px 8px}
    a{color:#426749}.source{display:block;font-size:12px;margin:10px 0;color:#64745e}.empty{text-align:center;padding:40px 12px;color:#73796a}.empty h2{color:#3f503e;margin-bottom:10px}
    .editor{padding:18px 24px;background:#f9faf5}.editor .quote{max-height:100px;overflow:auto}.editor .row{margin-top:12px}.message{margin:12px 24px;font-size:12px;white-space:pre-wrap}.danger{color:#943e2e}
    .footer{padding:16px 24px;border-top:1px solid #e5e6de;color:#73796a;font-size:11px}
    .segments{display:flex;gap:4px}.segments button{flex:1;font-size:12px;padding:5px 9px;border-color:transparent;background:transparent;white-space:nowrap}.segments button[aria-pressed=true]{background:#eaf0e5;color:#344f36;border-color:#d3dec8}
    details{margin:10px 0}summary{cursor:pointer;font-size:12px;color:#677360}.text-label{margin-top:12px}.text-label span{display:block;margin-bottom:5px}.save-state{font-size:11px;color:#617457;margin-top:10px}.timestamps{font-size:10px;color:#7b8073;margin-top:9px;display:grid;gap:2px}.history{border-top:1px solid #e3e6db;padding-top:8px}.revision{border-left:2px solid #dce4d1;padding-left:9px;margin:10px 0;font-size:12px;white-space:pre-wrap}
    .question-link select{width:100%;font-size:12px}.connections{display:grid;gap:5px;margin-top:12px}.connections button{text-align:left;font-size:12px;white-space:normal;overflow-wrap:anywhere}.connection-label{font-size:10px;color:#64715e}
  `;
  function el(tag, className, text) {
    const e = document.createElement(tag); if (className) e.className = className;
    if (text !== undefined) e.textContent = text; return e;
  }
  function button(text, action, className = '') {
    const b = el('button', className, text); b.type = 'button'; b.addEventListener('click', action); return b;
  }
  const hasQuestion = note => ['question', 'both'].includes(note.kind);
  const kindLabel = kind => ({ comment: 'Comment', note: 'Comment', question: 'Question', both: 'Comment + question', highlight: 'Highlight' }[kind]);
  function filters(onChange) {
    const row = el('div', 'row'); const search = el('input'); search.type = 'search'; search.placeholder = 'Search thoughts or passages'; search.setAttribute('aria-label', 'Search notes');
    const filter = el('select'); filter.setAttribute('aria-label', 'Filter notes');
    for (const [value, label] of [['all', 'Everything'], ['comment', 'Comments (incl. both)'], ['open', 'Open questions'], ['answered', 'Answered questions'], ['both', 'Comment + question (earlier notes)'], ['highlight', 'Highlights']]) {
      const option = el('option', '', label); option.value = value; filter.append(option);
    }
    search.addEventListener('input', onChange); filter.addEventListener('change', onChange); row.append(search, filter); return { row, search, filter };
  }
  function editor(container, note, onSave, onCancel, { inline = false, notes = [], answerMode = false } = {}) {
    container.replaceChildren(); container.hidden = false;
    if (!inline && note.anchor) container.append(el('blockquote', 'quote', note.anchor.exact));
    const form = el('form'), segments = el('div', 'segments'); segments.setAttribute('role', 'group'); segments.setAttribute('aria-label', 'Entry type');
    let kind = note.kind === 'note' ? 'comment' : note.kind;
    const initialKind = kind;
    const textLabel = el('label', 'text-label'); const caption = el('span', '', 'Your thought');
    const text = el('textarea'); text.required = true; text.maxLength = 100000; text.value = note.text; text.rows = 3; text.placeholder = 'Add your thought…'; textLabel.append(caption, text);
    const follow = el('details'); follow.open = answerMode || Boolean(note.answer); follow.append(el('summary', '', 'Add an answer or follow-up'));
    const answerLabel = el('label', '', 'Answer / follow-up'); const answer = el('textarea'); answer.maxLength = 100000; answer.value = note.answer; answer.rows = 2; answerLabel.append(answer); follow.append(answerLabel);
    // One optional connection keeps this first version small and predictable.
    const candidates = notes.filter(n => n.url === note.url && n.id !== note.id && hasQuestion(n));
    let connection = note.link || null;
    const linking = el('details', 'question-link'); linking.open = Boolean(connection);
    linking.append(el('summary', '', 'Link to a question'));
    const targetLabel = el('label', '', 'Which question?'), target = el('select'); target.setAttribute('aria-label', 'Which question?');
    const emptyTarget = el('option', '', 'No link'); emptyTarget.value = ''; target.append(emptyTarget);
    for (const candidate of candidates) {
      const option = el('option', '', candidate.text.slice(0, 160)); option.value = candidate.id; target.append(option);
    }
    if (connection && !candidates.some(n => n.id === connection.questionId)) {
      const missing = el('option', '', 'Unavailable question · ' + connection.questionText.slice(0, 120)); missing.value = connection.questionId; target.append(missing);
    }
    target.value = connection?.questionId || ''; targetLabel.append(target);
    const relationLabel = el('label', '', 'This note…'), relation = el('select'); relation.setAttribute('aria-label', 'This note…');
    for (const [value, label] of [['related', 'Relates to this question'], ['answers', 'Answers this question']]) {
      const option = el('option', '', label); option.value = value; relation.append(option);
    }
    relation.value = connection?.relation || 'related'; relation.disabled = !connection; relationLabel.append(relation);
    linking.append(targetLabel, relationLabel, el('p', 'muted', 'Linking an answer automatically marks that question answered.'));
    function updateLink() {
      const question = candidates.find(n => n.id === target.value);
      connection = target.value ? { questionId: target.value, questionText: question?.text || connection.questionText, relation: relation.value } : null;
      relation.disabled = !connection;
    }
    target.addEventListener('change', updateLink); relation.addEventListener('change', updateLink);
    function updateKind() {
      for (const b of segments.children) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
      linking.hidden = !connection && candidates.length + (kind === 'comment' ? 0 : 1) < 2;
      text.placeholder = kind === 'question' ? 'What are you wondering?' : kind === 'both' ? 'Your observation and the question it raises…' : 'What do you think?';
    }
    for (const [value, label] of [['comment', 'Comment'], ['question', 'Question'], ...(note.kind === 'both' ? [['both', 'Comment + question']] : [])]) {
      const b = button(label, () => { kind = value; updateKind(); }); b.dataset.kind = value; segments.append(b);
    }
    updateKind();
    const error = el('p', 'danger'); error.setAttribute('role', 'alert');
    const state = el('p', 'save-state', 'Autosaves in this browser'); state.setAttribute('role', 'status');
    const actions = el('div', 'row'); const save = el('button', 'primary', 'Done'); save.type = 'submit'; actions.append(save, button('Close', onCancel));
    if (answerMode) {
      segments.hidden = true; textLabel.hidden = true; linking.hidden = true;
      form.append(el('p', 'eyebrow', 'Answering'), el('p', 'body', note.text));
    }
    form.append(segments, textLabel, follow, linking, state, error, actions); container.append(form);
    const session = crypto.randomUUID(); let timer, chain = Promise.resolve(), pending = 0, disposed = false;
    let lastSaved = { text: note.text.trim(), answer: note.answer.trim(), kind: initialKind, status: note.status, link: note.link || null };
    let persistedNote = note;
    const values = () => ({ text: text.value.trim(), answer: answer.value.trim(), kind, status: note.status, link: connection });
    const changed = current => ['text', 'answer', 'kind', 'status'].some(k => current[k] !== lastSaved[k]) || JSON.stringify(current.link) !== JSON.stringify(lastSaved.link);
    function persist() {
      clearTimeout(timer);
      const current = values();
      if (!current.text) { state.textContent = 'Write a thought to save it'; return Promise.resolve(null); }
      pending++; state.textContent = 'Saving…'; error.textContent = '';
      const write = chain.catch(() => {}).then(async () => {
        if (disposed) return null;
        if (!changed(current)) return persistedNote;
        const saved = await globalThis.Margin.save({ ...note, ...current, updatedAt: new Date().toISOString() }, { editSession: session });
        lastSaved = current; persistedNote = saved; return saved;
      });
      chain = write;
      return write.then(saved => { pending--; if (!disposed) state.textContent = changed(values()) ? 'Unsaved changes…' : 'Saved in this browser'; return saved; }, err => { pending--; if (!disposed) { state.textContent = 'Not saved'; error.textContent = `Could not save: ${err.message}`; } throw err; });
    }
    function scheduleSave() {
      clearTimeout(timer); if (disposed) return;
      state.textContent = 'Unsaved changes…';
      timer = setTimeout(() => { if (container.isConnected && !disposed) persist().catch(() => {}); }, 800);
    }
    form.addEventListener('input', scheduleSave); form.addEventListener('change', scheduleSave); segments.addEventListener('click', scheduleSave);
    form.addEventListener('submit', async event => {
      event.preventDefault(); if (!text.value.trim()) { error.textContent = 'Write a thought first.'; return; }
      save.disabled = true;
      try { const saved = await persist(); if (saved) { await onSave(saved); disposed = true; } }
      catch (err) { error.textContent = `Could not save: ${err.message}`; save.disabled = false; }
    });
    (answerMode ? answer : text).focus({ preventScroll: true });
    return {
      isDirty: () => changed(values()), isSaving: () => pending > 0,
      settled: () => chain.catch(() => {}),
      dispose: () => { disposed = true; clearTimeout(timer); },
      savedNote: () => persistedNote
    };
  }
  function timestamps(note) {
    const block = el('div', 'timestamps');
    for (const [label, value] of [['Created', note.createdAt], ['Updated', note.updatedAt]]) {
      const time = el('time', '', `${label} ${new Date(value).toLocaleString()}`); time.dateTime = value; block.append(time);
    }
    return block;
  }

  function card(note, { edit, remove, jump, source = false, inline = false, notes = [], openNote }) {
    const article = el('article', 'card'); article.dataset.noteId = note.id;
    const row = el('div', 'row between'); row.append(el('span', `badge ${note.kind}`, kindLabel(note.kind)));
    if (hasQuestion(note)) row.append(el('span', `badge ${note.status}`, note.status === 'answered' ? 'Answered' : 'Open'));
    article.append(row, timestamps(note));
    if (source) { const link = el('a', 'source', note.title || note.url); link.href = note.url; link.title = note.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; article.append(link); }
    if (note.anchor && !inline) article.append(el('blockquote', 'quote', note.anchor.exact));
    if (note.text) article.append(el('p', 'body', note.text));
    if (note.answer) { const a = el('div', 'answer'); a.append(el('div', 'eyebrow', hasQuestion(note) ? 'Answer' : 'Follow-up'), el('div', '', note.answer)); article.append(a); }
    const connections = el('div', 'connections');
    function connectionRow(label, other, fallback) {
      connections.append(el('span', 'connection-label', label));
      if (other && openNote) connections.append(button(other.text, () => openNote(other)));
      else connections.append(el('p', 'muted', fallback + ' (note unavailable)'));
    }
    if (note.link) connectionRow(note.link.relation === 'answers' ? 'Answers' : 'Related to', notes.find(n => n.id === note.link.questionId), note.link.questionText);
    for (const other of notes.filter(n => n.link?.questionId === note.id)) connectionRow(other.link.relation === 'answers' ? 'Answer from' : 'Related note', other, other.text);
    if (connections.childElementCount) article.append(connections);
    if (note.history?.length) {
      const history = el('details', 'history'); history.append(el('summary', '', `Edit history (${note.history.length} earlier ${note.history.length === 1 ? 'version' : 'versions'})`));
      for (const previous of [...note.history].reverse()) {
        const version = el('div', 'revision'); const time = el('time', 'muted', new Date(previous.updatedAt).toLocaleString()); time.dateTime = previous.updatedAt;
        version.append(time, el('div', 'muted', `${kindLabel(previous.kind)}${hasQuestion(previous) ? ' · ' + previous.status : ''}`), el('p', '', previous.text));
        if (previous.link) version.append(el('p', 'muted', `${previous.link.relation === 'answers' ? 'Answers' : 'Related to'}: ${previous.link.questionText}`));
        if (previous.answer) version.append(el('div', 'answer', previous.answer)); history.append(version);
      }
      article.append(history);
    }
    const actions = el('div', 'row actions');
    if (hasQuestion(note)) actions.append(button(note.answer.trim() ? 'Edit answer' : 'Answer', () => edit(note, { answerMode: true }), 'primary'));
    actions.append(button(note.kind === 'highlight' ? 'Add a comment' : 'Edit / reply', () => edit(note.kind === 'highlight' ? { ...note, kind: 'comment' } : note)));
    if (jump && note.anchor) actions.append(button('Find passage ↗', () => jump(note)));
    const del = button('Delete', () => {
      const confirmation = el('div', 'row actions');
      const keep = button('Keep it', () => { confirmation.remove(); del.disabled = false; });
      const erase = button('Delete', async () => {
        erase.disabled = true;
        try { await remove(note); } catch (err) { erase.disabled = false; confirmation.append(el('span', 'danger', `Could not delete: ${err.message}`)); }
      }, 'danger');
      confirmation.append(el('span', 'muted', 'Delete this thought?'), erase, keep); actions.after(confirmation); del.disabled = true;
    }); actions.append(del); article.append(actions); return article;
  }
  globalThis.MarginUI = { css, el, button, filters, editor, card, hasQuestion, kindLabel, timestamps };
})();
