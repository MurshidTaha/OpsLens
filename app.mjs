import {parseLogs,investigate,evidenceQuery,rankRunbooks} from './investigate.mjs';
import {buildBM25,rankDense,fuseRankings} from './retrieval.mjs';
import {createEmbedder} from './embed.mjs';
import {sample,runbooks} from './sample.mjs';
const $=id=>document.getElementById(id);
const status=t=>$('status').textContent=t;
const embed=createEmbedder(status);
let events=[],report,library=runbooks,ranked=[],mode='Lexical',busy=false;
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
function locked(value){busy=value;for(const id of ['semantic','analyze','sample','import','apply','input','library','export'])$(id).disabled=value;}
function renderTimeline(){
 const filter=$('filter').value;
 const visible=events.filter(e=>filter==='all'||e.level===filter||(filter==='error'&&e.level==='fatal'));
 $('timeline').replaceChildren(...visible.slice(0,500).map(e=>{
 const row=el('div',null,'event');const head=el('div',null,'event-head');
 head.append(el('span',e.timestamp),el('span',e.level,'level '+e.level),el('span',e.service),el('span','line '+e.id));
 row.append(head,el('p',e.message));return row;
 }));
 if(visible.length>500)$('timeline').append(el('p','Showing first 500 matching events.'));
}
function showRunbooks(){
 $('runbooks').replaceChildren(el('p',mode+' matching'));
 if(!ranked.length)$('runbooks').append(el('p','No matching runbooks.'));
 for(const hit of ranked.slice(0,3)){
 const book=library.find(b=>b.id===hit.id);const row=el('article',null,'runbook');
 row.append(el('h3',book.title),el('small','Ranking score '+hit.score.toFixed(4)),el('p',book.text));$('runbooks').append(row);
 }
}
function lexical(){
 mode='Lexical';ranked=rankRunbooks(library,report.evidence,buildBM25(library));showRunbooks();
}
function analyze(){
 const raw=$('input').value;
 if(raw.length>1000000){status('Maximum log input is 1 MB.');return;}
 const parsed=parseLogs(raw);
 if(parsed.errors.length){status(parsed.errors.slice(0,4).join(' · '));return;}
 if(!parsed.events.length){status('Enter valid log events.');return;}
 events=parsed.events;report=investigate(events);
 $('events').textContent=report.total;$('errors').textContent=report.errors;$('warnings').textContent=report.warnings;$('first').textContent=report.firstError?.timestamp.slice(11,19)||'—';
 renderTimeline();
 $('services').replaceChildren(...report.services.map(s=>{
 const row=el('div',null,'service');row.append(el('h3',s.service),el('small',s.errors+' errors · '+s.warnings+' warnings · '+s.total+' events'));
 const bar=el('div',null,'bar');const fill=el('i');fill.style.width=(100*s.errors/s.total)+'%';bar.append(fill);row.append(bar);return row;
 }));
 $('groups').replaceChildren(...report.groups.map(g=>{const row=el('div',null,'group');row.append(el('strong',g.signature),el('p',g.events.length+' occurrences · source lines '+g.events.join(', ')));return row;}));
 if(!report.groups.length)$('groups').textContent='No error signatures detected.';
 lexical();status('Analyzed '+events.length+' events.');
}
$('filter').onchange=renderTimeline;
$('analyze').onclick=analyze;
$('sample').onclick=()=>{$('input').value=sample;analyze();};
$('import').onchange=async e=>{const f=e.target.files[0];if(f){if(f.size>1000000)status('Maximum file is 1 MB.');else{$('input').value=await f.text();analyze();}}e.target.value='';};
$('apply').onclick=()=>{
 try{const next=JSON.parse($('library').value);if(!Array.isArray(next)||!next.length||next.length>100||next.some(b=>!b||typeof b.id!=='string'||!b.id||typeof b.title!=='string'||typeof b.text!=='string'||!b.text.trim())||new Set(next.map(b=>b.id)).size!==next.length)throw Error('Use 1–100 unique runbooks with id, title and text.');library=next;lexical();status('Runbook library updated.');}
 catch(e){status(e.message);}
};
$('semantic').onclick=async()=>{
 if(busy||!report?.evidence.length){status('Analyze logs with error evidence first.');return;}
 locked(true);
 try{
 const vectors=await embed([...library.map(b=>b.title+' '+b.text),evidenceQuery(report)]);
 const query=vectors.pop();ranked=fuseRankings([rankRunbooks(library,report.evidence,buildBM25(library)),rankDense(library,vectors,query)]);mode='Hybrid AI';showRunbooks();status('Semantic runbook ranking complete.');
 }catch(e){status('AI failed: '+e.message);}finally{locked(false);}
};
$('export').onclick=()=>{
 if(!report)return;
 const blob=new Blob([JSON.stringify({events,report,mode,runbooks:ranked.map(r=>({...r,book:library.find(b=>b.id===r.id)}))},null,2)],{type:'application/json'});
 const link=el('a');link.href=URL.createObjectURL(blob);link.download='opslens-incident.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
$('input').value=sample;$('library').value=JSON.stringify(library,null,2);analyze();

