const routes={
 'Journey through the heart':[
 ['Heart','','Four chambers drive the pulmonary and systemic circuits.'],
 ['Heart','Right atrium','Venous blood enters the right atrium from the body.'],
 ['Heart','Right ventricle','Blood crosses the tricuspid valve and enters the right ventricle.'],
 ['Heart','Anterior semilunar leaflet of pulmonary valve','This leaflet helps prevent backflow into the right ventricle.'],
 ['Heart','Pulmonary trunk','The pulmonary trunk carries blood toward the lungs.'],
 ['Heart','Left atrium','Oxygenated blood returns through the pulmonary veins.'],
 ['Heart','Left ventricle','Blood passes through the mitral valve into the left ventricle.'],
 ['Heart','Ascending aorta','The aortic valve opens into the ascending aorta.']],
 'Follow a breath':[
 ['Lungs','Mucosa of nasal cavity','The nasal lining warms and humidifies inhaled air.'],
 ['Lungs','Trachea','Air from the upper airway enters the trachea.'],
 ['Lungs','Right main bronchus','One of two main bronchi directs air into the right lung.'],
 ['Lungs','Superior lobe of right lung','Smaller branches lead to microscopic alveoli, beyond this model’s resolution.']],
 'Inside the brain':[
 ['Brain','','The folded cerebral cortex surrounds deeper structures.'],
 ['Brain','Superior frontal gyrus.l','This frontal fold participates in higher cognitive functions.'],
 ['Brain','Hippocampus.l','The hippocampus contributes to the formation of memories.'],
 ['Brain','Thalamus.l','The thalamus relays sensory information to the cortex.'],
 ['Brain','Pons.l','The pons connects regions of the brainstem and cerebellum.']],
 'Digestive journey':[
 ['Stomach','','The stomach mixes food with digestive secretions.'],
 ['Intestines','Duodenum','Bile and pancreatic secretions enter this first section of small intestine.'],
 ['Intestines','Jejunum','The jejunum absorbs many nutrients.'],
 ['Intestines','Descending colon','Further downstream, the colon absorbs water and electrolytes.']]
};
function nearWord(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 let i=0,j=0,errors=0;
 while(i<a.length&&j<b.length){
  if(a[i]===b[j]){i++;j++;continue}
  if(++errors>1)return false;
  if(a.length>=b.length)i++;
  if(a.length<=b.length)j++;
 }
 return errors+a.length-i+b.length-j<=1;
}
function setupExplore(e){
 const lab=window.labScene,stage=$('#atlas');
 const panel=document.createElement('dialog');panel.id='settings3d';panel.className='glass';
 panel.innerHTML=`<button class="close3" aria-label="Close">×</button><h3>Explore in 3D</h3>
 ${lab?'<label>Guided tour<select id="route">'+Object.keys(routes).map(k=>'<option>'+k+'</option>').join('')+'</select></label><button id="startTrip">Start guided tour</button>':''}
 <label>Camera<select id="angle">${['Front','Back','Left','Right','Top','Torso','Full body'].map(k=>'<option>'+k+'</option>').join('')}</select></label>
 <label>Rendering<select id="look"><option>Realistic</option><option>X-ray</option><option>Hologram</option><option>Contrast</option></select></label>
 <label>Detail<select id="detail"><option>Auto</option><option>Performance</option><option>Balanced</option><option>Ultra</option></select></label>
 <label>Pulse highlight<select id="rhythm"><option>Off</option><option>Heart</option><option>Lungs</option><option>Digestive</option><option>Nervous</option><option>Muscles</option></select></label>
 <label>Playback speed<select id="tempo"><option>1</option><option>0.5</option><option>2</option></select></label>
 <small id="pulseHint">Illustrative lighting only. Load the related system first.</small>
 <label>Vignette<input id="shade3" type="checkbox" checked></label>
 <label>Stop rotation on drag<input id="stop3" type="checkbox" checked></label>
 <button id="save3">Save 3D image</button>
 ${document.fullscreenEnabled?'<button id="full3">Toggle fullscreen</button>':''}
 <p>Drag to orbit · right-drag to pan · pinch to zoom. Press V for this menu, F for presentation, Esc to exit.</p>
 <p>For education only — not for clinical/diagnostic use.</p><small>Male reference · Z-Anatomy / BodyParts3D · CC BY-SA 4.0</small>`;
 document.body.append(panel);
 const open=document.createElement('button');open.id='open3';open.title='View controls and guided tours (V)';open.setAttribute('aria-label','View controls');
 open.innerHTML=icons.box+'<span>View</span>';
 if(lab)$('.labPrivacy').replaceWith(open);else $('.actions').prepend(open);
 open.onclick=()=>panel.showModal();$('.close3').onclick=()=>panel.close();
 stage.insertAdjacentHTML('beforeend','<div id="vignette3"></div><small id="education">For education only — not for clinical/diagnostic use.</small>');
 $('#shade3').onchange=ev=>$('#vignette3').hidden=!ev.target.checked;
 $('#angle').onchange=ev=>{studio.view(ev.target.value);panel.close();ev.target.selectedIndex=-1};
 $('#angle').selectedIndex=-1;
 $('#save3').onclick=()=>{
   e.renderer.render(e.scene,e.camera);
   const a=document.createElement('a');a.href=e.renderer.domElement.toDataURL('image/png');a.download='anatomy.png';a.click();
 };
 if($('#full3'))$('#full3').onclick=async()=>{panel.close();try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{feedback('Fullscreen unavailable')}};
 const profile=()=>{const level=$('#detail').value;studio.quality(({Auto:e.basePixelRatio,Performance:.75,Balanced:1,Ultra:Math.min(2,Math.max(1.5,devicePixelRatio))})[level]);e.renderer.shadowMap.enabled=!lab&&!e.isMobile&&level!=='Performance';e.renderer.shadowMap.needsUpdate=true};
 $('#detail').onchange=profile;
 const originals=new WeakMap();
 function updateStyle(layer){
  const mode=$('#look').value;
  for(const mat of new Set(layer.meshes.map(x=>x.mesh.material))){
   if(!mat.color)continue;
   if(!originals.has(mat))originals.set(mat,{color:mat.color.clone(),wire:mat.wireframe,rough:mat.roughness});
   const orig=originals.get(mat);
   mat.color.copy(orig.color);mat.wireframe=orig.wire;
   if(mode==='Contrast')mat.color.offsetHSL(0,.22,-.045);
   if(mode==='Hologram'){mat.color.setHex(0x21cbdc);mat.wireframe=true}
   if(mode==='X-ray')mat.color.setHex(layer.systemId==='skeletal'?0xffedd1:0x30759a);
  }
  e.markDirty();
 }
 window.layerStyles=updateStyle;
 $('#look').onchange=()=>{
   const mode=$('#look').value;
   if(window.radiograph)window.radiograph(mode==='X-ray');
   Object.values(e.layers).forEach(updateStyle);
   stage.animate([{opacity:.62},{opacity:1}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:340});
   panel.close();
 };
 const rhythm=$('#rhythm'),tempo=$('#tempo');
 if(lab)rhythm.lastElementChild.remove();
 const beats={Heart:['cardiovascular',.84],Lungs:['respiratory',4.4],Digestive:['digestive',5],Nervous:['nervous',1.6],Muscles:['muscular',2]};
 let glowing=[],clock=0;
 rhythm.onchange=()=>{
   $('#pulseHint').textContent='Illustrative lighting only. Load the related system first.';
   for(const [mat,color] of glowing)mat.emissive.copy(color);
   glowing=[];e.markDirty();
   if(!beats[rhythm.value])return;
   const layer=e.layers[beats[rhythm.value][0]];
   if(!layer?.visible){rhythm.value='Off';$('#pulseHint').textContent='Open the corresponding system or organ first.';return}
   const materials=new Set(layer.meshes.filter(x=>x.mesh.visible&&(rhythm.value!=='Heart'||/atrium|ventricle|coronary|aorta/i.test(x.name))).map(x=>x.mesh.material));
   for(const mat of materials)if(mat.emissive)glowing.push([mat,mat.emissive.clone()]);
 };
 let frameCount=0,time=0;
 window.exploreFrame=dt=>{
   if($('#detail').value==='Auto'&&!e.software){
    time+=dt;frameCount++;
    if(time>2200){if(frameCount<55)studio.quality(.85);time=frameCount=0}
   }
   if(glowing.length){
     const beat=beats[rhythm.value];
     if(!beat)return false;
     clock+=dt*Number(tempo.value);
     const level=.32*Math.pow(.5+.5*Math.cos(clock*.006283185/beat[1]),rhythm.value==='Heart'?5:1);
     for(const [mat,color] of glowing)mat.emissive.setRGB(color.r+mat.color.r*level,color.g+mat.color.g*level,color.b+mat.color.b*level);
     return true;
   }
   return false;
 };
 let cursor;
 const _wheelProj=new THREE.Vector3(),_wheelPoint=new THREE.Vector3();
 e.renderer.domElement.addEventListener('wheel',ev=>{
   const rect=e.renderer.domElement.getBoundingClientRect();
   if(!rect.width||!rect.height)return;
   const target=e.controls.target,cam=e.camera;
   const z=_wheelProj.copy(target).project(cam).z;
   _wheelPoint.set((ev.clientX-rect.left)*2/rect.width-1,1-(ev.clientY-rect.top)*2/rect.height,z).unproject(cam);
   cursor={offset:_wheelPoint.clone().sub(target),distance:cam.position.distanceTo(target)};
 },{capture:true,passive:true});
 e.renderer.domElement.addEventListener('wheel',()=>{
   if(!cursor||cursor.distance<1e-6){cursor=null;return}
   const shift=cursor.offset.multiplyScalar(1-e.camera.position.distanceTo(e.controls.target)/cursor.distance);
   e.controls.target.add(shift);e.camera.position.add(shift);e.markDirty();cursor=null;
 },{passive:true});
 const present=()=>$(lab?'#labExpand':'#immersive').click();
 document.addEventListener('keydown',ev=>{
  if(ev.target.matches('input,textarea,select')||ev.ctrlKey||ev.metaKey||$('dialog[open]')||$('.modal-backdrop.open'))return;
  if(ev.key.toLowerCase()==='v')open.click();
  if(ev.key.toLowerCase()==='f')present();
 });
 const stop=()=>{
  if($('#stop3').checked){
    if(lab&&$('#labRotate').title==='Pause')$('#labRotate').click();
    if(!lab&&!$('#speed').hidden)$('#rotate').click();
  }
  if($('#trip')&&!$('#trip').hidden)pause();
 };
 e.renderer.domElement.addEventListener('pointerdown',stop);
 e.renderer.domElement.addEventListener('wheel',stop,{passive:true});
 if(!lab)return;
 stage.insertAdjacentHTML('beforeend',`<div class="glass" id="trip" hidden><strong></strong><p></p>
 <input type="range" min="0" step="1" aria-label="Tour stop"><div><button id="back3">Previous</button><button id="play3">Pause</button><button id="next3">Next</button><button id="exit3">Exit</button></div></div>`);
 let tour,index,timer,poll,playing;
 function pause(){playing=false;clearTimeout(timer);clearInterval(poll);$('#play3').textContent='Play'}
 function step(i){
   clearTimeout(timer);clearInterval(poll);
   index=Math.max(0,Math.min(i,tour.length-1));
   const [organ,part,caption]=tour[index];
   $('#trip strong').textContent=(index+1)+' / '+tour.length+' · '+(part||organ).replace(/\.l$/,' (L)').replace(/\.r$/,' (R)');
   $('#trip input').value=index;
   $('#trip p').textContent=caption;
   if(!lab.ready(organ)){
     lab.select(organ);let attempts=0;
     poll=setInterval(()=>{if(lab.ready(organ)){clearInterval(poll);step(index)}else if(++attempts>100){pause();$('#trip p').textContent='Model unavailable. Exit and retry.'}},250);return;
   }
   if(!lab.visit(organ,part)){pause();$('#trip p').textContent='Structure unavailable';return}
   if(playing)timer=setTimeout(()=>index+1<tour.length?step(index+1):pause(),6500);
 }
 $('#startTrip').onclick=()=>{
   panel.close();tour=routes[$('#route').value];$('#trip').hidden=false;document.body.classList.add('travel');
   $('#trip input').max=tour.length-1;playing=true;$('#play3').textContent='Pause';step(0);
 };
 $('#back3').onclick=()=>step(index-1);$('#next3').onclick=()=>step(index+1);
 $('#trip input').oninput=ev=>{pause();step(+ev.target.value)};
 $('#play3').onclick=()=>{if(playing)return pause();playing=true;$('#play3').textContent='Pause';step(index===tour.length-1?0:index)};
 $('#exit3').onclick=()=>{pause();$('#trip').hidden=true;document.body.classList.remove('travel');lab.select('')};
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!$('#trip').hidden)$('#exit3').click()});
}
function setupLibrary(systems,ensure,focus){
 const host=$('.panel-left');
 host.insertAdjacentHTML('afterbegin','<details id="library"><summary>Browse structures</summary><select aria-label="Browse system"></select><button id="solo3">Solo system</button><div></div></details>');
 const select=$('#library select'),tree=$('#library div');
 const group=k=>/thyroid|hypophysis|pineal|suprarenal/.test(k)?'Endocrine':/kidney|ureter|urinary|urethra/.test(k)?'Urinary':/gallbladder/.test(k)?'Digestive':'Reproductive';
 const groups={};
 for(const [key,t] of Object.entries(window.__TERMS__)){
   const sys=systems.find(s=>s.id===t.system);
   if(!sys)continue;
   const label=sys.id==='urogenital'?group(key):sys.label;
   (groups[label]??=[]).push([key,sys]);
 }
 for(const name of Object.keys(groups).sort())select.add(new Option(name,name));
 select.onchange=()=>{
   tree.replaceChildren();
   for(const [key,sys] of groups[select.value]){
    const b=document.createElement('button');b.textContent=key;
    b.onclick=()=>{ensure(sys,true);focus(key);if(innerWidth<840)$('#collapse').click()};
    tree.append(b);
   }
 };
 select.onchange();
 let subset=null;
 function filter(){
   for(const l of Object.values(window.atlasLayers)){
    for(const {mesh} of l.meshes){
     if(mesh.userData.libraryHidden){mesh.visible=true;delete mesh.userData.libraryHidden}
     if(subset&&l.systemId==='urogenital'&&mesh.visible&&group(mesh.userData.meshName.toLowerCase())!==subset){
       mesh.userData.libraryHidden=true;mesh.visible=false;
     }
    }
   }
   window.refreshAtlas();
 }
 const style=window.layerStyles;
 window.layerStyles=l=>{style(l);filter()};
 $('#solo3').onclick=()=>{
   const active=new Set(groups[select.value].map(x=>x[1]));
   subset=select.value;
   for(const sys of systems)ensure(sys,active.has(sys));
   filter();$('#solo3').textContent='Solo '+subset;
 };
 host.addEventListener('click',ev=>{if(subset&&ev.target.closest('.chip,#library div')){subset=null;filter();$('#solo3').textContent='Solo system'}},true);
 const peel=document.createElement('input');
 peel.type='range';peel.min=0;peel.max=3;peel.step=.01;peel.value=0;
 peel.setAttribute('aria-label','Peel skin, muscles and bones');
 const label=document.createElement('label');label.textContent='Peel to internal organs';label.append(peel);
 $('#library').append(label);
 peel.oninput=()=>{
   const depth=Number(peel.value);
   subset=null;filter();
   const ids=['integumentary','muscular','skeletal'];
   for(const sys of systems){
    const i=ids.indexOf(sys.id);
    const opacity=i<0?1:Math.max(0,Math.min(1,i+1-depth));
    const show=i<0?['respiratory','digestive','cardiovascular','urogenital'].includes(sys.id):opacity>0;
    ensure(sys,show);
    if(show){sys.opacity=opacity;setSystemOpacity(sys.id,opacity)}
   }
 };
 let before;
 window.radiograph=on=>{
   if(on&&!before)before=systems.map(s=>[s.visible,s.opacity]);
   if(!before)return;
   systems.forEach((s,i)=>{
     const [visible,alpha]=before[i];
     ensure(s,on?s.id==='skeletal'||visible:visible);
     setSystemOpacity(s.id,on?(s.id==='skeletal'?1:.09):alpha);
   });
   if(!on)before=null;
 };
}
