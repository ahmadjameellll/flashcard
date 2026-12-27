/* Shared data model, offline glossary and Google Cloud Translation adapter. */
(() => {
  'use strict';
  const DICT = Object.freeze({
    "hello":"سڵاو","goodbye":"خواحافیز","thank you":"سوپاس","please":"تکایە","sorry":"ببورە",
    "apology":"داوای لێبوردن","uniform":"جلی یەکگرتوو","pressed":"پەستاندراو","puff":"فووکە","swap":"ئاڵوگۆڕ کردن",
    "involved":"بەشدار / تێوەگلاو","suspended":"هەڵپەسێردراو","brutal":"دڵڕەق / توندوتیژ","incredibly":"بە شێوەیەکی باوەڕپێنەکراو",
    "rough":"ناهموار / سەخت","punk":"کەسێکی بێئەدەب","obsession":"سەرسامیی زۆر","stuff":"شت و کەرەستە",
    "complaining":"گلەیی کردن","suck":"مژین / خراپ بوون","snap":"تەقاندن / تووڕە بوون","stick":"دارەکە / لکاندن",
    "prevent":"ڕێگری کردن","unite":"یەکگرتن","lay":"دانان","tolerate":"تەحەمول کردن","hook":"قولاپ",
    "screw":"پیچ","screw up":"تێکدان","unique":"ناوازە","illusion":"خەیاڵ / هەڵەی بینین",
    "pronounced":"بەرجەستە / تەلەفوزکراو","wonder":"سەرسام بوون / پرسیار لە خۆکردن","spare":"زیادە / بەخشین",
    "humiliate":"سووکایەتی پێکردن","prosecutor":"داواکاری گشتی","crawling":"خشاندن","rather":"بەڵکوو / تا ڕادەیەک",
    "exhausted":"زۆر ماندوو","neighborhood":"گەڕەک","fair enough":"باشە، قبووڵە","attach":"هاوپێچ کردن",
    "loopholes":"بۆشایی یاسایی","perceived":"هەستپێکراو / تێگەیشتوو","judgement":"دادوەری / بڕیار",
    "secular":"جیاکراوە لە ئایین","spread out":"بڵاو بوونەوە","terrifying":"ترسناک","nerf":"لاواز کردن","fuming":"زۆر تووڕە",
    "playful":"خەڵەتێن / حەزی یاری و گاڵتەی هەیە","dig in":"دەست بکە بە خواردن","quiet":"بێدەنگ","quite":"تا ڕادەیەک / زۆر",
    "quit":"وازهێنان","quote":"وتە / گێڕانەوەی وتە","annoying":"بێزارکەر","ingredients":"پێکهاتەکان","core":"ناوەڕۆک / بنەما",
    "nagging":"بەردەوام گلەیی کردن","bugging":"بێزار کردن","discussion":"گفتوگۆی بابەتێک","conversation":"گفتوگۆ",
    "assured":"دڵنیا","power":"هێز","believe":"باوەڕ کردن","understand":"تێگەیشتن","remember":"بیرهێنانەوە",
    "forget":"لەبیرکردن","improve":"باشترکردن","learn":"فێربوون","practice":"ڕاهێنان","language":"زمان",
    "journey":"گەشت","perhaps":"لەوانەیە","actually":"لە ڕاستیدا","exactly":"بە تەواوی","instead":"لە جیاتی",
    "although":"ئەگەرچی","however":"بەڵام","because":"چونکە","enough":"بەس","still":"هێشتا","already":"پێشتر",
    "never":"هەرگیز","always":"هەمیشە","sometimes":"هەندێک جار","usually":"بە زۆری","eventually":"لە کۆتاییدا",
    "afraid":"ترساو","brave":"ئازا","confused":"سەرلێشێواو","curious":"حەز بە زانین","honest":"ڕاستگۆ",
    "worried":"نیگەران","relieved":"دڵنیا / ئاسوودە","surprised":"سەرسام","grateful":"سوپاسگوزار",
    "promise":"بەڵێن","trust":"متمانە","mistake":"هەڵە","choice":"هەڵبژاردن","decision":"بڕیار",
    "challenge":"تەحەدا","opportunity":"دەرفەت","success":"سەرکەوتن","failure":"شکست",
    "before":"پێش","after":"دوای","together":"پێکەوە","alone":"بە تەنها","beautiful":"جوان",
    "important":"گرنگ","different":"جیاواز","difficult":"سەخت","possible":"شیاو / مومکین","impossible":"نامومکین",
    "experience":"ئەزموون","evidence":"بەڵگە","escape":"هەڵاتن","danger":"مەترسی","suddenly":"لەناکاو",
    "strange":"نامۆ","secret":"نهێنی","reason":"هۆکار","truth":"ڕاستی","lie":"درۆ",
    "run":"ڕاکردن","walk":"پیاسە کردن","leave":"ڕۆیشتن / بەجێهێشتن","stay":"مانەوە","wait":"چاوەڕوانی کردن",
    "look":"سەیر کردن","watch":"تەماشا کردن","listen":"گوێگرتن","speak":"قسە کردن","read":"خوێندنەوە",
    "write":"نووسین","help":"یارمەتی","need":"پێویستی","want":"ویستن","mean":"مانا دان","word":"وشە",
    "friend":"هاوڕێ","family":"خێزان","home":"ماڵ","house":"خانوو","school":"قوتابخانە","work":"کار",
    "time":"کات","today":"ئەمڕۆ","tomorrow":"سبەی","yesterday":"دوێنێ","night":"شەو","morning":"بەیانی",
    "food":"خواردن","water":"ئاو","coffee":"قاوە","money":"پارە","movie":"فیلم","story":"چیرۆک",
    "listen up":"گوێ بگرن","come on":"وەرە / هەوڵ بدە","hang on":"کەمێک چاوەڕێ بکە","give up":"وازهێنان",
    "figure out":"تێگەیشتن / دۆزینەوە","find out":"زانین / دۆزینەوە","look out":"ئاگاداربە","take care":"ئاگاداری خۆت بە"
  });
  const KEY = 'worddeck.v1';
  const DAY = 86400000;
  const clean = (v,max=500) => String(v??'').trim().slice(0,max);
  const normalize = v => clean(v,120).toLowerCase().replace(/[’]/g,"'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'').replace(/\s+/g,' ');
  const id = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);
  const blank = () => ({cards:[], reviews:[]});
  function card(input, now=Date.now()) {
    const word=clean(input?.word,120), meaning=clean(input?.meaning,500);
    if(!normalize(word) || !meaning) throw Error('Enter both the English word and its Kurdish meaning.');
    return {
      id: clean(input?.id,100)||id(), word, meaning, sentence:clean(input?.sentence,400),
      source: ['netflix','manual','google','sample','import'].includes(input?.source)?input.source:'manual',
      createdAt: Number.isFinite(input?.createdAt)?input.createdAt:now,
      dueAt: Number.isFinite(input?.dueAt)?input.dueAt:now,
      interval: Math.min(365,Math.max(0,Number(input?.interval)||0)),
      repetitions: Math.min(10000,Math.max(0,Number(input?.repetitions)||0)),
      lastReviewed: Number.isFinite(input?.lastReviewed)?input.lastReviewed:0
    };
  }
  function sanitize(data) {
    const result=blank(), seen=new Set(), ids=new Set();
    for(const input of Array.isArray(data?.cards)?data.cards.slice(0,20000):[]) {
      try {const c=card(input);const key=normalize(c.word);if(key&&!seen.has(key)){seen.add(key);if(ids.has(c.id))c.id=id();ids.add(c.id);result.cards.push(c);}}catch{}
    }
    result.reviews=(Array.isArray(data?.reviews)?data.reviews:[]).filter(x=>Number.isFinite(x)&&x>0).slice(-10000);
    return result;
  }
  function add(state,input) {
    const c=card(input), found=state.cards.find(x=>normalize(x.word)===normalize(c.word));
    if(found) return {state, duplicate:true, card:found};
    if(state.cards.some(x=>x.id===c.id))c.id=id();
    state.cards.unshift(c);
    return {state, duplicate:false, card:c};
  }
  function update(state,input) {
    const existing=state.cards.find(c=>c.id===input.id);
    if(!existing) throw Error('Word not found.');
    const next=card({...existing,word:input.word,meaning:input.meaning,sentence:input.sentence});
    if(state.cards.some(c=>c.id!==next.id&&normalize(c.word)===normalize(next.word))) throw Error('That word is already saved.');
    state.cards=state.cards.map(c=>c.id===next.id?next:c);
    return {state, card:next};
  }
  function review(state, cardId, rating, now=Date.now()) {
    if(!['again','hard','good','easy'].includes(rating)) throw Error('Invalid review rating.');
    const current=state.cards.find(c=>c.id===cardId);
    if(!current) throw Error('Word not found.');
    const interval=rating==='again'?0:rating==='hard'?Math.max(1,Math.round(current.interval*1.2)):rating==='good'?Math.max(1,Math.round(current.interval*2)):Math.max(4,Math.round(current.interval*3));
    const updated={...current,interval:Math.min(365,interval),dueAt:now+(rating==='again'?10*60*1000:Math.min(365,interval)*DAY),repetitions:current.repetitions+1,lastReviewed:now};
    state.cards=state.cards.map(c=>c.id===cardId?updated:c);
    state.reviews.push(now);state.reviews=state.reviews.slice(-10000);
    return {state,card:updated};
  }
  function mutate(state,action,payload={}) {
    state=sanitize(state);
    switch(action){
      case 'getState':return {state};
      case 'saveCard':return add(state,payload);
      case 'updateCard':return update(state,payload);
      case 'deleteCard':state.cards=state.cards.filter(c=>c.id!==payload.id);return {state};
      case 'reviewCard':return review(state,payload.id,payload.rating);
      case 'importCards':{
        const incoming=sanitize({cards:payload.cards,reviews:payload.reviews});
        let added=0;for(const c of incoming.cards.reverse()){const r=add(state,c);if(!r.duplicate)added++;}
        state.reviews=[...new Set([...state.reviews,...incoming.reviews])].sort((a,b)=>a-b).slice(-10000);
        return {state,added};
      }
      default:throw Error('Unknown action.');
    }
  }
  const googleUrl = word => 'https://translate.google.com/?'+new URLSearchParams({sl:'en',tl:'ckb',text:clean(word,120),op:'translate'});
  async function lookup(input,apiKey='') {
    const word=clean(input,120), local=DICT[normalize(word)]||'';
    if(!word) throw Error('Enter an English word first.');
    if(apiKey){
      try{
        const res=await fetch('https://translation.googleapis.com/language/translate/v2?key='+encodeURIComponent(apiKey),{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q:word,source:'en',target:'ckb',format:'text'}),signal:AbortSignal.timeout(8000)
        });
        if(!res.ok) throw Error('Google API returned an error.');
        const json=await res.json(), meaning=clean(json?.data?.translations?.[0]?.translatedText);
        if(meaning) return {meaning,source:'google',url:googleUrl(word)};
        throw Error('No translation returned.');
      }catch{
        return {meaning:local,source:local?'dictionary':'manual',warning:'Google Translate is unavailable. Check your API key and network.',url:googleUrl(word)};
      }
    }
    return {meaning:local,source:local?'dictionary':'manual',url:googleUrl(word)};
  }
  const due = (state,now=Date.now()) => state.cards.filter(c=>c.dueAt<=now).sort((a,b)=>a.dueAt-b.dueAt);
  globalThis.WordDeck=Object.freeze({KEY,DAY,DICT,clean,normalize,blank,card,sanitize,mutate,lookup,googleUrl,due});
})();
