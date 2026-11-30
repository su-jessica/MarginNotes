(() => {
  if (globalThis.__marginLoaded || !['text/html', 'application/xhtml+xml'].includes(document.contentType)) return;
  globalThis.__marginLoaded = true;
  const M = globalThis.Margin, U = globalThis.MarginUI;
  const host = U.el('line-notes-overlay');
  host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;visibility:visible!important;z-index:2147483647!important;';
  const shadow = host.attachShadow({ mode: 'open' });
  const style = U.el('style'); style.textContent = U.css + `
    .hover-preview,.popover,.selection,.marker,.toast,.notes-dock,.notes-toggle,.note-rail{position:fixed;pointer-events:auto}
    .notes-dock{top:0;right:24px;bottom:0;width:min(344px,calc(100vw - 44px));display:flex;flex-direction:column;border-left:1px solid #dce0d5;box-shadow:-6px 0 24px #243a2912;background:#fafbf6}
    .dock-head{padding:20px 18px 14px;border-bottom:1px solid #e4e7dd}.dock-head h2{font:25px Georgia,serif}.dock-head button{border:0;background:transparent;padding:3px 7px}.dock-tools{padding:12px 16px;border-bottom:1px solid #e4e7dd}.dock-tools input{font-size:12px}.dock-tools select{font-size:11px;padding:6px}.dock-list{overflow:auto;flex:1;padding:14px;display:grid;align-content:start;gap:12px;min-height:0;overscroll-behavior:contain}.dock-list .card{padding:13px;font-size:12px}.dock-list .body{font-size:13px}.dock-list .quote{max-height:100px;overflow:auto;font-size:13px}.dock-list article[data-active=true]{border-color:#819a70;box-shadow:0 0 0 2px #e1ebd7}.dock-foot{padding:10px 16px;border-top:1px solid #e4e7dd;font-size:11px;color:#73796a}.dock-foot button{font-size:11px;padding:5px 7px}.dock-status{padding:0 16px;font-size:12px;color:#76704f}
    .notes-toggle{top:10px;right:4px;width:28px;height:30px;padding:4px;background:#fffefb;box-shadow:0 2px 10px #243a2918;border-radius:7px;z-index:1}.notes-toggle svg{width:18px;height:18px}.notes-toggle[aria-expanded=true]{background:#e4edda;border-color:#a4b994}
    .note-rail{right:4px;top:52px;bottom:12px;width:16px;border:1px solid #e4e7dd;border-radius:8px;background:#f7f9f2de;cursor:pointer}.rail-viewport{position:absolute;left:3px;right:3px;background:#d3dbcc88;border:1px solid #bcc8b2;border-radius:5px;pointer-events:none}.rail-tick{position:absolute;left:-2px;width:18px;min-height:9px;border-radius:3px;border:1px solid #a6b8cb;background:#8fa8c8;padding:0;z-index:1}.rail-tick.question{background:#d5b35b;border-color:#b29240}.rail-tick.both{background:#b694cb;border-color:#9675ad}.rail-tick.answered{background:#8fae7c;border-color:#718e60}.rail-tick:hover,.rail-tick:focus{width:24px;left:-8px;outline:2px solid #526d43}.rail-tick[data-active=true]{outline:2px solid #526d43}
    @media(max-width:600px){.notes-dock{width:calc(100vw - 44px)}}
    .hover-preview{width:260px;max-width:calc(100vw - 24px);max-height:180px;overflow:auto;overscroll-behavior:contain;overflow-wrap:anywhere;font:12px/18px system-ui,sans-serif;background:#fffefb;border:1px solid #d7dbd0;border-radius:10px;box-shadow:0 5px 24px #243a2926;padding:10px}.hover-preview .body{font:12px/18px system-ui,sans-serif;margin:7px 0}.hover-preview .answer{padding:7px;margin:7px 0}.hover-preview .timestamps{font-size:9px;line-height:13px;margin-top:6px}.hover-preview article+article{border-top:1px solid #e1e5d9;padding-top:8px;margin-top:8px}.hover-preview button{font-size:11px;line-height:16px;padding:3px 6px}
    @media(max-height:204px){.hover-preview{max-height:calc(100vh - 24px)}}
    .popover{width:min(330px,calc(100vw - 16px));border:1px solid #d7dbd0;border-radius:11px;box-shadow:0 7px 30px #243a2920;max-height:calc(100vh - 20px);overflow:auto}
    .popover-head{padding:9px 12px;border-bottom:1px solid #eef0e8}.popover-head button{padding:3px 7px;font-size:11px;border:0;color:#70776a}
    .popover .card{border:0;border-radius:0;padding:14px}.popover .editor{padding:12px 14px;background:transparent}.popover .body{margin-top:10px}
    .selection{display:flex;gap:2px;padding:6px;background:#fff;border:1px solid #e2e4df;border-radius:28px;box-shadow:0 3px 16px #243a2926}
    .selection button{display:flex;align-items:center;justify-content:center;width:36px;height:36px;padding:8px;border:0;border-radius:20px;font-size:12px;background:transparent}.selection button svg{width:19px;height:19px;stroke:#515b50}.selection button:hover{background:#eaf0e5}
    .marker{padding:0;width:20px;height:18px;border:1px solid #c9d2be;border-radius:5px;font:600 10px system-ui;color:#47613f;background:#f0f5e9;box-shadow:0 1px 3px #243a2915;opacity:.9}.marker:hover,.marker:focus{opacity:1;background:#dfeacd}
    .marker.question{background:#fbf0c9;color:#786323;border-color:#ddc989}.marker.both{background:#efe6f7;color:#77538a;border-color:#d6c0e3}.marker.answered{background:#e5efdf;color:#3f5e40;border-color:#bdcdb3}
    .toast{left:50%;bottom:22px;transform:translateX(-50%);border:1px solid #d9ded0;padding:10px 13px;border-radius:9px;box-shadow:0 3px 18px #243a2920;max-width:calc(100vw - 24px)}
    .notice{padding:10px 14px;font-size:12px;background:#fff5dd}.popover-nav{padding:8px 14px;border-bottom:1px solid #eef0e8}
  `;
  const popover = U.el('section', 'margin popover'); popover.hidden = true; popover.setAttribute('role', 'dialog'); popover.setAttribute('aria-label', 'Passage note');
  const head = U.el('div', 'row between popover-head');
  head.append(U.el('span', 'muted', 'On this passage'), U.button('Page notes', () => setDock(true)), U.button('×', () => leave(close)));
  head.lastChild.setAttribute('aria-label', 'Close note');
  const notice = U.el('div', 'notice'); notice.hidden = true; notice.setAttribute('role', 'status');
  const content = U.el('div'); popover.append(head, notice, content);
  const selectionBar = U.el('div', 'margin selection'); selectionBar.hidden = true; selectionBar.setAttribute('role', 'toolbar'); selectionBar.setAttribute('aria-label', 'Annotate selection');
  const preview = U.el('section', 'margin hover-preview'); preview.hidden = true; preview.setAttribute('role', 'region'); preview.setAttribute('aria-label', 'Comment preview');
  const markers = U.el('div'); const toast = U.el('div', 'margin toast'); toast.hidden = true; toast.setAttribute('role', 'status');
  const dock = U.el('aside', 'margin notes-dock'); dock.hidden = true; dock.setAttribute('aria-label', 'Page notes');
  const dockHead = U.el('header', 'dock-head'), dockTitleRow = U.el('div', 'row between');
  const dockClose = U.button('×', () => setDock(false)); dockClose.setAttribute('aria-label', 'Collapse page notes');
  dockTitleRow.append(U.el('h2', '', 'Page notes'), dockClose);
  const dockCount = U.el('p', 'muted subtitle'); dockHead.append(dockTitleRow, dockCount);
  const dockTools = U.el('div', 'dock-tools'); const dockFilter = U.filters(renderDock); dockTools.append(dockFilter.row);
  const dockStatus = U.el('p', 'dock-status'); dockStatus.setAttribute('role', 'status');
  const dockList = U.el('div', 'dock-list');
  const dockFoot = U.el('div', 'dock-foot row between'); dockFoot.append(U.el('span', '', 'Saved on this device'), U.button('All pages / related ideas ↗', () => chrome.runtime.sendMessage({ type: 'margin-notebook' })));
  dock.append(dockHead, dockTools, dockStatus, dockList, dockFoot);
  const dockToggle = U.button('', () => setDock(dock.hidden), 'notes-toggle'); dockToggle.setAttribute('aria-label', 'Toggle page notes'); dockToggle.setAttribute('aria-expanded', 'false'); dockToggle.title = 'Open / close page notes'; dockToggle.append(icon('panel'));
  const rail = U.el('nav', 'note-rail'); rail.setAttribute('aria-label', 'Comment locations on this page'); rail.title = 'Comments along this page · click to jump';
  const viewport = U.el('div', 'rail-viewport'); rail.append(viewport);
  rail.addEventListener('click', event => {
    if (event.target !== rail) return;
    const rect = rail.getBoundingClientRect();
    window.scrollTo({ top: Math.max(0, (event.clientY - rect.top) / rect.height * document.documentElement.scrollHeight - innerHeight / 2), behavior: 'smooth' });
  });
  shadow.append(style, markers, rail, dock, dockToggle, selectionBar, preview, popover, toast); document.documentElement.append(host);
  const highlightStyle = U.el('style'); highlightStyle.textContent = '::highlight(margin-highlight){background:#ffed91;color:inherit}::highlight(margin-comment){background:#e0e8f5;color:inherit}::highlight(margin-question){background:#f7e5a8;color:inherit}::highlight(margin-both){background:#e8dbf3;color:inherit}::highlight(margin-answered){background:#d9e8ce;color:inherit}'; document.documentElement.append(highlightStyle);
  let notes = [], ranges = new Map(), selected = null, selectionRange = null;
  let activeAnchor = null, activeUrl = null, activeRange = null, activeId = null, draft = null, viewedIds = [], viewedIndex = 0;
  let currentUrl = location.href, frame = 0, mutationTimer, toastTimer;
  const markerElements = new Map(), railElements = new Map();
  let hoverTimer, hideHoverTimer, hoverKey = '', hoveredIds = [], hoverFrame = 0, hoverPoint = null;
  let selectionTimer, selecting = false, ignoreSelectionUntil = 0;
  function hidePreview() {
    clearTimeout(hoverTimer); clearTimeout(hideHoverTimer); hideHoverTimer = null; hoverKey = ''; hoveredIds = []; preview.hidden = true;
  }
  function showPreview(ids) {
    const found = ids.map(id => notes.find(n => n.id === id)).filter(Boolean);
    if (!found.length || draft || selected || !popover.hidden) return;
    hoveredIds = ids; preview.replaceChildren();
    for (const note of found) {
      const article = U.el('article');
      const row = U.el('div', 'row between'); row.append(U.el('span', `badge ${note.kind}`, U.kindLabel(note.kind)));
      if (U.hasQuestion(note)) row.append(U.el('span', `badge ${note.status}`, note.status === 'answered' ? 'Answered' : 'Open'));
      article.append(row, U.el('p', 'body', note.text));
      if (note.answer) article.append(U.el('div', 'answer', note.answer));
      article.append(U.timestamps(note), U.button('Open / edit', () => leave(() => showNotes([note.id])))); preview.append(article);
    }
    attach(preview, visibleRect(ranges.get(found[0].id)));
  }
  function notesAt(x, y) {
    return notes.filter(n => n.kind !== 'highlight' && [...(ranges.get(n.id)?.getClientRects() || [])].some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom));
  }
  function trackHover() {
    hoverFrame = 0; const point = hoverPoint;
    if (!point || selecting || selected || draft || !popover.hidden) { hidePreview(); return; }
    if (point.inPreview) { clearTimeout(hideHoverTimer); hideHoverTimer = null; return; }
    const hits = point.markerIds || (point.inOverlay ? [] : notesAt(point.x, point.y).map(n => n.id));
    const key = hits.join(':');
    if (!key) { clearTimeout(hoverTimer); if (!hideHoverTimer) hideHoverTimer = setTimeout(() => { hideHoverTimer = null; hidePreview(); }, 200); return; }
    clearTimeout(hideHoverTimer); hideHoverTimer = null;
    if (key === hoverKey) return;
    clearTimeout(hoverTimer); hoverKey = key;
    hoverTimer = setTimeout(() => showPreview(hits), 220);
  }
  document.addEventListener('pointermove', event => {
    const path = event.composedPath(), marker = path.find(n => n?.dataset?.hoverNotes);
    hoverPoint = { x: event.clientX, y: event.clientY, inPreview: path.includes(preview), inOverlay: path.includes(host), markerIds: marker?.dataset.hoverNotes.split(':') };
    if (!hoverFrame) hoverFrame = requestAnimationFrame(trackHover);
  }, true);
  document.addEventListener('pointerdown', event => {
    if (event.composedPath().includes(host)) return;
    selecting = event.button === 0; hidePreview();
  }, true);
  document.addEventListener('pointerup', event => {
    selecting = false;
    if (event.button !== 0 || event.composedPath().includes(host)) return;
    clearTimeout(selectionTimer);
    selectionTimer = setTimeout(() => { if (performance.now() >= ignoreSelectionUntil) offer(capture()); }, 0);
  }, true);
  document.addEventListener('selectionchange', () => {
    if (selecting || draft || shadow.activeElement || performance.now() < ignoreSelectionUntil) return;
    clearTimeout(selectionTimer);
    selectionTimer = setTimeout(() => { if (!selecting && !draft && performance.now() >= ignoreSelectionUntil) offer(capture()); }, 70);
  });
  document.documentElement.addEventListener('pointerleave', hidePreview);
  window.addEventListener('blur', () => { selecting = false; hidePreview(); });
  let dockActiveIds = [], pageWidthBeforeDock = null;
  function fitPageBesideDock() {
    const rootStyle = document.documentElement.style;
    const reservedWidth = 'calc(100% - 368px)';
    if (!dock.hidden && innerWidth > 700) {
      if (!pageWidthBeforeDock) pageWidthBeforeDock = { value: rootStyle.getPropertyValue('max-width'), priority: rootStyle.getPropertyPriority('max-width') };
      rootStyle.setProperty('max-width', reservedWidth, 'important');
    } else if (pageWidthBeforeDock) {
      if (rootStyle.getPropertyValue('max-width') === reservedWidth) {
        if (pageWidthBeforeDock.value) rootStyle.setProperty('max-width', pageWidthBeforeDock.value, pageWidthBeforeDock.priority);
        else rootStyle.removeProperty('max-width');
      }
      pageWidthBeforeDock = null;
    }
  }
  function icon(kind) {
    const paths = {
      comment: 'M21 11.5a8.3 8.3 0 0 1-.9 3.8 8.4 8.4 0 0 1-7.6 4.7 8.3 8.3 0 0 1-3.8-.9L3 21l1.9-5.7a8.3 8.3 0 0 1-.9-3.8 8.4 8.4 0 0 1 4.7-7.6 8.3 8.3 0 0 1 3.8-.9H13a8.4 8.4 0 0 1 8 8v.5M9 11h7M12.5 7.5v7',
      question: 'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
      highlight: 'M4 20h16M6 14l8-10 5 4-8 10H6v-4M12 7l5 4',
      both: 'M4 4h16v13H9l-5 4V4M8 8h8M8 12h4M16 11v3M16 16h.01',
      panel: 'M3 4h18v16H3V4M14 4v16M17 8h1M17 12h1M17 16h1'
    };
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '1.7'); svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round'); svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svg.namespaceURI, 'path'); path.setAttribute('d', paths[kind]); svg.append(path); return svg;
  }
  function setDock(open) {
    dock.hidden = !open; dockToggle.setAttribute('aria-expanded', String(open)); fitPageBesideDock();
    if (open) { toast.hidden = true; renderDock(); }
    schedulePosition();
  }
  function renderDock() {
    const scrollTop = dockList.scrollTop;
    dockList.replaceChildren();
    dockCount.textContent = `${notes.length} saved ${notes.length === 1 ? 'thought' : 'thoughts'} on this page`;
    const sorted = [...notes].sort((a, b) => (a.anchor?.start ?? Infinity) - (b.anchor?.start ?? Infinity));
    const visible = sorted.filter(n => M.matches(n, dockFilter.search.value, dockFilter.filter.value));
    for (const note of visible) {
      const card = U.card(note, { notes, openNote: n => leave(() => jump(n.id)), edit: n => leave(() => { if (n.anchor && ranges.has(n.id)) jump(n.id, false); begin(n); }),
        jump: n => leave(() => jump(n.id)), remove: async n => { await M.remove(n.id); if (activeId === n.id) close(); await refresh(); } });
      card.dataset.active = String(dockActiveIds.includes(note.id));
      dockList.append(card);
    }
    if (!visible.length) dockList.append(U.el('div', 'empty', notes.length ? 'No matching notes. Try another filter.' : 'Select text on the page, then tap Comment, Question, or Highlight.'));
    dockList.scrollTop = scrollTop;
  }
  function jump(id, openNote = true) {
    const note = notes.find(n => n.id === id); if (!note) return;
    highlights(); const range = ranges.get(id);
    if (!range) {
      if (openNote) { dockStatus.textContent = 'This passage is no longer on the page. Its original quote is saved here.'; setDock(true); }
      else tell('This passage is no longer on the page. Your note is still saved.');
      return;
    }
    dockStatus.textContent = ''; dockActiveIds = [id];
    range.startContainer.parentElement.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'center' });
    ignoreSelectionUntil = performance.now() + 500;
    const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
    selected = null; selectionBar.hidden = true;
    if (openNote) showNotes([id]);
    renderDock();
    const card = [...dockList.querySelectorAll('article')].find(a => a.dataset.noteId === id);
    card?.scrollIntoView({ block: 'nearest' }); schedulePosition();
  }
  function positionRail() {
    const height = rail.clientHeight, documentHeight = Math.max(innerHeight, document.documentElement.scrollHeight);
    const thumbHeight = Math.min(height, Math.max(18, innerHeight / documentHeight * height));
    viewport.style.height = `${thumbHeight}px`;
    viewport.style.top = `${Math.min(height - thumbHeight, scrollY / Math.max(1, documentHeight - innerHeight) * (height - thumbHeight))}px`;
    const groups = [];
    for (const note of notes) {
      const range = ranges.get(note.id); if (!range) continue;
      const rect = [...range.getClientRects()].find(r => r.width > 0 && r.height > 0); if (!rect) continue;
      const y = Math.max(0, Math.min(height - 9, (rect.top + scrollY) / documentHeight * (height - 9)));
      const group = groups.find(g => Math.abs(g.y - y) < 9);
      if (group) group.ids.push(note.id); else groups.push({ y, ids: [note.id] });
    }
    const used = new Set();
    for (const group of groups) {
      const key = group.ids.join(':'); used.add(key); let tick = railElements.get(key);
      if (!tick) {
        tick = U.button('', () => leave(() => {
          hidePreview(); close(); jump(group.ids[0], false);
          dockActiveIds = group.ids; renderDock();
        }), 'rail-tick'); railElements.set(key, tick); rail.append(tick);
      }
      const note = notes.find(n => n.id === group.ids[0]);
      tick.className = `rail-tick ${U.hasQuestion(note) && note.status === 'answered' ? 'answered' : note.kind}`;
      tick.style.top = `${group.y}px`; tick.dataset.active = String(group.ids.some(id => dockActiveIds.includes(id)));
      tick.setAttribute('aria-label', `Jump to ${group.ids.length > 1 ? group.ids.length + ' notes' : U.kindLabel(note.kind).toLowerCase()}: ${(note.text || note.anchor?.exact || '').slice(0, 90)}`);
      tick.title = group.ids.map(id => (notes.find(n => n.id === id).text || notes.find(n => n.id === id).anchor?.exact)).join('\n');
    }
    for (const [key, tick] of railElements) if (!used.has(key)) { tick.remove(); railElements.delete(key); }
  }
  function tell(text) {
    toast.replaceChildren(U.el('span', '', text), U.button('Page notes', () => setDock(true)));
    toast.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.hidden = true; }, 4500);
  }
  function indexText() {
    const nodes = []; let text = '';
    if (!document.body) return { nodes, text };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode(node) {
      const p = node.parentElement;
      return !p || p.closest('script,style,noscript,textarea,input,select,[contenteditable],line-notes-overlay') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    } });
    while (walker.nextNode()) { const node = walker.currentNode; nodes.push({ node, start: text.length, end: text.length + node.length }); text += node.data; }
    return { nodes, text };
  }
  function capture() {
    const s = window.getSelection(); if (!s?.rangeCount || s.isCollapsed) return null;
    const range = s.getRangeAt(0); const index = indexText();
    // Intersections also handle selections whose endpoints are element nodes.
    const intersecting = index.nodes.filter(n => range.intersectsNode(n.node));
    const first = intersecting.find(n => n.end > n.start), last = intersecting.filter(n => n.end > n.start).at(-1);
    if (!first || !last) return null;
    const start = first.start + (range.startContainer === first.node ? range.startOffset : 0);
    const end = last.start + (range.endContainer === last.node ? range.endOffset : last.node.length);
    const exact = index.text.slice(start, end); if (!exact.trim()) return null;
    if (exact.length > 20000) { tell('Choose a shorter passage (under 20,000 characters).'); return null; }
    return { anchor: { exact, start, prefix: index.text.slice(Math.max(0, start - 48), start), suffix: index.text.slice(end, end + 48) }, range: range.cloneRange() };
  }
  function rangeFor(index, anchor) {
    const start = M.locate(index.text, anchor); if (start < 0) return null;
    const end = start + anchor.exact.length;
    const first = index.nodes.find(n => n.start <= start && n.end > start), last = index.nodes.find(n => n.start < end && n.end >= end);
    if (!first || !last) return null;
    const range = document.createRange(); range.setStart(first.node, start - first.start); range.setEnd(last.node, end - last.start); return range;
  }
  function visibleRect(range) {
    if (!range || !range.startContainer.isConnected) return null;
    return [...range.getClientRects()].filter(r => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth).at(-1) || null;
  }
  function attach(box, rect) {
    if (!rect) { box.hidden = true; return; }
    box.hidden = false;
    const width = box.offsetWidth, height = box.offsetHeight;
    const availableRight = !dock.hidden && innerWidth > 700 ? dock.getBoundingClientRect().left - 8 : innerWidth - 30;
    const left = Math.max(8, Math.min(rect.left, availableRight - width - 8));
    const below = rect.bottom + 8;
    const top = below + height <= innerHeight - 8 ? below : Math.max(8, rect.top - height - 8);
    box.style.left = `${left}px`; box.style.top = `${Math.max(8, top)}px`;
  }
  function position() {
    frame = 0;
    positionRail();
    // Merge nearby markers so several thoughts on the same line remain accessible.
    const groups = [];
    for (const note of notes) {
      if (note.kind === 'highlight') continue;
      const rect = visibleRect(ranges.get(note.id)); if (!rect) continue;
      const group = groups.find(g => Math.abs(g.rect.top - rect.top) < 12 && Math.abs(g.rect.right - rect.right) < 32);
      if (group) group.ids.push(note.id); else groups.push({ rect, ids: [note.id] });
    }
    const used = new Set();
    for (const group of groups) {
      const key = group.ids.join(':'); used.add(key);
      let marker = markerElements.get(key);
      if (!marker) { marker = U.button('', () => leave(() => showNotes(group.ids))); markerElements.set(key, marker); markers.append(marker); }
      const first = notes.find(n => n.id === group.ids[0]);
      marker.className = `marker ${first.status === 'answered' && U.hasQuestion(first) ? 'answered' : first.kind}`;
      marker.textContent = group.ids.length > 1 ? String(group.ids.length) : first.kind === 'question' ? '?' : first.kind === 'both' ? '+?' : '+';
      marker.setAttribute('aria-label', group.ids.length > 1 ? `Open ${group.ids.length} notes on this passage` : `Open ${U.kindLabel(first.kind).toLowerCase()}: ${first.text.slice(0, 80)}`);
      marker.dataset.hoverNotes = group.ids.join(':');
      marker.style.left = `${Math.max(2, Math.min(group.rect.right + 5, innerWidth - 25))}px`;
      marker.style.top = `${Math.max(0, group.rect.top - 12)}px`;
    }
    for (const [key, marker] of markerElements) if (!used.has(key)) { marker.remove(); markerElements.delete(key); }
    if (!preview.hidden && hoveredIds.length) attach(preview, visibleRect(ranges.get(hoveredIds[0])));
    if (selected) attach(selectionBar, visibleRect(selectionRange));
    if (activeId && activeUrl === location.href) attach(popover, activeAnchor ? visibleRect(activeRange) : { left: Math.max(8, innerWidth - 720), top: 70, bottom: 70 });
    else if (activeAnchor) popover.hidden = true;
  }
  function schedulePosition() { if (!frame) frame = requestAnimationFrame(position); }
  function highlights() {
    const index = indexText(); ranges = new Map(); const buckets = { highlight: [], comment: [], question: [], both: [], answered: [] };
    for (const note of notes) if (note.anchor) {
      const range = rangeFor(index, note.anchor);
      if (range) { ranges.set(note.id, range); buckets[note.status === 'answered' && U.hasQuestion(note) ? 'answered' : note.kind].push(range); }
    }
    if (globalThis.CSS?.highlights && globalThis.Highlight) for (const [key, values] of Object.entries(buckets)) CSS.highlights.set(`margin-${key}`, new Highlight(...values));
    if (activeAnchor && activeUrl === location.href) activeRange = rangeFor(index, activeAnchor);
    schedulePosition();
  }
  function close() {
    draft?.dispose();
    activeAnchor = null; activeId = null; activeRange = null; draft = null; viewedIds = [];
    popover.hidden = true; notice.hidden = true;
  }
  function leave(action) {
    const editing = draft;
    if (editing?.isSaving()) { editing.settled().then(() => { if (draft === editing) leave(action); }); return; }
    if (!editing?.isDirty()) { editing?.dispose(); action(); return; }
    notice.hidden = false; notice.replaceChildren(U.el('p', '', 'Discard your unsaved changes?'));
    const row = U.el('div', 'row'); row.append(U.button('Keep writing', () => { notice.hidden = true; }), U.button('Discard', () => { draft?.dispose(); draft = null; notice.hidden = true; action(); }, 'danger')); notice.append(row);
    // Keep the draft in view even when the new selection is elsewhere.
    popover.hidden = false;
  }
  function begin(note) {
    hidePreview(); draft?.dispose(); ignoreSelectionUntil = performance.now() + 500;
    toast.hidden = true;
    selected = null; selectionBar.hidden = true;
    activeAnchor = note.anchor; activeUrl = note.url; activeId = note.id;
    activeRange = note.anchor ? rangeFor(indexText(), note.anchor) : null; notice.hidden = true;
    const editor = U.el('div', 'editor'); content.replaceChildren(editor);
    draft = U.editor(editor, note, async updated => {
      await M.save(updated); draft = null; await refresh(); showNotes([updated.id]);
    }, () => leave(() => note.text ? showNotes([note.id]) : close()), { inline: true, notes });
    popover.hidden = false; position(); editor.querySelector('textarea').focus({ preventScroll: true });
  }
  function showNotes(ids, index = 0) {
    hidePreview(); draft?.dispose(); ignoreSelectionUntil = performance.now() + 500;
    toast.hidden = true;
    const found = ids.map(id => notes.find(n => n.id === id)).filter(Boolean); if (!found.length) { close(); return; }
    viewedIds = found.map(n => n.id); viewedIndex = Math.min(index, found.length - 1);
    const note = found[viewedIndex]; dockActiveIds = [note.id]; renderDock(); draft = null; selected = null; selectionBar.hidden = true; notice.hidden = true;
    activeAnchor = note.anchor; activeUrl = note.url; activeId = note.id; activeRange = ranges.get(note.id);
    content.replaceChildren();
    if (found.length > 1) {
      const nav = U.el('div', 'row between popover-nav');
      nav.append(U.button('←', () => showNotes(viewedIds, (viewedIndex + found.length - 1) % found.length)), U.el('span', 'muted', `${viewedIndex + 1} of ${found.length} thoughts`), U.button('→', () => showNotes(viewedIds, (viewedIndex + 1) % found.length)));
      content.append(nav);
    }
    content.append(U.card(note, { notes, openNote: n => leave(() => jump(n.id)), inline: true, edit: begin, remove: async n => { await M.remove(n.id); close(); await refresh(); } }));
    popover.hidden = false; position();
  }
  for (const [kind, label] of [['comment', 'Comment'], ['question', 'Question'], ['highlight', 'Highlight']]) {
    const action = U.button('', () => {
      const anchor = selected; if (!anchor) return;
      const url = location.href, title = document.title;
      leave(async () => {
        if (kind !== 'highlight') { begin({ ...M.fresh(url, title, anchor), kind }); return; }
        try {
          // Repeating Highlight on the same passage does not create duplicate entries.
          if (!notes.some(n => n.kind === 'highlight' && n.url === url && n.anchor?.exact === anchor.exact && n.anchor?.start === anchor.start)) await M.save({ ...M.fresh(url, title, anchor), kind });
          hidePreview(); close(); selected = null; selectionBar.hidden = true;
          ignoreSelectionUntil = performance.now() + 500; window.getSelection().removeAllRanges(); await refresh();
        } catch (err) { tell(`Could not save highlight: ${err.message}`); }
      });
    });
    action.setAttribute('aria-label', label); action.title = label; action.append(icon(kind)); selectionBar.append(action);
  }
  function offer(captured) {
    selected = captured?.anchor || null; selectionRange = captured?.range || null;
    selectionBar.hidden = !selected;
    if (selected) { hidePreview(); toast.hidden = true; position(); }
  }
  async function refresh() {
    try {
      const url = location.href; const all = await M.all(); if (url !== location.href) return;
      notes = all.filter(n => n.url === M.pageKey(url)); renderDock(); highlights();
      if (activeId && !draft && activeUrl === url) {
        if (notes.some(n => n.id === activeId)) showNotes(viewedIds, viewedIndex); else close();
      }
    } catch (err) { tell(`Could not load notes: ${err.message}. Refresh this page to reconnect.`); }
  }
  document.addEventListener('mouseup', event => {
    if (event.button !== 0 || event.composedPath().includes(host)) return;
    const captured = capture(); offer(captured);
    if (captured) return;
    const hits = notesAt(event.clientX, event.clientY);
    if (hits.length) leave(() => showNotes(hits.map(n => n.id)));
    else if (!draft) close();
  }, true);
  document.addEventListener('keyup', event => { if (!event.composedPath().includes(host) && event.shiftKey) offer(capture()); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { hidePreview(); ignoreSelectionUntil = performance.now() + 500; selected = null; selectionBar.hidden = true; if (activeId) leave(close); else if (!dock.hidden) setDock(false); }
  });
  document.addEventListener('scroll', schedulePosition, true); window.addEventListener('resize', () => { fitPageBesideDock(); schedulePosition(); });
  new ResizeObserver(schedulePosition).observe(document.documentElement);
  if (document.body) new MutationObserver(() => {
    clearTimeout(mutationTimer); mutationTimer = setTimeout(highlights, 200);
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
  chrome.runtime.onMessage.addListener(message => {
    if (message.type !== 'margin-open') return;
    let captured = capture();
    if (!captured && message.selectionText) {
      const index = indexText(), start = index.text.indexOf(message.selectionText);
      if (start >= 0 && message.selectionText.length <= 20000) {
        const anchor = { exact: message.selectionText, start, prefix: index.text.slice(Math.max(0, start - 48), start), suffix: index.text.slice(start + message.selectionText.length, start + message.selectionText.length + 48) };
        captured = { anchor, range: rangeFor(index, anchor) };
      }
    }
    if (captured) offer(captured);
    if (!message.selectionText) setDock(dock.hidden);
    refresh();
  });
  chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && Object.keys(changes).some(k => k.startsWith('margin-note:'))) refresh(); });
  setInterval(() => {
    if (location.href !== currentUrl) {
      hidePreview();
      currentUrl = location.href; selected = null; selectionBar.hidden = true;
      // Keep an unsaved draft tied to its original URL; never attach it to the new route.
      if (!draft) close(); refresh();
    }
  }, 750);
  refresh();
})();
