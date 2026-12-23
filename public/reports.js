// Explicit educational associations only. Never infer reference intervals.
const labTests=[
 ['ALT','Liver','alanine aminotransferase|alanine transaminase|sgpt|alt'],
 ['AST','Liver','aspartate aminotransferase|aspartate transaminase|sgot|ast'],
 ['GGT','Liver','gamma glutamyl transferase|ggt'],
 ['Bilirubin','Liver','(?:total |direct |indirect )?bilirubin(?:,? total)?'],
 ['Creatinine','Kidneys','(?:serum )?creatinine(?:,? serum)?'],
 ['eGFR','Kidneys','egfr|estimated glomerular filtration rate'],
 ['BUN','Kidneys','blood urea nitrogen|bun|urea'],
 ['TSH','Thyroid','thyroid stimulating hormone|tsh'],
 ['Free T4','Thyroid','free t4|ft4|t4 free'],
 ['Free T3','Thyroid','free t3|ft3|t3 free'],
 ['Troponin','Heart','(?:hs[- ]?)?troponin(?: [it])?'],
 ['BNP','Heart','nt-probnp|bnp'],
 ['Cholesterol','Heart','total cholesterol|cholesterol(?:,? total)?'],
 ['LDL','Heart','ldl(?:[- ](?:cholesterol|c))?'],
 ['HDL','Heart','hdl(?:[- ](?:cholesterol|c))?'],
 ['Triglycerides','Heart','triglycerides'],
 ['Lipase','Pancreas','lipase'],
 ['Glucose','Pancreas','(?:fasting |blood )?glucose(?:,? fasting)?'],
 ['HbA1c','Pancreas','hemoglobin a1c|glycated hemoglobin|hba1c|a1c'],
 ['PSA','Prostate','psa|prostate specific antigen'],
 ['Hemoglobin','','ha?emoglobin|hgb'],['WBC','','wbc|white blood cell count'],
 ['Platelets','','platelet(?: count|s)|plt'],['CRP','','crp|c-reactive protein'],
 ['Vitamin D','','vitamin d'],['Ferritin','','ferritin'],['Potassium','','potassium'],['Sodium','','sodium']
].map(([test,region,pattern])=>({test,region,match:new RegExp('^(?:'+pattern+')(?![a-z0-9])','i')}));
function mapping(test){return labTests.find(t=>t.match.test(test.trim()))?.region||''}
function association(row){
 const name=labTests.find(t=>t.match.test(row.test))?.test;
 if(!row.region)return 'No specific organ assigned.';
 if(mapping(row.test)!==row.region)return 'User-selected anatomy link.';
 if(['LDL','HDL','Cholesterol','Triglycerides'].includes(name))return 'Blood lipids inform cardiovascular risk. They do not show a blockage or measure heart function.';
 if(['Glucose','HbA1c'].includes(name))return 'The pancreas releases insulin. Blood glucose markers reflect whole-body glucose regulation.';
 if(name==='TSH')return 'The pituitary releases TSH to regulate the thyroid. Interpretation often includes free T4.';
 if(['AST','ALT','GGT','Bilirubin'].includes(name))return 'This test is used in liver assessment. Other tissues or processes can also affect the result.';
 if(row.region==='Kidneys')return 'This marker helps assess filtration. Interpretation depends on clinical context and changes over time.';
 if(name==='PSA')return 'PSA can vary for several reasons and cannot diagnose prostate cancer on its own.';
 return 'Educational link only. Other tests and symptoms matter for interpretation.';
}
function flag(row){
 const n=Number(row.value);
 const range=row.range.trim().replace(/[–—]/g,'-');
 const two=range.match(/^(-?\d*\.?\d+)\s*(?:-|to)\s*(-?\d*\.?\d+)$/i);
 const one=range.match(/^(<=|>=|<|>|≤|≥)\s*(-?\d*\.?\d+)$/);
 if(!row.unit.trim()||!row.value.trim()||!Number.isFinite(n)||!/^[-+]?\d*\.?\d+$/.test(row.value.trim()))return 'Unrated';
 if(two&&+two[1]<=+two[2])return n<+two[1]?'Low':n>+two[2]?'High':'In range';
 if(one){
   const v=+one[2],op=one[1];
   if(['<','<=','≤'].includes(op))return (op==='<'?n>=v:n>v)?'High':'In range';
   return (op==='>'?n<=v:n<v)?'Low':'In range';
 }
 return 'Unrated';
}
function parseLines(text){
 const rows=[];
 for(let line of text.split(/\r?\n/)){
  line=line.trim().replace(/\s+/g,' ');
  const match=labTests.find(t=>t.match.test(line));
  if(!match||line.length>240)continue;
  const test=line.match(match.match)[0];
  const tail=line.slice(test.length).replace(/^\s*(?:\([^)]*\))?\s*[:|]?\s*/,'');
  const parts=tail.match(/^([<>≤≥]?\s*[-+]?\d*\.?\d+)\s*(?:[HL*]\s+)?([a-zA-Zµμ%][\wµμ%/.^²-]*)(?:\s+(?:[HL*]\s+)?(.+))?$/);
  if(parts)rows.push({test,value:parts[1],unit:parts[2],range:parts[3]||'',region:match.region});
 }
 return rows;
}
if(window.labScene)(()=>{
 const lab=window.labScene;
 const modal=document.createElement('dialog');
 modal.id='verify';
 modal.innerHTML=`<form><div class="rowLab"><h2>Review lab values</h2><button type="button" id="cancelRead" aria-label="Close">${icons.x}</button></div>
 <p id="readStatus" role="status"></p>
 <div id="editArea">
 <details id="original"><summary>View extracted text</summary><pre></pre></details>
 <div id="fields"></div><button id="addTest" type="button">+ Add a test</button>
 <p>Organ links are educational associations. A blood test alone cannot locate disease. Leave uncertain associations unassigned.</p>
 <label id="confirmLab"><input type="checkbox" required> I checked these values, units and reference ranges against the report.</label>
 <button type="submit" class="primaryLab">Visualize results ${icons['arrow-right']}</button></div></form>`;
 document.body.append(modal);
 const file=document.createElement('input');file.type='file';file.accept='.pdf,.jpg,.jpeg,.png,.txt,.csv';file.hidden=true;document.body.append(file);
 const status=$('#readStatus'),fields=$('#fields');
 let rows=[],sample=false,version=0,source='',worker=null;
 const demo='ALT 58 U/L 7-45\nCreatinine 0.9 mg/dL 0.6-1.2\nTSH 2.4 mIU/L 0.4-4.0\nLDL 138 mg/dL <100\nLipase 36 U/L 13-60\nHemoglobin 14.1 g/dL 12-16';
 function start(){
   $('#editArea').hidden=true;fields.replaceChildren();$('#original pre').textContent='';
   $('#original').open=false;$('#confirmLab input').checked=false;
   modal.showModal();modal.scrollTop=0;return ++version;
 }
 function close(){
   version++;modal.close();fields.replaceChildren();$('#original pre').textContent='';
   worker?.terminate();worker=null;file.value='';
 }
 $('#cancelRead').onclick=close;modal.oncancel=e=>{e.preventDefault();close()};
 const scripts={};
 function lib(name){
   return scripts[name]??=new Promise((resolve,reject)=>{
     const el=document.createElement('script');el.src='./vendor/'+name+'.min.js';el.onload=resolve;el.onerror=reject;document.head.append(el);
   });
 }
 async function ocr(image,id){
   if(id!==version)throw Error();
   status.textContent='Reading image on this device…';
   if(!worker){
    await lib('tesseract');
    const path=new URL('./vendor/',location.href).href;
    const w=await Tesseract.createWorker('eng',1,{workerPath:path+'worker.min.js',langPath:path,corePath:path+'tesseract-core-lstm.wasm.js',cacheMethod:'none',workerBlobURL:false});
    if(id!==version){w.terminate();throw Error()}
    worker=w;
   }
   return (await worker.recognize(image)).data.text;
 }
 async function readPDF(f,id){
   const pdf=await import('./vendor/pdf.min.mjs');
   pdf.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',location.href).href;
   const doc=await pdf.getDocument({data:await f.arrayBuffer(),isEvalSupported:false,useWorkerFetch:false,disableFontFace:true}).promise;
   try{
     if(doc.numPages>12)throw Error();
     const pages=[];
     for(let i=1;i<=doc.numPages;i++){
       if(id!==version)throw Error();
       status.textContent='Reading page '+i+' of '+doc.numPages+'…';
       const page=await doc.getPage(i),lines=[];
       for(const item of (await page.getTextContent()).items){
         if(!item.str?.trim())continue;
         const [x,y]=item.transform.slice(4);
         let row=lines.find(r=>Math.abs(r.y-y)<2.5);
         if(!row){row={y,items:[]};lines.push(row)}
         row.items.push({x,text:item.str});
       }
       let text=lines.sort((a,b)=>b.y-a.y).map(r=>r.items.sort((a,b)=>a.x-b.x).map(i=>i.text).join(' ')).join('\n');
       if(!text.trim()){
         const c=document.createElement('canvas'),v=page.getViewport({scale:1});
         const viewport=page.getViewport({scale:Math.min(2,2200/Math.max(v.width,v.height))});
         c.width=viewport.width;c.height=viewport.height;
         await page.render({canvasContext:c.getContext('2d'),viewport}).promise;
         text=await ocr(c,id);c.width=c.height=0;
       }
       pages.push(text);page.cleanup();
     }
     return pages.join('\n');
   }finally{await doc.destroy()}
 }
 async function csv(text){
   await lib('papaparse');
   const data=Papa.parse(text,{header:true,skipEmptyLines:'greedy',transformHeader:s=>s.trim().toLowerCase().replace(/[^a-z]/g,'')});
   if(data.errors.some(e=>e.type!=='Delimiter'))return [];
   return data.data.map(r=>{
    const test=r.test||r.name||r.testname||r.analyte||r.biomarker||'';
    return {test,value:r.result||r.value||'',unit:r.units||r.unit||'',range:r.reference||r.range||r.referencerange||(r.low&&r.high?r.low+'-'+r.high:''),region:mapping(test)};
   }).filter(r=>r.test&&r.value);
 }
 async function upload(f){
   if(!f||modal.open)return;
   const id=start();status.textContent='Reading locally…';
   let text='',data=[];
   try{
    if(f.size>15*1024*1024||!f.size||!/[.](pdf|jpe?g|png|txt|csv)$/i.test(f.name))throw Error();
    if(/\.pdf$/i.test(f.name))text=await readPDF(f,id);
    else if(/\.(jpe?g|png)$/i.test(f.name)){
     const img=await createImageBitmap(f);
     const scale=Math.min(1,2300/Math.max(img.width,img.height));
     const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
     try{
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
      text=await ocr(c,id);
     }finally{c.width=c.height=0}
    }else text=await f.text();
    if(text.length>500000)throw Error();
    data=/\.csv$/i.test(f.name)?await csv(text):parseLines(text);
    if(version===id)review(data,text,false);
   }catch(e){
     if(version===id)review([], '',false,'Could not read this file. Use an unlocked PDF up to 12 pages, an image, CSV or text under 15 MB, or add values manually.');
   }finally{if(id===version){worker?.terminate();worker=null}}
 }
 function add(row={}){
   const el=document.createElement('fieldset');
   for(const [key,title] of Object.entries({test:'Test',value:'Result',unit:'Unit',range:'Reference range',region:'Related organ'})){
     const label=document.createElement('label');label.textContent=title;
     const input=document.createElement(key==='region'?'select':'input');
     if(key==='region'){
       input.add(new Option('Unassigned',''));
       for(const name of Object.keys(lab.regions))input.add(new Option(name,name));
     }else{input.required=['test','value'].includes(key);input.maxLength=90;input.autocomplete='off'}
     input.name=key;input.value=row[key]||'';label.append(input);el.append(label);
   }
   el.querySelector('[name=test]').oninput=e=>el.querySelector('select').value=mapping(e.target.value);
   const del=document.createElement('button');del.type='button';del.title='Remove test';del.innerHTML=icons['trash-2'];
   del.onclick=()=>{el.remove();$('#confirmLab input').checked=false};
   el.append(del);fields.append(el);
 }
 fields.oninput=()=>$('#confirmLab input').checked=false;
 $('#addTest').onclick=()=>{add();fields.lastChild.querySelector('input').focus();$('#confirmLab input').checked=false};
 let draftSample=false;
 function review(data,text,isDemo,err){
   draftSample=isDemo;
   status.textContent=err||(isDemo?'Sample report · Fictional data. ': '')+(data.length?'Found '+data.length+' possible results. '+(data.length>100?'Only the first 100 are shown. ':'')+'Check each unit and value against the original. OCR may misread characters or skip tests. Use the same units for the value and range.':'No supported rows found. Add values manually or try a CSV with Test, Result, Unit, Range columns.');
   $('#original pre').textContent=text;$('#original').hidden=!text;$('#original').open=!!text&&!isDemo;$('#editArea').hidden=false;
   if(!data.length)add();else data.slice(0,100).forEach(add);
 }
 $('#verify form').onsubmit=e=>{
   e.preventDefault();
   if(!fields.children.length){status.textContent='Add at least one result.';$('#addTest').focus();return}
   const blank=Array.from(fields.querySelectorAll('[required]')).find(i=>!i.value.trim());
   if(blank){blank.focus();return}
   rows=Array.from(fields.children,el=>{
    const r=Object.fromEntries(Array.from(el.querySelectorAll('input,select'),i=>[i.name,i.value.trim()]));
    r.status=flag(r);return r;
   });
   source=$('#original pre').textContent;sample=draftSample;close();display();
 };
 function display(){
   lab.sheet(false);
   $('#reportIntro').hidden=!!rows.length;$('#resultPanel').hidden=!rows.length;$('#organs').hidden=!!rows.length;
   $('#mobileLab span').textContent=rows.length?'View '+(sample?'sample ':'')+'results ('+rows.length+')':'Upload lab report';
   const panel=$('#resultPanel');panel.replaceChildren();
   if(rows.length){
    panel.innerHTML='<h2>'+icons.activity+(sample?'Sample results':'Lab results')+'</h2><p>Compared with your entered ranges. Select a test to explore related anatomy. These links cannot establish a diagnosis.</p><div id="readings"></div><div class="rowLab"><button id="editLab">Review values</button><button id="clearLab">Clear report</button></div>';
    for(const r of rows){
     const b=document.createElement(r.region?'button':'div');
     b.className='reading';b.dataset.region=r.region;b.dataset.status=r.status;
     for(const value of [r.test,r.status,[r.value,r.unit].join(' '),r.region||'Unassigned','Reference '+(r.range||'unspecified')]){
       const s=document.createElement('span');s.textContent=value;b.append(s);
     }
     const note=document.createElement('small');note.textContent=association(r);b.append(note);
     if(r.region)b.onclick=()=>lab.select(r.region);
     $('#readings').append(b);
    }
    $('#clearLab').onclick=()=>{rows=[];source='';display()};
    $('#editLab').onclick=()=>{start();review(rows,source,sample)};
   }
   $('#labPanel').scrollTop=0;
   lab.report(rows);
 }
 $('#upload').onclick=()=>file.click();file.onchange=()=>upload(file.files[0]);
 $('#example').onclick=()=>{start();review(parseLines(demo),demo,true)};
 const drop=$('#drop');
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};
 drop.ondragleave=()=>drop.classList.remove('over');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');upload(e.dataTransfer.files[0])};
})();
