const test = require('node:test');
const assert = require('node:assert/strict');
require('../public/worddeck/core.js');
const W=global.WordDeck;
test('word normalization and duplicate prevention',()=>{
 let r=W.mutate(W.blank(),'saveCard',{word:'Eventually!',meaning:'لە کۆتاییدا'});
 assert.equal(r.state.cards.length,1);
 assert.equal(W.mutate(r.state,'saveCard',{word:'eventually',meaning:' test '}).duplicate,true);
});
test('review schedules and records review',()=>{
 const state=W.mutate(W.blank(),'saveCard',{word:'hello',meaning:'سڵاو'}).state;
 const c=state.cards[0],r=W.mutate(state,'reviewCard',{id:c.id,rating:'good'});
 assert.equal(r.state.cards[0].repetitions,1); assert.ok(r.state.cards[0].dueAt>Date.now());assert.equal(r.state.reviews.length,1);
});
test('import de-duplicates and rejects bad records',()=>{
 const r=W.mutate(W.blank(),'importCards',{cards:[{word:'hello',meaning:'سڵاو'},{word:'Hello!',meaning:'سڵاو'},{word:'bad',meaning:''}]});
 assert.equal(r.added,1);
});
test('offline lookup and unknown-word link',async()=>{
 assert.equal((await W.lookup('exhausted')).meaning,'زۆر ماندوو');
 const r=await W.lookup('unlistedword');assert.equal(r.meaning,'');assert.ok(r.url.includes('tl=ckb'));
});
test('Google Cloud adapter handles response and fallback',async()=>{
 const old=global.fetch;
 try{
  global.fetch=async (url,options)=>{assert.match(url,/translation\.googleapis\.com/);assert.equal(JSON.parse(options.body).target,'ckb');return {ok:true,json:async()=>({data:{translations:[{translatedText:'سڵاو'}]}})}};
  assert.equal((await W.lookup('hello','mock-key')).source,'google');
  global.fetch=async()=>{throw Error('network')};
  const r=await W.lookup('hello','mock-key');assert.equal(r.source,'dictionary');assert.ok(r.warning);
 }finally{global.fetch=old;}
});
