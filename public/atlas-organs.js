// Individual Organ Analysis mode for Anatomy Atlas (mirrors Lab Explorer interaction)
window.setupAtlasOrgans = function setupAtlasOrgans(systems, ensure, openQuickInfo) {
  if (window.labScene) return;

  const regions = {
    Brain: ['Nervous', '#de9989', /gyrus|gyri|sulcus|hippocampus|^pons\.|^thalamus\.|^midbrain\.|cerebell|lobule|telencephalon|precuneus|insula|caudate nucleus|amygdala|hypothalamus|corpus callosum/i],
    Heart: ['Cardiovascular', '#ff667c', /^(left|right) (atrium|ventricle)$/i],
    Lungs: ['Respiratory', '#61c7ff', /lobe of .*lung/i],
    Liver: ['Digestive', '#ffab66', /^liver$/i],
    Stomach: ['Digestive', '#41e4cd', /^stomach$/i],
    Kidneys: ['Urinary', '#fa8198', /kidney/i],
    Pancreas: ['Digestive', '#ffbf67', /^pancreas$/i],
    Thyroid: ['Endocrine', '#c399ff', /^thyroid gland$/i],
    Intestines: ['Digestive', '#d398ff', /jejunum| colon$/i],
    Bladder: ['Urinary', '#ffbc6d', /^urinary bladder$/i],
    Prostate: ['Reproductive', '#e79765', /^prostate$/i]
  };
  const defs = [
    ['Heart', /coronary|interventricular|cardiac vein|ventricle|atrium|atrial|aorta|pulmonary|vena cava|valve|papillary|aortic arch|carotid|subclavian|iliac artery|renal (artery|vein)/i],
    ['Lungs', /bronch|trachea|mucosa of nasal cavity/i],
    ['Stomach', /oesophagus|mucosa of stomach/i],
    ['Liver', /liver|bile duct|gallbladder/i],
    ['Kidneys', /ureter|suprarenal/i],
    ['Pancreas', /pancreatic/i],
    ['Intestines', /duodenum|vermiform/i]
  ];
  const anatomy = {
    Brain: ['Superior frontal gyrus.l', 'Middle temporal gyrus.r'],
    Heart: ['Ascending aorta', 'Pulmonary trunk', 'Right ventricle', 'Left ventricle'],
    Lungs: ['Trachea', 'Superior lobe of right lung', 'Inferior lobe of left lung'],
    Kidneys: ['Right kidney', 'Left kidney'],
    Intestines: ['Transverse colon', 'Descending colon', 'Jejunum', 'Ascending colon']
  };
  const notes = {
    Brain: 'Explore lobes, gyri, sulci and deep structures of the brain.',
    Heart: 'Select a chamber or vessel to inspect it.',
    'Left ventricle': 'Pumps blood into the aorta for systemic circulation.',
    'Right ventricle': 'Pumps blood toward the lungs through the pulmonary trunk.',
    'Right atrium': 'Receives blood returning from the body.',
    'Left atrium': 'Receives oxygenated blood from the pulmonary veins.',
    'Ascending aorta': 'Carries blood from the left ventricle toward the aortic arch.',
    'Pulmonary trunk': 'Divides into the left and right pulmonary arteries.',
    Lungs: 'Choose a lung lobe or follow a bronchial branch.',
    Trachea: 'Carries air from the larynx to the main bronchi.',
    Liver: 'Explore the liver segments and related biliary structures.',
    Kidneys: 'Inspect either kidney or trace a ureter toward the bladder.',
    Stomach: 'Inspect the stomach wall, mucosa or oesophagus.',
    Intestines: 'Explore the small bowel and individual sections of the colon.',
    Pancreas: 'Inspect the gland or its ducts.',
    Thyroid: 'The thyroid produces hormones that regulate metabolism.',
    Bladder: 'The urinary bladder stores urine before it leaves the body.',
    Prostate: 'The prostate lies below the bladder and surrounds the proximal urethra.'
  };
  const representative = {
    Brain: 'Superior frontal gyrus.l',
    Heart: 'Left ventricle',
    Lungs: 'Superior lobe of right lung',
    Liver: 'liver',
    Stomach: 'stomach',
    Kidneys: 'Right kidney',
    Pancreas: 'pancreas',
    Thyroid: 'thyroid gland',
    Intestines: 'Transverse colon',
    Bladder: 'urinary bladder',
    Prostate: 'prostate'
  };
  const coreSystems = ['digestive', 'respiratory', 'urogenital', 'integumentary', 'cardiovascular'];
  const order = ['Brain', 'Thyroid', 'Lungs', 'Heart', 'Liver', 'Stomach', 'Intestines', 'Bladder'];
  const names = Object.keys(regions);

  const stage = $('#atlas');
  const leftPanel = $('.panel-left');

  // 1. Entry controls in Atlas UI (left panel button + right toolbar icon button)
  const launchBtn = document.createElement('button');
  launchBtn.id = 'atlasOrgansLaunch';
  launchBtn.type = 'button';
  launchBtn.innerHTML = icons.activity + '<span>Analyse organs</span>' + icons['chevron-right'];
  launchBtn.title = 'Inspect each organ individually with isolated view, parts explorer & section cut';
  leftPanel.querySelector('.heading').after(launchBtn);

  const tbBtn = document.createElement('button');
  tbBtn.id = 'btn-organs';
  tbBtn.type = 'button';
  tbBtn.className = 'tbtn';
  tbBtn.title = 'Analyse organs individually';
  tbBtn.setAttribute('aria-label', 'Analyse organs individually');
  tbBtn.innerHTML = icons.activity;
  const separateBtn = $('#separate');
  if (separateBtn) separateBtn.before(tbBtn);
  else $('.toolbar').prepend(tbBtn);

  // 2. Organ analysis overlay UI inside #atlas
  stage.insertAdjacentHTML('beforeend', `
    <div id="atlasOrganTitle" class="ao-only">
      <p class="eyebrow"><i></i>ORGAN ANALYSIS</p>
      <h1 id="aoHeading">All organs</h1>
      <button type="button" id="aoBackBtn" hidden>${icons['arrow-left']} All organs</button>
    </div>
    <div id="atlasLeaders" class="ao-only"></div>
    <aside id="atlasOrgansPanel" class="glass ao-only" aria-label="Analyse organs">
      <div class="ao-head">
        <h2>${icons.activity} Analyse organs</h2>
        <button type="button" id="aoCloseBtn" title="Back to Anatomy Atlas" aria-label="Back to Anatomy Atlas">${icons.x}</button>
      </div>
      <p class="ao-sub">Select an organ to focus, explore substructures, isolate or slice individually.</p>
      <div id="aoOrganList"></div>
      <button type="button" id="aoExitFooter">${icons['arrow-left']} Back to Anatomy Atlas</button>
    </aside>
    <div id="atlasOrganNav" class="glass ao-only">
      <button type="button" id="aoPrev" aria-label="Previous organ" title="Previous organ">${icons['chevron-left']}</button>
      <button type="button" id="aoIsolate">Isolate organ</button>
      <button type="button" id="aoNext" aria-label="Next organ" title="Next organ">${icons['chevron-right']}</button>
    </div>
    <div id="atlasInspector" class="glass ao-only">
      <select id="aoPartChoice" aria-label="Inspect a structure"></select>
      <div class="ao-part-actions">
        <button type="button" id="aoSlice" aria-pressed="false">${icons['scan-line']} Section</button>
        <button type="button" id="aoWhole" hidden>${icons['arrow-left']} Whole organ</button>
      </div>
      <input type="range" id="aoCutDepth" aria-label="Section depth" min="1" max="99" value="50" hidden>
      <label class="ao-opacity">Opacity<input type="range" min="10" max="100" value="100" id="aoTissueOpacity"></label>
      <p id="aoPartNote"></p>
      <button type="button" id="aoStudyBtn">${icons['file-text']} Study details</button>
    </div>
  `);

  const listEl = $('#aoOrganList');
  for (const name of names) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.aoRegion = name;
    b.innerHTML = '<i style="--organ:' + regions[name][1] + '"></i>' + name + '<small>' + regions[name][0] + '</small>' + icons['chevron-right'];
    b.onclick = () => select(name);
    listEl.append(b);
  }

  const choice = $('#aoPartChoice');
  const cutSlider = $('#aoCutDepth');
  const opSlider = $('#aoTissueOpacity');

  // 3. State
  let active = false;
  let chosen = '';
  let waiting = '';
  let isolated = false;
  let opacity = 1;
  let part = null;
  let section = null;
  let snapshot = null;

  const origState = new Map(); // mesh -> { material, visible, renderOrder, skipPick }
  const organMats = new Map(); // key -> THREE.Material
  const registeredLayers = new Set();
  const allEntries = [];
  const anchors = {};
  const surface = {};

  function getEngine() {
    return window.studio?.engine || null;
  }

  function formatPartName(name) {
    return String(name || '').replace(/^(.*)\.([lr])$/i, (_, base, side) => (side === 'l' ? 'Left ' : 'Right ') + base.toLowerCase());
  }

  function classifyKind(sysId, raw) {
    if (sysId === 'cardiovascular') {
      if (/vein|vena cava|sinus|atrium/i.test(raw) && !/pulmonary vein/i.test(raw)) return 'vein';
      if (/artery|aorta|coronary|pulmonary trunk/i.test(raw)) return 'artery';
      return 'heart';
    }
    if (sysId === 'respiratory' && /lobe of .*lung/i.test(raw)) return 'lung';
    return '';
  }

  function resolveRegion(sysId, raw) {
    let name = names.find(n => (n !== 'Brain' || sysId === 'nervous') && regions[n][2].test(raw))
      || defs.find(d => d[1].test(raw))?.[0] || null;
    if (name === 'Brain' && (sysId !== 'nervous' || /spinocerebellar/i.test(raw))) name = null;
    return name;
  }

  function getOrganMaterial(engine, sysId, raw, obj) {
    const name = resolveRegion(sysId, raw);
    const kind = classifyKind(sysId, raw);
    const skin = sysId === 'integumentary';
    const peripheral = name === 'Heart' && /iliac|renal|carotid|subclavian|abdominal aorta/i.test(raw);
    obj.userData.aoRegion = name;
    obj.userData.aoPeripheral = peripheral;

    let color = regions[name]?.[1] || '#8fe5ff';
    if (kind === 'artery') color = '#de3049';
    if (kind === 'vein' || /pulmonary artery|pulmonary trunk/i.test(raw)) color = '#426bde';
    if (/bronch|trachea/i.test(raw)) color = '#7af0ff';
    if (/jejunum|duodenum/i.test(raw)) color = '#ec755d';
    if (/gallbladder|bile/i.test(raw)) color = '#61c776';
    if (/kidney/i.test(raw)) color = '#af2e49';
    if (/liver/i.test(raw)) color = '#cd5720';
    if (/ventricle|atrium/i.test(raw)) color = '#e3223c';
    if (name === 'Brain' && /sulcus/i.test(raw)) color = '#aa695e';
    if (kind === 'lung') color = '#1588d6';

    const key = skin ? 'shell' : color + '|' + (name || '') + '|' + peripheral + '|' + kind;
    if (!organMats.has(key)) {
      let m;
      if (skin) {
        m = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { opacity: { value: 1 } },
          vertexShader: `varying vec3 N;varying vec3 V;
          void main(){vec4 p=modelViewMatrix*vec4(position,1.); V=-p.xyz; N=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
          fragmentShader: `varying vec3 N;varying vec3 V;uniform float opacity;
          void main(){vec3 n=normalize(N);float f=1.-max(dot(normalize(V),n),0.);
           float edge=pow(f,2.1); float l=max(0.,dot(n,normalize(vec3(-.6,1.,.3))));
           vec3 c=mix(vec3(.16,.48,.71),vec3(.63,.95,1.),edge);
           gl_FragColor=vec4(c,opacity*(.052+.13*l+.60*edge));}`
        });
      } else {
        const params = { color, roughness: name === 'Brain' ? 0.52 : 0.38, metalness: 0, envMapIntensity: 0.5 };
        m = (engine.isMobile || engine.software)
          ? new THREE.MeshStandardMaterial(params)
          : new THREE.MeshPhysicalMaterial({ ...params, clearcoat: 0.19, clearcoatRoughness: 0.32 });
        m.userData.tissue = name;
        m.color.convertSRGBToLinear();
        if (kind === 'lung') m.color.setHex(0x075cb5);
        m.onBeforeCompile = s => {
          s.vertexShader = 'varying vec3 tissuePoint;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntissuePoint=position;');
          s.fragmentShader = 'varying vec3 tissuePoint;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
            vec3 cell=floor(tissuePoint*1800.);
            float grain=fract(sin(dot(mod(cell,512.),vec3(17.1,39.7,11.3)))*1425.12)-.5;
            float scale=1.-smoothstep(.0003,.0018,length(fwidth(tissuePoint)));
            roughnessFactor+=.12*grain*scale;
            diffuseColor.rgb*=1.+.095*grain*scale;`)
            .replace('#include <output_fragment>', `float rim=pow(1.0-max(0.0,dot(normal,normalize(vViewPosition))),2.6);
             outgoingLight+=rim*(diffuseColor.rgb*.64+vec3(.035,.12,.18));
             #include <output_fragment>`);
        };
      }
      organMats.set(key, m);
    }
    return { mat: organMats.get(key), name, skin };
  }

  function landmark(mesh, box, name) {
    const pos = mesh.geometry?.attributes?.position;
    if (!pos) return;
    const center = box.getCenter(new THREE.Vector3());
    const p = new THREE.Vector3();
    const best = new THREE.Vector3();
    if (name === 'Ascending aorta') {
      center.x = box.min.x;
      center.y = box.max.y * 0.35 + center.y * 0.65;
    }
    center.z = box.max.z;
    let d = Infinity;
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      const v = p.distanceToSquared(center);
      if (v < d) { d = v; best.copy(p); }
    }
    if (d < Infinity) surface[name] = best;
  }

  function registerLayer(layer) {
    const engine = getEngine();
    if (!engine || !layer || !layer.meshes?.length || registeredLayers.has(layer.systemId)) return;
    if (!coreSystems.includes(layer.systemId) && layer.systemId !== 'nervous') return;
    registeredLayers.add(layer.systemId);
    for (const entry of layer.meshes) {
      const mesh = entry.mesh;
      if (!origState.has(mesh)) {
        origState.set(mesh, {
          material: mesh.material,
          visible: mesh.visible,
          renderOrder: mesh.renderOrder,
          skipPick: mesh.userData.skipPick
        });
      }
      const { mat, name, skin } = getOrganMaterial(engine, layer.systemId, entry.name, mesh);
      if (!name && !skin) {
        mesh.visible = false;
        continue;
      }
      mesh.material = mat;
      if (skin) {
        mesh.userData.skipPick = true;
        mesh.renderOrder = 5;
      }
      allEntries.push(entry);
      mesh.updateWorldMatrix(true, false);
      if (name && anatomy[name]?.includes(entry.name)) {
        anchors[entry.name] = new THREE.Box3().setFromObject(mesh);
        landmark(mesh, anchors[entry.name], entry.name);
      }
      if (name && regions[name][2].test(entry.name)) {
        const a = (anchors[name] ??= new THREE.Box3());
        a.expandByObject(mesh);
      }
    }
  }

  function onLayerLoaded(layer) {
    if (!active) return;
    if (!coreSystems.includes(layer.systemId) && layer.systemId !== 'nervous') {
      ensure(systems.find(s => s.id === layer.systemId), false);
      return;
    }
    registerLayer(layer);
    if (waiting && anchors[waiting]) {
      select(waiting);
    } else {
      applyFocus();
      updateInspector();
      if (section) cut(true);
      leaders();
    }
  }

  function cut(enabled) {
    const engine = getEngine();
    if (!engine) return;
    const box = part ? new THREE.Box3().setFromObject(part.mesh) : anchors[chosen];
    if (enabled && box && !box.isEmpty()) {
      const dir = engine.camera.position.clone().sub(engine.controls.target).normalize();
      const center = box.getCenter(new THREE.Vector3());
      const half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
      const extent = Math.abs(dir.x) * half.x + Math.abs(dir.y) * half.y + Math.abs(dir.z) * half.z;
      section = { plane: new THREE.Plane(dir.clone().negate(), dir.dot(center)), base: dir.dot(center), extent };
    } else {
      section = null;
    }
    cutSlider.hidden = !section;
    cutSlider.value = 50;
    $('#aoSlice').setAttribute('aria-pressed', String(!!section));
    for (const m of new Set(allEntries.map(e => e.mesh.material))) {
      if (m.isShaderMaterial) continue;
      m.clippingPlanes = section ? [section.plane] : null;
      m.side = section ? THREE.DoubleSide : THREE.FrontSide;
      m.needsUpdate = true;
    }
    engine.markDirty();
  }

  function release() {
    if (section) cut(false);
    if (!part) return;
    part.mesh.material.dispose();
    part.mesh.material = part.original;
    part = null;
  }

  function updateInspector() {
    if (!chosen) return;
    const group = allEntries.filter(e => e.mesh.userData.aoRegion === chosen).sort((a, b) => a.name.localeCompare(b.name));
    choice.replaceChildren(new Option('Explore parts (' + group.length + ')', ''));
    for (const e of group) choice.add(new Option(formatPartName(e.name), String(e.mesh.id)));
    choice.value = part ? String(part.mesh.id) : '';
    $('#aoWhole').hidden = !part;
    $('#aoPartNote').textContent = notes[part ? part.name : chosen] || (part ? formatPartName(part.name) : '');
    const title = part ? formatPartName(part.name) : chosen;
    $('#aoHeading').textContent = title;
    $('#aoHeading').title = title;
    $('#aoBackBtn').textContent = part ? '← ' + chosen : '← All organs';
    $('#aoBackBtn').hidden = false;
  }

  function applyFocus() {
    const engine = getEngine();
    if (!engine || !active) return;
    for (const entry of allEntries) {
      const mesh = entry.mesh;
      const n = mesh.userData.aoRegion;
      const shell = !n;
      const dim = part ? mesh !== part.mesh : chosen && (n !== chosen || mesh.userData.aoPeripheral);
      const deepFocus = part && (chosen === 'Brain' || engine.software || engine.isMobile);
      mesh.visible = !(dim && (isolated || (deepFocus && n === 'Brain') || (chosen === 'Brain' && n && n !== 'Brain')));
      const m = mesh.material;
      if (shell) {
        if (m.uniforms?.opacity) m.uniforms.opacity.value = chosen ? 0.35 : 1;
        continue;
      }
      const lung = /lobe of .*lung/i.test(entry.name);
      const transparent = !!dim || (!part && lung) || opacity < 1;
      if (m.transparent !== transparent) {
        m.transparent = transparent;
        m.needsUpdate = true;
      }
      m.opacity = dim ? (part && part.mesh.userData.aoRegion === n ? 0.115 : 0.042) : opacity * (!part && lung ? 0.67 : 1);
      m.depthWrite = !transparent;
      mesh.renderOrder = dim ? 0 : 2;
    }
    $('#aoIsolate').textContent = isolated ? 'Show context' : (part ? 'Isolate part' : 'Isolate organ');
    engine.rebuildPickable();
  }

  function overviewCam(instant = false) {
    const engine = getEngine();
    if (!engine) return;
    const { camera, controls, startOrbitAnim } = engine;
    const center = new THREE.Vector3(0, 1.245, 0);
    const dir = new THREE.Vector3(0, 0, 1);
    const dist = Math.max(1.47, 0.84 / Math.max(camera.aspect, 0.4));
    if (instant) {
      controls.target.copy(center);
      camera.position.copy(center).addScaledVector(dir, dist);
      controls.update();
    } else {
      startOrbitAnim(center, dir, dist, 750);
    }
  }

  function inspect(entry) {
    const engine = getEngine();
    if (!engine || !entry) return;
    release();
    const rotBtn = $('#rotate'), speedBtn = $('#speed');
    if (rotBtn && speedBtn && !speedBtn.hidden) rotBtn.click();
    else window.studio?.rotate(0);
    const mesh = entry.mesh;
    part = { ...entry, original: mesh.material };
    mesh.material = part.original.clone();
    mesh.material.onBeforeCompile = part.original.onBeforeCompile;
    if (mesh.material.emissive) mesh.material.emissive.copy(mesh.material.color).multiplyScalar(0.08);
    const sphere = new THREE.Box3().setFromObject(mesh).getBoundingSphere(new THREE.Sphere());
    const { camera, controls, startOrbitAnim } = engine;
    const dir = camera.position.clone().sub(controls.target).normalize();
    controls.minDistance = Math.max(0.004, sphere.radius * 0.12);
    startOrbitAnim(sphere.center, dir, Math.max(0.025, sphere.radius * 4 / Math.min(camera.aspect, 1)), 760);
    updateInspector();
    applyFocus();
    leaders();
  }

  function select(n) {
    const engine = getEngine();
    if (!engine) return;
    if (!active) open(n);
    waiting = '';
    if (n && !anchors[n]) {
      waiting = n;
      if (n === 'Brain') ensure(systems.find(s => s.id === 'nervous'), true);
      else coreSystems.forEach(id => ensure(systems.find(s => s.id === id), true));
      feedback('Loading ' + n.toLowerCase() + '…');
      return;
    }
    release();
    opacity = 1;
    opSlider.value = 100;
    chosen = n || '';
    isolated = false;
    engine.controls.minDistance = 0.04;
    if (chosen) {
      updateInspector();
      const sphere = anchors[chosen].getBoundingSphere(new THREE.Sphere());
      const dir = new THREE.Vector3(0.18, 0.06, chosen === 'Kidneys' ? -1 : 1);
      engine.startOrbitAnim(sphere.center, dir, Math.max(0.07, sphere.radius * 4.25 / Math.min(engine.camera.aspect, 1)), 880);
    } else {
      $('#aoHeading').textContent = 'All organs';
      $('#aoHeading').removeAttribute('title');
      $('#aoBackBtn').hidden = true;
      overviewCam();
    }
    document.body.classList.toggle('ao-focused', !!chosen);
    listEl.querySelectorAll('[data-ao-region]').forEach(el => el.classList.toggle('picked', !!chosen && el.dataset.aoRegion === chosen));
    applyFocus();
    leaders();
  }

  function leaders() {
    const host = $('#atlasLeaders');
    host.replaceChildren();
    if (!active) return;
    const list = chosen ? (part ? [chosen] : [chosen, ...(anatomy[chosen] || [])]) : order;
    for (const n of list) {
      if (!anchors[n]) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.name = n;
      b.classList.toggle('detail', !!chosen && n !== chosen);
      b.innerHTML = '<strong></strong><i></i>';
      b.firstChild.textContent = formatPartName(n);
      if (regions[n]) b.onclick = () => select(n);
      else b.onclick = () => inspect(allEntries.find(e => e.name === n));
      host.append(b);
    }
    getEngine()?.markDirty();
  }

  const _projPt = new THREE.Vector3();
  function project() {
    if (!active) return;
    const engine = getEngine();
    if (!engine) return;
    const el = $('#atlasLeaders');
    const w = engine.renderer.domElement.clientWidth;
    const h = engine.renderer.domElement.clientHeight;
    if (!w || !h) return;
    const points = [];
    for (const b of el.children) {
      const n = b.dataset.name;
      const box = anchors[n];
      if (!box) { b.hidden = true; continue; }
      const pt = surface[n] ? _projPt.copy(surface[n]) : box.getCenter(_projPt);
      if (n === 'Lungs' || n === 'Kidneys') pt.x = box.min.x * 0.57;
      if (n === 'Heart') pt.x += 0.018;
      pt.project(engine.camera);
      const x = (pt.x + 1) * w / 2;
      const y = (1 - pt.y) * h / 2;
      if (chosen === n) { b.hidden = true; continue; }
      const narrow = w < 660;
      const right = chosen ? x > w / 2 : ['Thyroid', 'Stomach', 'Heart', 'Bladder', 'Pancreas', 'Prostate'].includes(n);
      const end = w * (right ? (narrow ? 0.76 : 0.72) : (narrow ? 0.24 : 0.28));
      b.hidden = !!section || pt.z > 1 || pt.z < -1 || x < 0 || x > w || y < 36 || y > h - 45
        || Math.abs(end - x) < 10 || right !== (end > x)
        || (narrow && (!chosen && ['Bladder', 'Thyroid'].includes(n) || chosen && n.length > 17));
      if (!b.hidden) points.push({ b, x, y, end, right });
    }
    for (const side of [true, false]) {
      let last = side ? 46 : (chosen ? Math.min(280, h * 0.38) : 112);
      const gap = 40;
      for (const { b, x, y, end, right } of points.filter(p => p.right === side).sort((a, b) => a.y - b.y)) {
        const top = Math.max(last, y);
        last = top + gap;
        b.hidden = top > h - (w < 660 ? 125 : 72);
        b.classList.toggle('east', right);
        b.style.setProperty('--len', Math.hypot(end - x, top - y) + 'px');
        b.style.setProperty('--angle', Math.atan((y - top) / (x - end)) + 'rad');
        b.style.left = end + 'px';
        b.style.top = top + 'px';
      }
    }
  }

  function open(initialOrgan = '') {
    const engine = getEngine();
    if (!engine) return;
    if (active) {
      if (initialOrgan) select(initialOrgan);
      return;
    }
    if (document.querySelector('#separate.active')) separateSystems(false);
    window.__clearSelection?.();
    snapshot = {
      systems: systems.map(s => ({ sys: s, visible: s.visible, opacity: s.opacity })),
      autoLabels: $('#btn-autolabels')?.classList.contains('active') ?? true,
      camPos: engine.camera.position.clone(),
      camTarget: engine.controls.target.clone(),
      minDist: engine.controls.minDistance
    };
    active = true;
    document.body.classList.add('atlas-organs');
    tbBtn.classList.add('active');
    launchBtn.classList.add('active');
    $('#planes-pop')?.classList.remove('open');
    $('#btn-planes')?.classList.remove('active');
    $('#live-card')?.classList.remove('open');
    window.setAutoLabels?.(false);

    // Ensure core visceral systems are shown; hide skeletal/muscular/joints/lymphatic for clear organ analysis
    for (const s of systems) {
      const want = coreSystems.includes(s.id) || (initialOrgan === 'Brain' && s.id === 'nervous');
      ensure(s, want);
      if (want && engine.layers[s.id]?.meshes?.length) registerLayer(engine.layers[s.id]);
    }
    // Check if core layers already have anchors
    if (initialOrgan) {
      select(initialOrgan);
    } else {
      chosen = '';
      isolated = false;
      opacity = 1;
      opSlider.value = 100;
      $('#aoHeading').textContent = 'All organs';
      $('#aoBackBtn').hidden = true;
      document.body.classList.remove('ao-focused');
      listEl.querySelectorAll('[data-ao-region]').forEach(el => el.classList.remove('picked'));
      overviewCam();
      applyFocus();
      leaders();
    }
  }

  function close() {
    if (!active) return;
    const engine = getEngine();
    release();
    active = false;
    waiting = '';
    chosen = '';
    isolated = false;
    document.body.classList.remove('atlas-organs', 'ao-focused');
    tbBtn.classList.remove('active');
    launchBtn.classList.remove('active');
    $('#atlasLeaders').replaceChildren();

    // Restore every mesh's original Atlas material & state verbatim
    for (const [mesh, st] of origState.entries()) {
      mesh.material = st.material;
      mesh.visible = st.visible;
      mesh.renderOrder = st.renderOrder;
      mesh.userData.skipPick = st.skipPick;
      delete mesh.userData.aoRegion;
      delete mesh.userData.aoPeripheral;
    }
    origState.clear();
    for (const m of organMats.values()) m.dispose();
    organMats.clear();
    registeredLayers.clear();
    allEntries.length = 0;
    for (const k of Object.keys(anchors)) delete anchors[k];
    for (const k of Object.keys(surface)) delete surface[k];

    if (snapshot) {
      for (const item of snapshot.systems) {
        ensure(item.sys, item.visible);
        item.sys.opacity = item.opacity;
        window.setSystemOpacity?.(item.sys.id, item.opacity);
      }
      window.setAutoLabels?.(snapshot.autoLabels);
      if (engine) {
        engine.controls.minDistance = snapshot.minDist;
        engine.controls.target.copy(snapshot.camTarget);
        engine.camera.position.copy(snapshot.camPos);
        engine.controls.update();
      }
      snapshot = null;
    }
    window.refreshAtlas?.();
    engine?.markDirty();
  }

  function pick(mesh) {
    if (!active || !mesh) return;
    const region = mesh.userData.aoRegion;
    if (!region) return;
    if (region !== chosen) return select(region);
    inspect(allEntries.find(e => e.mesh === mesh));
  }

  function hoverLabel(mesh) {
    if (!active || !mesh) return null;
    const region = mesh.userData.aoRegion;
    if (!region) return null;
    const raw = mesh.userData.meshName || mesh.name || '';
    if (chosen === region) return { title: formatPartName(raw), sub: region + ' · Click to inspect' };
    return { title: region, sub: regions[region]?.[0] + ' · Click to analyse' };
  }

  // Wire UI controls
  launchBtn.onclick = () => active ? close() : open();
  tbBtn.onclick = () => active ? close() : open();
  $('#aoCloseBtn').onclick = close;
  $('#aoExitFooter').onclick = close;
  $('#aoBackBtn').onclick = () => select(part ? chosen : '');
  $('#aoPrev').onclick = () => select(names[(names.indexOf(chosen) + names.length - 1) % names.length]);
  $('#aoNext').onclick = () => select(names[(names.indexOf(chosen) + 1) % names.length]);
  $('#aoIsolate').onclick = () => { isolated = !isolated; applyFocus(); };
  choice.onchange = () => choice.value ? inspect(allEntries.find(e => e.mesh.id === Number(choice.value))) : select(chosen);
  $('#aoWhole').onclick = () => select(chosen);
  $('#aoSlice').onclick = () => cut(!section);
  cutSlider.oninput = () => {
    if (!section) return;
    section.plane.constant = section.base + section.extent * (Number(cutSlider.value) / 50 - 1);
    getEngine()?.markDirty();
  };
  opSlider.oninput = e => { opacity = Number(e.target.value) / 100; applyFocus(); };
  $('#aoStudyBtn').onclick = () => {
    if (!openQuickInfo) return;
    const targetName = part?.name || representative[chosen];
    if (!targetName) return;
    const entry = allEntries.find(e => e.name.toLowerCase() === targetName.toLowerCase());
    const key = entry?.name || targetName;
    const term = window.__TERMS__?.[key.toLowerCase()] || window.__TERMS__?.[formatPartName(key).toLowerCase()] || window.__TERMS__?.[key];
    openQuickInfo({
      meshName: key,
      nameTr: term?.tr || formatPartName(key),
      nameLatin: term?.la || formatPartName(key),
      systemId: entry?.systemId || term?.system || 'digestive',
      vesselKind: (entry?.systemId === 'cardiovascular') ? classifyKind('cardiovascular', key) : 'none'
    });
  };

  document.addEventListener('keydown', e => {
    if (!active || e.key !== 'Escape' || $('dialog[open]') || $('.modal-backdrop.open') || document.body.classList.contains('clean')) return;
    if (part) select(chosen);
    else if (chosen) select('');
    else close();
  });

  window.atlasOrgans = {
    get active() { return active; },
    open,
    close,
    select,
    pick,
    hoverLabel,
    project,
    onLayerLoaded
  };
};
