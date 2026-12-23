// Interactive medical 3D anatomy viewer (three.js r147, UMD builds).
//
// Unified single-coordinate Z-Anatomy engine with:
//   - Medical PBR materials (arteries, veins, heart, bones, joints, muscles,
//     nerves, lymph, organ-specific viscera, X-Ray skin shell)
//   - Dissection tools: hide, isolate, fade others (X-Ray context), undo, restore
//   - 3D world-anchored Turkish + Latin Pins projected onto #pins-layer
//   - Anatomical reference & real-time clipping planes:
//     Sagittal (Planum sagittale), Coronal (Planum coronale), Transverse (Planum transversum)
//   - Cardiovascular filter: all | arteries | veins | heart
//   - Smooth OrbitControls camera framing and focus-on-mesh transitions
(function () {
  'use strict';

  // ───────────────────────────── CONFIG ────────────────────────────────────
  var CFG = window.__VIEWER_CONFIG__ || {};
  var studio = !!CFG.studio, lab = CFG.lab;
  var isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ||
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  var HIGHLIGHT_PALETTES = {
    default:  { color: 0x1d7afc, emissive: 0x0a3ea8, emissiveIntensity: 0.28 },
    vein:     { color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.28 },
    correct:  { color: 0x05a660, emissive: 0x035e37, emissiveIntensity: 0.30 },
    wrong:    { color: 0xe11d48, emissive: 0x881337, emissiveIntensity: 0.30 },
    clinical: { color: 0xea580c, emissive: 0x9a3412, emissiveIntensity: 0.28 },
  };
  var TERMS = window.__TERMS__ || {};

  var container = document.getElementById('container') || document.body;
  var pinsLayer = document.getElementById('pins-layer');
  if (!pinsLayer) {
    pinsLayer = document.createElement('div');
    pinsLayer.id = 'pins-layer';
    pinsLayer.style.cssText =
      'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden;z-index:5;';
    container.appendChild(pinsLayer);
  }
  var autoLabelsLayer = document.getElementById('auto-labels-layer');
  if (!autoLabelsLayer) {
    autoLabelsLayer = document.createElement('div');
    autoLabelsLayer.id = 'auto-labels-layer';
    autoLabelsLayer.style.cssText =
      'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden;z-index:4;';
    container.appendChild(autoLabelsLayer);
  }
  var hoverTooltip = document.createElement('div');
  hoverTooltip.id = 'hover-tooltip';
  hoverTooltip.style.cssText =
    'position:fixed;display:none;z-index:30;pointer-events:none;padding:5px 9px;border-radius:8px;' +
    'background:rgba(11,15,23,0.90);border:1px solid rgba(43,245,165,0.55);color:#f8fafc;' +
    'font-family:system-ui,-apple-system,sans-serif;font-size:11.5px;line-height:1.25;' +
    'box-shadow:0 6px 18px rgba(0,0,0,0.45);backdrop-filter:blur(8px);white-space:nowrap;';
  container.appendChild(hoverTooltip);

  // ───────────────────────────── RENDERER ──────────────────────────────────
  var scene = new THREE.Scene();
  scene.background = !studio && isMobile ? new THREE.Color(0x0e1219) : null;

  var bodyRoot = new THREE.Group();
  bodyRoot.name = 'bodyRoot';
  scene.add(bodyRoot);

  var camera = new THREE.PerspectiveCamera(40, 1, 0.005, 200);
  camera.position.set(1.4, 1.0, 2.2);

  var renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: studio || !isMobile,
    powerPreference: 'high-performance',
    precision: 'highp',
  });
  var basePixelRatio = isMobile
    ? Math.min(window.devicePixelRatio || 1, 2.0)
    : Math.min(window.devicePixelRatio || 1, 1.75);
  var dragPixelRatio = isMobile
    ? Math.min(window.devicePixelRatio || 1, 1.5)
    : Math.min(window.devicePixelRatio || 1, 1.25);
  var dprRestoreTimer = null;
  var gl = renderer.getContext();
  var info = gl.getExtension('WEBGL_debug_renderer_info');
  var software = info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  if (studio && software) { basePixelRatio = 1; dragPixelRatio = .65; }
  renderer.setPixelRatio(basePixelRatio);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = isMobile ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = studio ? 0.94 : 1.12;
  renderer.physicallyCorrectLights = !isMobile;
  renderer.shadowMap.enabled = !isMobile;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  // ─────────────────────────── LIGHTING ────────────────────────────────────
  scene.add(new THREE.HemisphereLight(0xeef5ff, 0x1e2533, isMobile ? 0.92 : 0.72));

  var keyLight = new THREE.DirectionalLight(0xfff6ea, isMobile ? 1.32 : 2.5);
  keyLight.position.set(1.8, 3.0, 2.2);
  keyLight.castShadow = !isMobile;
  if (!isMobile) {
    keyLight.shadow.mapSize.set(studio ? 1536 : 512, studio ? 1536 : 512);
    if(studio) { keyLight.shadow.normalBias=.002; keyLight.shadow.radius=2; }
    keyLight.shadow.bias = -0.001;
    keyLight.shadow.camera.near = 0.2;
    keyLight.shadow.camera.far = 8;
    keyLight.shadow.camera.left = -1.2;
    keyLight.shadow.camera.right = 1.2;
    keyLight.shadow.camera.top = 1.4;
    keyLight.shadow.camera.bottom = -1.2;
  }
  keyLight.target.position.set(0, 0.85, 0);
  scene.add(keyLight);
  scene.add(keyLight.target);

  var fillLight = new THREE.DirectionalLight(0xc2d8ff, isMobile ? 0.55 : 1.15);
  fillLight.position.set(-2.4, 1.1, 1.0);
  scene.add(fillLight);

  var rimLight = new THREE.DirectionalLight(0xffffff, isMobile ? 0.70 : 1.75);
  if(studio) { rimLight.color.setHex(0xb2eaff); rimLight.intensity=3.2; }
  rimLight.position.set(-0.6, 1.8, -2.6);
  scene.add(rimLight);

  var shadowCatcher = new THREE.Mesh(
    new THREE.CircleGeometry(0.85, 48),
    new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.25 })
  );
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.position.y = -0.002;
  shadowCatcher.receiveShadow = !isMobile;
  shadowCatcher.visible = !isMobile;
  shadowCatcher.userData.skipPick = true;
  if (!isMobile) scene.add(shadowCatcher);

  // ─────────────────── PROCEDURAL STUDIO ENVIRONMENT ───────────────────────
  if (!isMobile && !(studio && software)) (function buildEnvironment() {
    try {
      var pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      var envScene = new THREE.Scene();
      envScene.background = new THREE.Color(0x141821);

      var planeGeo = new THREE.PlaneGeometry(6, 6);
      function panel(color, intensity, position, lookAt) {
        var mat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(color).multiplyScalar(intensity),
          side: THREE.DoubleSide,
        });
        var mesh = new THREE.Mesh(planeGeo, mat);
        mesh.position.copy(position);
        if (lookAt) mesh.lookAt(lookAt);
        envScene.add(mesh);
      }
      panel(0xfff1dd, 3.4, new THREE.Vector3(0, 2.6, 0), new THREE.Vector3());
      panel(0xd6e6ff, 1.5, new THREE.Vector3(-3, 0.4, 1.4), new THREE.Vector3());
      panel(0xffffff, 2.2, new THREE.Vector3(1.6, 1.2, -3), new THREE.Vector3());
      panel(0x2a3345, 1.0, new THREE.Vector3(3, -1.2, 1), new THREE.Vector3());

      var envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      envScene.traverse(function (obj) {
        if (obj.isMesh && obj.material && obj.material.dispose) obj.material.dispose();
      });
      planeGeo.dispose();
      pmrem.dispose();
    } catch (e) { /* optional */ }
  })();

  // ─────────────────────────── DRACO (INLINE) ──────────────────────────────
  var dracoPromise = null;
  function getDraco() {
    if (dracoPromise) return dracoPromise;
    dracoPromise = new Promise(function (resolve, reject) {
      if (typeof DracoDecoderModule === 'undefined') {
        reject(new Error('Draco decoder not available'));
        return;
      }
      var settled = false;
      try {
        var mod = DracoDecoderModule({
          onModuleLoaded: function (draco) {
            if (!settled) { settled = true; resolve(draco); }
          },
        });
        if (mod && (mod.Decoder || typeof mod.Decoder === 'function')) {
          settled = true;
          resolve(mod);
          return;
        }
      } catch (e) {
        if (!settled) { settled = true; reject(e); return; }
      }
      setTimeout(function () {
        if (!settled) reject(new Error('Draco decoder timeout'));
      }, 10000);
    });
    return dracoPromise;
  }

  function dracoDataType(draco, Ctor) {
    if (Ctor === Float32Array) return draco.DT_FLOAT32;
    if (Ctor === Int8Array) return draco.DT_INT8;
    if (Ctor === Int16Array) return draco.DT_INT16;
    if (Ctor === Int32Array) return draco.DT_INT32;
    if (Ctor === Uint8Array) return draco.DT_UINT8;
    if (Ctor === Uint16Array) return draco.DT_UINT16;
    if (Ctor === Uint32Array) return draco.DT_UINT32;
    return draco.DT_FLOAT32;
  }

  function decodeGeometryWith(draco, buffer, attributeIDs, attributeTypes) {
    var decoder = new draco.Decoder();
    var decoderBuffer = new draco.DecoderBuffer();
    decoderBuffer.Init(new Int8Array(buffer), buffer.byteLength);

    var dracoGeometry;
    var status;
    var geometryType = decoder.GetEncodedGeometryType(decoderBuffer);
    if (geometryType === draco.TRIANGULAR_MESH) {
      dracoGeometry = new draco.Mesh();
      status = decoder.DecodeBufferToMesh(decoderBuffer, dracoGeometry);
    } else if (geometryType === draco.POINT_CLOUD) {
      dracoGeometry = new draco.PointCloud();
      status = decoder.DecodeBufferToPointCloud(decoderBuffer, dracoGeometry);
    } else {
      throw new Error('Unexpected Draco geometry type');
    }
    if (!status.ok() || dracoGeometry.ptr === 0) {
      var msg = status.error_msg();
      draco.destroy(decoderBuffer);
      draco.destroy(decoder);
      throw new Error('Draco decoding failed: ' + msg);
    }

    var geometry = new THREE.BufferGeometry();
    Object.keys(attributeIDs).forEach(function (attrName) {
      var typeName = attributeTypes[attrName] || 'Float32Array';
      var Ctor = window[typeName] || Float32Array;
      var uniqueID = attributeIDs[attrName];
      var attribute = decoder.GetAttributeByUniqueId(dracoGeometry, uniqueID);
      if (!attribute || attribute.ptr === 0) return;

      var numComponents = attribute.num_components();
      var numPoints = dracoGeometry.num_points();
      var numValues = numPoints * numComponents;
      var byteLength = numValues * Ctor.BYTES_PER_ELEMENT;
      var ptr = draco._malloc(byteLength);
      decoder.GetAttributeDataArrayForAllPoints(
        dracoGeometry, attribute, dracoDataType(draco, Ctor), byteLength, ptr
      );
      var array = new Ctor(draco.HEAPF32.buffer, ptr, numValues).slice();
      draco._free(ptr);
      geometry.setAttribute(attrName, new THREE.BufferAttribute(array, numComponents));
    });

    if (geometryType === draco.TRIANGULAR_MESH) {
      var numFaces = dracoGeometry.num_faces();
      var numIndices = numFaces * 3;
      var indexByteLength = numIndices * 4;
      var indexPtr = draco._malloc(indexByteLength);
      decoder.GetTrianglesUInt32Array(dracoGeometry, indexByteLength, indexPtr);
      var indices = new Uint32Array(draco.HEAPF32.buffer, indexPtr, numIndices).slice();
      draco._free(indexPtr);
      geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    }

    draco.destroy(dracoGeometry);
    draco.destroy(decoderBuffer);
    draco.destroy(decoder);
    return geometry;
  }

  function InlineDracoLoader() {
    this.manager = THREE.DefaultLoadingManager;
  }
  InlineDracoLoader.prototype.preload = function () { getDraco().catch(function () {}); return this; };
  InlineDracoLoader.prototype.setDecoderConfig = function () { return this; };
  InlineDracoLoader.prototype.setDecoderPath = function () { return this; };
  InlineDracoLoader.prototype.dispose = function () { return this; };
  InlineDracoLoader.prototype.decodeDracoFile = function (buffer, callback, attributeIDs, attributeTypes) {
    var ids = attributeIDs || { position: 'POSITION', normal: 'NORMAL', color: 'COLOR', uv: 'TEX_COORD' };
    var types = attributeTypes || { position: 'Float32Array', normal: 'Float32Array', color: 'Float32Array', uv: 'Float32Array' };
    return getDraco()
      .then(function (draco) { return decodeGeometryWith(draco, buffer, ids, types); })
      .then(function (geometry) { callback(geometry); return geometry; });
  };

  var gltfLoader = new THREE.GLTFLoader();
  gltfLoader.setDRACOLoader(new InlineDracoLoader());
  if (typeof MeshoptDecoder !== 'undefined') {
    gltfLoader.setMeshoptDecoder(MeshoptDecoder);
  }

  // ─────────────────────────── STATE & BRIDGE ──────────────────────────────
  var layers = {}; // systemId -> layer state
  var pickable = [];
  var selectedMesh = null;
  var selectedEntry = null;
  var selectedOriginalMaterial = null;
  var gender = CFG.gender || 'male';
  var hasFramedInitial = false;
  var vesselFilter = 'all'; // 'all' | 'arteries' | 'veins' | 'heart'

  // Dissection state
  var hiddenMeshes = new Set(); // Set<THREE.Mesh>
  var hiddenStack = [];         // Array<Array<THREE.Mesh>> for undo
  var isolatedMesh = null;
  var fadeOthersActive = false;
  var fadedBackup = new Map();  // Map<THREE.Mesh, THREE.Material>
  var pinnedItems = [];         // Array<{ mesh, name, tr, la, el }>

  // Anatomical planes & real-time clipping
  var activeClippingPlanes = [];
  var planeState = {
    sagittal:   { visible: false, clip: false, offset: 0, mesh: null, clipPlane: new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), color: 0x38bdf8 },
    coronal:    { visible: false, clip: false, offset: 0, mesh: null, clipPlane: new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), color: 0xfbbf24 },
    transverse: { visible: false, clip: false, offset: 0, mesh: null, clipPlane: new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), color: 0x34d399 },
  };
  var planesGroup = new THREE.Group();
  planesGroup.name = 'anatomicalPlanes';
  scene.add(planesGroup);

  var needsRender = true;
  var isInteracting = false;
  var autoLabelsEnabled = !lab;
  var autoLandmarks = []; // Array<{ mesh, name, systemId, tr, la, anchor, outward, priority, el }>
  function markDirty() { needsRender = true; }
  function refreshShadows() {
    renderer.shadowMap.needsUpdate = true;
    needsRender = true;
  }

  var fadeMaterial = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.65,
    metalness: 0.0,
    transparent: true,
    opacity: 0.10,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  function post(msg) {
    try {
      var str = typeof msg === 'string' ? msg : JSON.stringify(msg);
      if (window.FlutterViewer && window.FlutterViewer.postMessage) {
        window.FlutterViewer.postMessage(str);
      }
      if (window.chrome && window.chrome.webview && window.chrome.webview.postMessage) {
        window.chrome.webview.postMessage(str);
      }
      if (CFG.log) CFG.log(msg);
    } catch (e) { /* ignore */ }
  }

  function postDissectionState() {
    post({
      type: 'dissectionState',
      hiddenCount: hiddenMeshes.size,
      canUndo: hiddenStack.length > 0,
      isolated: !!isolatedMesh,
      faded: fadeOthersActive,
      pinCount: pinnedItems.length,
      vesselFilter: vesselFilter,
    });
  }

  // ────────────────────────── TERMINOLOGY HELPERS ──────────────────────────
  function normalizeName(raw) {
    var s = String(raw || '').trim().toLowerCase();
    s = s.replace(/^(vh_m_|vh_f_|allen_)/, '');
    s = s.replace(/\.\d{3}$/, ''); // Blender duplicate suffix .001
    var dotSide = s.match(/^(.*)\.(l|r)$/);
    var sidePrefix = '';
    if (dotSide) {
      sidePrefix = dotSide[2] === 'l' ? 'left ' : 'right ';
      s = dotSide[1];
    }
    s = s.replace(/[()]/g, ' ');
    s = s.replace(/[_\-]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!sidePrefix) {
      var spSide = s.match(/^(.*) ([lr])$/);
      if (spSide) {
        sidePrefix = spSide[2] === 'l' ? 'left ' : 'right ';
        s = spSide[1];
      }
    }
    return (sidePrefix + s).replace(/\s+/g, ' ').trim();
  }

  function termFor(meshName) {
    var key = normalizeName(meshName);
    if (TERMS[key]) return TERMS[key];
    if (key.indexOf('left ') === 0 && TERMS[key.substring(5)]) {
      var baseL = TERMS[key.substring(5)];
      return { tr: 'Sol ' + baseL.tr, la: baseL.la + ' sinister', system: baseL.system };
    }
    if (key.indexOf('right ') === 0 && TERMS[key.substring(6)]) {
      var baseR = TERMS[key.substring(6)];
      return { tr: 'Sağ ' + baseR.tr, la: baseR.la + ' dexter', system: baseR.system };
    }
    return null;
  }

  // ─────────────────────────── PBR MATERIALS ───────────────────────────────
  function materialPreset(kind) {
    switch (kind) {
      case 'bone':
        return { color: 0xf2ece1, roughness: 0.45, metalness: 0.04, clearcoat: 0.12, clearcoatRoughness: 0.55, sheen: 0.15, sheenColor: 0xfff8ec };
      case 'joint':
        return { color: 0xd9e3ec, roughness: 0.36, metalness: 0.02, clearcoat: 0.35, clearcoatRoughness: 0.35, sheen: 0.25, sheenColor: 0xeff6ff };
      case 'artery':
        return { color: 0xc92a32, roughness: 0.24, metalness: 0.03, clearcoat: 0.62, clearcoatRoughness: 0.18, sheen: 0.35, sheenColor: 0xff9b9b, emissive: 0x3b0408, emissiveIntensity: 0.32 };
      case 'vein':
        return { color: 0x1e4d92, roughness: 0.26, metalness: 0.03, clearcoat: 0.58, clearcoatRoughness: 0.22, sheen: 0.32, sheenColor: 0x86b3ff, emissive: 0x05112c, emissiveIntensity: 0.36 };
      case 'heart':
        return { color: 0x9e2b30, roughness: 0.36, metalness: 0.02, clearcoat: 0.42, clearcoatRoughness: 0.28, sheen: 0.5, sheenColor: 0xffa6a6, emissive: 0x2f070a, emissiveIntensity: 0.26 };
      case 'fascia': return {color:0xefdcd2,roughness:.63,metalness:0};
      case 'tendon': return {color:0xead6ba,roughness:.53,metalness:0};
      case 'muscle':
        return { color: studio ? 0x84201b : 0xb53c38, roughness: 0.48, metalness: 0.02, clearcoat: 0.30, clearcoatRoughness: 0.38, sheen: 0.6, sheenColor: 0xffab9c, emissive: 0x380b0a, emissiveIntensity: studio ? .12 : .24 };
      case 'nerve':
        return { color: 0xeed47a, roughness: 0.36, metalness: 0.02, clearcoat: 0.30, clearcoatRoughness: 0.4, sheen: 0.45, sheenColor: 0xfff5cc, emissive: 0x2b2205, emissiveIntensity: 0.28 };
      case 'lymph':
        return { color: 0x7ec8a4, roughness: 0.40, metalness: 0.02, clearcoat: 0.35, clearcoatRoughness: 0.35, sheen: 0.45, sheenColor: 0xd4ffea, emissive: 0x08261a, emissiveIntensity: 0.25 };
      case 'lung':
        return { color: 0xd9908e, roughness: 0.42, metalness: 0.02, clearcoat: 0.32, clearcoatRoughness: 0.32, sheen: 0.55, sheenColor: 0xffd1cf, emissive: 0x2c0e0e, emissiveIntensity: 0.20 };
      case 'liver':
        return { color: 0x7e312b, roughness: 0.28, metalness: 0.03, clearcoat: 0.55, clearcoatRoughness: 0.22, sheen: 0.3, sheenColor: 0xd17c73, emissive: 0x260805, emissiveIntensity: 0.22 };
      case 'gallbladder':
        return { color: 0x5c8f53, roughness: 0.32, metalness: 0.02, clearcoat: 0.45, clearcoatRoughness: 0.28, sheen: 0.3, sheenColor: 0xb0e3a5 };
      case 'kidney':
        return { color: 0x8f3a34, roughness: 0.32, metalness: 0.02, clearcoat: 0.48, clearcoatRoughness: 0.26, sheen: 0.35, sheenColor: 0xe89992, emissive: 0x240907, emissiveIntensity: 0.20 };
      case 'skin':
        return { color: 0xe7b79c, roughness: 0.62, metalness: 0.0, clearcoat: 0.15, clearcoatRoughness: 0.55, sheen: 0.35, sheenColor: 0xffd9c6, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide };
      case 'organ':
      default:
        return { color: 0xc97b6d, roughness: 0.38, metalness: 0.02, clearcoat: 0.35, clearcoatRoughness: 0.3, sheen: 0.5, sheenColor: 0xffc6ba, emissive: 0x280b08, emissiveIntensity: 0.20 };
    }
  }

  function classifyMaterial(systemId, meshName) {
    var name = normalizeName(meshName);
    if (systemId === 'cardiovascular') {
      if (/\b(vein|vena|venae|venous|sinus|azygos|hemiazygos|saphenous|jugular|cephalic|basilic|portal)\b/.test(name) &&
          !/\b(artery|arteria|aorta)\b/.test(name)) {
        return 'vein';
      }
      if (/\b(artery|arteria|arteries|aorta|aortic|trunk|truncus|branch|ramus|arch|arcus)\b/.test(name)) {
        return 'artery';
      }
      if (/\b(heart|atrium|ventricle|valve|valva|septum|pericard|auricle|chordae|papillary|trabecul|cusp|myocard)\b/.test(name)) {
        return 'heart';
      }
      return 'artery';
    }
    if (systemId === 'skeletal') return 'bone';
    if (systemId === 'joints') return 'joint';
    if(studio && systemId==='muscular'){
      if (/\bfascia\b/.test(name)) return 'fascia';
      if (/tendon|aponeurosis|retinaculum|raphe/.test(name)) return 'tendon';
    }
    if (systemId === 'muscular') return 'muscle';
    if (systemId === 'nervous') return 'nerve';
    if (systemId === 'lymphatic') return 'lymph';
    if (systemId === 'integumentary') return 'skin';
    if (systemId === 'respiratory') {
      return /(cartilage|trachea|bronch|larynx|epiglott)/.test(name) ? 'joint' : 'lung';
    }
    if (systemId === 'digestive') {
      if (/(liver|hepatic)/.test(name)) return 'liver';
      if (/(gallbladder|bile|cystic)/.test(name)) return 'gallbladder';
      return 'organ';
    }
    if (systemId === 'urogenital') {
      if (/(kidney|renal)/.test(name)) return 'kidney';
      return 'organ';
    }
    return 'organ';
  }

  function materialFor(layer, meshName) {
    var kind = classifyMaterial(layer.systemId, meshName);
    if (layer.materials[kind]) return layer.materials[kind];

    var preset = materialPreset(kind);
    var mat = isMobile
      ? new THREE.MeshPhongMaterial({
          color: preset.color,
          specular: new THREE.Color(0x3a4250),
          shininess: Math.max(12, Math.round((1 - (preset.roughness || 0.45)) * 75)),
          emissive: preset.emissive || 0x000000,
          emissiveIntensity: (preset.emissiveIntensity || 0) * 0.85,
          transparent: !!preset.transparent,
          opacity: preset.opacity == null ? 1 : preset.opacity,
          depthWrite: preset.depthWrite == null ? true : preset.depthWrite,
          side: preset.side || THREE.FrontSide,
          clippingPlanes: activeClippingPlanes,
          clipShadows: false,
        })
      : new THREE.MeshStandardMaterial({
          color: preset.color,
          roughness: preset.roughness,
          metalness: preset.metalness,
          emissive: preset.emissive || 0x000000,
          emissiveIntensity: preset.emissiveIntensity || 0,
          transparent: !!preset.transparent,
          opacity: preset.opacity == null ? 1 : preset.opacity,
          depthWrite: preset.depthWrite == null ? true : preset.depthWrite,
          side: preset.side || THREE.FrontSide,
          envMapIntensity: 0.95,
          clippingPlanes: activeClippingPlanes,
          clipShadows: true,
        });
    if(studio && !software && !isMobile && preset.clearcoat){
      var physical=new THREE.MeshPhysicalMaterial();
      THREE.MeshStandardMaterial.prototype.copy.call(physical, mat);
      physical.defines={STANDARD:'',PHYSICAL:''};
      physical.clearcoat=preset.clearcoat*.5;
      physical.clearcoatRoughness=preset.clearcoatRoughness;
      physical.sheen=preset.sheen*.24;
      physical.sheenColor.setHex(preset.sheenColor);
      mat.dispose();
      mat=physical;
    }
    mat.userData.kind = kind;
    mat.userData.ghost = !!preset.transparent;
    layer.materials[kind] = mat;
    return mat;
  }

  // ───────────────────────────── LAYERS ────────────────────────────────────
  function applyMeshes(layer, root) {
    root.traverse(function (obj) {
      if (!obj.isMesh) return;
      if (obj.geometry && !obj.geometry.attributes.normal) {
        obj.geometry.computeVertexNormals();
      }
      var meshName = (obj.userData && obj.userData.name) ||
          (obj.parent && obj.parent.userData && obj.parent.userData.name) ||
          obj.name || (obj.parent && obj.parent.name) || '';
      var kind = classifyMaterial(layer.systemId, meshName);
      var mat = lab ? lab.material(layer.systemId,meshName,kind,obj) : materialFor(layer, meshName);
      obj.material = mat;
      obj.castShadow = !lab && !isMobile && layer.systemId !== 'integumentary';
      obj.receiveShadow = studio && !isMobile && !layer.ghost;
      obj.frustumCulled = true;
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
      obj.userData.systemId = layer.systemId;
      obj.userData.meshName = meshName;
      obj.userData.materialKind = kind;
      layer.meshes.push({ mesh: obj, name: meshName, systemId: layer.systemId, kind: kind });
    });
  }

  function syncShadowCatcher() {
    var box = visibleBounds();
    if (!box) return;
    shadowCatcher.position.set(
      (box.min.x + box.max.x) * 0.5,
      box.min.y - 0.005,
      (box.min.z + box.max.z) * 0.5
    );
  }

  function applyVesselFilterToLayer(layer) {
    if (lab || !layer || layer.systemId !== 'cardiovascular') return;
    layer.meshes.forEach(function (entry) {
      var m = entry.mesh;
      if (hiddenMeshes.has(m)) { m.visible = false; return; }
      if (isolatedMesh && isolatedMesh !== m) { m.visible = false; return; }
      if (vesselFilter === 'all') {
        m.visible = true;
      } else if (vesselFilter === 'arteries') {
        m.visible = entry.kind === 'artery';
      } else if (vesselFilter === 'veins') {
        m.visible = entry.kind === 'vein';
      } else if (vesselFilter === 'heart') {
        m.visible = entry.kind === 'heart';
      }
    });
  }

  function rebuildPickable() {
    pickable = [];
    Object.keys(layers).forEach(function (id) {
      var layer = layers[id];
      if (!layer.visible) return;
      layer.meshes.forEach(function (entry) {
        if (entry.mesh.visible) pickable.push(entry);
      });
    });
    invalidateHoverCache();
    markDirty();
  }

  function applyLayerOpacity(layer) {
    Object.keys(layer.materials).forEach(function (kind) {
      var mat = layer.materials[kind];
      var ghost = mat.userData.ghost;
      var op = ghost ? Math.max(layer.opacity * 0.9, 0.04) : layer.opacity;
      if(kind==='fascia' && !showFascia) op=0;
      mat.visible=op>0;
      mat.opacity = op;
      mat.transparent = ghost || op < 0.999;
      mat.depthWrite = !mat.transparent || op > 0.6;
      mat.needsUpdate = true;
    });
  }

  function addLayer(cfg, urls, done) {
    if (!cfg || !cfg.systemId) return;
    if (layers[cfg.systemId]) {
      // Layer already exists; just update visibility & opacity
      layers[cfg.systemId].visible = cfg.visible !== false;
      layers[cfg.systemId].group.visible = layers[cfg.systemId].visible;
      if (cfg.opacity != null) {
        layers[cfg.systemId].opacity = cfg.opacity;
        applyLayerOpacity(layers[cfg.systemId]);
      }
      rebuildPickable();
      if (done) done();
      return;
    }

    var layer = {
      systemId: cfg.systemId,
      group: new THREE.Group(),
      materials: {},
      meshes: [],
      visible: cfg.visible !== false,
      opacity: cfg.opacity == null ? 1 : cfg.opacity,
      ghost: !!cfg.ghost,
      total: urls.length,
      loaded: 0,
      disposed: false,
    };
    layer.group.name = 'layer:' + cfg.systemId;
    layer.group.visible = layer.visible;
    bodyRoot.add(layer.group);
    layers[cfg.systemId] = layer;

    post({ type: 'loadingStart', systemId: layer.systemId });

    var chain = Promise.resolve();
    urls.forEach(function (url) {
      chain = chain.then(function () {
        return new Promise(function (resolve) {
          gltfLoader.load(
            url,
            function (gltf) {
              if (layer.disposed) return resolve();
              applyMeshes(layer, gltf.scene);
              layer.group.add(gltf.scene);
              gltf.scene.updateMatrixWorld(true);
              layer.loaded += 1;
              post({ type: 'progress', systemId: layer.systemId, loaded: layer.loaded, total: layer.total });
              resolve();
            },
            undefined,
            function (err) {
              layer.loaded += 1;
              var errMsg = String((err && err.message) || err);
              console.error('[GLTF Loading Error]', url, errMsg);
              post({ type: 'error', systemId: layer.systemId, message: errMsg, url: String(url) });
              resolve();
            }
          );
        });
      });
    });

    chain.then(function () {
      if (layer.disposed) return;
      applyLayerOpacity(layer);
      applyVesselFilterToLayer(layer);
      if(lab)lab.loaded(layer);
      else if(window.atlasOrgans)window.atlasOrgans.onLayerLoaded(layer);
      if(studio)window.layerStyles?.(layer);
      rebuildPickable();
      rebuildAutoLandmarks();
      syncShadowCatcher();
      updateAnatomicalPlanesGeometry();
      refreshShadows();
      post({ type: 'layerLoaded', systemId: layer.systemId, meshes: layer.meshes.length });
      if (!hasFramedInitial && layer.visible && layer.meshes.length > 0) {
        hasFramedInitial = true;
        if(lab){if(!cameraAnim)lab.home(true)} else if(studio) studioView("Torso",true); else resetCamera(true);
      }
      markDirty();
      if (done) done();
    });
  }

  function removeLayer(systemId) {
    var layer = layers[systemId];
    if (!layer) return;
    layer.disposed = true;
    bodyRoot.remove(layer.group);
    layer.group.traverse(function (obj) {
      if (obj.isMesh && obj.geometry) obj.geometry.dispose();
    });
    Object.keys(layer.materials).forEach(function (k) {
      layer.materials[k].dispose();
    });
    if (selectedMesh && layer.meshes.some(function (e) { return e.mesh === selectedMesh; })) {
      selectedMesh = null;
      selectedEntry = null;
      selectedOriginalMaterial = null;
    }
    delete layers[systemId];
    rebuildPickable();
  }

  // ─────────────────────── DISSECTION & X-RAY FADE ─────────────────────────
  function clearFadeOthers() {
    if (!fadeOthersActive) return;
    fadedBackup.forEach(function (origMat, mesh) {
      if (mesh !== selectedMesh) {
        mesh.material = origMat;
      } else {
        selectedOriginalMaterial = origMat;
      }
    });
    fadedBackup.clear();
    fadeOthersActive = false;
  }

  function applyFadeOthers(targetMesh) {
    clearFadeOthers();
    if (!targetMesh) return;
    fadeOthersActive = true;
    Object.keys(layers).forEach(function (id) {
      var layer = layers[id];
      layer.meshes.forEach(function (entry) {
        var m = entry.mesh;
        if (m === targetMesh) return;
        fadedBackup.set(m, m.material);
        m.material = fadeMaterial;
      });
    });
  }

  function hideMeshesList(meshes) {
    if (!meshes || !meshes.length) return;
    var batch = [];
    meshes.forEach(function (m) {
      if (!hiddenMeshes.has(m)) {
        hiddenMeshes.add(m);
        m.visible = false;
        batch.push(m);
      }
    });
    if (batch.length) hiddenStack.push(batch);
    if (selectedMesh && hiddenMeshes.has(selectedMesh)) {
      clearSelection();
      post({ type: 'deselect' });
    }
    rebuildPickable();
    postDissectionState();
  }

  function isolateMesh(targetMesh) {
    if (!targetMesh) return;
    clearFadeOthers();
    isolatedMesh = targetMesh;
    Object.keys(layers).forEach(function (id) {
      var layer = layers[id];
      layer.meshes.forEach(function (entry) {
        entry.mesh.visible = entry.mesh === targetMesh;
      });
    });
    rebuildPickable();
    focusOnTargetMesh(targetMesh);
    postDissectionState();
  }

  function undoDissection() {
    if (isolatedMesh) {
      restoreAllMeshes();
      return;
    }
    if (!hiddenStack.length) return;
    var batch = hiddenStack.pop();
    batch.forEach(function (m) {
      hiddenMeshes.delete(m);
      m.visible = true;
    });
    Object.keys(layers).forEach(function (id) { applyVesselFilterToLayer(layers[id]); });
    rebuildPickable();
    postDissectionState();
  }

  function restoreAllMeshes() {
    clearFadeOthers();
    hiddenMeshes.clear();
    hiddenStack = [];
    isolatedMesh = null;
    Object.keys(layers).forEach(function (id) {
      var layer = layers[id];
      layer.meshes.forEach(function (entry) {
        entry.mesh.visible = true;
      });
      applyVesselFilterToLayer(layer);
    });
    rebuildPickable();
    postDissectionState();
  }

  // ───────────────────────────── 3D PINS ───────────────────────────────────
  function createPinElement(tr, la) {
    var el = document.createElement('div');
    el.style.cssText =
      'position:absolute;transform:translate(-50%,-100%);padding:4px 8px;border-radius:8px;' +
      'background:rgba(15,23,42,0.88);border:1px solid #2bf5a5;color:#fff;font-family:system-ui,sans-serif;' +
      'font-size:11px;line-height:1.2;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.45);' +
      'pointer-events:none;transition:opacity 0.12s;';
    el.innerHTML =
      '<div style="font-weight:700;color:#fff">' + escapeHtml(tr) + '</div>' +
      '<div style="font-style:italic;font-size:10px;color:#2bf5a5">' + escapeHtml(la) + '</div>' +
      '<div style="width:7px;height:7px;background:#2bf5a5;border-radius:50%;margin:3px auto -7px auto;box-shadow:0 0 6px #2bf5a5;"></div>';
    pinsLayer.appendChild(el);
    return el;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function togglePinOnSelected() {
    if (!selectedMesh || !selectedEntry) return;
    var existingIdx = pinnedItems.findIndex(function (p) { return p.mesh === selectedMesh; });
    if (existingIdx >= 0) {
      var removed = pinnedItems.splice(existingIdx, 1)[0];
      if (removed.el && removed.el.parentNode) removed.el.parentNode.removeChild(removed.el);
      postDissectionState();
      return;
    }
    var term = termFor(selectedEntry.name);
    var tr = (term && term.tr) || selectedEntry.name;
    var la = (term && term.la) || selectedEntry.name;
    var box = new THREE.Box3().setFromObject(selectedMesh);
    var anchor = box.getCenter(new THREE.Vector3());
    var el = createPinElement(tr, la);
    pinnedItems.push({ mesh: selectedMesh, name: selectedEntry.name, tr: tr, la: la, anchor: anchor, el: el });
    postDissectionState();
  }

  function clearPins() {
    pinnedItems.forEach(function (p) {
      if (p.el && p.el.parentNode) p.el.parentNode.removeChild(p.el);
    });
    pinnedItems = [];
    postDissectionState();
  }

  var projVec = new THREE.Vector3();
  function updatePinsProjection() {
    if (!pinnedItems.length) return;
    var w = renderer.domElement.clientWidth || window.innerWidth;
    var h = renderer.domElement.clientHeight || window.innerHeight;
    for (var i = 0; i < pinnedItems.length; i++) {
      var p = pinnedItems[i];
      if (!p.mesh.visible || (p.mesh.parent && !isAncestorVisible(p.mesh))) {
        p.el.style.display = 'none';
        continue;
      }
      projVec.copy(p.anchor).project(camera);
      if (projVec.z > 1 || projVec.z < -1) {
        p.el.style.display = 'none';
        continue;
      }
      var x = (projVec.x * 0.5 + 0.5) * w;
      var y = (-projVec.y * 0.5 + 0.5) * h;
      p.el.style.display = 'block';
      p.el.style.left = x.toFixed(1) + 'px';
      p.el.style.top = (y - 6).toFixed(1) + 'px';
    }
  }

  function isAncestorVisible(obj) {
    var cur = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  // ──────────── AUTO VISIBLE LANDMARK LABELS (ZERO-LAG) ────────────────────
  // Major anatomical landmarks across all systems; precomputed once per load
  // so rotating the 3D body stays locked at smooth 60 FPS.
  var LANDMARK_DEFS = [
    {rx:/Acromial part of deltoid muscle\.l/i,sys:'muscular',p:15},
    {rx:/Sternocostal head of pectoralis major muscle\.r/i,sys:'muscular',p:15},
    {rx:/Rectus abdominis muscle\.l/i,sys:'muscular',p:15},
    {rx:/Long head of biceps brachii\.r/i,sys:'muscular',p:15},
    // Skeletal
    { rx: /^frontal bone$/i, sys: 'skeletal', p: 10 },
    { rx: /^mandible$/i, sys: 'skeletal', p: 8 },
    { rx: /^occipital bone$/i, sys: 'skeletal', p: 9 },
    { rx: /^atlas \(c1\)$/i, sys: 'skeletal', p: 9 },
    { rx: /^body of sternum$/i, sys: 'skeletal', p: 10 },
    { rx: /^clavicle\.l$/i, sys: 'skeletal', p: 9 },
    { rx: /^scapula\.l$/i, sys: 'skeletal', p: 9 },
    { rx: /^humerus\.l$/i, sys: 'skeletal', p: 9 },
    { rx: /^radius\.l$/i, sys: 'skeletal', p: 7 },
    { rx: /^ulna\.r$/i, sys: 'skeletal', p: 7 },
    { rx: /^hip bone\.l$/i, sys: 'skeletal', p: 9 },
    { rx: /^sacrum$/i, sys: 'skeletal', p: 9 },
    { rx: /^femur\.l$/i, sys: 'skeletal', p: 10 },
    { rx: /^patella\.l$/i, sys: 'skeletal', p: 7 },
    { rx: /^tibia\.l$/i, sys: 'skeletal', p: 9 },
    { rx: /^fibula\.r$/i, sys: 'skeletal', p: 7 },
    { rx: /^calcaneus\.l$/i, sys: 'skeletal', p: 7 },
    // Muscular (major muscle groups)
    { rx: /^sternocleidomastoid muscle\.l$/i, sys: 'muscular', p: 9 },
    { rx: /^clavicular part of deltoid muscle\.l$/i, sys: 'muscular', p: 10 },
    { rx: /^clavicular head of pectoralis major muscle\.l$/i, sys: 'muscular', p: 8 },
    { rx: /^external abdominal oblique muscle\.l$/i, sys: 'muscular', p: 8 },
    { rx: /biceps brachii.*l$/i, sys: 'muscular', p: 9 },
    { rx: /triceps brachii.*l$/i, sys: 'muscular', p: 8 },
    { rx: /^descending part of trapezius muscle\.l$/i, sys: 'muscular', p: 10 },
    { rx: /^latissimus dorsi muscle\.l$/i, sys: 'muscular', p: 9 },
    { rx: /^gluteus maximus muscle\.l$/i, sys: 'muscular', p: 10 },
    { rx: /^rectus femoris muscle\.l$/i, sys: 'muscular', p: 9 },
    { rx: /^sartorius muscle\.l$/i, sys: 'muscular', p: 8 },
    { rx: /gastrocnemius.*l$/i, sys: 'muscular', p: 9 },
    // Cardiovascular (major vessels & heart)
    { rx: /^aortic arch$/i, sys: 'cardiovascular', p: 10 },
    { rx: /^ascending aorta$/i, sys: 'cardiovascular', p: 8 },
    { rx: /^abdominal aorta$/i, sys: 'cardiovascular', p: 10 },
    { rx: /^superior vena cava$/i, sys: 'cardiovascular', p: 9 },
    { rx: /^inferior vena cava/i, sys: 'cardiovascular', p: 9 },
    { rx: /^left ventricle$/i, sys: 'cardiovascular', p: 10 },
    { rx: /^left common carotid artery$/i, sys: 'cardiovascular', p: 9 },
    { rx: /^internal jugular vein\.l$/i, sys: 'cardiovascular', p: 8 },
    { rx: /^brachial artery\.l$/i, sys: 'cardiovascular', p: 8 },
    { rx: /^femoral artery\.l$/i, sys: 'cardiovascular', p: 9 },
    { rx: /^great saphenous vein\.l$/i, sys: 'cardiovascular', p: 8 },
    // Nervous, Viscera, Lymph, Joints
    { rx: /^superior frontal gyrus\.l$/i, sys: 'nervous', p: 10 },
    { rx: /cerebell.*l$/i, sys: 'nervous', p: 9 },
    { rx: /^sciatic nerve\.l$/i, sys: 'nervous', p: 9 },
    { rx: /^trachea$/i, sys: 'respiratory', p: 9 },
    { rx: /^superior lobe of left lung$/i, sys: 'respiratory', p: 10 },
    { rx: /^liver$/i, sys: 'digestive', p: 10 },
    { rx: /^stomach$/i, sys: 'digestive', p: 10 },
    { rx: /^left kidney$/i, sys: 'urogenital', p: 10 },
    { rx: /^urinary bladder$/i, sys: 'urogenital', p: 9 },
    { rx: /^spleen$/i, sys: 'lymphatic', p: 10 },
    { rx: /^left lobe of thymus$/i, sys: 'lymphatic', p: 9 },
    { rx: /anterior cruciate ligament\.l/i, sys: 'joints', p: 9 },
  ];

  function clearAutoLabelsDom() {
    while (autoLabelsLayer.firstChild) autoLabelsLayer.removeChild(autoLabelsLayer.firstChild);
    autoLandmarks = [];
  }

  function createAutoLabelElement(tr, la, meshName) {
    var el = document.createElement('button');
    el.type = 'button';
    el.style.cssText =
      'position:absolute;transform:translate(-50%,-50%);padding:3px 8px;border-radius:7px;' +
      'background:rgba(11,15,23,0.78);border:1px solid rgba(255,255,255,0.22);' +
      'color:#f1f5f9;font-family:system-ui,-apple-system,sans-serif;font-size:10.5px;line-height:1.15;' +
      'white-space:nowrap;cursor:pointer;pointer-events:auto;backdrop-filter:blur(6px);' +
      'box-shadow:0 3px 10px rgba(0,0,0,0.35);transition:border-color 0.12s, background 0.12s;display:none;';
    el.title = 'Tıkla: Odakla ve görev/özellik penceresini aç';
    el.innerHTML =
      '<span style="font-weight:700;">' + escapeHtml(tr) + '</span>' +
      '<span style="display:block;font-style:italic;font-size:9px;color:#2bf5a5;text-decoration:underline dotted rgba(43,245,165,0.6);">' + escapeHtml(la) + ' ⓘ</span>';
    el.addEventListener('click', function (ev) {
      ev.stopPropagation();
      focusOnMesh(meshName);
      var term = termFor(meshName);
      var sysId = (term && term.system) || 'skeletal';
      var sysInfo = SYSTEM_DICT[sysId] || { tr: 'Anatomi Sistemi', la: 'Systema anatomicum' };
      post({
        type: 'part',
        meshName: meshName,
        nameTr: (term && term.tr) || tr,
        nameLatin: (term && term.la) || la,
        systemNameTr: sysInfo.tr,
        systemNameLatin: sysInfo.la,
        systemId: sysId,
        vesselKind: sysId === 'cardiovascular' ? classifyMaterial(sysId, meshName) : 'none',
        fromLabel: true,
      });
    });
    if(studio){
      el.className='landmark';
      el.textContent=meshName.replace(/^(Acromial part of |Sternocostal head of |Long head of )/i,'').replace(/( muscle)?\.[lr]$/i,'').replace(/^./,function(c){return c.toUpperCase()});
      el.title=la;
    }
    autoLabelsLayer.appendChild(el);
    return el;
  }

  function rebuildAutoLandmarks() {
    clearAutoLabelsDom();
    if (!autoLabelsEnabled) return;

    var bodyBox = visibleBounds();
    var bodyCenter = bodyBox ? bodyBox.getCenter(new THREE.Vector3()) : new THREE.Vector3(0, 0.85, 0);
    var seenNames = new Set();

    Object.keys(layers).forEach(function (sysId) {
      var layer = layers[sysId];
      if (!layer.visible || sysId === 'integumentary') return;
      layer.meshes.forEach(function (entry) {
        var raw = (entry.name || '').trim();
        if (!raw || seenNames.has(raw)) return;
        var def = null;
        for (var i = 0; i < LANDMARK_DEFS.length; i++) {
          if (LANDMARK_DEFS[i].sys === sysId && LANDMARK_DEFS[i].rx.test(raw)) {
            def = LANDMARK_DEFS[i];
            break;
          }
        }
        if (!def) return;
        seenNames.add(raw);
        entry.mesh.updateWorldMatrix(true, false);
        var box = new THREE.Box3().setFromObject(entry.mesh);
        if (box.isEmpty()) return;
        var anchor = box.getCenter(new THREE.Vector3());
        var outward = new THREE.Vector3(
          anchor.x - bodyCenter.x,
          0,
          anchor.z - bodyCenter.z
        );
        // For midline structures (sternum vs sacrum/atlas), Z sign defines front vs back
        if (Math.abs(outward.z) < 0.015) outward.z = anchor.z >= bodyCenter.z ? 0.5 : -0.5;
        outward.normalize();

        var term = termFor(raw);
        var tr = (term && term.tr) || raw;
        var la = (term && term.la) || raw;
        var el = createAutoLabelElement(tr, la, raw);
        autoLandmarks.push({
          mesh: entry.mesh,
          name: raw,
          systemId: sysId,
          tr: tr,
          la: la,
          anchor: anchor,
          outward: outward,
          priority: def.p,
          el: el,
        });
      });
    });
    autoLandmarks.sort(function (a, b) { return b.priority - a.priority; });
    updateAutoLabelsProjection();
  }

  var _camDirTmp = new THREE.Vector3();
  var _projTmp = new THREE.Vector3();
  function updateAutoLabelsProjection() {
    if (!autoLabelsEnabled || !autoLandmarks.length) {
      autoLabelsLayer.style.display = 'none';
      return;
    }
    autoLabelsLayer.style.display = 'block';
    var w = renderer.domElement.clientWidth || window.innerWidth;
    var h = renderer.domElement.clientHeight || window.innerHeight;
    _camDirTmp.copy(camera.position).sub(controls.target).normalize();

    var placed = [];
    var isNarrow = w < 520;
    var maxLabels = studio ? 4 : isNarrow ? 4 : 7;
    var marginX = isNarrow ? 64 : 110;
    var marginTop = isNarrow ? 105 : 72;
    var marginBottom = isNarrow ? 115 : 90;

    for (var i = 0; i < autoLandmarks.length; i++) {
      var item = autoLandmarks[i];
      if (!item.mesh.visible || !isAncestorVisible(item.mesh) || item.mesh === selectedMesh) {
        item.el.style.display = 'none';
        continue;
      }
      var layer = layers[item.systemId];
      if (!layer || !layer.visible || layer.opacity < 0.35) {
        item.el.style.display = 'none';
        continue;
      }
      // Hide back-facing landmarks automatically when camera orbits behind/front
      var facing = item.outward.x * _camDirTmp.x + item.outward.z * _camDirTmp.z;
      if (facing < -0.18) {
        item.el.style.display = 'none';
        continue;
      }

      _projTmp.copy(item.anchor).project(camera);
      if (_projTmp.z > 1 || _projTmp.z < -1) {
        item.el.style.display = 'none';
        continue;
      }
      var sx = (_projTmp.x * 0.5 + 0.5) * w;
      var sy = (-_projTmp.y * 0.5 + 0.5) * h;

      // Keep clear of HUD edges
      if (sx < marginX || sx > w - marginX || sy < marginTop || sy > h - marginBottom) {
        item.el.style.display = 'none';
        continue;
      }

      // 2D overlap check so labels never pile up on top of each other
      if(studio){
        if(w<760 || spread!==spreadTarget || (layers.muscular?.visible && layers.muscular.opacity>.65 && item.systemId==='skeletal')){item.el.style.display='none';continue;}
        var right=sx>w/2;
        var end=right?Math.max(sx+68,w*.70):Math.min(sx-50,Math.max(418,w*.32));
        if(!right && end-item.el.textContent.length*7<278){item.el.style.display='none';continue;}
        if(end<365 || end>w-205){item.el.style.display='none';continue;}
        item.el.style.setProperty('--line',Math.abs(end-sx)+'px');
        item.el.classList.toggle('right',right);
        sx=end;
      }
      var overlaps = false;
      for (var j = 0; j < placed.length; j++) {
        if (Math.abs(sx - placed[j].x) < 145 && Math.abs(sy - placed[j].y) < (studio?85:38)) {
          overlaps = true;
          break;
        }
      }
      if (overlaps || placed.length >= maxLabels) {
        item.el.style.display = 'none';
        continue;
      }

      placed.push({ x: sx, y: sy });
      item.el.style.display = 'block';
      item.el.style.left = '0px';
      item.el.style.top = '0px';
      item.el.style.transform = 'translate3d(' + sx.toFixed(0) + 'px,' + sy.toFixed(0) + 'px,0) translate(-50%,-50%)';
    }
  }

  // ──────────────────── ANATOMICAL PLANES & CLIPPING ───────────────────────
  function buildPlaneVisual(color) {
    var group = new THREE.Group();
    var geo = new THREE.PlaneGeometry(1.1, 1.9);
    var mat = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    var fill = new THREE.Mesh(geo, mat);
    fill.userData.skipPick = true;
    group.add(fill);

    var edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.75 })
    );
    edges.userData.skipPick = true;
    group.add(edges);
    return group;
  }

  function rebuildClippingList() {
    activeClippingPlanes.length = 0;
    ['sagittal', 'coronal', 'transverse'].forEach(function (key) {
      var st = planeState[key];
      if (st.visible && st.clip) {
        activeClippingPlanes.push(st.clipPlane);
      }
    });
    Object.keys(layers).forEach(function (id) {
      var layer = layers[id];
      Object.keys(layer.materials).forEach(function (k) {
        layer.materials[k].clippingPlanes = activeClippingPlanes;
        layer.materials[k].needsUpdate = true;
      });
    });
    if (selectedMesh && selectedMesh.material) {
      selectedMesh.material.clippingPlanes = activeClippingPlanes;
      selectedMesh.material.needsUpdate = true;
    }
    fadeMaterial.clippingPlanes = activeClippingPlanes;
    fadeMaterial.needsUpdate = true;
  }

  function updateAnatomicalPlanesGeometry() {
    var box = visibleBounds();
    var center = box ? box.getCenter(new THREE.Vector3()) : new THREE.Vector3(0, 0.85, 0);
    var size = box ? box.getSize(new THREE.Vector3()) : new THREE.Vector3(0.7, 1.75, 0.35);

    ['sagittal', 'coronal', 'transverse'].forEach(function (key) {
      var st = planeState[key];
      if (!st.visible) {
        if (st.mesh) st.mesh.visible = false;
        return;
      }
      if (!st.mesh) {
        st.mesh = buildPlaneVisual(st.color);
        planesGroup.add(st.mesh);
      }
      st.mesh.visible = true;
      if (key === 'sagittal') {
        var x = center.x + st.offset * (size.x * 0.6);
        st.mesh.rotation.set(0, Math.PI / 2, 0);
        st.mesh.scale.set(Math.max(size.z * 1.4, 0.6), Math.max(size.y * 1.05, 1.0) / 1.9, 1);
        st.mesh.position.set(x, center.y, center.z);
        st.clipPlane.set(new THREE.Vector3(-1, 0, 0), x);
      } else if (key === 'coronal') {
        var z = center.z + st.offset * (size.z * 0.6);
        st.mesh.rotation.set(0, 0, 0);
        st.mesh.scale.set(Math.max(size.x * 1.2, 0.7) / 1.1, Math.max(size.y * 1.05, 1.0) / 1.9, 1);
        st.mesh.position.set(center.x, center.y, z);
        st.clipPlane.set(new THREE.Vector3(0, 0, -1), z);
      } else if (key === 'transverse') {
        var y = center.y + st.offset * (size.y * 0.52);
        st.mesh.rotation.set(Math.PI / 2, 0, 0);
        st.mesh.scale.set(Math.max(size.x * 1.2, 0.7) / 1.1, Math.max(size.z * 1.6, 0.6) / 1.9, 1);
        st.mesh.position.set(center.x, y, center.z);
        st.clipPlane.set(new THREE.Vector3(0, -1, 0), y);
      }
    });
    rebuildClippingList();
  }

  // ────────────────────────────── PICKING ──────────────────────────────────
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2();
  var downX = 0, downY = 0, downTime = 0, dragging = false;

  function clearSelection() {
    clearFadeOthers();
    if (selectedMesh && selectedOriginalMaterial) {
      selectedMesh.material.dispose();
      selectedMesh.material = selectedOriginalMaterial;
    }
    selectedMesh = null;
    selectedEntry = null;
    selectedOriginalMaterial = null;
  }

  function pickHighlightPalette(mesh, entry, colorMode) {
    if (colorMode && HIGHLIGHT_PALETTES[colorMode]) {
      return HIGHLIGHT_PALETTES[colorMode];
    }
    var kind = (entry && entry.kind) || (mesh && mesh.userData && mesh.userData.materialKind) || '';
    if (kind === 'vein') return HIGHLIGHT_PALETTES.vein;
    return HIGHLIGHT_PALETTES.default;
  }

  function applyHighlightStyle(mat, pal) {
    if (mat.color) mat.color.setHex(pal.color);
    if (mat.emissive) {
      mat.emissive.setHex(pal.emissive);
      mat.emissiveIntensity = pal.emissiveIntensity;
    }
    if (typeof mat.roughness === 'number') mat.roughness = 0.42;
    if (typeof mat.metalness === 'number') mat.metalness = 0.06;
    mat.visible = true;
    mat.transparent = false;
    mat.opacity = 1.0;
    mat.depthWrite = true;
    mat.clippingPlanes = activeClippingPlanes;
    mat.needsUpdate = true;
  }

  function highlightMesh(mesh, entry, colorMode) {
    var wasFaded = fadeOthersActive;
    clearSelection();
    selectedOriginalMaterial = mesh.material;
    var clone = mesh.material.clone();
    var pal = pickHighlightPalette(mesh, entry, colorMode);
    applyHighlightStyle(clone, pal);
    mesh.material = clone;
    selectedMesh = mesh;
    selectedEntry = entry || { mesh: mesh, name: mesh.userData.meshName || mesh.name, systemId: mesh.userData.systemId, kind: mesh.userData.materialKind };
    if (wasFaded) applyFadeOthers(mesh);
    markDirty();
  }

  function isHiddenFromPicking(entry) {
    if(!entry.mesh.material.visible) return true;
    var mat = entry.mesh.material;
    if (!mat || !entry.mesh.visible) return true;
    if (entry.mesh.userData.skipPick) return true;
    if (mat.transparent && mat.opacity < 0.30) return true;
    return false;
  }

  var SYSTEM_DICT = {
    skeletal:      { tr: 'İskelet Sistemi',         la: 'Systema skeletale' },
    joints:        { tr: 'Eklemler ve Bağlar',      la: 'Systema articulare' },
    muscular:      { tr: 'Kas Sistemi',             la: 'Systema musculare' },
    cardiovascular:{ tr: 'Kardiyovasküler Sistem',  la: 'Systema cardiovasculare' },
    lymphatic:     { tr: 'Lenfatik ve İmmün Sistem',la: 'Systema lymphoideum' },
    nervous:       { tr: 'Sinir Sistemi',           la: 'Systema nervosum' },
    respiratory:   { tr: 'Solunum Sistemi',         la: 'Systema respiratorium' },
    digestive:     { tr: 'Sindirim Sistemi',        la: 'Systema digestorium' },
    urogenital:    { tr: 'Üriner ve Üreme Sistemi', la: 'Systema urogenitale' },
    integumentary: { tr: 'Örtü (Deri) Sistemi',     la: 'Integumentum commune' },
  };

  function handleTap(clientX, clientY) {
    var rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    var candidates = pickable
      .filter(function (entry) { return !isHiddenFromPicking(entry); })
      .map(function (entry) { return entry.mesh; });
    var hits = raycaster.intersectObjects(candidates, false);
    if (!hits.length) {
      if(window.atlasOrgans && window.atlasOrgans.active) return;
      clearSelection();
      post({ type: 'deselect' });
      postDissectionState();
      return;
    }

    if(lab || (window.atlasOrgans && window.atlasOrgans.active)){
      var visibleHit=hits.find(function(hit){
        var planes=hit.object.material.clippingPlanes;
        return !planes || planes.every(function(plane){return plane.distanceToPoint(hit.point)>=0});
      });
      if(visibleHit){
        if(lab)lab.pick(visibleHit.object);
        else window.atlasOrgans.pick(visibleHit.object);
      }
      return;
    }
    var hit = hits[0].object;
    var entry = pickable.find(function (e) { return e.mesh === hit; });
    if(studio && !quizModeActive)focusOnTargetMesh(hit,entry);
    else highlightMesh(hit, entry);

    var displayName = (entry && entry.name) || hit.userData.meshName || hit.name || 'unknown';
    var term = termFor(displayName);
    var sysId = (entry && entry.systemId) || hit.userData.systemId || (term && term.system) || 'skeletal';
    var sysInfo = SYSTEM_DICT[sysId] || { tr: 'Anatomi Sistemi', la: 'Systema anatomicum' };
    var nTr = (term && term.tr) || displayName;
    var nLa = (term && term.la) || displayName;

    post({
      type: 'part',
      meshName: displayName,
      nameTr: nTr,
      nameLatin: nLa,
      systemNameTr: sysInfo.tr,
      systemNameLatin: sysInfo.la,
      systemId: sysId,
      vesselKind: sysId === 'cardiovascular' ? (hit.userData.materialKind || 'artery') : 'none',
    });
  }

  var lastHoverCheck = 0;
  var hoverCandidates = null;
  var quizModeActive = false;
  function invalidateHoverCache() { hoverCandidates = null; }

  function handleHover(clientX, clientY) {
    if (quizModeActive || isInteracting || dragging) {
      hoverTooltip.style.display = 'none';
      return;
    }
    var now = performance.now();
    if (now - lastHoverCheck < 75) return;
    lastHoverCheck = now;

    var rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);

    if (!hoverCandidates) {
      hoverCandidates = pickable
        .filter(function (entry) { return !isHiddenFromPicking(entry); })
        .map(function (entry) { return entry.mesh; });
    }
    var hits = raycaster.intersectObjects(hoverCandidates, false);
    if (!hits.length) {
      hoverTooltip.style.display = 'none';
      renderer.domElement.style.cursor = 'grab';
      return;
    }
    var hit = hits[0].object;
    var displayName = (hit.userData && hit.userData.meshName) || hit.name || '';
    if (!displayName) {
      hoverTooltip.style.display = 'none';
      return;
    }
    if(lab){renderer.domElement.style.cursor='pointer';return;}
    if(window.atlasOrgans && window.atlasOrgans.active){
      var aoInfo=window.atlasOrgans.hoverLabel(hit);
      if(aoInfo){
        hoverTooltip.innerHTML='<div style="font-weight:700;">'+escapeHtml(aoInfo.title)+'</div>'+(aoInfo.sub?'<div style="font-style:italic;font-size:10px;color:#65e6ed;">'+escapeHtml(aoInfo.sub)+'</div>':'');
        hoverTooltip.style.display='block';
        hoverTooltip.style.left=Math.min(clientX+14,window.innerWidth-220)+'px';
        hoverTooltip.style.top=Math.max(clientY-38,8)+'px';
      }else hoverTooltip.style.display='none';
      renderer.domElement.style.cursor='pointer';
      return;
    }
    var term = termFor(displayName);
    var tr = (term && term.tr) || displayName;
    var la = (term && term.la) || displayName;
    hoverTooltip.innerHTML =
      '<div style="font-weight:700;">' + escapeHtml(tr) + '</div>' +
      '<div style="font-style:italic;font-size:10px;color:#2bf5a5;">' + escapeHtml(la) + '</div>';
    hoverTooltip.style.display = 'block';
    hoverTooltip.style.left = Math.min(clientX + 14, window.innerWidth - 220) + 'px';
    hoverTooltip.style.top = Math.max(clientY - 38, 8) + 'px';
    renderer.domElement.style.cursor = 'pointer';
  }

  renderer.domElement.addEventListener('pointerdown', function (e) {
    downX = e.clientX; downY = e.clientY; downTime = Date.now(); dragging = false;
    hoverTooltip.style.display = 'none';
  });
  renderer.domElement.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') {
      if (Math.abs(e.clientX - downX) > 6 || Math.abs(e.clientY - downY) > 6) {
        dragging = true;
      }
      return;
    }
    if (e.buttons > 0 && (Math.abs(e.clientX - downX) > 7 || Math.abs(e.clientY - downY) > 7)) {
      dragging = true;
      hoverTooltip.style.display = 'none';
      return;
    }
    if (e.buttons === 0 && !isMobile) handleHover(e.clientX, e.clientY);
  });
  renderer.domElement.addEventListener('pointerleave', function () {
    hoverTooltip.style.display = 'none';
  });
  renderer.domElement.addEventListener('pointerup', function (e) {
    if (dragging || Date.now() - downTime > 700) return;
    handleTap(e.clientX, e.clientY);
  });

  // ────────────────────────────── CAMERA ───────────────────────────────────
  var controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = isMobile ? 0.16 : 0.09;
  controls.rotateSpeed = isMobile ? 1.55 : 0.85;
  controls.panSpeed = isMobile ? 1.0 : 0.7;
  controls.zoomSpeed = isMobile ? 1.2 : 0.9;
  controls.minDistance = 0.04;
  controls.maxDistance = 12;
  controls.target.set(0, 0.85, 0);
  controls.addEventListener('start', function () {
    isInteracting = true; cameraAnim = null;
    hoverTooltip.style.display = 'none';
    if (dprRestoreTimer) { clearTimeout(dprRestoreTimer); dprRestoreTimer = null; }
    if (basePixelRatio > dragPixelRatio) renderer.setPixelRatio(dragPixelRatio);
    if (isMobile) autoLabelsLayer.style.display = 'none';
    markDirty();
  });
  controls.addEventListener('end', function () {
    isInteracting = false;
    dprRestoreTimer = setTimeout(function () {
      renderer.setPixelRatio(basePixelRatio);
      updateAutoLabelsProjection();
      markDirty();
    }, isMobile ? 110 : 0);
    markDirty();
  });
  controls.addEventListener('change', markDirty);

  var cameraAnim = null;
  var showFascia=false, spin=0, spread=0, spreadTarget=0;
  function studioView(view, instant){
    var dir=new THREE.Vector3(0,0,1), center=controls.target.clone(), dist=camera.position.distanceTo(center);
    if(view==='Torso'||view==='Full body'){
      var full=view==='Full body';
      center.set(0,full?.86:1.255,0);
      dist=full?Math.max(2.92,1.1/camera.aspect):Math.max(1.42,.83/camera.aspect);
      if(!full)dir.x=.15;
    }else if(view==='Back')dir.z=-1;
    else if(view==='Side'||view==='Left')dir.set(1,0,0);
    else if(view==='Right')dir.set(-1,0,0);
    else if(view==='Top')dir.set(0,1,.01);
    else if(typeof view==='number'){dir.copy(camera.position).sub(center).normalize();dist=THREE.MathUtils.clamp(dist*view,controls.minDistance,controls.maxDistance);}
    if(instant){controls.target.copy(center);camera.position.copy(dir.normalize().multiplyScalar(dist)).add(center);controls.update();}
    else startOrbitAnim(center,dir,dist,typeof view==='number'?280:750);
    markDirty();
  }
  if(studio) window.studio={
    view:studioView,
    rotate:function(speed){spin=speed;},
    spread:function(enabled){spreadTarget=enabled?1:0;},
    fascia:function(on){showFascia=on;invalidateHoverCache();if(layers.muscular)applyLayerOpacity(layers.muscular);refreshShadows();},
    quality:function(dpr){basePixelRatio=dpr;dragPixelRatio=Math.min(dpr,.9);renderer.setPixelRatio(dpr);markDirty();},
    engine:{controls,camera,renderer,layers,scene,startOrbitAnim,rebuildPickable,markDirty,software,isMobile}
  };

  function visibleBounds() {
    var box = new THREE.Box3();
    var has = false;
    Object.keys(layers).forEach(function (id) {
      var layer = layers[id];
      if (!layer.visible) return;
      var b = new THREE.Box3().setFromObject(layer.group);
      if (b.isEmpty()) return;
      if (!has) { box.copy(b); has = true; } else { box.union(b); }
    });
    return has ? box : null;
  }

  function startOrbitAnim(toTarget, toDir, toDist, duration) {
    if(studio && matchMedia("(prefers-reduced-motion: reduce)").matches)duration=1;
    var fromOffset = camera.position.clone().sub(controls.target);
    if (fromOffset.lengthSq() < 1e-6) fromOffset.set(0.35, 0.12, 1.0);
    var fromSph = new THREE.Spherical().setFromVector3(fromOffset);
    var toSph = new THREE.Spherical().setFromVector3(toDir.clone().normalize().multiplyScalar(toDist));

    // Shortest angular path around Y axis so front <-> back orbits cleanly around the body
    var dTheta = toSph.theta - fromSph.theta;
    while (dTheta > Math.PI) dTheta -= Math.PI * 2;
    while (dTheta < -Math.PI) dTheta += Math.PI * 2;

    cameraAnim = {
      start: performance.now(),
      duration: duration || 720,
      fromTarget: controls.target.clone(),
      toTarget: toTarget.clone(),
      fromRadius: fromSph.radius,
      toRadius: toSph.radius,
      fromPhi: fromSph.phi,
      toPhi: Math.max(0.01, Math.min(Math.PI - 0.01, toSph.phi)),
      fromTheta: fromSph.theta,
      dTheta: dTheta,
    };
  }

  function frameBounds(box, direction, padding, immediate) {
    if (!box || box.isEmpty()) return;
    var sphere = new THREE.Sphere();
    box.getBoundingSphere(sphere);
    var radius = Math.max(sphere.radius, 1e-4);
    var fov = THREE.MathUtils.degToRad(camera.fov);
    var dist = (radius / Math.sin(fov / 2)) * (padding || 1.12);
    var dir = (direction || new THREE.Vector3(0.35, 0.12, 1.0)).clone().normalize();
    var endPos = sphere.center.clone().add(dir.clone().multiplyScalar(dist));

    camera.near = Math.max(radius / 2000, 0.001);
    camera.far = Math.max(radius * 120, 100);
    camera.updateProjectionMatrix();
    controls.minDistance = Math.max(radius * 0.08, 0.01);
    controls.maxDistance = radius * 30;

    if (immediate) {
      cameraAnim = null;
      camera.position.copy(endPos);
      controls.target.copy(sphere.center);
      controls.update();
      return;
    }

    startOrbitAnim(sphere.center, dir, dist, 620);
  }

  function resetCamera(immediate) {
    frameBounds(visibleBounds(), null, 1.12, !!immediate);
  }

  var POSTERIOR_RX = /\b(atlas|axis|vertebra|vertebrae|sacrum|coccyx|occipital|scapula|calcaneus|popliteal|gluteus|gluteal|trapezius|latissimus|soleus|gastrocnemius|spinal|cerebell|posterior|azygos|hemiazygos|dorsal|sural|semitendinosus|semimembranosus|biceps femoris|erector|rhomboid|infraspinatus|supraspinatus|teres|suboccipital|kidney|renal|nuchal|spinous|achilles|iliocostalis|longissimus|multifidus|splenius)\b/;
  var ANTERIOR_RX = /\b(sternum|manubrium|xiphoid|frontal|mandible|maxilla|nasal|patella|pectoralis|rectus abdominis|sternocleidomastoid|anterior|clavicle|trachea|larynx|heart|atrium|ventricle|ascending aorta|coronary)\b/;

  function chooseBestFocusDirection(mesh, entry, sphere, dist) {
    var name = normalizeName((entry && entry.name) || mesh.userData.meshName || mesh.name || '');
    var isPosteriorName = POSTERIOR_RX.test(name) && !/\banterior\b/.test(name);
    var isAnteriorName = ANTERIOR_RX.test(name) && !/\bposterior\b/.test(name);

    var currentDir = camera.position.clone().sub(controls.target).normalize();
    if (currentDir.lengthSq() < 0.01) currentDir.set(0.35, 0.12, 1.0).normalize();

    var bodyBox = visibleBounds();
    var bodyCenter = bodyBox ? bodyBox.getCenter(new THREE.Vector3()) : new THREE.Vector3(0, 0.85, 0);
    var outward = new THREE.Vector3(
      sphere.center.x - bodyCenter.x,
      0,
      sphere.center.z - bodyCenter.z
    );
    var hasOutward = outward.lengthSq() > 0.0004; // > 2 cm off center
    if (hasOutward) outward.normalize();

    // Candidate viewing directions around the body (+Z = front, -Z = back, +X = left, -X = right)
    var candidates = [
      { dir: new THREE.Vector3(0.0, 0.10, 1.0).normalize(), isCurrent: false },
      { dir: new THREE.Vector3(0.35, 0.12, 0.92).normalize(), isCurrent: false },
      { dir: new THREE.Vector3(-0.35, 0.12, 0.92).normalize(), isCurrent: false },
      { dir: new THREE.Vector3(0.0, 0.12, -1.0).normalize(), isCurrent: false },
      { dir: new THREE.Vector3(0.38, 0.14, -0.91).normalize(), isCurrent: false },
      { dir: new THREE.Vector3(-0.38, 0.14, -0.91).normalize(), isCurrent: false },
      { dir: new THREE.Vector3(1.0, 0.10, 0.18).normalize(), isCurrent: false },
      { dir: new THREE.Vector3(-1.0, 0.10, 0.18).normalize(), isCurrent: false },
      { dir: new THREE.Vector3(0.82, 0.12, -0.56).normalize(), isCurrent: false },
      { dir: new THREE.Vector3(-0.82, 0.12, -0.56).normalize(), isCurrent: false },
      { dir: currentDir.clone(), isCurrent: true },
    ];

    // Collect opaque visible meshes to test occlusion via raycasting
    var occluders = [];
    for (var i = 0; i < pickable.length; i++) {
      var p = pickable[i];
      if (!p.mesh.visible) continue;
      if (p.mesh === mesh) { occluders.push(p.mesh); continue; }
      var mat = p.mesh.material;
      if (mat && mat.transparent && mat.opacity < 0.35) continue;
      occluders.push(p.mesh);
    }

    var probeRay = new THREE.Raycaster();
    var upAxis = new THREE.Vector3(0, 1, 0);
    var rightAxis = new THREE.Vector3();
    var orthoUp = new THREE.Vector3();
    var probeOrigin = new THREE.Vector3();
    var probeTarget = new THREE.Vector3();
    var probeDir = new THREE.Vector3();
    var sampleOffset = Math.min(sphere.radius * 0.42, 0.035);
    var rayStartDist = Math.max(dist + 0.55, 1.2);

    var bestDir = candidates[0].dir;
    var bestScore = -1e9;

    for (var c = 0; c < candidates.length; c++) {
      var d = candidates[c].dir;
      rightAxis.crossVectors(upAxis, d);
      if (rightAxis.lengthSq() < 1e-4) rightAxis.set(1, 0, 0);
      rightAxis.normalize();
      orthoUp.crossVectors(d, rightAxis).normalize();

      var offsets = [
        [0, 0],
        [sampleOffset, 0],
        [-sampleOffset, 0],
        [0, sampleOffset],
        [0, -sampleOffset],
      ];

      var clearHits = 0;
      var blockerCount = 0;

      for (var k = 0; k < offsets.length; k++) {
        probeTarget.copy(sphere.center)
          .addScaledVector(rightAxis, offsets[k][0])
          .addScaledVector(orthoUp, offsets[k][1]);
        probeOrigin.copy(probeTarget).addScaledVector(d, rayStartDist);
        probeDir.copy(d).negate();
        probeRay.set(probeOrigin, probeDir);
        probeRay.far = rayStartDist + sphere.radius + 0.05;

        var hits = probeRay.intersectObjects(occluders, false);
        if (hits.length > 0) {
          if (hits[0].object === mesh) {
            clearHits++;
          } else {
            // Check how many occluders sit in front of our target mesh
            var targetIdx = -1;
            for (var h = 0; h < hits.length; h++) {
              if (hits[h].object === mesh) { targetIdx = h; break; }
            }
            blockerCount += targetIdx > 0 ? targetIdx : 3;
          }
        }
      }

      var score = clearHits * 25 - blockerCount * 4;

      // Anatomical side preferences (posterior structures like Atlas/Scapula/Sacrum -> -Z)
      if (isPosteriorName) score += (-d.z) * 28;
      if (isAnteriorName) score += d.z * 20;

      // Geometric outward bias (e.g. left scapula at +X,-Z prefers back-left view)
      if (hasOutward) {
        score += (d.x * outward.x + d.z * outward.z) * 14;
      }

      // Small stability preference for current angle ONLY if unobstructed
      if (candidates[c].isCurrent && clearHits >= 4) {
        score += 6;
      }

      if (score > bestScore) {
        bestScore = score;
        bestDir = d;
      }
    }

    return bestDir.clone().normalize();
  }

  function focusOnTargetMesh(mesh, entry, colorMode) {
    mesh.updateWorldMatrix(true, false);
    var box = new THREE.Box3().setFromObject(mesh);
    if (box.isEmpty()) return false;
    var sphere = new THREE.Sphere();
    box.getBoundingSphere(sphere);
    var radius = Math.max(sphere.radius, 0.012);
    var dist = Math.max(radius * 3.4, 0.20);
    var bestDir = chooseBestFocusDirection(mesh, entry, sphere, dist);

    startOrbitAnim(sphere.center, bestDir, dist, 760);
    controls.minDistance = Math.max(radius * 0.5, 0.015);
    controls.maxDistance = Math.max(radius * 24, 6);
    highlightMesh(mesh, entry, colorMode);
    return true;
  }

  function focusOnMesh(meshName, colorMode) {
    var target = normalizeName(meshName);
    if (!target) return false;
    var best = null;
    Object.keys(layers).forEach(function (id) {
      var layer = layers[id];
      if (!layer.visible || best) return;
      layer.meshes.forEach(function (entry) {
        if (best) return;
        if (normalizeName(entry.name) === target) best = entry;
      });
    });
    if (!best) {
      Object.keys(layers).forEach(function (id) {
        var layer = layers[id];
        if (!layer.visible || best) return;
        layer.meshes.forEach(function (entry) {
          if (best) return;
          var key = normalizeName(entry.name);
          if (key.indexOf(target) >= 0 || target.indexOf(key) >= 0) best = entry;
        });
      });
    }
    if (!best) return false;
    best.mesh.visible = true;
    hiddenMeshes.delete(best.mesh);
    rebuildPickable();
    return focusOnTargetMesh(best.mesh, best, colorMode);
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // ──────────────────────────── PUBLIC BRIDGE ──────────────────────────────
  window.__addLayer = function (cfg, urls) {
    addLayer(cfg, urls || [], function () { window.__isReady = true; });
  };
  window.loadLayerIfNeeded = function (cfg, urls) {
    addLayer(cfg, urls || [], function () { window.__isReady = true; });
  };
  window.__toggleLayer = function (systemId, visible) {
    var layer = layers[systemId];
    if (!layer) return;
    layer.visible = visible !== false;
    if(studio && !layer.visible && selectedEntry && selectedEntry.systemId===systemId){
      clearSelection();post({type:'deselect'});
    }
    layer.group.visible = layer.visible;
    rebuildPickable();
    rebuildAutoLandmarks();
    syncShadowCatcher();
    refreshShadows();
  };
  window.__setOpacity = function (systemId, opacity) {
    var layer = layers[systemId];
    if (!layer) return;
    layer.opacity = Math.max(0, Math.min(1, Number(opacity)));
    applyLayerOpacity(layer);
    invalidateHoverCache();
    updateAutoLabelsProjection();
    markDirty();
  };
  window.__removeLayer = function (systemId) { removeLayer(systemId); rebuildAutoLandmarks(); refreshShadows(); };
  window.__setGender = function (value) { gender = value === 'female' ? 'female' : 'male'; return gender; };
  window.__focusOnMesh = function (name, colorMode) { markDirty(); return focusOnMesh(name, colorMode); };
  window.setSelectionColor = function (mode) {
    if (!selectedMesh || !selectedMesh.material) return;
    var pal = pickHighlightPalette(selectedMesh, selectedEntry, mode);
    applyHighlightStyle(selectedMesh.material, pal);
    markDirty();
  };
  window.__resetCamera = function () { cameraAnim = null; resetCamera(false); controls.update(); markDirty(); };
  window.__clearSelection = function () { clearSelection(); postDissectionState(); updateAutoLabelsProjection(); markDirty(); };

  // Standardized public bridge aliases
  window.toggleSystemLayer = window.__toggleLayer;
  window.setSystemOpacity = window.__setOpacity;
  window.switchGender = window.__setGender;
  window.focusOnMesh = window.__focusOnMesh;
  window.resetCamera = window.__resetCamera;
  window.setAutoLabels = function (enabled) {
    autoLabelsEnabled = !!enabled && !quizModeActive;
    if (autoLabelsEnabled) rebuildAutoLandmarks();
    else clearAutoLabelsDom();
    markDirty();
  };
  window.setQuizMode = function (enabled) {
    quizModeActive = !!enabled;
    if (quizModeActive) {
      autoLabelsEnabled = false;
      clearAutoLabelsDom();
      hoverTooltip.style.display = 'none';
    }
    markDirty();
  };
  window.focusClinicalCase = function (meshNames, fadeOthers) {
    if (!Array.isArray(meshNames) || !meshNames.length) return false;
    var ok = focusOnMesh(meshNames[0], 'clinical');
    if (ok && fadeOthers !== false && selectedMesh) {
      applyFadeOthers(selectedMesh);
      // Keep related case meshes opaque too so user sees the anatomical relationship
      var relatedSet = new Set(meshNames.map(normalizeName));
      Object.keys(layers).forEach(function (id) {
        layers[id].meshes.forEach(function (entry) {
          if (entry.mesh === selectedMesh) return;
          if (relatedSet.has(normalizeName(entry.name)) && fadedBackup.has(entry.mesh)) {
            entry.mesh.material = fadedBackup.get(entry.mesh);
            fadedBackup.delete(entry.mesh);
          }
        });
      });
      postDissectionState();
    }
    markDirty();
    return ok;
  };

  // Dissection & classroom bridge
  window.hideSelectedMesh = function () {
    if (selectedMesh) { hideMeshesList([selectedMesh]); updateAutoLabelsProjection(); refreshShadows(); }
  };
  window.isolateSelectedMesh = function () {
    if (selectedMesh) { isolateMesh(selectedMesh); updateAutoLabelsProjection(); refreshShadows(); }
  };
  window.setFadeOthers = function (enabled) {
    if (enabled && selectedMesh) {
      applyFadeOthers(selectedMesh);
    } else {
      clearFadeOthers();
    }
    postDissectionState();
    markDirty();
  };
  window.undoDissection = function () { undoDissection(); updateAutoLabelsProjection(); refreshShadows(); };
  window.restoreAllMeshes = function () { restoreAllMeshes(); updateAutoLabelsProjection(); refreshShadows(); };
  window.togglePinSelected = function () { togglePinOnSelected(); markDirty(); };
  window.clearPins = function () { clearPins(); markDirty(); };
  window.setAnatomicalPlane = function (planeKey, visible, clip, offset) {
    var st = planeState[planeKey];
    if (!st) return;
    st.visible = !!visible;
    if (typeof clip === 'boolean') st.clip = clip;
    if (typeof offset === 'number' && !isNaN(offset)) st.offset = Math.max(-1, Math.min(1, offset));
    updateAnatomicalPlanesGeometry();
    markDirty();
  };
  window.setVesselFilter = function (mode) {
    vesselFilter = (mode === 'arteries' || mode === 'veins' || mode === 'heart') ? mode : 'all';
    if (layers.cardiovascular) applyVesselFilterToLayer(layers.cardiovascular);
    rebuildPickable();
    updateAutoLabelsProjection();
    postDissectionState();
    refreshShadows();
  };

  window.__debugInfo = function () {
    var layerInfo = {};
    Object.keys(layers).forEach(function (id) {
      var layer = layers[id];
      var box = new THREE.Box3().setFromObject(layer.group);
      layerInfo[id] = {
        visible: layer.visible,
        opacity: layer.opacity,
        meshes: layer.meshes.length,
        min: box.isEmpty() ? null : box.min.toArray().map(function (v) { return Number(v.toFixed(3)); }),
        max: box.isEmpty() ? null : box.max.toArray().map(function (v) { return Number(v.toFixed(3)); }),
      };
    });
    return JSON.stringify({
      layers: layerInfo,
      pickable: pickable.length,
      hidden: hiddenMeshes.size,
      vesselFilter: vesselFilter,
      pins: pinnedItems.length,
    });
  };

  // ─────────────────────────────── LOOP ────────────────────────────────────
  function resize() {
    var w = container.clientWidth || window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 800;
    var h = container.clientHeight || window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 600;
    if (w > 0 && h > 0) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      markDirty();
    }
  }
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(container);
  resize();
  setTimeout(resize, 60);
  setTimeout(resize, 250);
  setTimeout(resize, 800);

  var _spinOffset = new THREE.Vector3();
  var _spinAxis = new THREE.Vector3(0, 1, 0);
  var _animOffset = new THREE.Vector3();
  var lastFrame = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    var delta = Math.min((now || performance.now()) - lastFrame, 150);
    lastFrame = now || performance.now();

    var animating = !!(studio && window.exploreFrame && window.exploreFrame(delta));
    if(spin && !cameraAnim && !isInteracting){
      _spinOffset.copy(camera.position).sub(controls.target).applyAxisAngle(_spinAxis,delta*.00032*spin);
      camera.position.copy(controls.target).add(_spinOffset);
      animating=true;
    }
    if(spread!==spreadTarget){
      spread+=(spreadTarget-spread)*(1-Math.exp(-delta/145));
      if(Math.abs(spreadTarget-spread)<.003)spread=spreadTarget;
      var active=Object.values(layers).filter(function(l){
        if(!l.visible)l.group.position.x=0;
        return l.visible;
      });
      active.forEach(function(l,i){l.group.position.x=(i-(active.length-1)/2)*spread*.52;});
      if(spread===spreadTarget){rebuildAutoLandmarks();refreshShadows();}
      animating=true;
    }
    if (cameraAnim) {
      animating = true;
      var t = Math.min((performance.now() - cameraAnim.start) / cameraAnim.duration, 1);
      var e = easeInOutCubic(t);
      controls.target.lerpVectors(cameraAnim.fromTarget, cameraAnim.toTarget, e);
      var r = cameraAnim.fromRadius + (cameraAnim.toRadius - cameraAnim.fromRadius) * e;
      var phi = cameraAnim.fromPhi + (cameraAnim.toPhi - cameraAnim.fromPhi) * e;
      var theta = cameraAnim.fromTheta + cameraAnim.dTheta * e;
      _animOffset.setFromSphericalCoords(r, phi, theta);
      camera.position.copy(controls.target).add(_animOffset);
      if (t >= 1) cameraAnim = null;
    }

    if (controls.update(delta / 1000)) {
      animating = true;
    }

    if(studio && (software||isMobile) && !isInteracting){
      const ratio=animating ? Math.min(dragPixelRatio,software?.56:1) : basePixelRatio;
      if(renderer.getPixelRatio()!==ratio){renderer.setPixelRatio(ratio);needsRender=true}
    }
    if (animating || needsRender) {
      needsRender = false;
      renderer.render(scene, camera);
      if(lab)lab.project();
      else if(window.atlasOrgans)window.atlasOrgans.project();
      if (pinnedItems.length) updatePinsProjection();
      if (!(isMobile && isInteracting)) updateAutoLabelsProjection();
    }
  }
  requestAnimationFrame(animate);

  if(studio){window.atlasLayers=layers;window.refreshAtlas=function(){rebuildPickable();rebuildAutoLandmarks();refreshShadows()};}
  if(studio && window.setupExplore)window.setupExplore({camera,controls,renderer,layers,scene,startOrbitAnim,markDirty,isMobile,software,basePixelRatio});
  if(lab){
    shadowCatcher.visible=false;
    renderer.shadowMap.enabled=false;
    lab.connect({controls,camera,renderer,layers,startOrbitAnim,rebuildPickable,markDirty,software,isMobile});
  }
  post({ type: 'ready' });
})();
