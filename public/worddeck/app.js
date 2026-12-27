(() => {
  'use strict';
  const W=WordDeck,$=id=>document.getElementById(id),view=$('view');
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const isExtension=location.protocol==='chrome-extension:'&&!!globalThis.chrome?.runtime?.id;
  const titles={overview:'Overview',words:'My words',review:'Review cards',settings:'Settings'};
  const sample=[
    {word:'eventually',meaning:'لە کۆتاییدا',sentence:'Eventually, everything worked out.',source:'sample'},
    {word:'exhausted',meaning:'زۆر ماندوو',sentence:'I felt exhausted after a long day.',source:'sample'},
    {word:'wonder',meaning:'سەرسام بوون / پرسیار لە خۆکردن',sentence:'I wonder what will happen next.',source:'sample'}
  ];
  let state=W.blank(),current='overview',bridge=false,connecting=false,keyConfigured=false,toastTimer,editId=null,reviewQueue=[],reviewIndex=0,flipped=false,reviewMode='due',query='',sourceFilter='all',statusFilter='all';

  function loadLocal(){
    try{return W.sanitize(JSON.parse(localStorage.getItem(W.KEY)||'null'));}catch{return W.blank();}
  }
  function readLegacy(){
    try{return JSON.parse(localStorage.getItem('flashcards:list')||'[]');}catch{return [];}
  }
  function toast(msg,error=false){
    const node=$('toast');node.textContent=msg;node.className='toast show'+(error?' error':'');clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.className='toast',3200);
  }
  function bridgeRequest(action,payload={},timeout=12000){
    return new Promise((resolve,reject)=>{
      const id=crypto.randomUUID(),handler=event=>{
        if(event.source!==window||event.origin!==location.origin||event.data?.channel!=='worddeck:extension'||event.data.id!==id)return;
        cleanup();event.data.ok?resolve(event.data.data):reject(Error(event.data.error||'Extension request failed.'));
      };
      const timer=setTimeout(()=>{cleanup();reject(Error('Extension unavailable.'));},timeout);
      function cleanup(){clearTimeout(timer);window.removeEventListener('message',handler);}
      window.addEventListener('message',handler);window.postMessage({channel:'worddeck:website',id,action,payload},location.origin);
    });
  }
  async function request(action,payload={}){
    let result;
    if(isExtension){
      const response=await chrome.runtime.sendMessage({type:'worddeck:request',action,payload});
      if(!response?.ok)throw Error(response?.error||'Extension request failed.');
      result=response.data;
    }else if(bridge){
      result=await bridgeRequest(action,payload);
    }else if(action==='translate'){
      result=await W.lookup(payload.word);
    }else if(action==='hasKey'){
      result={configured:false};
    }else{
      result=W.mutate(loadLocal(),action,payload);
      if(action!=='getState')localStorage.setItem(W.KEY,JSON.stringify(result.state));
    }
    if(result?.state){state=result.state;counts();}
    return result;
  }
  function counts(){
    $('nav-count').textContent=state.cards.length;
    $('nav-due').textContent=W.due(state).length;
    $('connection-dot').classList.toggle('connected',isExtension||bridge);
    $('connection-text').textContent=isExtension?'Extension storage':bridge?'Extension connected':'Local browser storage';
  }
  async function connect(){
    if(isExtension||bridge||connecting)return;
    connecting=true;
    try{
      await bridgeRequest('ping',{},600);
      const local=loadLocal();bridge=true;
      await request('getState');
      if(local.cards.length){
        const result=await request('importCards',local);
        if(result.added)toast(result.added+' local words synced to the extension.');
      }
      keyConfigured=(await request('hasKey')).configured;
      counts();render();
    }catch{bridge=false;counts();}
    finally{connecting=false;}
  }
  function backgroundRefresh(){
    if(document.visibilityState==='hidden')return;
    request('getState').then(()=>{
      if(!document.activeElement?.matches('input,textarea,select')&&!$('edit-dialog').open&&current!=='review')render();
    }).catch(()=>{});
  }
  if(isExtension)chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes[W.KEY])backgroundRefresh();});
  else{
    window.addEventListener('message',e=>{if(e.source===window&&e.origin===location.origin&&e.data?.channel==='worddeck:extension'){if(e.data.event==='ready')connect();if(e.data.event==='change'&&bridge)backgroundRefresh();}});
    window.addEventListener('storage',e=>{if(e.key===W.KEY&&!bridge)backgroundRefresh();});
  }
  document.addEventListener('visibilitychange',backgroundRefresh);
  function go(name){
    if(!titles[name])name='overview';
    if(current!==name&&name==='review')resetReview('due');
    current=name;
    if(location.hash!=='#'+name)history.replaceState(null,'','#'+name);
    render();
  }
  window.addEventListener('hashchange',()=>go(location.hash.slice(1)));
  function heading(title,desc,right=''){return '<div class="page-heading"><div><h1>'+escape(title)+'</h1><p>'+escape(desc)+'</p></div>'+right+'</div>';}
  function stat(icon,label,value){return '<div class="stat"><span class="stat-icon" aria-hidden="true">'+icon+'</span><div><div class="label">'+label+'</div><strong>'+value+'</strong></div></div>'}
  const dueCount=()=>W.due(state).length;
  const learned=()=>state.cards.filter(c=>c.repetitions>0).length;
  const reviewedToday=()=>state.reviews.filter(t=>new Date(t).toDateString()===new Date().toDateString()).length;
  function overview(){
    const date=Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',weekday:'long'}).format(new Date());
    const top=state.cards[0];
    const list=state.cards.slice(0,3).map(c=>'<div class="mini-word"><strong>'+escape(c.word)+'</strong><span lang="ckb" dir="rtl">'+escape(c.meaning)+'</span></div>').join('');
    return heading('Your vocabulary','Build your own English–Sorani vocabulary, one word at a time.','<span class="date">'+escape(date)+'</span>')+
      '<section class="hero"><div class="hero-copy"><div class="hero-label">'+(dueCount()?dueCount()+' words ready to review':'Your personal learning space')+'</div><h2>Make every word stick.</h2><p>Save the words you hear, understand their meaning, and remember them for good.</p><button class="primary hero-button" data-action="'+(state.cards.length?'start-review':'focus-lookup')+'">'+(state.cards.length?'Start reviewing':'Add your first word')+' <span aria-hidden="true">→</span></button></div><div class="hero-art" aria-hidden="true"><div class="art-card art-back"></div><div class="art-card art-mid"></div><div class="art-card art-front"><small>EN → CKB</small><strong>discover</strong><span lang="ckb" dir="rtl">دۆزینەوە</span><i class="art-line"></i></div><span class="spark">✦</span></div></section>'+
      '<section class="stats" aria-label="Learning statistics">'+stat('▤','Saved words',state.cards.length)+stat('⏱','Due for review',dueCount())+stat('✓','Reviewed today',reviewedToday())+'</section>'+
      '<div class="overview-grid"><section class="panel"><div class="panel-head"><div><h2>Quick translate</h2><p>English word or phrase → Kurdish Sorani</p></div><span class="tag">'+(keyConfigured?'Google enabled':'Offline glossary')+'</span></div>'+
      '<form id="lookup-form" class="form-fields"><div><label for="lookup-word">English word</label><div class="input-row"><input id="lookup-word" required placeholder="e.g. exhausted" maxlength="120" autocomplete="off"><button type="button" class="secondary" id="lookup-translate">Translate</button></div></div><div><label for="lookup-meaning">Kurdish meaning <span dir="rtl" lang="ckb">مانای کوردی</span></label><textarea id="lookup-meaning" dir="rtl" lang="ckb" required rows="2" maxlength="500" placeholder="مانای وشەکە"></textarea></div><p id="lookup-status" class="field-status" role="status">Translate a word, or enter a meaning yourself.</p><div class="lookup-bottom"><button class="primary" type="submit">＋ Save to my words</button><a id="lookup-google" class="google-link" href="https://translate.google.com/?sl=en&tl=ckb" target="_blank" rel="noopener noreferrer">Google Translate ↗</a></div></form></section>'+
      '<section class="panel"><div class="panel-head"><div><h2>Your deck</h2><p>'+state.cards.length+' saved · '+learned()+' practiced</p></div><button class="link-button" data-view="words">View all →</button></div><div class="card-preview"><span class="preview-label">'+(top?'LATEST WORD':'FLASHCARD PREVIEW')+'</span><strong>'+escape(top?top.word:'eventually')+'</strong><small>'+(top?'Review your newest word':'Tap to reveal its meaning')+'</small><button class="secondary small" data-action="'+(top?'start-review':'sample-preview')+'">'+(top?'Review cards':'Try a flashcard')+'</button></div>'+
      (state.cards.length?'<div class="mini-list">'+list+'</div>':'<p class="empty-copy">Your personal deck is empty. Save your own words, or add three practice cards to get started.</p><button class="secondary full" data-action="samples">Add sample words</button>')+'</section></div>';
  }
  function filteredCards(){
    const text=query.trim().toLowerCase();
    return state.cards.filter(c=>(!text||[c.word,c.meaning,c.sentence].join(' ').toLowerCase().includes(text))&&(sourceFilter==='all'||c.source===sourceFilter)&&(statusFilter==='all'||(statusFilter==='due'?c.dueAt<=Date.now():c.dueAt>Date.now())));
  }
  function wordsTable(){
    const cards=filteredCards();
    if(!cards.length)return '<div class="table-empty"><h3>'+(state.cards.length?'No matching words':'No saved words yet')+'</h3><p>'+(state.cards.length?'Try a different search or filter.':'Translate and save any English word to start your deck.')+'</p>'+(state.cards.length?'':'<button class="primary" data-action="new-word">＋ Add a word</button>')+'</div>';
    return '<div class="table-wrap"><table class="words-table"><thead><tr><th>English</th><th>Kurdish meaning</th><th>Source</th><th>Review</th><th aria-label="Actions"></th></tr></thead><tbody>'+cards.map(c=>'<tr><td><strong>'+escape(c.word)+'</strong>'+(c.sentence?'<small>'+escape(c.sentence)+'</small>':'')+'</td><td class="meaning-cell" lang="ckb" dir="rtl">'+escape(c.meaning)+'</td><td><span class="status-chip">'+escape({manual:'Manual',netflix:'Netflix',google:'Google',sample:'Sample',import:'Import'}[c.source]||'Manual')+'</span></td><td><span class="status-chip '+(c.dueAt<=Date.now()?'due':'')+'">'+(c.dueAt<=Date.now()?'Due':escape(new Date(c.dueAt).toLocaleDateString('en-US',{month:'short',day:'numeric'})))+'</span></td><td><div class="word-actions"><button class="icon-button" data-action="speak" data-id="'+escape(c.id)+'" aria-label="Pronounce '+escape(c.word)+'" title="Pronounce">◖))</button><button class="icon-button" data-action="edit" data-id="'+escape(c.id)+'" aria-label="Edit '+escape(c.word)+'" title="Edit">✎</button><button class="icon-button delete" data-action="delete" data-id="'+escape(c.id)+'" aria-label="Delete '+escape(c.word)+'" title="Delete">×</button></div></td></tr>').join('')+'</tbody></table></div>';
  }
  function words(){
    return heading('My words','Every word you save from Netflix, Google Translate or your own study.')+
      '<section class="panel"><div class="panel-head"><h2>All vocabulary <span class="tag">'+state.cards.length+'</span></h2><button class="secondary small" data-action="export">Export JSON</button></div><div class="tool-row"><input id="word-search" type="search" placeholder="Search English or Kurdish…" aria-label="Search vocabulary" value="'+escape(query)+'"><select id="source-filter" aria-label="Source filter"><option value="all">All sources</option><option value="netflix">Netflix</option><option value="manual">Manual</option><option value="google">Google</option><option value="sample">Sample</option><option value="import">Import</option></select><select id="status-filter" aria-label="Review filter"><option value="all">All cards</option><option value="due">Due now</option><option value="scheduled">Scheduled</option></select></div><div id="words-table">'+wordsTable()+'</div></section>';
  }
  function resetReview(mode='due'){
    reviewMode=mode;
    reviewQueue=(mode==='all'?[...state.cards]:W.due(state)).map(c=>c.id);
    reviewIndex=0;flipped=false;
  }
  function review(){
    let c=state.cards.find(c=>c.id===reviewQueue[reviewIndex]);
    while(!c&&reviewIndex<reviewQueue.length){reviewIndex++;c=state.cards.find(c=>c.id===reviewQueue[reviewIndex]);}
    const head=heading('Review cards','Flip each flashcard, then tell Worddeck how well you remember it.');
    if(!c){
      const done=reviewQueue.length>0&&reviewIndex>=reviewQueue.length;
      return head+'<section class="panel review-layout review-done"><strong>'+(done?'Session complete!':state.cards.length?'All caught up!':'Your deck is empty')+'</strong><p>'+(done?'You reviewed '+reviewQueue.length+' words. Your next reviews have been scheduled.':state.cards.length?'No cards are due right now. You can still practice all your saved words.':'Add your own English words or try the sample deck.')+'</p><button class="primary" data-action="'+(state.cards.length?'review-all':'new-word')+'">'+(state.cards.length?'Practice all words':'＋ Add a word')+'</button>'+(state.cards.length?'':' <button class="secondary" data-action="samples">Add samples</button>')+'</section>';
    }
    return head+'<div class="review-layout"><div class="review-meta"><span>'+ (reviewIndex+1)+' of '+reviewQueue.length+'</span><span>'+ (reviewMode==='all'?'All words':'Due cards')+'</span></div><div class="progress" role="progressbar" aria-label="Review progress" aria-valuenow="'+reviewIndex+'" aria-valuemax="'+reviewQueue.length+'"><div style="width:'+Math.round(reviewIndex/reviewQueue.length*100)+'%"></div></div>'+
      '<button class="flash-card '+(flipped?'back':'')+'" data-action="flip" aria-label="'+(flipped?'Show English word':'Reveal Kurdish meaning')+'"><span class="face-label">'+(flipped?'SORANI · مانا':'ENGLISH · WORD')+'</span><strong lang="'+(flipped?'ckb':'en')+'" dir="'+(flipped?'rtl':'ltr')+'">'+escape(flipped?c.meaning:c.word)+'</strong><small>'+escape(flipped?(c.sentence||c.word):(c.sentence||'Think of the Kurdish meaning.'))+'</small><span class="flip-hint">↻ Click to flip</span></button>'+
      (flipped?'<div class="review-controls"><button class="rating again" data-action="rate" data-rating="again">Again<small>10 min</small></button><button class="rating" data-action="rate" data-rating="hard">Hard<small>'+Math.min(365,Math.max(1,Math.round(c.interval*1.2)))+' day(s)</small></button><button class="rating good" data-action="rate" data-rating="good">Good<small>'+Math.min(365,Math.max(1,Math.round(c.interval*2)))+' day(s)</small></button><button class="rating easy" data-action="rate" data-rating="easy">Easy<small>'+Math.min(365,Math.max(4,Math.round(c.interval*3)))+' day(s)</small></button></div>':'<div class="review-controls" style="grid-template-columns:1fr 2fr"><button class="secondary" data-action="speak" data-id="'+escape(c.id)+'">◖)) Listen</button><button class="primary" data-action="flip">Reveal meaning</button></div>')+'</div>';
  }
  function settings(){
    const status=isExtension||bridge?'Connected':'Not connected';
    const legacy=readLegacy();
    return heading('Settings','Connect the browser extension, manage translations and back up your deck.')+
      '<div class="settings-grid"><section class="panel settings-panel"><div class="panel-head"><h2>Netflix extension</h2><span class="tag">'+status+'</span></div><p>Use Chrome or Edge on your computer. The extension reads only the word or short phrase you select in the English subtitles.</p><ol><li>Open the branch on <a href="https://github.com/ahmadjameellll/flashcard/tree/worddeck-netflix" target="_blank" rel="noopener noreferrer">GitHub</a> and choose <strong>Code → Download ZIP</strong>. Extract the ZIP.</li><li>Open <code>chrome://extensions</code>, turn on Developer mode and select <strong>Load unpacked</strong>.</li><li>Select the <code>public/worddeck</code> folder that contains manifest.json.</li><li>Play Netflix in your browser with English subtitles. Click a word and use + Add to my words.</li><li>Click the Worddeck toolbar icon to open the dashboard, or open this website and choose <strong>Connect this website</strong> from the extension popup.</li></ol><div class="note">Netflix’s subtitle layout can change. This extension works with supported HTML text captions, not subtitles rendered as images. The iPhone Netflix app does not support Chrome desktop extensions.</div></section>'+
      '<section class="panel settings-panel"><div class="panel-head"><h2>Google Translate</h2><span class="tag">'+(keyConfigured?'API configured':'Offline mode')+'</span></div><p>Use the official Google Cloud Translation API for automatic English → Sorani translations. Without an API key, known words use the included glossary and any other word can be opened on Google Translate.</p>'+
      (isExtension?'<form id="key-form"><label for="api-key">Google Cloud API key</label><input type="password" id="api-key" autocomplete="off" placeholder="'+(keyConfigured?'Key saved — enter to replace':'Paste your own API key')+'"><div class="button-row"><button class="primary" type="submit">Save key</button><button class="secondary" type="button" data-action="test-key">Test translation</button><button class="secondary" type="button" data-action="clear-key">Remove key</button></div><p class="field-status" id="key-status" role="status"></p></form>':'<div class="note">To add or change an API key, open the extension dashboard from its toolbar icon. Keys are never sent to the website.</div>')+
      '<div class="note"><a href="https://cloud.google.com/translate/docs/basic/setup-basic" target="_blank" rel="noopener noreferrer">Official Google Cloud setup ↗</a><br>Google may charge for API usage. Restrict your key to Cloud Translation and set an appropriate quota before using it. Your key remains in local extension storage.</div></section>'+
      '<section class="panel settings-panel"><h2>Data and backup</h2><p>'+state.cards.length+' saved words. Export your deck as JSON or import a previous Worddeck backup. Duplicate English words are skipped.</p><div class="button-row"><button class="secondary" data-action="export">Export JSON ↗</button><button class="primary" data-action="import">Import JSON</button>'+(Array.isArray(legacy)&&legacy.length?'<button class="secondary" data-action="legacy">Import old flashcards</button>':'')+'</div><div class="note">Your vocabulary is stored on this device. Extension-connected websites share the same deck on that browser. Data is not synced across different devices.</div></section>'+
      '<section class="panel settings-panel"><h2>Study method</h2><p>Flip an English word to reveal its Kurdish meaning. Rate the card as Again, Hard, Good, or Easy. Worddeck schedules future reviews according to your rating.</p><p style="margin-top:12px">Again returns in ten minutes. Good and Easy gradually increase the time between reviews.</p><div class="button-row"><button class="primary" data-action="start-review">Start reviewing →</button></div></section></div>';
  }
  function render(){
    counts();$('breadcrumb').textContent=titles[current];
    document.querySelectorAll('.nav').forEach(btn=>{btn.classList.toggle('active',btn.dataset.view===current);if(btn.dataset.view===current)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');});
    view.innerHTML=({overview,words,review,settings}[current])();
    if(current==='overview')bindLookup();
    if(current==='words')bindWords();
    if(current==='settings')bindSettings();
  }
  function bindWords(){
    $('source-filter').value=sourceFilter;$('status-filter').value=statusFilter;
    $('word-search').addEventListener('input',e=>{query=e.target.value;$('words-table').innerHTML=wordsTable();});
    $('source-filter').onchange=e=>{sourceFilter=e.target.value;$('words-table').innerHTML=wordsTable();};
    $('status-filter').onchange=e=>{statusFilter=e.target.value;$('words-table').innerHTML=wordsTable();};
  }
  async function translate(wordInput,meaningInput,status,button){
    const word=wordInput.value.trim();
    if(!word){status.textContent='Enter an English word first.';status.className='field-status error';wordInput.focus();return;}
    button.disabled=true;status.className='field-status';status.textContent='Translating…';
    const initialMeaning=meaningInput.value;
    try{
      const result=await request('translate',{word});
      if(wordInput.value.trim()!==word||!meaningInput.isConnected)return;
      if(result.meaning&&meaningInput.value===initialMeaning)meaningInput.value=result.meaning;
      status.textContent=result.warning||(result.source==='google'?'Translated with Google Cloud Translation.':result.source==='dictionary'?'From the offline Sorani glossary. You can edit the meaning.':'No glossary entry. Use Google Translate or enter the meaning manually.');
      status.className='field-status'+(result.warning?' error':'');
    }catch(err){status.textContent=err.message||'Translation unavailable.';status.className='field-status error';}
    finally{button.disabled=false;}
  }
  function bindLookup(){
    const word=$('lookup-word'),meaning=$('lookup-meaning'),status=$('lookup-status'),btn=$('lookup-translate');
    word.oninput=()=>{$('lookup-google').href=W.googleUrl(word.value);};
    btn.onclick=()=>translate(word,meaning,status,btn);
    $('lookup-form').onsubmit=async e=>{
      e.preventDefault();
      try{const result=await request('saveCard',{word:word.value,meaning:meaning.value,source:status.textContent.startsWith('Translated with Google')?'google':'manual'});toast(result.duplicate?'That word is already saved.':'Word added to your deck.');if(!result.duplicate)render();}
      catch(err){toast(err.message,true);}
    };
  }
  function bindSettings(){
    if($('key-form'))$('key-form').onsubmit=async e=>{
      e.preventDefault();
      const key=$('api-key').value.trim();
      if(!key){toast('Enter your API key.',true);return;}
      try{keyConfigured=(await request('setKey',{key})).configured;toast('API key saved on this device.');render();}catch(error){toast(error.message,true);}
    };
  }
  function openDialog(card=null){
    editId=card?.id||null;$('dialog-title').textContent=card?'Edit word':'Add a word';
    $('dialog-word').value=card?.word||'';$('dialog-meaning').value=card?.meaning||'';$('dialog-sentence').value=card?.sentence||'';$('dialog-status').textContent='';
    $('edit-dialog').showModal();$('dialog-word').focus();
  }
  $('close-dialog').onclick=$('cancel-dialog').onclick=()=>$('edit-dialog').close();
  $('dialog-translate').onclick=()=>translate($('dialog-word'),$('dialog-meaning'),$('dialog-status'),$('dialog-translate'));
  $('edit-form').onsubmit=async e=>{
    e.preventDefault();
    try{
      const payload={word:$('dialog-word').value,meaning:$('dialog-meaning').value,sentence:$('dialog-sentence').value,source:$('dialog-status').textContent.startsWith('Translated with Google')?'google':'manual'};
      const result=await request(editId?'updateCard':'saveCard',editId?{...payload,id:editId}:payload);
      if(result.duplicate){toast('That word is already saved.',true);return;}
      $('edit-dialog').close();toast(editId?'Word updated.':'Word added to your deck.');render();
    }catch(error){$('dialog-status').textContent=error.message;$('dialog-status').className='field-status error';}
  };
  function speak(word){try{const utterance=new SpeechSynthesisUtterance(word);utterance.lang='en-US';speechSynthesis.cancel();speechSynthesis.speak(utterance);}catch{toast('Pronunciation is unavailable on this device.',true);}}
  function exportCards(){
    const blob=new Blob([JSON.stringify({version:1,cards:state.cards,reviews:state.reviews},null,2)],{type:'application/json'}),u=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=u;a.download='worddeck-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('Backup exported.');
  }
  async function importCards(cards,reviews=[]){
    if(!Array.isArray(cards))throw Error('This is not a valid Worddeck backup.');
    const sanitized=W.sanitize({cards,reviews});
    if(cards.length&&!sanitized.cards.length)throw Error('No valid words found. Each card needs an English word and Kurdish meaning.');
    const result=await request('importCards',sanitized);toast(result.added+' new words imported.');render();
  }
  $('import-file').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      if(file.size>10*1024*1024)throw Error('Backup is too large.');
      const json=JSON.parse(await file.text());await importCards(Array.isArray(json)?json:json.cards,json.reviews||[]);
    }catch(error){toast(error.message||'Could not import file.',true);}
    finally{e.target.value='';}
  };
  $('new-word').onclick=()=>openDialog();
  document.addEventListener('click',async e=>{
    const btn=e.target.closest('[data-view],[data-action]');if(!btn||btn.disabled)return;
    if(btn.dataset.view){go(btn.dataset.view);return;}
    const action=btn.dataset.action,id=btn.dataset.id,c=state.cards.find(c=>c.id===id);
    try{
      switch(action){
        case 'new-word':openDialog();break;
        case 'focus-lookup':$('lookup-word')?.focus();$('lookup-word')?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});break;
        case 'sample-preview':{
          const preview=btn.closest('.card-preview');
          preview.querySelector('strong').textContent='لە کۆتاییدا';preview.querySelector('strong').setAttribute('dir','rtl');
          preview.querySelector('small').textContent='eventually';btn.textContent='See front';btn.dataset.action='sample-front';break;}
        case 'sample-front':render();break;
        case 'samples':{const r=await request('importCards',{cards:sample});toast(r.added+' sample words added.');if(current==='review')resetReview();render();break;}
        case 'start-review':resetReview('due');current='review';go('review');break;
        case 'review-all':resetReview('all');render();break;
        case 'flip':flipped=!flipped;render();view.querySelector('.flash-card')?.focus();break;
        case 'rate':{
          btn.disabled=true;
          const cardId=reviewQueue[reviewIndex];await request('reviewCard',{id:cardId,rating:btn.dataset.rating});
          reviewIndex++;flipped=false;render();break;
        }
        case 'speak':if(c)speak(c.word);break;
        case 'edit':if(c)openDialog(c);break;
        case 'delete':if(c&&confirm('Delete "'+c.word+'" from your deck?')){await request('deleteCard',{id});toast('Word deleted.');render();}break;
        case 'export':exportCards();break;
        case 'import':$('import-file').click();break;
        case 'legacy':await importCards(readLegacy());break;
        case 'clear-key':keyConfigured=(await request('setKey',{key:''})).configured;toast('API key removed.');render();break;
        case 'test-key':{
          const status=$('key-status');btn.disabled=true;status.textContent='Testing…';const result=await request('translate',{word:'hello'});status.textContent=result.source==='google'?'Google Translate is working: '+result.meaning:result.warning||'No Google API key configured.';btn.disabled=false;break;}
      }
    }catch(error){btn.disabled=false;toast(error.message||'Something went wrong.',true);}
  });
  async function init(){
    state=loadLocal();current=titles[location.hash.slice(1)]?location.hash.slice(1):'overview';
    if(isExtension){
      try{await request('getState');keyConfigured=(await request('hasKey')).configured;}
      catch(error){toast(error.message,true);}
    }
    if(current==='review')resetReview();
    render();if(!isExtension)connect();
  }
  init();
})();
