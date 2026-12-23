// Run with node tool/test_lab_report.cjs. Only synthetic measurements are used.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ctx = {window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,fs.existsSync(path.join(__dirname,'../docs/reports.js'))?'../docs/reports.js':'../public/reports.js'),'utf8'),ctx);
const {flag,mapping,parseLines}=ctx;
for (const [value,range,expected] of [
 ['45','7–45','In range'],['46','7-45','High'],['0.2','0.4 - 4.0','Low'],
 ['100','<100','High'],['100','≤100','In range'],['0','>=0','In range'],
 ['1.2','>1.2','Low'],['1.2','≥1.2','In range'],['<1.2','1-2','Unrated'],
 ['14','3 to 1','Unrated'],['14','','Unrated'],['negative','negative','Unrated'],
 ['','3-4','Unrated'],['3,4','1-4','Unrated'],['-2','-3 - -1','In range']
])assert.equal(flag({value,range,unit:'U/L'}),expected);
assert.equal(flag({value:'88',range:'7-45',unit:''}),'Unrated');
assert.equal(mapping('TSH'),'Thyroid');
assert.equal(mapping('unrecognized'),'');
assert.equal(mapping('Hemoglobin'),'');
const rows = parseLines('Patient 0000\nALT 58 U/L 7-45\nTSH 1.3 mIU/L 0.4-4.0\nHemoglobin 14 g/dL 12-16');
assert.equal(rows.length,3);
assert.equal(rows[0].region,'Liver');
assert.equal(flag(rows[0]),'High');
assert.equal(flag(rows[1]),'In range');
console.log('Lab parsing, associations and reference comparisons passed.');
