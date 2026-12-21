const ENDPOINT = 'https://script.google.com/macros/s/AKfycbwrtmgflS9DviKvO5_Ne3TdyJXf_M7LIcPmgfiVTto_jLfvF2DIWki2vKuGP4KOr7f3/exec';
const choices = ['Morning','Afternoon','Full Day'];
function rowKey(key) {
 const m=/^([A-Z]{2,8}-[A-Z0-9]{1,14})_([A-Za-z]+)_(\d{1,2})_(20\d{2})$/.exec(key||'');
 if(!m)return null;
 const month='January February March April May June July August September October November December'.split(' ').findIndex(x=>x.toLowerCase()===m[2].toLowerCase()||x.slice(0,3).toLowerCase()===m[2].toLowerCase())+1;
 if(!month)return null;
 const date=m[4]+'-'+String(month).padStart(2,'0')+'-'+m[3].padStart(2,'0');
 return {id:m[1],date};
}
function labelFor(entry,codes){
 if(!entry||!choices.includes(entry.label))return '';
 if(entry.manual)return entry.label;
 const parts=String(codes||'').split('/').map(x=>x.trim());
 const half=parts.some(x=>/^H-(?:AL|SL|SP|UP)$/.test(x));
 const full=parts.some(x=>/^(?:AL|SL|SP|UP)$/.test(x));
 return entry.label==='Full Day'?(full&&!half?entry.label:''):(half&&!full?entry.label:'');
}
function validate(entry) {
 return entry===null || (typeof entry==='object'&&entry&&typeof entry.manual==='boolean'&&
   ['',...choices].includes(entry.label)&&typeof entry.revision==='string'&&/^([0-9a-f-]{36})?$/.test(entry.revision));
}
const cache=new Map(), loading=new Set(), saving=new Set();
const MAX=3,TTL=60000;
const scan=document.getElementById('scanView'), tbody=document.getElementById('attendanceTable'), dateEl=document.getElementById('dateSelect');
const daily=document.getElementById('dailyView');
const keyOf=node=>node.dataset.dailyPeriod||node.dataset.hrScanPeriod;
const identityKey=node=>{const x=rowKey(keyOf(node));return x?x.id+'|'+x.date:'';};
function rows(){
 const targets=[];
 if(scan&&tbody&&!scan.classList.contains('hidden')){
  for(const r of tbody.querySelectorAll('[data-hr-scan-period]'))if(rowKey(keyOf(r))?.date===dateEl?.value)targets.push(r);
 }
 if(daily&&!daily.classList.contains('hidden')){
  for(const r of daily.querySelectorAll('[data-daily-period]'))targets.push(r);
 }
 return targets;
}
function update(key){for(const r of rows())if(identityKey(r)===key)render(r);}
function render(row){
 const key=identityKey(row),entry=cache.get(key)?.entry, editable=!!row.dataset.dailyPeriod;
 const el=editable?row:row.querySelector('.hr-scan-period');
 if(!el)return;
 if(!entry){el.hidden=true;el.replaceChildren();return;}
 if(el.contains(document.activeElement)&&!saving.has(key))return;
 el.replaceChildren();
 const label=labelFor(entry,row.dataset.leaveType);
 if(!editable){
   el.textContent=label;
   el.hidden=!label;
   el.title=entry.manual?'Period edited in Daily Attendance':'Period shown in Daily Attendance';
   return;
 }
 const select=document.createElement('select');
 select.setAttribute('aria-label','Edit leave period');
 select.title='Leave period only. Notes, codes and balances stay unchanged.';
 select.style.cssText='max-width:140px;padding:1px 2px;border:1px solid #cbd5e1;border-radius:3px;background:white;font-size:11px;';
 for(const [value,text] of [['',entry.manual?'Use bot label':(label?'Period: '+label:'Set leave period')],...choices.map(x=>[x,x])]){
   const o=document.createElement('option');o.value=value;o.textContent=text;select.append(o);
 }
 select.value=entry.manual?entry.label:'';
 select.disabled=saving.has(key);
 select.addEventListener('change',e=>{e.stopPropagation();save(key,entry,select.value);});
 el.onclick=e=>e.stopPropagation();
 el.append(select);el.hidden=false;
}
async function request(query,body){
 const params=new URLSearchParams(query);
 const r=await fetch(ENDPOINT+(body?'':'?'+params.toString()),{credentials:'omit',cache:'no-store',
  signal:AbortSignal.timeout(14000),...(body?{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body)}:{})});
 if(!r.ok)throw Error('Leave period service unavailable');
 const x=await r.json();
 if(!x.ok||!validate(x.entry))throw Error(typeof x.error==='string'?x.error:'Leave period service unavailable');
 return x.entry;
}
async function load(key){
 if(loading.has(key)||saving.has(key))return;
 const [id,date]=key.split('|');if(!id||!date)return;const ids={id,date};
 loading.add(key);
 try{const entry=await request(ids);if(!saving.has(key))cache.set(key,{entry,at:Date.now()});}
 catch{if(!cache.has(key))cache.set(key,{entry:null,at:Date.now()});else cache.get(key).at=Date.now();}
 finally{loading.delete(key);update(key);pump();}
}
function pump(){
 const active=rows();
 if(cache.size>400){const visible=new Set(active.map(identityKey));for(const k of cache.keys())if(!visible.has(k))cache.delete(k);}
 for(const row of active){
  if(loading.size>=MAX)break;
  const k=identityKey(row), old=cache.get(k); if(!k)continue;
  if(!loading.has(k)&&!saving.has(k)&&(!old||Date.now()-old.at>TTL))load(k);
 }
}
async function save(key,entry,label){
 if(saving.has(key)||loading.has(key)){update(key);return;}
 if(!['',...choices].includes(label))return;
 const [id,date]=key.split('|');if(!id||!date)return;const ids={id,date};
 saving.add(key);update(key);
 try{
   const value=await request({}, {...ids,label,revision:entry.revision});
   if(!value)throw Error('Label not saved');
   cache.set(key,{entry:value,at:Date.now()});
 }catch(e){
   const previous=cache.get(key);
   if(previous)previous.at=0;
   if(typeof window.showAppToast==='function')window.showAppToast('Could not confirm the label change. Refresh before retrying.','error');
 }finally{saving.delete(key);update(key);pump();}
}
function refresh(){
 for(const row of rows())render(row);
 pump();
}
function invalidate(){for(const r of rows()){const x=cache.get(identityKey(r));if(x)x.at=0;}refresh();}
if(scan&&tbody&&dateEl){
 new MutationObserver(refresh).observe(tbody,{childList:true});
 new MutationObserver(refresh).observe(scan,{attributes:true,attributeFilter:['class']});
 dateEl.addEventListener('change',refresh);
 scan.querySelector('.header-controls button[onclick="refreshAllTabs(this)"]')?.addEventListener('click',invalidate);
}
if(daily){
 new MutationObserver(refresh).observe(daily,{attributes:true,attributeFilter:['class']});
 for(const id of ['dailyTableBody','dailyMobileCards']){
   const el=document.getElementById(id);
   if(el)new MutationObserver(refresh).observe(el,{childList:true});
 }
 daily.querySelector('button[title="Refresh Daily Attendance"]')?.addEventListener('click',invalidate);
}
setInterval(()=>{if(!document.hidden)pump();},15000);
refresh();
