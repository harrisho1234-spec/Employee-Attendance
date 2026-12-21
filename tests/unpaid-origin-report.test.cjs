const test=require('node:test');
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const fs=require('node:fs');
const code=fs.readFileSync('unpaid-origin-report.js','utf8');
test('Public report renders totals and suppression without names or reasons',async()=>{
 const t=new JSDOM('<details id="unpaidOriginReport" open><input type="month" id="unpaidOriginMonth" min="2026-10"><p id="unpaidOriginStatus"></p><dl id="unpaidOriginResults"></dl></details>',{runScripts:'outside-only'});
 const w=t.window;
 try{
  w.fetch=async href=>{
   const q=new URL(href).searchParams;
   assert.deepEqual([...q.keys()],['report','month']);
   return {ok:true,json:async()=>({ok:true,month:q.get('month'),totals:{AL:2.5,SL:8,SP:null,UP:null}})};
  };
  w.eval(code+'\nwindow.loadForTest=loadUnpaid;window.matchesForTest=matchesReport;');
  const month=w.document.getElementById('unpaidOriginMonth').value;
  await w.loadForTest();
  const out=w.document.getElementById('unpaidOriginResults').textContent;
  assert.match(out,/Annual leave requested2.5 days/);
  assert.match(out,/Sick leave requested8 days/);
  assert.match(out,/Special leave requestedNot shown separately/);
  assert.equal(w.matchesForTest({ok:true,month,totals:{AL:1,SL:2,SP:null,UP:2},employee:'TEST'},month),false);
 }finally{w.close();}
});