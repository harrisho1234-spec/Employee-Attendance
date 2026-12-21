const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const code=fs.readFileSync('scan-leave-period.js','utf8');
const wait=()=>new Promise(resolve=>setImmediate(resolve));
test('Daily Attendance edits a period and Scan Activity mirrors it without an editor',async()=>{
 const dom=new JSDOM('<div id="dailyView"><div id="dailyTableBody"><span data-daily-period="TEST-01_Dec_21_2026" data-leave-type="H-AL" hidden></span></div></div><div id="scanView"><input id="dateSelect" value="2026-12-21"><table><tbody id="attendanceTable"><tr data-hr-scan-period="TEST-01_December_21_2026" data-leave-type="H-AL"><td><div class="hr-scan-period" hidden></div></td></tr></tbody></table></div>',{runScripts:'outside-only'});
 const w=dom.window;
 try{
  w.setInterval=()=>1;
  const calls=[];
  w.fetch=async(url,options)=>{
   calls.push({url,options});
   const entry=options.method==='POST'?{label:'Afternoon',manual:true,revision:'12345678-1234-1234-1234-123456789abc'}:{label:'Morning',manual:false,revision:''};
   return {ok:true,json:async()=>({ok:true,entry})};
  };
  w.eval(code);
  await wait();
  const row=w.document.querySelector('tr'), select=w.document.querySelector('#dailyView select');
  assert.equal(row.querySelector('select'),null);
  assert.match(row.textContent,/Morning/);
  assert.equal(new URL(calls[0].url).searchParams.get('id'),'TEST-01');
  assert.equal(new URL(calls[0].url).searchParams.get('date'),'2026-12-21');
  assert.equal(calls[0].options.credentials,'omit');
  select.value='Afternoon';select.dispatchEvent(new w.Event('change',{bubbles:true}));
  await wait();
  assert.deepEqual(JSON.parse(calls[1].options.body),{id:'TEST-01',date:'2026-12-21',label:'Afternoon',revision:''});
  assert.equal(row.querySelector('.hr-scan-period').textContent,'Afternoon');
  assert.equal(row.querySelector('select'),null);
  assert.equal(row.dataset.leaveType,'H-AL');
 }finally{dom.window.close();}
});
test('unknown or mismatched bot labels are not guessed',()=>{
 const dom=new JSDOM('',{runScripts:'outside-only'});
 try{
  const w=dom.window;w.eval(code+'\nwindow.labelFor=labelFor;');
  assert.equal(w.labelFor({label:'Morning',manual:false},'UP'),'');
  assert.equal(w.labelFor({label:'Afternoon',manual:false},'L/H-SL'),'Afternoon');
  assert.equal(w.labelFor({label:'Full Day',manual:false},'SL/UP'),'Full Day');
  assert.equal(w.labelFor({label:'Full Day',manual:true},'H-SL'),'Full Day');
 }finally{dom.window.close();}
});