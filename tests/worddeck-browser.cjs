const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
(async()=>{
 const root=path.resolve(__dirname,'../public/worddeck');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || chromium.executablePath(),headless:true,args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.goto('http://127.0.0.1:8765/worddeck/');
  await page.locator('#lookup-word').fill('exhausted');
  await page.getByRole('button',{name:'Translate',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('#lookup-meaning').value==='زۆر ماندوو');
  await page.getByRole('button',{name:'Save to my words'}).click();
  await page.waitForFunction(()=>document.querySelector('#nav-count').textContent==='1');
  await page.getByRole('button',{name:'My words'}).click();
  await page.locator('#word-search').fill('exhausted');assert.equal(await page.locator('.words-table tbody tr').count(),1);
  await page.getByRole('button',{name:'Edit exhausted'}).click();await page.locator('#dialog-sentence').fill('I am exhausted.');await page.getByRole('button',{name:'Save word',exact:true}).click();
  await page.getByRole('button',{name:'Review cards'}).first().click();await page.getByRole('button',{name:'Reveal meaning',exact:true}).click();
  assert.ok(await page.locator('.flash-card').innerText().then(s=>s.includes('زۆر ماندوو')));
  await page.getByRole('button',{name:'Good'}).click();await page.getByText('Session complete!').waitFor();
  await page.reload();await page.getByRole('button',{name:'My words'}).click();assert.ok(await page.locator('.words-table').innerText().then(s=>s.includes('I am exhausted.')));
  await page.getByRole('button',{name:'Overview',exact:true}).click();await page.screenshot({path:'/tmp/worddeck-desktop.png',fullPage:true});
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2});
  await mobile.goto('http://127.0.0.1:8765/worddeck/');await mobile.screenshot({path:'/tmp/worddeck-mobile.png',fullPage:true});
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
  // A realistic HTML subtitle fixture tests click-to-translate without touching anyone's Netflix account.
  const mock=await browser.newPage({viewport:{width:1000,height:600}});
  await mock.setContent('<html><body style="background:#111;color:white"><div class="player-timedtext" style="position:absolute;top:440px;left:320px;font:30px Arial"><span> I am exhausted today. </span></div></body></html>');
  await mock.evaluate(()=>{window.saved=[];window.chrome={runtime:{sendMessage:async msg=>{if(msg.action==='translate')return{ok:true,data:await WordDeck.lookup(msg.payload.word)};if(msg.action==='saveCard'){saved.push(msg.payload);return{ok:true,data:{duplicate:false}}}}}};});
  await mock.addScriptTag({path:root+'/core.js'});await mock.addScriptTag({path:root+'/netflix.js'});
  const pos=await mock.locator('.player-timedtext span').evaluate(el=>{const node=el.firstChild;const start=node.textContent.indexOf('exhausted');const range=document.createRange();range.setStart(node,start);range.setEnd(node,start+9);const r=range.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};});
  await mock.mouse.click(pos.x,pos.y);
  await mock.locator('[data-worddeck-popup] textarea').waitFor();
  await mock.waitForFunction(()=>document.querySelector('[data-worddeck-popup]').shadowRoot.querySelector('textarea').value==='زۆر ماندوو');
  await mock.getByRole('button',{name:'+ Add to my words'}).click();await mock.getByText('Added to your flashcards.').waitFor();
  assert.equal(await mock.evaluate(()=>saved[0].word),'exhausted');
  await mock.screenshot({path:'/tmp/worddeck-netflix.png'});
  console.log('PASS: dashboard, translation, add/edit, review, persistence, responsive layout, Netflix subtitle fixture');
 }finally{await browser.close();}
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'worddeck-ext-'));
 const context=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM_PATH || chromium.executablePath(),headless:true,args:['--no-sandbox','--disable-extensions-except='+root,'--load-extension='+root]});
 try{
  let worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker',{timeout:15000});
  const extensionId=new URL(worker.url()).host;
  const page=await context.newPage();
  await page.goto('chrome-extension://'+extensionId+'/index.html');
  await page.locator('#connection-text').filter({hasText:'Extension storage'}).waitFor();
  await page.locator('#lookup-word').fill('wonder');
  await page.getByRole('button',{name:'Translate',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#lookup-meaning').value.includes('سەرسام'));
  await page.getByRole('button',{name:'Save to my words'}).click();
  await page.waitForFunction(()=>document.querySelector('#nav-count').textContent==='1');
  const stored=await worker.evaluate(async()=>await chrome.storage.local.get('worddeck.v1'));
  assert.equal(stored['worddeck.v1'].cards[0].word,'wonder');
  await page.reload();await page.waitForFunction(()=>document.querySelector('#nav-count').textContent==='1');
  console.log('PASS: actual Chrome MV3 extension loads; service worker and extension local storage function');
 }finally{await context.close();fs.rmSync(profile,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
