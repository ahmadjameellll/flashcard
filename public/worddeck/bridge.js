(() => {
  if(window.__worddeckBridge || !document.querySelector('meta[name="worddeck-app"][content="1"]')) return;
  window.__worddeckBridge = true;
  const allowed=new Set(['getState','saveCard','updateCard','deleteCard','reviewCard','importCards','translate','hasKey']);
  const send=data=>window.postMessage({channel:'worddeck:extension',...data},location.origin);
  window.addEventListener('message',event=>{
    const msg=event.data;
    if(event.source!==window||event.origin!==location.origin||msg?.channel!=='worddeck:website'||typeof msg.id!=='string')return;
    if(msg.action==='ping'){send({id:msg.id,ok:true,data:{connected:true}});return;}
    if(!allowed.has(msg.action))return;
    chrome.runtime.sendMessage({type:'worddeck:request',action:msg.action,payload:msg.payload||{}}).then(res=>send({id:msg.id,...res})).catch(()=>send({id:msg.id,ok:false,error:'Extension disconnected. Reload the page.'}));
  });
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local'&&changes['worddeck.v1'])send({event:'change'});
  });
  send({event:'ready'});
})();
