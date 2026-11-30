// Real Chrome DOM/worker workflows with simulated extension storage/messaging APIs.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const backupPath = path.join(require('node:os').tmpdir(), 'line-notes-test-backup.json');
(async () => {
 const server = http.createServer((req, res) => {
   const filename = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
   if (!filename.startsWith(root + path.sep)) { res.writeHead(403);res.end();return; }
   try {const type={'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(filename)] || 'application/octet-stream';res.setHeader('Content-Type',type);res.end(fs.readFileSync(filename));} catch {res.writeHead(404);res.end();}
 });
 await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
 const origin = `http://127.0.0.1:${server.address().port}`;
 let browser;
 try {
  browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
  const context = await browser.newContext({viewport:{width:1440,height:1000}});
  await context.addInitScript(() => {
   const handlers = [], changes = [];
   globalThis.chrome = {
    storage:{local:{get:async()=>JSON.parse(localStorage.getItem('line-test')||'{}'),set:async values=>{const old=JSON.parse(localStorage.getItem('line-test')||'{}');localStorage.setItem('line-test',JSON.stringify({...old,...values}));changes.forEach(cb=>cb(Object.fromEntries(Object.keys(values).map(k=>[k,{}])),'local'));},remove:async key=>{const data=JSON.parse(localStorage.getItem('line-test')||'{}');delete data[key];localStorage.setItem('line-test',JSON.stringify(data));changes.forEach(cb=>cb({[key]:{}},'local'));}},onChanged:{addListener:fn=>changes.push(fn)}},
    runtime:{onMessage:{addListener:fn=>handlers.push(fn)},sendMessage:async()=>{},_deliver:message=>handlers.forEach(cb=>cb(message))}
   };
  });
  const page = await context.newPage(), errors=[], external=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(origin)) external.push(r.url());});
  await page.goto(origin+'/tests/fixture.html');
  async function activate(){for(const name of ['core.js','ui.js','content.js'])await page.addScriptTag({path:root+'/'+name});await page.evaluate(()=>chrome.runtime._deliver({type:'margin-open'}));}
  async function selectPassage(index,text){await page.evaluate(({index,text})=>{const node=document.querySelectorAll('p')[index].firstChild;const range=document.createRange();const offset=node.data.indexOf(text);range.setStart(node,offset);range.setEnd(node,offset+text.length);const s=getSelection();s.removeAllRanges();s.addRange(range);document.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));},{index,text});}
  await activate();
  const dock = page.getByRole('complementary',{name:'Page notes'});
  await dock.waitFor({state:'visible'});
  await page.getByRole('button',{name:'Collapse page notes'}).click();await dock.waitFor({state:'hidden'});
  await page.getByRole('navigation',{name:'Comment locations on this page'}).waitFor();
  await selectPassage(2,'Curiosity is a practice.');
  const toolbar=page.getByRole('toolbar',{name:'Annotate selection'}), popup=page.getByRole('dialog',{name:'Passage note'});
  await page.screenshot({path:root+'/preview-selection-toolbar.png'});
  await toolbar.getByRole('button',{name:'Question',exact:true}).click();
  await popup.getByLabel('Your thought').fill('Curiosity needs a daily practice. How can I make room for better questions?');
  await popup.getByRole('button',{name:'Done',exact:true}).click();
  await popup.getByRole('button',{name:'Edit / reply'}).waitFor();
  assert.equal(await page.evaluate(()=>CSS.highlights.get('margin-question').size),1);
  let rect=await popup.boundingBox();assert.ok(rect.width<=330);assert.ok(rect.x>300 && rect.x<900,'Popup is attached near the passage, not the screen edge');
  await page.reload();await activate();
  const marker=page.getByRole('button',{name:/Open question:/});
  await page.getByRole('button',{name:'Collapse page notes'}).click();
  await marker.click();await popup.getByText('Curiosity needs a daily practice. How can I make room for better questions?',{exact:true}).first().waitFor();
  await page.evaluate(()=>scrollTo(0,700));await popup.waitFor({state:'hidden'});
  await page.evaluate(()=>scrollTo(0,0));await popup.waitFor({state:'visible'});
  await popup.getByRole('button',{name:'Answer',exact:true}).click();
  assert.equal(await popup.getByLabel('Answer / follow-up').evaluate(el=>el===el.getRootNode().activeElement),true);
  await popup.getByLabel('Answer / follow-up').fill('Keep one question after each article and revisit it on Friday.');
  assert.equal(await popup.getByRole('checkbox',{name:'Answered',exact:true}).count(),0);
  await popup.getByRole('button',{name:'Done',exact:true}).click();await popup.getByRole('button',{name:'Edit / reply'}).waitFor();
  assert.equal(await page.evaluate(()=>CSS.highlights.get('margin-answered').size),1);
  // A DOM change before the target must not move the annotation to the repeated first occurrence.
  await page.evaluate(()=>{const p=document.createElement('p');p.textContent='An introduction was added after this note was saved.';document.querySelector('h1').after(p);});
  await page.waitForTimeout(350);
  const highlighted=await page.evaluate(()=>{const range=[...CSS.highlights.get('margin-answered')][0];return range.startContainer.parentElement.textContent;});
  assert.ok(highlighted.startsWith('Second context.'));
  await popup.getByRole('button',{name:'Close note'}).click();
  // Click the highlight itself, not its marker.
  const point=await page.evaluate(()=>{getSelection().removeAllRanges();const r=[...CSS.highlights.get('margin-answered')][0].getClientRects()[0];return {x:r.x+10,y:r.y+r.height/2};});
  await page.mouse.click(point.x,point.y);await popup.waitFor({state:'visible'});
  await popup.getByRole('button',{name:'Edit / reply'}).click();
  await popup.getByLabel('Your thought').fill('An unsaved draft');
  await popup.getByRole('button',{name:'Close note'}).click();
  await popup.getByRole('button',{name:'Keep writing'}).click();assert.equal(await popup.getByLabel('Your thought').inputValue(),'An unsaved draft');
  await popup.getByRole('button',{name:'Close',exact:true}).click();await popup.getByRole('button',{name:'Discard',exact:true}).click();
  await popup.getByText('Curiosity needs a daily practice. How can I make room for better questions?',{exact:true}).first().waitFor();
  await page.screenshot({path:root+'/preview-inline.png'});
  await page.setViewportSize({width:430,height:850});await page.waitForTimeout(200);
  rect=await popup.boundingBox();if(rect){assert.ok(rect.x>=0 && rect.x+rect.width<=430);}
  await page.setViewportSize({width:1440,height:1000});
  await popup.getByRole('button',{name:'Close note'}).click();
  // Cross-element selection works without rewriting the page HTML.
  await page.evaluate(()=>{const p=[...document.querySelectorAll('p')].find(p=>p.querySelector('strong'));const range=document.createRange();range.setStart(p.firstChild,0);range.setEnd(p.querySelector('strong').firstChild,21);getSelection().removeAllRanges();getSelection().addRange(range);document.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));});
  await toolbar.getByRole('button',{name:'Comment',exact:true}).click();
  await popup.getByLabel('Your thought').fill('Good questions connect new ideas with prior knowledge.');
  await popup.getByRole('button',{name:'Done',exact:true}).click();await popup.getByRole('button',{name:'Edit / reply'}).waitFor();
  assert.equal(await page.evaluate(()=>CSS.highlights.get('margin-comment').size),1);
  await popup.getByRole('button',{name:'Close note'}).click();
  // Toggle from the actual action-message path; notes stay on this HTML page.
  await page.evaluate(()=>{getSelection().removeAllRanges();chrome.runtime._deliver({type:'margin-open'});});
  await dock.waitFor({state:'visible'});assert.equal(await dock.locator('article').count(),2);
  assert.ok(await page.evaluate(()=>document.documentElement.getBoundingClientRect().right)<=1072,'Page makes room for the margin');
  await dock.getByLabel('Filter notes').selectOption('answered');assert.equal(await dock.locator('article').count(),1);
  await dock.getByLabel('Filter notes').selectOption('all');
  // Add an off-screen annotation to verify whole-document rail mapping.
  await page.evaluate(async()=>{
    const exact='At the end of the page, return to your original question.';
    await Margin.save({...Margin.fresh(location.href,document.title,{exact,prefix:'',suffix:'',start:9999}),id:'rail-bottom-test',kind:'question',text:'Why return to this idea?'});
  });
  await dock.getByText('Why return to this idea?',{exact:true}).waitFor();
  const rail=page.getByRole('navigation',{name:'Comment locations on this page'});
  await rail.getByRole('button',{name:'Jump to question: Why return to this idea?'}).click();
  await popup.waitFor({state:'hidden'});
  assert.equal(await dock.isVisible(),true,'Rail preserves an already open sidebar');
  assert.ok(await page.evaluate(()=>scrollY)>400,'Rail reaches a passage outside the original viewport');
  assert.equal(await dock.locator('article[data-active=true]').count(),1);
  await dock.getByRole('button',{name:'Find passage ↗'}).first().click();
  await popup.getByText('Curiosity needs a daily practice. How can I make room for better questions?',{exact:true}).first().waitFor();
  await popup.getByRole('button',{name:'Close note'}).click();
  await page.screenshot({path:root+'/preview-margin-and-rail.png'});
  await page.getByRole('button',{name:'Toggle page notes'}).click();await dock.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue('max-width')),'');
  await rail.getByRole('button',{name:'Jump to question: Why return to this idea?'}).click();
  assert.ok(await page.evaluate(()=>scrollY)>400,'Collapsed rail still navigates');
  assert.equal(await dock.isVisible(),false,'Rail does not open the sidebar');
  assert.equal(await popup.isVisible(),false,'Rail only navigates, without opening a note');
  await page.screenshot({path:root+'/preview-collapsed-rail.png'});
  await page.evaluate(async()=>{await Margin.remove('rail-bottom-test');chrome.runtime._deliver({type:'margin-open'});});
  await dock.waitFor({state:'visible'});
  await page.evaluate(()=>chrome.runtime._deliver({type:'margin-open'}));await dock.waitFor({state:'hidden'});
  await page.goto(origin+'/notebook.html');await page.getByText('Your thoughts, connected.',{exact:true}).waitFor();
  assert.equal(await page.locator('article').count(),2);
  await page.getByLabel('Filter notes').selectOption('open');assert.equal(await page.locator('article').count(),0);
  await page.getByLabel('Filter notes').selectOption('answered');assert.equal(await page.locator('article').count(),1);
  await page.getByLabel('Search notes').fill('Friday');assert.equal(await page.locator('article').count(),1);
  await page.getByLabel('Search notes').fill('');await page.getByLabel('Filter notes').selectOption('all');
  await page.evaluate(async()=>{
   const make=(id,text,extra={})=>({...Margin.fresh('https://reading.example/'+id,'Learning journal'),id, text,...extra});
   const items=[make('learning-one','Spaced repetition helps memory retention.'),make('learning-two','Can spaced repetition improve memory retention?',{kind:'question'}),make('solar-one','Solar panels convert sunlight into electricity.')];
   for(const item of items)await Margin.save(item);
  });
  await page.getByRole('button',{name:'Related ideas',exact:true}).click();
  await page.locator('.idea-group').first().waitFor();
  const learningGroup=page.locator('.idea-group').filter({hasText:'Spaced repetition helps memory retention.'}).first();
  await learningGroup.getByText('2 thoughts · 2 pages',{exact:true}).waitFor();
  await learningGroup.getByRole('button',{name:'View note ↗'}).first().click();
  assert.equal(await learningGroup.locator('details').getAttribute('open'),'');
  await learningGroup.locator('summary').click();
  await page.screenshot({path:root+'/preview-connections.png',fullPage:true});
  await page.getByRole('button',{name:'All thoughts',exact:true}).click();
  const downloadEvent=page.waitForEvent('download');await page.getByRole('button',{name:'Export backup ↓'}).click();const download=await downloadEvent;await download.saveAs(backupPath);
  assert.equal(JSON.parse(fs.readFileSync(backupPath,'utf8')).notes.length,5);
  await page.locator('input[type=file]').setInputFiles(backupPath);await page.getByText('Imported 0 new or newer thoughts.',{exact:false}).waitFor();
  await page.locator('input[type=file]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({app:'margin',version:2,notes:[{id:'bad',url:'javascript:alert(1)'}]}))});
  await page.getByText('Import failed:',{exact:false}).waitFor();assert.equal(await page.locator('article').count(),5);
  await page.getByRole('button',{name:'Delete',exact:true}).first().click();await page.getByRole('button',{name:'Keep it'}).click();assert.equal(await page.locator('article').count(),5);
  await page.getByRole('button',{name:'Delete',exact:true}).first().click();await page.getByRole('button',{name:'Delete',exact:true}).nth(1).click();await page.waitForFunction(()=>document.querySelectorAll('article').length===4);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS: collapsible same-page margin, plugin-toggle messages, off-screen rail navigation, sidebar filters and note jumps, selection toolbar without right-click, inline Comment/Question, reload, scroll attachment, highlight clicks, repeated passage reattachment, draft protection, responsive popup, cross-element selection, lifecycle filters, local worker grouping + source links, backup/import validation, deletion, and no external requests.');
 } finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1});
