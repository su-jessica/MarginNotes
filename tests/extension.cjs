// Real unpacked Chrome extension: no mocked chrome APIs or manual content-script injection.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), http = require('node:http');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'line-notes-extension-'));
  const server = http.createServer((req, res) => {
    const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
    if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
    try { res.setHeader('Content-Type', {'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(file)] || 'application/octet-stream'); res.end(fs.readFileSync(file)); }
    catch { res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const options = { executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
    ignoreDefaultArgs: ['--disable-extensions'], args: ['--enable-unsafe-extension-debugging'], viewport: { width: 1440, height: 1000 } };
  let context;
  try {
    context = await chromium.launchPersistentContext(profile, options);
    const cdp = await context.browser().newBrowserCDPSession();
    const { id } = await cdp.send('Extensions.loadUnpacked', { path: root });
    const page = await context.newPage();
    await page.goto(origin + '/tests/fixture.html');
    const overlay = page.locator('line-notes-overlay'); await overlay.waitFor();
    const dock = page.getByRole('complementary', { name: 'Page notes' }); await dock.waitFor({ state: 'hidden' });
    const toolbar = page.getByRole('toolbar', { name: 'Annotate selection' });
    // Use an actual drag gesture. A host-page bubbling handler must not break selection capture.
    await page.evaluate(() => document.body.addEventListener('mouseup', event => event.stopPropagation()));
    const coords = await page.evaluate(() => {
      const text = document.querySelectorAll('p')[2].firstChild, start = text.data.indexOf('Curiosity');
      const range = document.createRange(); range.setStart(text,start); range.setEnd(text,start+'Curiosity is a practice.'.length);
      const rect=range.getBoundingClientRect(); return {x:rect.left+1,y:rect.top+rect.height/2,end:rect.right-1};
    });
    await page.mouse.move(coords.x,coords.y); await page.mouse.down(); await page.mouse.move(coords.end,coords.y,{steps:12}); await page.mouse.up();
    await toolbar.waitFor();
    assert.equal(await dock.isVisible(),false,'Automatic selection does not open the full margin');
    await page.screenshot({path:root+'/preview-automatic-toolbar.png'});
    await toolbar.getByRole('button',{name:'Comment',exact:true}).click();
    const popup=page.getByRole('dialog',{name:'Passage note'});
    assert.equal(await popup.getByText('Link to a question',{exact:true}).isVisible(),false,'No linking controls before two questions');
    await popup.getByLabel('Your thought').fill('HTML thought to keep across visits.');
    await popup.getByText('Saved in this browser',{exact:true}).waitFor();
    // No Done, Save, context menu, or extension-icon click before reload.
    await page.reload();await overlay.waitFor();
    await page.getByRole('button',{name:'Open comment: HTML thought to keep across visits.',exact:true}).waitFor();
    const point=await page.evaluate(()=>{
      const text=document.querySelectorAll('p')[2].firstChild,start=text.data.indexOf('Curiosity');
      const r=document.createRange();r.setStart(text,start);r.setEnd(text,start+9);const rect=r.getBoundingClientRect();return {x:rect.x+5,y:rect.y+rect.height/2};
    });
    await page.mouse.move(point.x,point.y);
    const preview=page.getByRole('region',{name:'Comment preview'});await preview.waitFor();
    await preview.getByText('HTML thought to keep across visits.',{exact:true}).waitFor();
    assert.equal(await preview.locator('time').count(),2);
    // Preview size is independent of ordinary window dimensions; long text scrolls inside it.
    const shortSize=await preview.boundingBox();assert.equal(shortSize.width,260);assert.ok(shortSize.height<=180);
    await preview.locator('.body').evaluate(el=>{el.dataset.original=el.textContent;el.textContent=('A longer thought with context. ').repeat(100);});
    const longSize=await preview.boundingBox();assert.equal(longSize.height,180);
    assert.equal(await preview.evaluate(el=>el.scrollHeight>el.clientHeight),true);
    await page.setViewportSize({width:600,height:700});
    const narrowSize=await preview.boundingBox();assert.equal(narrowSize.width,longSize.width);assert.equal(narrowSize.height,longSize.height);
    await page.setViewportSize({width:1440,height:1000});
    await preview.locator('.body').evaluate(el=>{el.textContent=el.dataset.original;delete el.dataset.original;});
    await page.screenshot({path:root+'/preview-hover-comment.png'});
    // Move into the preview and open its edit action without losing it.
    await preview.getByRole('button',{name:'Open / edit'}).click();
    await popup.getByRole('button',{name:'Edit / reply'}).click();
    await popup.getByLabel('Your thought').fill('My understanding changed after a second reading.');
    await popup.getByRole('button',{name:'Question',exact:true}).click();
    await popup.getByText('Add an answer or follow-up',{exact:true}).click();
    await popup.getByLabel('Answer / follow-up').fill('I can connect this idea to my earlier question.');
    assert.equal(await popup.getByRole('checkbox',{name:'Answered',exact:true}).count(),0);
    await popup.getByText('Saved in this browser',{exact:true}).waitFor();
    await popup.getByRole('button',{name:'Done',exact:true}).click();
    await popup.getByText('Edit history (1 earlier version)',{exact:true}).click();
    await popup.getByText('HTML thought to keep across visits.',{exact:true}).waitFor();
    await page.screenshot({path:root+'/preview-dated-history.png'});
    const notebook=await context.newPage();await notebook.goto(`chrome-extension://${id}/notebook.html`);
    const stored=await notebook.evaluate(()=>Margin.all());assert.equal(stored.length,1);assert.equal(stored[0].history.length,1);
    assert.equal(stored[0].history[0].text,'HTML thought to keep across visits.');
    assert.equal(stored[0].status,'answered');assert.equal(stored[0].kind,'question');
    assert.equal(await notebook.evaluate(()=>chrome.extension.isAllowedFileSchemeAccess()),true,'Unpacked test extension can access local HTML');
    // The same automatic UI must appear on local files, not just HTTP.
    await page.goto('file://'+root+'/tests/fixture.html');await overlay.waitFor();
    await page.evaluate(()=>{const text=document.querySelectorAll('p')[0].firstChild;const r=document.createRange();r.setStart(text,0);r.setEnd(text,35);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,button:0}));});
    await toolbar.getByRole('button',{name:'Question',exact:true}).click();
    await popup.getByLabel('Your thought').fill('Will this local HTML note return next time?');await popup.getByText('Saved in this browser',{exact:true}).waitFor();
    await page.reload();await page.getByRole('button',{name:'Open question: Will this local HTML note return next time?',exact:true}).waitFor();
    // Real browser restart, same profile: both notes must still exist and restore automatically.
    await context.close();context=null;
    context=await chromium.launchPersistentContext(profile,options);
    // CDP-loaded development extensions must be registered again in each test launch.
    const restartedCDP=await context.browser().newBrowserCDPSession();
    const reloaded=await restartedCDP.send('Extensions.loadUnpacked',{path:root});
    assert.equal(reloaded.id,id,'Same extension identity retains profile storage');
    const reopened=await context.newPage();await reopened.goto('file://'+root+'/tests/fixture.html');
    await reopened.getByRole('button',{name:'Open question: Will this local HTML note return next time?',exact:true}).waitFor();
    await reopened.goto(origin+'/tests/fixture.html');
    await reopened.getByRole('button',{name:'Open question: My understanding changed after a second reading.',exact:true}).waitFor();
    // A second question (Both counts) reveals one optional connection in the editor.
    await reopened.evaluate(()=>{const text=document.querySelectorAll('p')[0].firstChild;const r=document.createRange();r.setStart(text,0);r.setEnd(text,35);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,button:0}));});
    await reopened.getByRole('toolbar').getByRole('button',{name:'Question',exact:true}).click();
    const linkedPopup=reopened.getByRole('dialog',{name:'Passage note'});
    await linkedPopup.getByLabel('Your thought').fill('Could this explain the earlier question?');
    await linkedPopup.getByText('Link to a question',{exact:true}).click();
    const targetId=stored[0].id;
    await linkedPopup.getByLabel('Which question?',{exact:true}).selectOption(targetId);
    assert.equal(await linkedPopup.getByLabel('This note…',{exact:true}).inputValue(),'related');
    await linkedPopup.getByText('Saved in this browser',{exact:true}).waitFor();
    await reopened.screenshot({path:root+'/preview-question-link.png'});
    await reopened.reload();
    await reopened.getByRole('button',{name:'Open question: Could this explain the earlier question?',exact:true}).click();
    await linkedPopup.getByText('Related to',{exact:true}).waitFor();
    await linkedPopup.getByRole('button',{name:'My understanding changed after a second reading.',exact:true}).click();
    await linkedPopup.getByText('Related note',{exact:true}).waitFor();
    await linkedPopup.getByRole('button',{name:'Could this explain the earlier question?',exact:true}).click();
    await linkedPopup.getByRole('button',{name:'Edit / reply',exact:true}).click();
    await linkedPopup.getByLabel('This note…',{exact:true}).selectOption('answers');
    await linkedPopup.getByText('Saved in this browser',{exact:true}).waitFor();
    await linkedPopup.getByRole('button',{name:'Done',exact:true}).click();
    await linkedPopup.getByText('Answers',{exact:true}).waitFor();
    await linkedPopup.getByRole('button',{name:'My understanding changed after a second reading.',exact:true}).click();
    await linkedPopup.getByText('Answer from',{exact:true}).waitFor();
    const review=await context.newPage();await review.goto(`chrome-extension://${id}/notebook.html`);
    const linked=await review.evaluate(()=>Margin.all());
    const source=linked.find(n=>n.text==='Could this explain the earlier question?');
    assert.equal(source.link.relation,'answers');assert.equal(source.history.at(-1).link.relation,'related');
    const questionCard=review.locator(`article[data-note-id="${targetId}"]`);
    await questionCard.getByText('Answer from',{exact:true}).waitFor();
    await questionCard.getByRole('button',{name:source.text,exact:true}).click();
    assert.equal(await review.locator(`article[data-note-id="${source.id}"]`).evaluate(el=>el===document.activeElement),true);
    // Clearing the link also removes the backlink; removing a target remains readable.
    await linkedPopup.getByRole('button',{name:source.text,exact:true}).click();
    await linkedPopup.getByRole('button',{name:'Edit / reply',exact:true}).click();
    await linkedPopup.getByLabel('Which question?',{exact:true}).selectOption('');
    await linkedPopup.getByText('Saved in this browser',{exact:true}).waitFor();
    await linkedPopup.getByRole('button',{name:'Done',exact:true}).click();
    assert.equal(await linkedPopup.getByText('Answers',{exact:true}).count(),0);
    await review.reload();assert.equal(await review.getByText('Answer from',{exact:true}).count(),0);
    // Answer directly from the side panel, without editing the question or toggling status.
    await reopened.getByRole('button',{name:'Toggle page notes',exact:true}).click();
    const pageNotes=reopened.getByRole('complementary',{name:'Page notes'});
    const sourceCard=pageNotes.locator(`article[data-note-id="${source.id}"]`);
    await sourceCard.getByRole('button',{name:'Answer',exact:true}).click();
    const directAnswer=linkedPopup.getByLabel('Answer / follow-up');
    assert.equal(await directAnswer.evaluate(el=>el===el.getRootNode().activeElement),true);
    assert.equal(await linkedPopup.getByRole('checkbox').count(),0);
    assert.equal(await linkedPopup.getByLabel('Your thought').isVisible(),false);
    await directAnswer.fill('A direct answer, added from the side panel.');
    await linkedPopup.getByText('Saved in this browser',{exact:true}).waitFor();
    await reopened.screenshot({path:root+'/preview-quick-answer.png'});
    await linkedPopup.getByRole('button',{name:'Done',exact:true}).click();
    await linkedPopup.getByText('Answered',{exact:true}).waitFor();
    const answeredSource=await review.evaluate(async id=>(await Margin.all()).find(n=>n.id===id),source.id);
    assert.equal(answeredSource.status,'answered');assert.equal(answeredSource.answer,'A direct answer, added from the side panel.');
    await reopened.reload();
    await reopened.getByRole('button',{name:'Open question: Could this explain the earlier question?',exact:true}).click();
    await linkedPopup.getByText('A direct answer, added from the side panel.',{exact:true}).waitFor();
    // Highlight is a single action: no editor, no text note, no inline marker.
    await reopened.evaluate(()=>{const text=document.querySelectorAll('p')[4].firstChild;const r=document.createRange();r.setStart(text,0);r.setEnd(text,27);getSelection().removeAllRanges();getSelection().addRange(r);document.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,button:0}));});
    const highlightToolbar=reopened.getByRole('toolbar',{name:'Annotate selection'});
    assert.equal(await highlightToolbar.getByRole('button',{name:'Both',exact:true}).count(),0);
    await highlightToolbar.getByRole('button',{name:'Highlight',exact:true}).click();
    await highlightToolbar.waitFor({state:'hidden'});
    await linkedPopup.waitFor({state:'hidden'});
    const highlights=await review.evaluate(async()=> (await Margin.all()).filter(n=>n.kind==='highlight'));
    assert.equal(highlights.length,1);assert.equal(highlights[0].text,'');assert.equal(highlights[0].answer,'');
    assert.equal(highlights[0].anchor.exact,'Leave room for uncertainty.');
    await reopened.reload();
    await reopened.getByRole('button',{name:'Jump to highlight: Leave room for uncertainty.',exact:true}).waitFor();
    assert.equal(await reopened.getByRole('button',{name:/^Open highlight:/}).count(),0);
    const highlightPoint=await reopened.evaluate(()=>{const r=document.querySelectorAll('p')[4].getBoundingClientRect();return{x:r.x+20,y:r.y+10};});
    await reopened.mouse.move(highlightPoint.x,highlightPoint.y);await reopened.waitForTimeout(400);
    assert.equal(await reopened.getByRole('region',{name:'Comment preview'}).isVisible(),false);
    assert.equal(await linkedPopup.isVisible(),false);
    await reopened.screenshot({path:root+'/preview-highlight-only.png'});
    await review.reload();await review.getByLabel('Filter notes').selectOption('highlight');
    await review.locator('article').waitFor();assert.equal(await review.locator('article').count(),1);
    await review.locator('article').getByRole('button',{name:'Delete',exact:true}).click();
    await review.locator('article .actions + .actions').getByRole('button',{name:'Delete',exact:true}).click();
    await reopened.getByRole('button',{name:'Jump to highlight: Leave room for uncertainty.',exact:true}).waitFor({state:'hidden'});
    console.log('PASS REAL CHROME: automatic startup, selection, hover, autosave, edit history, local HTML and restart persistence; two-question threshold, related/answer links, bidirectional navigation, review, unlinking, and highlight-only creation, reload, hover behavior, filtering and deletion.');
  } finally {
    if(context)await context.close();await new Promise(resolve=>server.close(resolve));fs.rmSync(profile,{recursive:true,force:true});
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
