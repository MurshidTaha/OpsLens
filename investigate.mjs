export function parseLogs(raw) {
  const events=[],errors=[];
  for(const [i,line] of raw.split(/\r?\n/).entries()){
    if(!line.trim())continue;
    try{
      const value=JSON.parse(line);
      if(!value||typeof value.message!=='string'||typeof value.service!=='string'||typeof value.timestamp!=='string'||!Number.isFinite(Date.parse(value.timestamp)))throw Error('timestamp, service and message required');
      const level=String(value.level||'info').toLowerCase();
      if(!['debug','info','warn','error','fatal'].includes(level))throw Error('unknown level');
      events.push({id:i+1,timestamp:new Date(value.timestamp).toISOString(),service:value.service,level,message:value.message});
    }catch(e){errors.push('Line '+(i+1)+': '+e.message);}
  }
  return {events:events.sort((a,b)=>a.timestamp.localeCompare(b.timestamp)||a.id-b.id),errors};
}
export function investigate(events) {
  const errors=events.filter(e=>e.level==='error'||e.level==='fatal');
  const warnings=events.filter(e=>e.level==='warn');
  const byService=new Map();
  for(const e of events){
    if(!byService.has(e.service))byService.set(e.service,{service:e.service,total:0,errors:0,warnings:0});
    const s=byService.get(e.service);s.total++;if(['error','fatal'].includes(e.level))s.errors++;if(e.level==='warn')s.warnings++;
  }
  const groups=new Map();
  for(const e of errors){
    const signature=e.service+': '+e.message.toLowerCase().replace(/\b[0-9]+\b/g,'#');
    if(!groups.has(signature))groups.set(signature,{signature,events:[]});
    groups.get(signature).events.push(e.id);
  }
  return {total:events.length,errors:errors.length,warnings:warnings.length,firstError:errors[0]||null,services:[...byService.values()].sort((a,b)=>b.errors-a.errors),groups:[...groups.values()].sort((a,b)=>b.events.length-a.events.length),evidence:errors.slice(0,20)};
}
export const evidenceQuery = report => report.evidence.map(e=>e.service+' '+e.message).join('\n').slice(0,4000);
export function rankRunbooks(library, evidence, rank) {
  const totals=new Map();
  for(const event of evidence){
    const results=rank(event.service+' '+event.message);
    const top=results[0]?.score||1; results.forEach(({id,score})=>totals.set(id,(totals.get(id)||0)+score/top));
  }
  return [...totals].map(([id,score])=>({id,score})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
}

