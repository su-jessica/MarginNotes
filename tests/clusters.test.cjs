const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../clusters.js');
const cluster = LineClusters.cluster;
const note = (id, text, url = 'https://example.com/read', extra = {}) => ({id, text, answer:'', url, kind:'comment', status:'open', anchor:null, createdAt:`2026-11-${String(id).padStart(2,'0')}T00:00:00.000Z`, ...extra});
test('groups recurring concepts across pages without grouping unrelated notes on the same page', () => {
 const items = [note('1','Spaced repetition helps memory retention.'),note('2','Can spaced repetition improve memory retention?', 'https://other.com', {kind:'both'}),note('3','Solar panels convert sunlight into electricity.')];
 const groups = cluster(items);
 assert.deepEqual(groups.map(g=>g.noteIds.length).sort(),[1,2]);
 const related = groups.find(g=>g.noteIds.length===2);assert.equal(related.pageCount,2);assert.equal(related.questions.length,1);
});
test('groups the same passage even when comments disagree, retaining both exact viewpoints', () => {
 const anchor={exact:'The evidence supports this conclusion.',prefix:'Before ',suffix:' After',start:20};
 const a=note('1','I agree.',undefined,{anchor});const b=note('2','This is unconvincing.',undefined,{anchor});
 const group=cluster([a,b])[0];assert.equal(group.noteIds.length,2);assert.equal(group.reason,'Same highlighted passage');
 assert.deepEqual(new Set(group.excerpts.map(e=>e.text)),new Set([a.text,b.text]));
});
test('does not imply an unanswered question is answered, and sources all summary text', () => {
 const a=note('1','Why does spaced repetition improve memory?',undefined,{kind:'question'});
 const b=note('2','Spaced repetition and memory retention.',undefined,{kind:'both',status:'answered',answer:'I learned that delayed recall strengthens retention.'});
 const group=cluster([a,b])[0];assert.equal(group.questions.length,1);assert.equal(group.questions[0].id,'1');
 assert.equal(group.answers[0].text,b.answer);
 for (const excerpt of group.excerpts) assert.equal(excerpt.text,[a,b].find(n=>n.id===excerpt.id).text);
});
test('unrelated short comments stay separate; input order does not change groups', () => {
 const items=[note('1','Interesting.'),note('2','Agree.'),note('3','Different.')];
 assert.equal(cluster(items).length,3);assert.deepEqual(cluster(items),cluster([...items].reverse()));
 assert.deepEqual(cluster([]),[]);
});
