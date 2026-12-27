(() => {
  'use strict';
  if(window.__worddeckNetflix)return;
  window.__worddeckNetflix=true;
  const W=WordDeck, CAPTIONS='.player-timedtext, .player-timedtext-text-container, [data-uia="player-timedtext"]';
  let host, shadow, generation=0;
  const request=(action,payload={})=>chrome.runtime.sendMessage({type:'worddeck:request',action,payload}).then(res=>{if(!res?.ok)throw Error(res?.error||'Extension unavailable.');return res.data;});
  const css=`
    :host{all:initial;display:block;position:fixed;z-index:2147483647;max-width:calc(100vw - 24px);font-family:system-ui,sans-serif;color:#13271a}
    *{box-sizing:border-box} .card{width:320px;max-width:100%;background:#f7f9f4;box-shadow:0 15px 45px #0007;border:1px solid #d1e1ce;border-radius:16px;padding:15px;color:#173326;font:14px system-ui,sans-serif}
    header{display:flex;align-items:center;gap:8px;padding-bottom:9px;border-bottom:1px solid #e0e7dc} .mark{display:grid;place-items:center;width:28px;height:28px;border-radius:9px;background:#173e2e;color:#e1f1ad;font-weight:900;font-size:16px}
    .brand{font-weight:750;font-size:12px}.close{margin-left:auto;color:#627166;border:0;background:none;padding:4px 8px;font-size:20px;cursor:pointer}
    h2{font-size:23px;letter-spacing:-.5px;margin:12px 0 8px;overflow-wrap:anywhere}
    small{display:block;color:#607564;font-size:11px;margin:6px 0}.meaning{display:block;width:100%;min-height:58px;padding:10px;border:1px solid #d5ded2;border-radius:10px;background:white;color:#163d28;font:600 19px/1.6 system-ui,sans-serif;resize:vertical}
    .meaning::placeholder{font-size:13px;color:#7c897c;font-weight:400}.actions{display:flex;gap:7px;align-items:center;margin-top:10px}
    .save,.secondary{border:1px solid #d2e0d0;padding:9px 12px;border-radius:9px;cursor:pointer;font:700 12px system-ui,sans-serif;text-decoration:none;text-align:center}
    .save{flex:1;background:#173e2e;color:white;border-color:#173e2e}.save:disabled{opacity:.48;cursor:default}.secondary{color:#173e2e;background:white}.message{margin:8px 0 0;color:#607564;font-size:11px;min-height:13px;line-height:1.5}
    .message.error{color:#a33737}.speaker{border:none;background:#e5ece1;color:#173e2e;border-radius:8px;cursor:pointer;margin-left:7px;padding:5px;font-size:15px}
    button:focus-visible,a:focus-visible,textarea:focus-visible{outline:2px solid #779d56;outline-offset:2px}
  `;
  function el(tag,attrs={},text=''){
    const node=document.createElement(tag);
    for(const [name,value] of Object.entries(attrs))node.setAttribute(name,value);
    if(text)node.textContent=text;return node;
  }
  function remove(){generation++;host?.remove();host=shadow=null;}
  function place(x,y){
    if(!host)return;
    const rect=host.getBoundingClientRect();
    host.style.left=Math.max(12,Math.min(x-rect.width/2,innerWidth-rect.width-12))+'px';
    const above=y-rect.height-16;
    host.style.top=Math.max(12,Math.min(above>12?above:y+16,innerHeight-rect.height-12))+'px';
  }
  function say(word){try{const u=new SpeechSynthesisUtterance(word);u.lang='en-US';speechSynthesis.cancel();speechSynthesis.speak(u);}catch{}}
  async function show(word,x,y){
    remove(); const token=generation;
    host=el('div');host.dataset.worddeckPopup='true';host.style.left='12px';host.style.top='12px';
    shadow=host.attachShadow({mode:'open'});
    const sheet=new CSSStyleSheet();sheet.replaceSync(css);shadow.adoptedStyleSheets=[sheet];
    const panel=el('section',{class:'card',role:'dialog','aria-label':'Translate subtitle'});
    const head=el('header');head.append(el('span',{class:'mark'},'W.'),el('span',{class:'brand'},'Worddeck · English → Sorani'));
    const close=el('button',{class:'close',type:'button','aria-label':'Close'},'×');close.onclick=remove;head.append(close);
    const title=el('h2',{},word),pronounce=el('button',{class:'speaker',type:'button','aria-label':'Pronounce word'},'🔊');pronounce.onclick=()=>say(word);title.append(pronounce);
    const label=el('small',{},'Kurdish meaning · مانای کوردی');
    const input=el('textarea',{class:'meaning',dir:'rtl',lang:'ckb',rows:'2',placeholder:'وەرگێڕان یان مانا بنووسە','aria-label':'Kurdish meaning'});
    const actions=el('div',{class:'actions'});
    const save=el('button',{class:'save',type:'button'},'+ Add to my words');save.disabled=true;
    const google=el('a',{class:'secondary',href:W.googleUrl(word),target:'_blank',rel:'noopener noreferrer'},'Google ↗');
    const message=el('p',{class:'message',role:'status'},'Translating…');
    panel.append(head,title,label,input,actions,message);actions.append(save,google);shadow.append(panel);
    host.addEventListener('click',e=>e.stopPropagation());host.addEventListener('pointerdown',e=>e.stopPropagation());
    document.documentElement.append(host);place(x,y);
    input.oninput=()=>{save.disabled=!input.value.trim();save.textContent='+ Add to my words';};
    save.onclick=async()=>{
      if(!input.value.trim())return;
      save.disabled=true;message.textContent='Saving…';message.className='message';
      try{
        const result=await request('saveCard',{word,meaning:input.value,source:'netflix'});
        if(token!==generation)return;
        save.textContent=result.duplicate?'✓ Already saved':'✓ Saved';message.textContent=result.duplicate?'This word is already in your deck.':'Added to your flashcards.';
      }catch{if(token===generation){save.disabled=false;message.textContent='Could not save. Try again.';message.className='message error';}}
    };
    let edited=false;input.addEventListener('input',()=>edited=true);
    try{
      const result=await request('translate',{word});if(token!==generation)return;
      if(result.meaning&&!edited)input.value=result.meaning;
      save.disabled=!input.value.trim();
      message.textContent=result.warning|| (result.source==='google'?'Google Translate':result.source==='dictionary'?'Offline Sorani glossary':'No offline meaning. Use Google ↗ or type the meaning.');
      message.className=result.warning?'message error':'message';
    }catch{
      if(token!==generation)return;
      message.textContent='Translation unavailable. Use Google or type the meaning.';message.className='message error';
    }
    place(x,y);
  }
  function textWordAt(node,offset){
    if(node?.nodeType!==Node.TEXT_NODE)return '';
    const text=node.textContent||'';
    const ranges=[...text.matchAll(/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g)];
    const match=ranges.find(m=>offset>=m.index&&offset<m.index+m[0].length)||ranges.find(m=>offset===m.index+m[0].length);
    return match?.[0]||'';
  }
  function wordAtPoint(x,y,caption){
    let node,offset;
    if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);node=p?.offsetNode;offset=p?.offset;}
    else if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(x,y);node=r?.startContainer;offset=r?.startOffset;}
    if(node?.parentElement?.closest(CAPTIONS)){
      const word=textWordAt(node,offset);
      if(word)return word;
    }
    // Netflix's overlay styling can interfere with caret APIs. Hit-test only word ranges.
    const walker=document.createTreeWalker(caption,NodeFilter.SHOW_TEXT);
    while((node=walker.nextNode())){
      const matches=[...(node.textContent||'').matchAll(/[A-Za-z]+(?:['’\-][A-Za-z]+)*/g)];
      for(const m of matches){
        const range=document.createRange();range.setStart(node,m.index);range.setEnd(node,m.index+m[0].length);
        for(const rect of range.getClientRects())if(x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom)return m[0];
      }
    }
    return '';
  }
  document.addEventListener('click',event=>{
    if(event.composedPath().includes(host))return;
    const target=event.target instanceof Element?event.target:null;
    const caption=target?.closest(CAPTIONS);
    if(!caption){if(host)remove();return;}
    const selection=getSelection();
    const selected=selection?.anchorNode?.parentElement?.closest(CAPTIONS)&&selection?.focusNode?.parentElement?.closest(CAPTIONS)?selection.toString().trim():'';
    const word=/^[A-Za-z]+(?:['’\-][A-Za-z]+)*(?:\s+[A-Za-z]+(?:['’\-][A-Za-z]+)*){0,4}$/.test(selected)?selected:wordAtPoint(event.clientX,event.clientY,caption);
    if(!word)return;
    event.preventDefault();event.stopImmediatePropagation();selection?.removeAllRanges();
    show(word,event.clientX,event.clientY);
  },true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&host)remove();},true);
  window.addEventListener('resize',()=>{if(host)remove();});
})();
