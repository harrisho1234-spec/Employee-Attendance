const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync('hr-leave-inline.js','utf8');
const context=vm.createContext({});
vm.runInContext(src.slice(src.indexOf('function scanPeriod('),src.indexOf('function scanFields(')),context);
const period=(value,code,origin='sheet')=>context.scanPeriod({noteTime:{value,origin}},code);
test('only recognized periods are displayed when consistent with attendance duration',()=>{
 assert.equal(period('Morning','H-AL'),'Morning');
 assert.equal(period('Afternoon','L/H-SL'),'Afternoon');
 assert.equal(period('Full Day','SL/UP'),'Full Day');
 assert.equal(period('Morning','UP'),'');
 assert.equal(period('Full Day','H-UP'),'');
 assert.equal(period('Half Day','H-SL'),'');
 assert.equal(period('Morning','H-SL','unknown'),'');
 assert.equal(period('Afternoon','D'),'');
 assert.equal(context.scanPeriod(null,'H-AL'),'');
});
