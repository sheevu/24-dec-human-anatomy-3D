import {readFileSync as read, readdirSync as list, statSync as stat} from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
process.chdir('public');
const html=read('index.html','utf8');
for(const [,src] of html.matchAll(/(?:src|href)="(?:\.\/)?([\w./-]+\.(?:js|css|png|jpg))"/g))assert(stat(src).size>0,src);
for(const [,src] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(src);
for(const file of [...list('.').filter(f=>f.endsWith('.js')),'assets/viewer/viewer_app.js','../tool/serve.mjs'])execFileSync(process.execPath,['--check',file]);
for(const f of ['inter.woff2','favicon.png','app_icon.png','app_cover.jpg'])assert(stat(f).size>0,f);
for(const f of ['terms.json','study_data.json'])JSON.parse(read(f,'utf8'));
for(const f of ['pdf.min.mjs','pdf.worker.min.mjs','tesseract.min.js','worker.min.js','eng.traineddata.gz','tesseract-core-lstm.wasm.js','papaparse.min.js'])assert(stat('vendor/'+f).size>0,f);
for(const id of 'cardiovascular digestive integumentary joints lymphatic muscular nervous respiratory skeletal urogenital'.split(' ')){
 const data=read('assets/models/systems/'+id+'.glb');
 assert.equal(data.toString('ascii',0,4),'glTF');
 assert.equal(data.readUInt32LE(8),data.length);
 const doc=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
 assert(doc.meshes.length>0);
}
console.log('Verified site resources and 10 glTF containers');
