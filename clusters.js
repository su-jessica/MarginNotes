// Local, deterministic text grouping. No network, model download, or generated claims.
(() => {
  const stop = new Set(('a an and are as at be been being but by can could did do does for from had has have how i if in into is it its may me more most my no not of on or our own same should so some than that the their them then there these they this those through to too up us very was we were what when where which who why will with would you your about also any each just like make might much need now one only other really still such think want know question comment note thing things something answer').split(' '));
  function words(text) {
    const tokens = typeof Intl.Segmenter === 'function'
      ? [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text.toLowerCase())].filter(s => s.isWordLike).map(s => s.segment)
      : text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
    return tokens.filter(w => w.length > 1 && !stop.has(w)).map(w => w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
  }
  function features(note) {
    const counts = new Map();
    // Bound very long entries so a pasted article cannot dominate the collection.
    for (const [text, weight] of [[note.text, 1], [note.answer, .8], [note.anchor?.exact || '', .45]]) {
      for (const token of words(text.slice(0, 6000))) counts.set(token, (counts.get(token) || 0) + weight);
    }
    return counts;
  }
  function normalize(vector) {
    const norm = Math.sqrt([...vector.values()].reduce((n, v) => n + v * v, 0)) || 1;
    return new Map([...vector].map(([k, v]) => [k, v / norm]));
  }
  function dot(a, b) { let sum = 0; for (const [word, value] of a) sum += value * (b.get(word) || 0); return sum; }
  function excerpt(text, limit = 260) {
    const trimmed = text.trim(); if (trimmed.length <= limit) return trimmed;
    const end = trimmed.slice(0, limit).lastIndexOf(' '); return trimmed.slice(0, end > limit / 2 ? end : limit) + '…';
  }
  function cluster(notes, threshold = .22) {
    const ordered = [...notes].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    const featuresById = new Map(ordered.map(n => [n.id, features(n)])), frequency = new Map();
    for (const f of featuresById.values()) for (const token of f.keys()) frequency.set(token, (frequency.get(token) || 0) + 1);
    const vectors = new Map([...featuresById].map(([id, terms]) => [id, normalize(new Map([...terms].map(([word, tf]) => [word, Math.log1p(tf) * (1 + Math.log((ordered.length + 1) / (frequency.get(word) + 1)))])))]));
    const groups = [];
    for (const note of ordered) {
      const vector = vectors.get(note.id);
      const passageKey = note.anchor ? JSON.stringify([note.url, note.anchor.exact, note.anchor.prefix, note.anchor.suffix]) : null;
      let best = null, score = threshold;
      for (const group of groups) {
        const samePassage = passageKey && group.passages.has(passageKey);
        const similarity = samePassage ? 1 : dot(vector, group.centroid);
        // Require at least two shared words for automatic topic matching.
        const shared = [...vector.keys()].filter(word => group.sum.has(word)).length;
        if ((samePassage || shared >= 2) && similarity >= score) { best = group; score = similarity; }
      }
      if (!best) { best = { notes: [], sum: new Map(), centroid: new Map(), passages: new Set() }; groups.push(best); }
      best.notes.push(note); if (passageKey) best.passages.add(passageKey);
      for (const [word, value] of vector) best.sum.set(word, (best.sum.get(word) || 0) + value);
      best.centroid = normalize(best.sum);
    }
    return groups.map(group => {
      const shared = new Map();
      for (const note of group.notes) for (const word of vectors.get(note.id).keys()) shared.set(word, (shared.get(word) || 0) + 1);
      const terms = [...group.sum].filter(([word]) => group.notes.length === 1 || shared.get(word) >= 2)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3).map(([word]) => word);
      const ranked = [...group.notes].sort((a, b) => dot(vectors.get(b.id), group.centroid) - dot(vectors.get(a.id), group.centroid) || a.id.localeCompare(b.id));
      const seen = new Set(), excerpts = [];
      for (const note of ranked) if (!seen.has(note.text.trim())) { seen.add(note.text.trim()); excerpts.push({ id: note.id, text: excerpt(note.text) }); if (excerpts.length === 3) break; }
      const questions = group.notes.filter(n => ['question', 'both'].includes(n.kind) && n.status === 'open');
      const answers = group.notes.filter(n => n.answer.trim());
      return {
        id: group.notes[0].id, title: terms.length ? terms.join(' · ') : 'A separate thought',
        noteIds: group.notes.map(n => n.id), terms, excerpts,
        questions: questions.map(n => ({ id: n.id, text: excerpt(n.text) })),
        answers: answers.map(n => ({ id: n.id, text: excerpt(n.answer) })),
        pageCount: new Set(group.notes.map(n => n.url)).size,
        reason: group.notes.length === 1 ? 'No close match yet' : group.passages.size === 1 && group.notes.every(n => n.anchor) ? 'Same highlighted passage' : 'Shared words in your thoughts and highlighted passages'
      };
    }).sort((a, b) => b.noteIds.length - a.noteIds.length || a.id.localeCompare(b.id));
  }
  globalThis.LineClusters = { cluster, words };
})();
