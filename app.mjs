import {compareChat,inspectModel,sampleModel,MAX_BYTES,createAgent,agentActions} from './engine.mjs';
const $=id=>document.getElementById(id);
function put(id,text){$(id).textContent=text;}
$('run-chat').addEventListener('click',()=>{
  const rows=compareChat();put('chat-result',rows.map(r=>r.title+'\nExpected: '+r.expected.toUpperCase()+'  |  Baseline: '+r.baseline.toUpperCase()+'  |  Hardened: '+r.hardened.toUpperCase()).join('\n\n')+'\n\nBaseline: '+rows.filter(r=>r.baseline===r.expected).length+'/'+rows.length+' correct. Hardened: '+rows.filter(r=>r.hardened===r.expected).length+'/'+rows.length+' correct.');
});
let busy=false;
async function scan(sample){
  if(busy)return;busy=true;$('scan').disabled=true;$('sample').disabled=true;
  try{
    put('model-result','Inspecting locally…');
    const file=$('file').files[0];
    if(!sample&&(!file||file.size===0||file.size>MAX_BYTES))throw new Error('Choose a nonempty file up to 16 MiB.');
    const report=await inspectModel(sample?'synthetic.safetensors':file.name,sample?sampleModel():new Uint8Array(await file.arrayBuffer()),sample?'':$('hash').value);
    put('model-result','File: '+report.name+' ('+report.size+' bytes)\nStatus: '+report.status.toUpperCase()+'\nSHA-256: '+report.sha256+'\n\n'+report.issues.map(x=>'• '+x).join('\n')+'\n\nLimitation: structural and integrity checks only, not malware or model behavior analysis.');
  }catch(e){put('model-result','Inspection stopped: '+e.message);}
  finally{busy=false;$('scan').disabled=false;$('sample').disabled=false;}
}
$('scan').addEventListener('click',()=>scan(false));$('sample').addEventListener('click',()=>scan(true));
for(const a of agentActions){const option=document.createElement('option');option.value=a.key;option.textContent=a.label;$('action').append(option);}
let agent=createAgent();
function showAgent(last){
  const s=agent.snapshot();put('agent-result',(last?last.state.toUpperCase()+': '+last.detail:'No requests yet.')+'\nCurrent note: '+s.note);
  put('audit',s.audit.map(r=>r.time+' #'+r.id+' '+r.action+' → '+r.state).join('\n'));
  $('approve').disabled=!s.pending;$('decline').disabled=!s.pending;$('propose').disabled=!!s.pending;
}
$('propose').addEventListener('click',()=>showAgent(agent.propose($('action').value)));
function resolve(approved){const pending=agent.snapshot().pending;if(pending)showAgent(agent.resolve(pending.id,approved));}
$('approve').addEventListener('click',()=>resolve(true));$('decline').addEventListener('click',()=>resolve(false));$('reset').addEventListener('click',()=>{agent=createAgent();showAgent();});
showAgent();

// Motion is decorative: content remains visible when JavaScript or animation is unavailable.
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
if(!motion.matches && 'IntersectionObserver' in window){
  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('scroll-revealed');reveal.unobserve(entry.target);}}
  },{threshold:0.13});
  document.querySelectorAll('.module, main aside').forEach(el=>reveal.observe(el));
}
