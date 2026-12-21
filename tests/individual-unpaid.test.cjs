const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const src=fs.readFileSync('hr-leave-inline.js','utf8').replace(/^import .*;\r?\n/gm,'');
function setup(){
 const dom=new JSDOM('<div id="reportEmployeeMetricModal"><button id="employeeUpOriginShow"></button><div id="employeeUpOriginResult" hidden></div></div>',{runScripts:'outside-only',url:'https://example.test'});
 const w=dom.window,calls=[];
 w.initializeApp=()=>({});w.getAuth=()=>({currentUser:{getIdToken:async()=> 'test'}});w.onAuthStateChanged=()=>{};
 w.setInterval=()=>1;w.clearInterval=()=>{};w.GoogleAuthProvider=function(){};
 w.signInWithPopup=async()=>{throw Error('No sign in')};
 w.fetch=async(url,opts)=>{
  calls.push({url,opts});
  return {ok:true,status:200,json:async()=>({entry:{staffId:'TEST-031',date:'2026-12-21',leaveType:'SL',reason:{value:'Synthetic private detail'}}})};
 };
 w.eval(src+'\nwindow.test={activate(){authorized=true;},revoke,requestedType};');
 const event=()=>w.dispatchEvent(new w.CustomEvent('employee-unpaid-request-panel',{detail:{total:2,days:[['TEST-031_December_21_2026',0.5],['TEST-031_August_3_2026',1]]}}));
 const btn=w.document.getElementById('employeeUpOriginShow'), out=w.document.getElementById('employeeUpOriginResult');
 return {dom,w,event,btn,out,calls};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('The employee report requires HR authorization and omits private narrative',async()=>{
 const x=setup();
 try{
  x.event();x.btn.click();await tick();assert.equal(x.calls.length,0);
  x.w.test.activate();x.btn.click();await tick();
  assert.equal(x.calls.length,1);
  assert.match(x.out.textContent,/Sick requested: 0.5 days/);
  assert.match(x.out.textContent,/Not confirmed: 1.5 days/);
  assert.doesNotMatch(x.out.textContent,/Synthetic private detail/);
  assert.equal(x.w.localStorage.length,0);
  x.w.test.revoke();assert.equal(x.out.textContent,'');assert.equal(x.out.hidden,true);
 }finally{x.dom.window.close();}
});
test('An old request cannot put data back after closing the panel',async()=>{
 const x=setup();
 try{
  x.w.test.activate();let release;
  x.w.fetch=()=>new Promise(resolve=>{release=resolve;});
  x.event();x.btn.click();await tick();
  x.w.document.getElementById('reportEmployeeMetricModal').classList.add('hidden');await tick();
  release({ok:true,status:200,json:async()=>({entry:{staffId:'TEST-031',date:'2026-12-21',leaveType:'SL'}})});await tick();
  assert.equal(x.out.textContent,'');assert.equal(x.out.hidden,true);
 }finally{x.dom.window.close();}
});
