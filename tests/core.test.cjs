const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
let storage;
global.chrome = { storage: { local: { get: async () => structuredClone(storage), set: async values => Object.assign(storage, structuredClone(values)), remove: async key => { delete storage[key]; } } } };
require('../core.js');
const M = global.Margin;
beforeEach(() => { storage = {}; });
test('independent notes survive separate saves, edits, and deletion', async () => {
  const a = { ...M.fresh('https://example.com/article', 'Article'), text: 'Why?', kind: 'question' };
  const b = { ...M.fresh('file:///tmp/article.html', 'Local'), text: 'What next?' };
  await Promise.all([M.save(a), M.save(b)]);
  await M.save({ ...a, answer: 'Because.', status: 'answered' });
  assert.equal((await M.all()).length, 2);
  assert.equal((await M.all()).find(n => n.id === a.id).answer, 'Because.');
  await M.remove(a.id); assert.equal((await M.all())[0].id, b.id);
});
test('quote anchoring distinguishes repeated passages after preceding text changes', () => {
  const text = 'New intro. First: same words. Second: same words!';
  assert.equal(M.locate(text, { exact: 'same words', prefix: 'Second: ', suffix: '!', start: 28 }), text.lastIndexOf('same words'));
  assert.equal(M.locate(text, { exact: 'removed words', prefix: '', suffix: '', start: 0 }), -1);
});
test('validation rejects unsafe URLs and malformed backups', () => {
  const note = { ...M.fresh('https://example.com', 'Title'), text: 'Question' };
  for (const patch of [{ url: 'javascript:alert(1)' }, { url: 'data:text/html,test' }, { id: '__proto__' }, { status: 'bad' }, { createdAt: 'bad' }, { text: ' ' }, { anchor: { exact: 'quote' } }]) assert.throws(() => M.validate({ ...note, ...patch }));
  assert.equal(M.validate({ ...note, unexpected: 'drop me' }).unexpected, undefined);
});
test('search includes saved answers and filters question lifecycle separately from notes', () => {
  const q = { ...M.fresh('https://example.com', 'Title'), text: 'Why?', kind: 'question', answer: 'Photosynthesis', status: 'answered' };
  assert.equal(M.matches(q, 'photo', 'answered'), true);
  assert.equal(M.matches(q, '', 'open'), false);
  assert.equal(M.matches({ ...q, kind: 'note' }, '', 'answered'), false);
});
test('URL keys retain article query and hash routing identity', () => {
  assert.notEqual(M.pageKey('https://example.com/#/one'), M.pageKey('https://example.com/#/two'));
  assert.notEqual(M.pageKey('https://example.com/?id=1'), M.pageKey('https://example.com/?id=2'));
});

test('legacy notes migrate to comments and Both appears in comment and question filters', () => {
  const legacy = { ...M.fresh('https://example.com', 'Title'), text: 'A thought', kind: 'note' };
  assert.equal(M.validate(legacy).kind, 'comment');
  const both = { ...legacy, kind: 'both', status: 'open' };
  assert.equal(M.matches(both, '', 'comment'), true);
  assert.equal(M.matches(both, '', 'open'), true);
  assert.equal(M.matches(both, '', 'both'), true);
  assert.equal(M.matches({ ...both, status: 'answered' }, '', 'answered'), true);
  assert.equal(M.matches({ ...both, status: 'answered' }, '', 'open'), false);
});

test('autosave groups typing into one edit session and preserves earlier versions across sessions', async () => {
  const original = { ...M.fresh('file:///tmp/reading.html', 'Reading'), text: 'Initial thought' };
  const first = await M.save(original, { editSession: 'first' });
  const typed = await M.save({ ...first, text: 'Initial thought, completed' }, { editSession: 'first' });
  assert.equal(typed.history.length, 0);
  const revised = await M.save({ ...typed, answer: 'A later answer', kind: 'both', status: 'answered' }, { editSession: 'second' });
  assert.equal(revised.history.length, 1);
  assert.equal(revised.history[0].text, 'Initial thought, completed');
  assert.equal(revised.history[0].answer, '');
  const latest = await M.save({ ...revised, answer: 'A more complete answer' }, { editSession: 'second' });
  assert.equal(latest.history.length, 1);
  assert.equal(latest.createdAt, first.createdAt);
  assert.equal((await M.all())[0].answer, 'A more complete answer');
});

test('no-op saves do not create revisions; history survives validation and rejects malformed imports', async () => {
  const original = { ...M.fresh('https://example.com', 'Reading'), text: 'Before' };
  await M.save(original);
  const updated = await M.save({ ...original, text: 'After' });
  const unchanged = await M.save(updated);
  assert.equal(unchanged.history.length, 1);
  assert.deepEqual(M.validate(JSON.parse(JSON.stringify(unchanged))).history, unchanged.history);
  assert.throws(() => M.validate({ ...updated, history: [{ text: '<script>', answer: '', kind: 'comment', status: 'open', updatedAt: 'invalid' }] }));
});

