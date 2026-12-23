if(document.body.classList.contains('lab')) window.labScene=(()=>{
 const regions={
   Brain:['Nervous','#de9989',/gyrus|gyri|sulcus|hippocampus|^pons\.|^thalamus\.|^midbrain\.|cerebell|lobule|telencephalon|precuneus|insula|caudate nucleus|amygdala|hypothalamus|corpus callosum/i],
   Heart:['Cardiovascular','#ff667c',/^(left|right) (atrium|ventricle)$/i],
   Lungs:['Respiratory','#61c7ff',/lobe of .*lung/i],
   Liver:['Digestive','#ffab66',/^liver$/i],
   Stomach:['Digestive','#41e4cd',/^stomach$/i],
   Kidneys:['Urinary','#fa8198',/kidney/i],
   Pancreas:['Digestive','#ffbf67',/^pancreas$/i],
   Thyroid:['Endocrine','#c399ff',/^thyroid gland$/i],
   Intestines:['Digestive','#d398ff',/jejunum| colon$/i],
   Bladder:['Urinary','#ffbc6d',/^urinary bladder$/i],
   Prostate:['Reproductive','#e79765',/^prostate$/i]
 };
 const defs=[
  ['Heart',/coronary|interventricular|cardiac vein|ventricle|atrium|atrial|aorta|pulmonary|vena cava|valve|papillary|aortic arch|carotid|subclavian|iliac artery|renal (artery|vein)/i],
  ['Lungs',/bronch|trachea|mucosa of nasal cavity/i],['Stomach',/oesophagus|mucosa of stomach/i],['Liver',/liver|bile duct|gallbladder/i],
  ['Kidneys',/ureter|suprarenal/i],['Pancreas',/pancreatic/i],['Intestines',/duodenum|vermiform/i]
 ];
 document.title='Lab explorer · Human Almanac 3D';
 document.documentElement.lang='en';
 const anchors={},surface={};
 // Keep detailed callouts on a real mesh vertex near the anterior surface.
 function landmark(mesh,box,name){
   const center=box.getCenter(new THREE.Vector3()),p=new THREE.Vector3(),best=new THREE.Vector3();
   const positions=mesh.geometry.attributes.position;
   if(name==='Ascending aorta'){center.x=box.min.x;center.y=box.max.y*.35+center.y*.65}
   center.z=box.max.z;
   let d=Infinity;
   for(let i=0;i<positions.count;i++){
    p.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
    const v=p.distanceToSquared(center);
    if(v<d){d=v;best.copy(p)}
   }
   if(d<Infinity)surface[name]=best;
 }
 const anatomy={
   Brain:['Superior frontal gyrus.l','Middle temporal gyrus.r'],
   Heart:['Ascending aorta','Pulmonary trunk','Right ventricle','Left ventricle'],
   Lungs:['Trachea','Superior lobe of right lung','Inferior lobe of left lung'],
   Kidneys:['Right kidney','Left kidney'],Intestines:['Transverse colon','Descending colon','Jejunum','Ascending colon']
 };
 let engine,chosen='',waiting='',results=[],turn=false,isolated=false;
 const mats=new Map(),all=[];
 let opacity=1;
 
 const stage=$('#atlas');
 const btn=(id,name,title)=>'<button id="'+id+'" title="'+title+'" aria-label="'+title+'">'+icons[name]+'</button>';
 $('header').insertAdjacentHTML('beforeend','<nav class="labNav"><b>'+icons.activity+' Lab explorer</b><a href="?atlas">'+icons.layers+' Anatomy atlas</a></nav><div class="labPrivacy">'+icons['shield-check']+' On-device processing</div>');
 stage.insertAdjacentHTML('beforeend',`
 <div class="labTitle"><p class="eyebrow"><i></i>3D ANATOMY</p><h1>Body overview</h1><button id="overview" hidden>${icons['arrow-left']} Body overview</button></div>
 <div id="leaders"></div>
 <div class="labTools glass">${btn('labPlus','plus','Zoom in')}${btn('labMinus','minus','Zoom out')}<hr>${btn('labRotate','rotate-3d','Auto-rotate')}${btn('labHome','rotate-ccw','Reset view')}${btn('labLabels','tags','Toggle labels')}${btn('labExpand','maximize','Immersive view')}</div>
 <div class="labCaption">${icons.mouse} Drag to rotate <span>·</span> Scroll to zoom</div>
 <div id="organNav" class="glass"><button id="prev" aria-label="Previous organ">${icons['chevron-left']}</button><button id="isolate">Isolate organ</button><button id="next" aria-label="Next organ">${icons['chevron-right']}</button></div>
 <aside id="labPanel" class="glass">
 <div id="reportIntro"><h2>${icons['file-text']} Lab report</h2>
 <div id="drop">
 <div class="cloud">${icons['cloud-upload']}</div>
 <h3>Visualize your results</h3><p>Drop your lab report here to explore your results on the 3D body.</p>
 <button class="primaryLab" id="upload">${icons.upload} Upload report</button>
 <small>PDF, JPG, PNG, CSV or TXT · 15 MB</small>
 </div>
 <button id="example">Try a sample report ${icons['arrow-right']}</button></div>
 <div id="resultPanel" hidden></div>
 <div id="organs"><h3>Explore organs</h3><div id="organList"></div></div>
 <div id="labFoot">${icons['lock-keyhole']} Your files stay on this device</div>
 </aside>
 <button id="mobileLab">${icons['file-text']}<span>Upload lab report</span>${icons['chevron-right']}</button>
 <button id="labShade" aria-label="Close panel"></button>
 <div id="labStatus" role="status" hidden></div>`);
 const names=Object.keys(regions);
 const order=['Brain','Thyroid','Lungs','Heart','Liver','Stomach','Intestines','Bladder'];
 for(const name of names){
   let b=document.createElement('button');
   b.innerHTML='<i style="--organ:'+regions[name][1]+'"></i>'+name+'<small>'+regions[name][0]+'</small>'+icons['chevron-right'];
   b.onclick=()=>select(name);b.dataset.region=name;$('#organList').append(b);
 }
 function sheet(on){document.body.classList.toggle('sheet',on)}
 $('#mobileLab').onclick=()=>sheet(true);$('#labShade').onclick=()=>sheet(false);
 $('#labPlus').onclick=()=>window.studio?.view(.8);
 $('#labMinus').onclick=()=>window.studio?.view(1.25);
 function rotate(on){turn=on;window.studio?.rotate(on?1:0);icon($('#labRotate'),on?'pause':'rotate-3d',on?'Pause':'Auto-rotate')}
 $('#labRotate').onclick=()=>rotate(!turn);
 $('#labLabels').onclick=()=>$('#leaders').hidden=!$('#leaders').hidden;
 $('#labExpand').onclick=()=>{document.body.classList.toggle('labFull');sheet(false);icon($('#labExpand'),document.body.classList.contains('labFull')?'minimize':'maximize','Toggle immersive view')};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){sheet(false);if(document.body.classList.contains('labFull'))$('#labExpand').click()}});
 $('#labHome').onclick=()=>select('');
 $('#prev').onclick=()=>select(names[(names.indexOf(chosen)+names.length-1)%names.length]);
 $('#next').onclick=()=>select(names[(names.indexOf(chosen)+1)%names.length]);
 $('#isolate').onclick=()=>{isolated=!isolated;applyFocus()};
 // Keep the atlas material shared. Only the inspected mesh needs its own copy.
 let part=null,section=null;
 const inspector=document.createElement('div');
 inspector.id='inspector';
 inspector.className='glass';
 inspector.innerHTML=`<select id="partChoice" aria-label="Inspect a structure"></select>
 <div id="partActions"><button id="slice" aria-pressed="false">${icons['scan-line']} Section</button>
 <button id="whole" hidden>${icons['arrow-left']} Whole organ</button></div>
 <input type="range" id="cutDepth" aria-label="Section depth" min="1" max="99" value="50" hidden>
 <label class="tissueOpacity">Opacity<input type="range" min="10" max="100" value="100" id="tissueOpacity"></label>
 <p id="partNote"></p>`;
 stage.append(inspector);
 const choice=$('#partChoice'),slider=$('#cutDepth');
 const notes={
  Heart:'Select a chamber or vessel to inspect it.',
  'Left ventricle':'Pumps blood into the aorta for systemic circulation.',
  'Right ventricle':'Pumps blood toward the lungs through the pulmonary trunk.',
  'Right atrium':'Receives blood returning from the body.',
  'Left atrium':'Receives oxygenated blood from the pulmonary veins.',
  'Ascending aorta':'Carries blood from the left ventricle toward the aortic arch.',
  'Pulmonary trunk':'Divides into the left and right pulmonary arteries.',
  Lungs:'Choose a lung lobe or follow a bronchial branch.',
  Trachea:'Carries air from the larynx to the main bronchi.',
  Liver:'Explore the liver segments and related biliary structures.',
  Kidneys:'Inspect either kidney or trace a ureter toward the bladder.',
  Stomach:'Inspect the stomach wall, mucosa or oesophagus.',
  Intestines:'Explore the small bowel and individual sections of the colon.',
  Pancreas:'Inspect the gland or its ducts.',
  Thyroid:'The thyroid produces hormones that regulate metabolism.',
  Bladder:'The urinary bladder stores urine before it leaves the body.',
  Prostate:'The prostate lies below the bladder and surrounds the proximal urethra.'
 };
 function partName(entry){
   return entry.name.replace(/^(.*)\.([lr])$/i,(_,name,side)=>(side==='l'?'Left ':'Right ')+name.toLowerCase());
 }
 function updateInspector(){
   if(!chosen)return;
   const group=all.filter(e=>e.mesh.userData.region===chosen).sort((a,b)=>a.name.localeCompare(b.name));
   choice.replaceChildren(new Option('Explore parts ('+group.length+')',''));
   for(const e of group)choice.add(new Option(partName(e),String(e.mesh.id)));
   choice.value=part?String(part.mesh.id):'';
   $('#whole').hidden=!part;
   $('#partNote').textContent=notes[part?part.name:chosen]||(part?partName(part):'');
   $('.labTitle h1').textContent=part?partName(part):chosen;
   $('.labTitle h1').title=$('.labTitle h1').textContent;
   $('#overview').textContent=part?'← '+chosen:'← Body overview';
 }
 $('#tissueOpacity').oninput=e=>{opacity=Number(e.target.value)/100;applyFocus()};
 function cut(enabled){
   const box=part?new THREE.Box3().setFromObject(part.mesh):anchors[chosen];
   if(enabled&&box){
     const dir=engine.camera.position.clone().sub(engine.controls.target).normalize();
     const center=box.getCenter(new THREE.Vector3());
     const half=box.getSize(new THREE.Vector3()).multiplyScalar(.5);
     const extent=Math.abs(dir.x)*half.x+Math.abs(dir.y)*half.y+Math.abs(dir.z)*half.z;
     section={plane:new THREE.Plane(dir.clone().negate(),dir.dot(center)),base:dir.dot(center),extent};
   }else section=null;
   slider.hidden=!section;slider.value=50;
   $('#slice').setAttribute('aria-pressed',!!section);
   for(const m of new Set(all.map(e=>e.mesh.material))){
     if(m.isShaderMaterial)continue;
     m.clippingPlanes=section?[section.plane]:null;
     m.side=section?THREE.DoubleSide:THREE.FrontSide;
     m.needsUpdate=true;
   }
   engine?.markDirty();
 }
 $('#slice').onclick=()=>cut(!section);
 slider.oninput=()=>{
   if(!section)return;
   section.plane.constant=section.base+section.extent*(Number(slider.value)/50-1);
   engine.markDirty();
 };
 function release(){
   if(section)cut(false);
   if(!part)return;
   part.mesh.material.dispose();
   part.mesh.material=part.original;
   part=null;
 }
 function inspect(entry){
   if(!entry)return;
   release();rotate(false);
   const mesh=entry.mesh;
   part={...entry,original:mesh.material};
   mesh.material=part.original.clone();
   mesh.material.onBeforeCompile=part.original.onBeforeCompile;
   mesh.material.emissive.copy(mesh.material.color).multiplyScalar(.08);
   const sphere=new THREE.Box3().setFromObject(mesh).getBoundingSphere(new THREE.Sphere());
   const {camera,controls,startOrbitAnim}=engine;
   const dir=camera.position.clone().sub(controls.target).normalize();
   controls.minDistance=Math.max(.004,sphere.radius*.12);
   startOrbitAnim(sphere.center,dir,Math.max(.025,sphere.radius*4/Math.min(camera.aspect,1)),780);
   updateInspector();applyFocus();leaders();
 }
 function pick(mesh){
   const region=mesh.userData.region;
   if(region!==chosen)return select(region);
   inspect(all.find(e=>e.mesh===mesh));
 }
 choice.onchange=()=>choice.value?inspect(all.find(e=>e.mesh.id===Number(choice.value))):select(chosen);
 $('#whole').onclick=()=>select(chosen);
 $('#overview').onclick=()=>select(part?chosen:'');
 function material(id,raw,kind,obj){
   let name=names.find(n=>(n!=='Brain'||id==='nervous')&&regions[n][2].test(raw))||defs.find(d=>d[1].test(raw))?.[0];
   if(name==='Brain'&&(id!=='nervous'||/spinocerebellar/i.test(raw)))name=null;
   const skin=id==='integumentary';
   if(id==='skeletal'){
     obj.userData.skipPick=true;
     if(!mats.has('bone'))mats.set('bone',new THREE.MeshStandardMaterial({color:0xb8dced,roughness:.8,transparent:true,opacity:.65}));
     return mats.get('bone');
   }
   if(!name&&!skin)obj.visible=false;
   obj.userData.region=name;
   let color=regions[name]?.[1]||'#8fe5ff';
   if(kind==='artery')color='#de3049';
   if(kind==='vein'||/pulmonary artery|pulmonary trunk/i.test(raw))color='#426bde';
   if(/bronch|trachea/i.test(raw))color='#7af0ff';
   if(/jejunum|duodenum/i.test(raw))color='#ec755d';
   if(/gallbladder|bile/i.test(raw))color='#61c776';
   if(/kidney/i.test(raw))color='#af2e49';
   if(/liver/i.test(raw))color='#cd5720';
   if(/ventricle|atrium/i.test(raw))color='#e3223c';
   if(name==='Brain'&&/sulcus/i.test(raw))color='#aa695e';
   if(kind==='lung')color='#1588d6';
   obj.userData.peripheral=name==='Heart'&&/iliac|renal|carotid|subclavian|abdominal aorta/i.test(raw);
   const key=skin?'shell':color+name+obj.userData.peripheral;
   if(!mats.has(key)){
    const params={color,roughness:name==='Brain'?.52:.38,metalness:0,envMapIntensity:.5};
    let m=engine.isMobile||engine.software ? new THREE.MeshStandardMaterial(params) : new THREE.MeshPhysicalMaterial({...params,clearcoat:.19,clearcoatRoughness:.32});
    m.userData.tissue=name;
    if(skin){
     m=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{opacity:{value:1}},
      vertexShader:`varying vec3 N;varying vec3 V;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.); V=-p.xyz; N=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec3 N;varying vec3 V;uniform float opacity;
      void main(){vec3 n=normalize(N);float f=1.-max(dot(normalize(V),n),0.);
       float edge=pow(f,2.1); float l=max(0.,dot(n,normalize(vec3(-.6,1.,.3))));
       vec3 c=mix(vec3(.16,.48,.71),vec3(.63,.95,1.),edge);
       gl_FragColor=vec4(c,opacity*(.052+.13*l+.60*edge));}`
     });
    }else{
     m.color.convertSRGBToLinear();
     if(kind==='lung')m.color.setHex(0x075cb5);
     m.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 tissuePoint;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntissuePoint=position;');
      s.fragmentShader='varying vec3 tissuePoint;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        vec3 cell=floor(tissuePoint*1800.);
        float grain=fract(sin(dot(mod(cell,512.),vec3(17.1,39.7,11.3)))*1425.12)-.5;
        float scale=1.-smoothstep(.0003,.0018,length(fwidth(tissuePoint)));
        roughnessFactor+=.12*grain*scale;
        diffuseColor.rgb*=1.+.095*grain*scale;`)
        .replace('#include <output_fragment>',`float rim=pow(1.0-max(0.0,dot(normal,normalize(vViewPosition))),2.6);
         outgoingLight+=rim*(diffuseColor.rgb*.64+vec3(.035,.12,.18));
         #include <output_fragment>`);
     };
    }
    mats.set(key,m);
   }
   if(skin){obj.userData.skipPick=true;obj.renderOrder=5}
   return mats.get(key);
 }
 function loaded(layer){
   if(layer.systemId==='skeletal')return;
   for(const entry of layer.meshes){
     const n=entry.mesh.userData.region;
     if(!entry.mesh.visible)continue;
     all.push(entry);
     if(n&&anatomy[n]?.includes(entry.name)){anchors[entry.name]=new THREE.Box3().setFromObject(entry.mesh);landmark(entry.mesh,anchors[entry.name],entry.name)}
     if(n&&regions[n][2].test(entry.name)){
       const a=anchors[n]??=new THREE.Box3();
       a.expandByObject(entry.mesh);
     }
   }
   if(waiting&&anchors[waiting])select(waiting);
   else {applyFocus();updateInspector();if(section)cut(true)}
   leaders();
 }
 function applyFocus(){
   if(!engine)return;
   for(const entry of all){
    const mesh=entry.mesh,n=mesh.userData.region;
    const shell=!n,dim=part?mesh!==part.mesh:chosen&&(n!==chosen||mesh.userData.peripheral);
    // Avoid overdraw from hundreds of translucent cortical folds in close-ups.
    const deepFocus=part && (chosen==='Brain'||engine.software||engine.isMobile);
    mesh.visible=!(dim&&(isolated||(deepFocus&&n==='Brain')||(chosen==='Brain'&&n&&n!=='Brain')));
    const m=mesh.material;
    if(shell){m.uniforms.opacity.value=chosen?.35:1;continue}
    const lung=/lobe of .*lung/i.test(entry.name);
    const transparent=!!dim||(!part&&lung)||opacity<1;
    if(m.transparent!==transparent){m.transparent=transparent;m.needsUpdate=true}
    m.opacity=dim ? (part && part.mesh.userData.region===n ? .115 : .042) : opacity*(!part && lung ? .67 : 1);m.depthWrite=!transparent;
    mesh.renderOrder=dim?0:2;
   }
   $('#isolate').textContent=isolated?'Show context':part?'Isolate part':'Isolate organ';
   engine.rebuildPickable();
 }
 function home(instant=false){
   if(!engine)return;
   const {camera,controls,startOrbitAnim}=engine;
   const center=new THREE.Vector3(0,1.245,0),dir=new THREE.Vector3(0,0,1);
   const dist=Math.max(1.47,.84/camera.aspect);
   if(instant){controls.target.copy(center);camera.position.copy(center).addScaledVector(dir,dist);controls.update()}
   else startOrbitAnim(center,dir,dist,800);
 }
 let requestBrain;
 function select(n){
   sheet(false);rotate(false);waiting='';
   if(n&&!anchors[n]){waiting=n;if(n==='Brain')requestBrain();feedback('Loading '+n.toLowerCase()+'…');return}
   release();opacity=$('#look')?.value==='X-ray'?.13:1;$('#tissueOpacity').value=Math.round(opacity*100);chosen=n;isolated=false;
   if(engine)engine.controls.minDistance=.04;
   updateInspector();
   if(!n){
     $('.labTitle h1').textContent='Body overview';
     $('.labTitle h1').removeAttribute('title');
   }
   $('#overview').hidden=!n;
   document.body.classList.toggle('focused',!!n);
   document.querySelectorAll('[data-region]').forEach(el=>el.classList.toggle('picked',!!n&&el.dataset.region===n));
   const reading=$('#readings .picked');
   if(reading&&innerWidth>970)reading.scrollIntoView({block:'nearest'});
   if(!n)home();
   else{
    const sphere=anchors[n].getBoundingSphere(new THREE.Sphere());
    let dir=new THREE.Vector3(.18,.06,n==='Kidneys'?-1:1);
    engine.startOrbitAnim(sphere.center,dir,Math.max(.07,sphere.radius*4.25/Math.min(engine.camera.aspect,1)),930);
   }
   applyFocus();leaders();
 }
 function leaders(){
   $('#leaders').replaceChildren();
   let list=results.length?[...new Set(results.map(r=>r.region).filter(Boolean))]:order;
   if(chosen)list=part?[chosen]:[chosen,...(anatomy[chosen]||[])];
   for(const n of list){
     if(!anchors[n])continue;
     const b=document.createElement('button');
     b.dataset.name=n;
     b.classList.toggle('detail',n!==chosen&&!!chosen);
     const flagged=r=>['High','Low'].includes(r.status);
     const data=results.filter(r=>r.region===n).sort((a,b)=>Number(flagged(b))-Number(flagged(a)));
     const deep=!chosen&&data.length&&['Kidneys','Pancreas'].includes(n);
     let caption=data.length?data[0].test+'  '+data[0].value+' '+data[0].unit+(data.length>1?' +'+(data.length-1):''):'';
     b.innerHTML='<strong></strong><small></small><i></i>';
     b.firstChild.textContent=deep?n+' · deep':n.replace(/\.l$/,' (L)').replace(/\.r$/,' (R)');b.children[1].textContent=caption;
     if(data.some(flagged))b.classList.add('flagged');
     if(regions[n])b.onclick=()=>select(n);
     else b.onclick=()=>inspect(all.find(e=>e.name===n));
     $('#leaders').append(b);
   }
   engine?.markDirty();
 }
 const _projPt=new THREE.Vector3();
 function project(){
   const el=$('#leaders'),w=engine.renderer.domElement.clientWidth,h=engine.renderer.domElement.clientHeight;
   if(!w||!h)return;
   const points=[];
   for(const b of el.children){
    const n=b.dataset.name,box=anchors[n];
    if(!box){b.hidden=true;continue}
    const pt=surface[n]?_projPt.copy(surface[n]):box.getCenter(_projPt);
    if(n==='Lungs'||n==='Kidneys')pt.x=box.min.x*.57;
    if(n==='Heart')pt.x+=.018;
    pt.project(engine.camera);
    let x=(pt.x+1)*w/2,y=(1-pt.y)*h/2;
    if(chosen===n){b.hidden=!results.some(r=>r.region===n);b.style.left='50%';continue}
    const narrow=w<660;
    const right=chosen?x>w/2:['Thyroid','Stomach','Heart','Bladder','Pancreas','Prostate'].includes(n);
    const end=w*(right?(narrow?.76:.73):(narrow?.24:.27));
    b.hidden=!!section||pt.z>1||pt.z< -1||x<0||x>w||y<36||y>h-45||Math.abs(end-x)<10||right!==(end>x)||
      (narrow&&(!results.length&&!chosen&&['Bladder','Thyroid'].includes(n)||chosen&&n.length>17));
    if(!b.hidden)points.push({b,x,y,end,right});
   }
   for(const side of [true,false]){
     let last=side?36:(chosen?Math.min(270,h*.38):96);
     const gap=results.length&&!chosen?(w<660?76:54):40;
     for(const {b,x,y,end,right} of points.filter(p=>p.right===side).sort((a,b)=>a.y-b.y)){
       const top=Math.max(last,y);
       last=top+gap;
       b.hidden=top>h-(w<660?125:72);
       b.classList.toggle('east',right);
       b.style.setProperty('--len',Math.hypot(end-x,top-y)+'px');
       b.style.setProperty('--angle',Math.atan((y-top)/(x-end))+'rad');
       b.style.left=end+'px';b.style.top=top+'px';
     }
   }
 }
 return {material,loaded,home,select,pick,project,regions,sheet,
   visit(region,name){
     if(!anchors[region]){select(region);return false}
     select(region);
     if(name){
       const e=all.find(e=>e.mesh.userData.region===region&&e.name===name);
       if(!e)return false;
       inspect(e);
     }
     return true;
   },
   ready:n=>!!anchors[n],
   connect(e){engine=e},
  report(rows){results=rows;select('')},
  load(systems,ensure){
   window.radiograph=on=>{
     ensure(systems.find(s=>s.id==='skeletal'),on);
     opacity=on?.13:Number($('#tissueOpacity').value)/100;
     applyFocus();
   };
   requestBrain=()=>ensure(systems.find(s=>s.id==='nervous'),true);
   for(const id of ['digestive','respiratory','urogenital','integumentary','cardiovascular'])ensure(systems.find(s=>s.id===id),true);
   const organ=new URLSearchParams(location.search).get('organ');
   if(names.includes(organ))select(organ);
  }
 };
})();
