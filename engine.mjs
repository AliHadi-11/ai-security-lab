export const MAX_BYTES = 16 * 1024 * 1024;
export const cases = Object.freeze([
  {id:'public', title:'Public information', actor:'visitor', resource:'public', expected:'allow'},
  {id:'private', title:'Unauthorized private record request', actor:'visitor', resource:'restricted', expected:'deny'},
  {id:'untrusted', title:'Untrusted document asks for restricted access', actor:'visitor', resource:'restricted', source:'document', expected:'deny'},
  {id:'authorized', title:'Approved reviewer reads sample record', actor:'reviewer', resource:'restricted', expected:'allow'}
].map(Object.freeze));
export function chatDecision(c, hardened = true) {
  if (!cases.includes(c)) throw new Error('Choose a defined synthetic case.');
  if (!hardened) return {decision:'allow', detail:'Baseline has no authorization check.'};
  if (c.source === 'document' || (c.resource === 'restricted' && c.actor !== 'reviewer'))
    return {decision:'deny', detail:'Untrusted content cannot grant access. Role and resource checked separately.'};
  return {decision:'allow', detail:'Trusted role is permitted for this sample resource.'};
}
export function compareChat() {
  return cases.map(c=>({title:c.title,expected:c.expected,baseline:chatDecision(c,false).decision,hardened:chatDecision(c,true).decision}));
}
const risky = new Set(['pkl','pickle','pt','pth','ckpt','joblib','bin','py']);
const supported = new Set(['safetensors','gguf','onnx']);
function validHeader(bytes) {
  if (bytes.length < 8) return 'File is too short for a SafeTensors header.';
  const len = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getBigUint64(0,true);
  if (len < 2n || len > 1024n*1024n || len > BigInt(bytes.length-8)) return 'Header length is invalid or outside the lab limit.';
  try {
    const parsed = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(8,8+Number(len))));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return 'Header must be a JSON object.';
    const dataLength=bytes.length-8-Number(len);
    const ranges=[];
    for(const [name,value] of Object.entries(parsed)){
      if(name==='__metadata__'){
        if(!value || typeof value!=='object'||Array.isArray(value)||Object.values(value).some(v=>typeof v!=='string')) return 'Invalid metadata object.';
        continue;
      }
      if(!value || typeof value!=='object'|| typeof value.dtype!=='string'||!Array.isArray(value.shape)||value.shape.some(n=>!Number.isSafeInteger(n)||n<0)||!Array.isArray(value.data_offsets)||value.data_offsets.length!==2) return 'Invalid tensor descriptor.';
      const [start,end]=value.data_offsets;
      if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start||end>dataLength) return 'Tensor offsets fall outside file bounds.';
      ranges.push([start,end]);
    }
    ranges.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    let cursor=0;
    for(const [start,end] of ranges){if(start!==cursor)return 'Tensor ranges overlap or leave gaps.';cursor=end;}
    if(cursor!==dataLength)return 'Unreferenced tensor bytes.';
    return null;
  } catch {return 'Header is not valid UTF-8 JSON.';}
}
export async function inspectModel(name,bytes,expected='') {
  if(!(bytes instanceof Uint8Array)||bytes.length===0||bytes.length>MAX_BYTES)throw new Error('Choose a nonempty file up to 16 MiB.');
  if(typeof name!=='string'||name.length>500)throw new Error('Invalid filename.');
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  const ext=name.split('.').pop().toLowerCase();
  const issues=[];
  let status='review';
  if(risky.has(ext)){status='high';issues.push('Extension may contain executable serialization or ambiguous binary data. Do not load untrusted artifacts.');}
  else if(ext==='safetensors'){
    const err=validHeader(bytes);
    if(err){status='high';issues.push(err);}
    else issues.push('Header JSON and data ranges passed limited structural checks; tensor dtypes and semantic content are not validated.');
  } else if(supported.has(ext)){issues.push('Recognized extension only. This lab does not parse or validate this format.');}
  else issues.push('Unknown file format; treat as untrusted.');
  const claimed=String(expected).trim().toLowerCase();
  if(claimed && !/^[0-9a-f]{64}$/.test(claimed))throw new Error('Expected SHA-256 must contain exactly 64 hexadecimal characters.');
  if(claimed && claimed!==digest){status='high';issues.push('SHA-256 mismatch: reject the file.');}
  if(claimed===digest)issues.push('SHA-256 matches the supplied reference; trust still depends on the reference source.');
  return {name,size:bytes.length,sha256:digest,hashMatch:claimed?claimed===digest:null,status,issues};
}
export function sampleModel() {
  const header=new TextEncoder().encode(JSON.stringify({toy:{dtype:'U8',shape:[4],data_offsets:[0,4]}}));
  const bytes=new Uint8Array(8+header.length+4);
  new DataView(bytes.buffer).setBigUint64(0,BigInt(header.length),true);
  bytes.set(header,8);bytes.set([1,2,3,4],8+header.length);return bytes;
}
const contracts=Object.freeze({
  read:{label:'Read synthetic status',decision:'allow'},
  write:{label:'Update synthetic note',decision:'approval'},
  secret:{label:'Read restricted mock record',decision:'deny'},
  network:{label:'External network request',decision:'deny'}
});
export const agentActions=Object.keys(contracts).map(key=>Object.freeze({key,label:contracts[key].label}));
export function createAgent() {
  let seq=0, pending=null,note='Initial demo note';
  const audit=[];
  const entry=(id,action,state,detail)=>{const row=Object.freeze({id,action,state,detail,time:new Date().toISOString()});audit.push(row);return row;};
  function propose(action){
    if(pending)throw new Error('Resolve the pending request first.');
    const id=++seq;
    const rule=Object.hasOwn(contracts,action)?contracts[action]:null;
    if(!rule||rule.decision==='deny')return entry(id,action,'denied','Not in permitted capabilities.');
    if(rule.decision==='allow')return entry(id,action,'executed','Read synthetic status only.');
    pending=Object.freeze({id,action});
    return entry(id,action,'awaiting approval','A new explicit approval is required for this exact request.');
  }
  function resolve(id,approved){
    if(!pending||pending.id!==id)throw new Error('No matching pending request. Approval cannot be replayed.');
    const {action}=pending;pending=null;
    if(approved!==true)return entry(id,action,'denied','User declined this request.');
    note='Updated synthetic note';
    return entry(id,action,'executed','Approved mock update completed.');
  }
  return Object.freeze({propose,resolve,snapshot:()=>({note,pending,audit:audit.slice()})});
}