test('question connections survive autosave, backup validation, edits, and target deletion', async () => {
  const question = await M.save({ ...M.fresh('https://example.com', 'Reading'), text: 'Why does this work?', kind: 'both' });
  const note = await M.save({ ...M.fresh(question.url, 'Reading'), text: 'A useful explanation', link: { questionId: question.id, relation: 'related', questionText: question.text } }, { editSession: 'first' });
  const answer = await M.save({ ...note, link: { ...note.link, relation: 'answers' } }, { editSession: 'second' });
  assert.equal(answer.history.length, 1);
  assert.equal(answer.history[0].link.relation, 'related');
  assert.deepEqual(M.validate(JSON.parse(JSON.stringify(answer))).link, answer.link);
  assert.equal((await M.all()).find(n => n.id === question.id).status, 'answered', 'An answer link automatically resolves the original question');
  await M.remove(question.id);
  assert.equal((await M.all())[0].link.questionText, question.text, 'Deleted targets retain a readable reference');
  const cleared = await M.save({ ...answer, link: null });
  assert.equal(cleared.link, null);
  assert.equal(cleared.history.at(-1).link.relation, 'answers');
});

test('question links reject malformed and self references, while legacy notes remain valid', () => {
  const note = { ...M.fresh('https://example.com', 'Reading'), text: 'Thought' };
  assert.equal(M.validate(note).link, null);
  for (const link of [{ questionId: note.id, relation: 'answers', questionText: 'Self' }, { questionId: 'other', relation: 'invalid', questionText: 'Why?' }, { questionId: 'other', relation: 'related' }, 'bad']) assert.throws(() => M.validate({ ...note, link }));
});

test('plain highlights save only a passage and can later become a comment', async () => {
  const note = { ...M.fresh('file:///tmp/article.html', 'Reading', {exact:'A passage',prefix:'',suffix:'',start:0}), kind:'highlight' };
  const saved = await M.save(note);
  assert.equal(saved.text,'');assert.equal(M.matches(saved,'passage','highlight'),true);
  assert.equal(M.matches(saved,'','open'),false);
  assert.throws(()=>M.validate({...note,anchor:null}));
  assert.throws(()=>M.validate({...note,text:'Not just a highlight'}));
  const comment=await M.save({...saved,kind:'comment',text:'My later thought'});
  assert.equal(comment.history[0].kind,'highlight');
  assert.equal(M.validate(comment).history[0].text,'');
});

test('answer presence automatically controls status and preserves the removed answer in history', async () => {
  const q=await M.save({...M.fresh('https://example.com','Reading'),kind:'question',text:'Why?'});
  const answered=await M.save({...q,answer:'Because of the context.'});
  assert.equal(answered.status,'answered');
  const cleared=await M.save({...answered,answer:'  '});
  assert.equal(cleared.status,'open');
  assert.equal(cleared.history.at(-1).answer,'Because of the context.');
});

test('removing the last linked answer reopens a question, with direct answers and legacy resolutions preserved', async () => {
  const q=await M.save({...M.fresh('https://example.com','Reading'),kind:'question',text:'Why?'});
  const makeAnswer=()=>({...M.fresh(q.url,'Reading'),text:'An answer',link:{questionId:q.id,relation:'answers',questionText:q.text}});
  const a=await M.save(makeAnswer()), b=await M.save(makeAnswer());
  const loaded=(await M.all()).find(n=>n.id===q.id);
  assert.equal(loaded.status,'answered');
  await M.save({...loaded,text:'Why, exactly?'}); // Editing derived state must not freeze it as answered.
  await M.remove(a.id);assert.equal((await M.all()).find(n=>n.id===q.id).status,'answered');
  await M.save({...b,link:{...b.link,relation:'related'}});
  assert.equal((await M.all()).find(n=>n.id===q.id).status,'open');
  await M.save({...q,answer:'A direct answer'});await M.remove(b.id);
  assert.equal((await M.all()).find(n=>n.id===q.id).status,'answered');
  const legacy={...q,id:'legacy',status:'answered'};delete legacy.statusMode;storage['margin-note:legacy']=legacy;
  await M.save({...legacy,text:'An older resolved question'});
  assert.equal((await M.all()).find(n=>n.id==='legacy').status,'answered');
});

test('older open questions gain automatic linked-answer status without sticking after a later edit', async () => {
  const legacy={...M.fresh('https://example.com','Reading'),text:'An old question',kind:'question'};delete legacy.statusMode;
  storage['margin-note:'+legacy.id]=legacy;
  const answer=await M.save({...M.fresh(legacy.url,'Reading'),text:'A linked explanation',link:{questionId:legacy.id,questionText:legacy.text,relation:'answers'}});
  const loaded=(await M.all()).find(n=>n.id===legacy.id);
  assert.equal(loaded.statusMode,'auto');assert.equal(loaded.status,'answered');
  await M.save({...loaded,text:'An old question with new wording'});await M.remove(answer.id);
  assert.equal((await M.all()).find(n=>n.id===legacy.id).status,'open');
});
