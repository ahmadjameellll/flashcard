importScripts('core.js');
const W=WordDeck;
const ACTIONS=new Set(['getState','saveCard','updateCard','deleteCard','reviewCard','importCards','translate','hasKey']);
let queue=Promise.resolve();
async function handle(message,sender) {
  const {action,payload={}}=message||{};
  const ownPage=sender.url?.startsWith(chrome.runtime.getURL(''));
  if(!ACTIONS.has(action)&&!(ownPage&&action==='setKey')) throw Error('Unsupported request.');
  if(action==='setKey'){
    const key=W.clean(payload.key,200);
    await chrome.storage.local.set({googleApiKey:key});
    return {configured:!!key};
  }
  if(action==='hasKey'||action==='translate'){
    const {googleApiKey=''}=await chrome.storage.local.get('googleApiKey');
    return action==='hasKey'?{configured:!!googleApiKey}:W.lookup(payload.word,googleApiKey);
  }
  const stored=await chrome.storage.local.get(W.KEY);
  const result=W.mutate(stored[W.KEY]||W.blank(),action,payload);
  if(action!=='getState') await chrome.storage.local.set({[W.KEY]:result.state});
  return result;
}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(message?.type!=='worddeck:request'||sender.id!==chrome.runtime.id) return;
  // Serializing writes prevents simultaneous tabs from losing saved words.
  const run=()=>handle(message,sender);
  const task=['translate','hasKey'].includes(message.action)?run():(queue=queue.then(run,run));
  task.then(data=>reply({ok:true,data})).catch(error=>reply({ok:false,error:error?.message||'Request failed.'}));
  return true;
});
