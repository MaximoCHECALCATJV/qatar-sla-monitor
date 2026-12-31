'use strict';
const $=id=>document.getElementById(id);
const names=['Breached','Due within 3h','Awaiting FR response','FR response overdue','Approval / missing target','Missing target finish'];
const colors=['#a6423e','#93600d','#36558a','#81517a','#54677b','#764b39'];
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let rows=[],asof='',page=0,etag='';
const size=25,months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
function deadline(row){
 const m=/^(\d{2}) ([A-Za-z]{3}) (\d{4}) (\d{2}):(\d{2})$/.exec(row.fields['Effective deadline']||'');
 return m?Date.UTC(+m[3],months.indexOf(m[2]),+m[1],+m[4]-3,+m[5]):NaN;
}
function options(id,values,label){const el=$(id),old=el.value;el.replaceChildren(new Option(label,''),...values.map(([v,n])=>new Option(n,v)));if([...el.options].some(o=>o.value===old))el.value=old}
function bars(id,pairs,color){
 const max=Math.max(1,...pairs.map(x=>x[1]));
 $(id).innerHTML=pairs.map(([name,n])=>'<div class="barrow"><span>'+escapeHtml(name)+'</span><i><em style="--accent:'+color+';width:'+100*n/max+'%"></em></i><b>'+n+'</b></div>').join('')||'<p>No breached records</p>';
}
function summary(){
 const count=i=>rows.filter(r=>r.groups.includes(i)).length;
 const breached=rows.filter(r=>r.groups.includes(0)||r.groups.includes(3));
 const metrics=[['Breached',count(0),'0',colors[0]],['Due within 3 hours',count(1),'1',colors[1]],['FR response overdue',count(3),'3',colors[3]],['Approval / target issues',count(4),'4',colors[4]],['Missing target finish',count(5),'5',colors[5]]];
 $('metrics').innerHTML=metrics.map(([label,n,g,c])=>'<button data-group="'+g+'" style="--accent:'+c+'"><span>'+label+'</span><b>'+n+'</b></button>').join('');
 const byType=new Map();
 for(const r of breached){const t=r.fields.Type||'Unspecified';byType.set(t,(byType.get(t)||0)+1)}
 bars('types',[...byType].sort((a,b)=>b[1]-a[1]),'#516f90');
 const bins=[0,0,0,0,0];
 for(const row of rows){const h=(deadline(row)-Date.parse(asof))/3600000;bins[!Number.isFinite(h)?4:h < -24?0:h<0?1:h<=3?2:3]++}
 bars('exposure',['Overdue >24h','Overdue ≤24h','Due in 0–3h','Beyond 3h','No deadline'].map((s,i)=>[s,bins[i]]),'#49799b');
 const late=rows.filter(r=>r.fields.Type==='FR'&&/actual start after response deadline/i.test(r.fields['Breach reason']||'')).length;
 $('response').innerHTML=[['Awaiting actual start',count(2)],['Overdue with no start',count(3)],['Recorded late start',late]].map(([k,n])=>'<div class="summary"><span>'+k+'</span><b>'+n+'</b></div>').join('');
 options('group',names.map((n,i)=>[String(i),n]),'All report categories');
 options('type',[...new Set(rows.map(r=>r.fields.Type).filter(Boolean))].sort().map(n=>[n,n]),'All work types');
}
function effectiveStart(fields){
 const value = (['FR','IN'].includes(fields.Type) && fields['SR reported']) || fields['Target start'] || '';
 // Maximo exports target start as a Doha-local month-name timestamp.
 const m=/^([A-Za-z]{3}) (\d{1,2}), (\d{4}), (\d{1,2}):(\d{2})(?::\d{2})? (AM|PM)$/i.exec(value);
 if(!m)return value;
 const hour=Number(m[4])%12+(m[6].toUpperCase()==='PM'?12:0);
 return m[2].padStart(2,'0')+' '+m[1]+' '+m[3]+' '+String(hour).padStart(2,'0')+':'+m[5];
}
function registerValues(r){
 const f=r.fields;
 return [r.id,r.groups.map(i=>names[i]).join(' · '),[f.Type,f.SLA].filter(Boolean).join(' / '),
  f.Status,effectiveStart(f),f['Effective deadline'],f['Asset type'],f['Crew lead'],f.Scheduler,r.lat,r.lon,f.Description
 ].map(v=>String(v??'').trim()||'—');
}
const columnInputs=Array.from(document.querySelectorAll('.register thead tr:first-child th'),header=>{
 const cell=document.createElement('td'),input=document.createElement('input');
 input.type='search';input.placeholder='Filter…';input.setAttribute('aria-label','Filter '+header.textContent);
 input.oninput=()=>{page=0;register()};
 cell.append(input);$('columnFilters').append(cell);return input;
});
function register(){
 const q=$('search').value.trim().toLowerCase(),g=$('group').value,t=$('type').value;
 const terms=columnInputs.map(input=>input.value.toLowerCase().split('|').map(v=>v.trim()).filter(Boolean));
 const filtered=[];
 for(const r of rows){
  if((g!==''&&!r.groups.includes(+g))||(t&&r.fields.Type!==t))continue;
  const values=registerValues(r), lower=values.map(v=>v.toLowerCase());
  if(q&&!lower.some(v=>v.includes(q)))continue;
  if(terms.some((alternatives,i)=>alternatives.length&&!alternatives.some(v=>lower[i].includes(v))))continue;
  filtered.push({r,values});
 }
 const pages=Math.max(1,Math.ceil(filtered.length/size));page=Math.max(0,Math.min(pages-1,page));
 $('count').textContent=(g||t||q||terms.some(a=>a.length))?filtered.length+' matching work orders':'';
 $('body').innerHTML=filtered.slice(page*size,(page+1)*size).map(({r,values})=>'<tr><td><button data-id="'+escapeHtml(r.id)+'">'+escapeHtml(r.id)+'</button></td><td>'+r.groups.map(i=>'<span class="chip" style="--accent:'+colors[i]+'">'+escapeHtml(names[i])+'</span>').join('')+'</td>'+values.slice(2).map(v=>'<td>'+escapeHtml(v||'—')+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="12">No matching workorders.</td></tr>';
 $('page').textContent='Page '+(page+1)+' of '+pages;$('prev').disabled=page===0;$('next').disabled=page===pages-1;
}
function selectMap(show){
 $('console').hidden=show;$('mapPanel').hidden=!show;$('mapTab').setAttribute('aria-pressed',String(show));$('overview').setAttribute('aria-pressed',String(!show));
 if(show&&!$('mapPanel').firstChild){const f=document.createElement('iframe');f.title='Qatar workorder locations';f.src='map.html?v=target-finish';$('mapPanel').append(f)}
}
$('mapTab').onclick=()=>selectMap(true);$('overview').onclick=()=>selectMap(false);
$('metrics').onclick=e=>{const b=e.target.closest('button');if(b){$('group').value=b.dataset.group;page=0;register()}};
for(const id of ['search','group','type'])$(id).oninput=()=>{page=0;register()};
$('clear').onclick=()=>{for(const id of ['search','group','type'])$(id).value='';for(const input of columnInputs)input.value='';page=0;register()};
$('next').onclick=()=>{page++;register()};$('prev').onclick=()=>{page--;register()};
$('body').onclick=e=>{const id=e.target.closest('button')?.dataset.id,r=rows.find(r=>r.id===id);if(!r)return;
 $('record').textContent='WO '+r.id;$('description').textContent=r.fields.Description;
 const details=Object.entries(r.fields).filter(([k,v])=>v&&!['Work order','Description','Latitude','Longitude'].includes(k));
 details.push(['Location',Number.isFinite(r.lat)&&Number.isFinite(r.lon)?r.lat+', '+r.lon:'Location unavailable']);
 $('fields').innerHTML=details.map(([k,v])=>'<dt>'+escapeHtml(k)+'</dt><dd>'+escapeHtml(v)+'</dd>').join('');$('detail').showModal()};
$('detail').querySelector('button').onclick=()=>$('detail').close();
function stamp(){const dt=new Date(asof);$('asof').textContent=(Date.now()-dt>45*60000?'Last available report · ':'Report updated · ')+dt.toLocaleString('en-GB',{timeZone:'Asia/Qatar',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})+' Doha'}
async function refresh(){try{const res=await fetch(SLA_FEED+'/api/latest',{cache:'no-store',headers:etag?{'If-None-Match':etag}:{}});
 if(res.status===304){stamp();return}if(!res.ok)throw Error();
 const d=await res.json();rows=reportRows(d.rows);asof=d.asof;etag=res.headers.get('etag');summary();register();stamp();
 }catch{$('asof').textContent=asof?'Refresh unavailable · showing report from '+asof:'Report unavailable'}}
refresh();setInterval(refresh,60000);
