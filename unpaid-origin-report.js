const unpaidEndpoint="https://script.google.com/macros/s/AKfycbwrtmgflS9DviKvO5_Ne3TdyJXf_M7LIcPmgfiVTto_jLfvF2DIWki2vKuGP4KOr7f3/exec";
const names = {AL:'Annual leave requested',SL:'Sick leave requested',SP:'Special leave requested',UP:'Unpaid leave requested'};
function matchesReport(data,month) {
 return data?.ok===true&&data.month===month&&Object.keys(data).sort().join(',')==='month,ok,totals'&&
  data.totals&&Object.keys(data.totals).sort().join(',')==='AL,SL,SP,UP'&&
  Object.values(data.totals).every(x=>x===null||(Number.isFinite(x)&&x>=0&&Number.isInteger(x*2)));
}
const panel=document.getElementById('unpaidOriginReport'),period=document.getElementById('unpaidOriginMonth'),
  status=document.getElementById('unpaidOriginStatus'),results=document.getElementById('unpaidOriginResults');
let inFlight=null;
async function loadUnpaid(){
 if(!panel.open||!period.value||period.value<period.min||period.value>period.max)return;
 inFlight?.abort();
 const token=new AbortController();inFlight=token;
 const month=period.value;
 status.textContent='Loading unpaid leave totals…';results.replaceChildren();
 const timeout=setTimeout(()=>token.abort(),15000);
 try{
  const params=new URLSearchParams({report:'unpaid',month});
  const response=await fetch(unpaidEndpoint+'?'+params,{credentials:'omit',cache:'no-store',signal:token.signal});
  if(!response.ok)throw Error('Report unavailable');
  const data=await response.json();
  if(inFlight!==token)return;
  if(!matchesReport(data,month))throw Error('Report unavailable');
  for(const [k,label] of Object.entries(names)){
   const card=document.createElement('div');card.className='rounded-lg border border-slate-200 px-3 py-2';
   const dt=document.createElement('dt');dt.className='text-xs text-slate-600';dt.textContent=label;
   const dd=document.createElement('dd');dd.className='text-sm font-semibold text-slate-800';
   const n=data.totals[k];dd.textContent=n===null?'Not shown separately':n+' '+(n===1?'day':'days');
   card.append(dt,dd);results.append(card);
  }
  status.textContent='Unpaid days by original request type';
 }catch(e){if(inFlight===token)status.textContent='Could not load totals. Close and reopen this section to retry.';}
 finally{clearTimeout(timeout);}
}
if(panel&&period&&status&&results){
 const z=new Intl.DateTimeFormat('en',{year:'numeric',month:'2-digit',timeZone:'Asia/Phnom_Penh'}).formatToParts(new Date());
 period.max=z.find(x=>x.type==='year').value+'-'+z.find(x=>x.type==='month').value;period.value=period.max;
 panel.addEventListener('toggle',()=>{if(panel.open)loadUnpaid();else {inFlight?.abort();inFlight=null;}});
 period.addEventListener('change',loadUnpaid);
}
