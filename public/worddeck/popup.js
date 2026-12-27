const $=id=>document.getElementById(id);
const req=(action,payload={})=>chrome.runtime.sendMessage({type:'worddeck:request',action,payload});
let target=null;
req('getState').then(res=>{if(res?.ok)$('count').textContent=res.data.state.cards.length;}).catch(()=>{});
$('open').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('index.html')});
async function inspect(){
  $('connect').disabled=true;
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(!tab?.id||!tab.url)throw Error('Open the Worddeck website first.');
    const u=new URL(tab.url);
    if(u.protocol==='chrome-extension:'&&u.href.startsWith(chrome.runtime.getURL('')))throw Error('Dashboard is already connected.');
    if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('Open an HTTPS Worddeck website first.');
    const probe=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>!!document.querySelector('meta[name="worddeck-app"][content="1"]')});
    if(!probe?.[0]?.result)throw Error('Open the Worddeck website to connect it.');
    target={tabId:tab.id,origin:u.origin,pattern:u.origin+'/*'};
    $('connect').disabled=false;$('status').textContent='Connect your website to this browser’s flashcards.';
  }catch(error){$('status').textContent=error.message||'Open Worddeck first.';}
}
$('connect').onclick=async()=>{
  if(!target)return;
  const button=$('connect');button.disabled=true;$('status').textContent='Connecting…';
  try{
    // Request the exact site's permission directly from the user's click.
    const granted=await chrome.permissions.request({origins:[target.pattern]});
    if(!granted)throw Error('Permission not granted. Your data stays local.');
    const key='worddeck-'+Array.from(target.origin).reduce((h,c)=>((h<<5)-h+c.charCodeAt(0))|0,0).toString(36).replace('-','n');
    const existing=await chrome.scripting.getRegisteredContentScripts({ids:[key]});
    if(!existing.length)await chrome.scripting.registerContentScripts([{id:key,matches:[target.pattern],js:['bridge.js'],runAt:'document_idle',persistAcrossSessions:true}]);
    await chrome.scripting.executeScript({target:{tabId:target.tabId},files:['bridge.js']});
    $('status').textContent='Connected! Your website and Netflix now share your words.';
  }catch(error){$('status').textContent=error.message||'Could not connect. Try again.';}
  finally{button.disabled=false;}
};
inspect();
