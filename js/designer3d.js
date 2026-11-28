const COLORS = [
    { name: 'Charcoal Gray', hex: '#363d44', swatch: '#363d44', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Matte Black', hex: '#1a1a1a', swatch: '#1a1a1a', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Burnished Slate', hex: '#4b443c', swatch: '#4b443c', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Cocoa Brown', hex: '#584537', swatch: '#584537', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Crimson Red', hex: '#7b2d26', swatch: '#7b2d26', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Desert Sand', hex: '#d2b48c', swatch: '#d2b48c', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Fern Green', hex: '#3e4d3a', swatch: '#3e4d3a', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Gallery Blue', hex: '#2a4d69', swatch: '#2a4d69', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Hawaiian Blue', hex: '#0077be', swatch: '#0077be', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Light Gray', hex: '#b0b3b5', swatch: '#b0b3b5', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Polar White', hex: '#f8f9fa', swatch: '#f8f9fa', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Rustic Red', hex: '#8b0000', swatch: '#8b0000', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Saddle Tan', hex: '#a67b5b', swatch: '#a67b5b', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Solar White', hex: '#ffffff', swatch: '#ffffff', warranty: '40-Year Limited Sherwin-Williams WeatherXL Paint Warranty' },
    { name: 'Galvalume Plus', hex: '#9ea1a3', swatch: '#9ea1a3', metallic: true, warranty: '25-Year Galvalume Plus Finish Warranty' }
];

let scene, camera, renderer;
let buildingGroup, interiorGroup, exteriorGroup, porchGroup, dimGroup;
let textures = {};
let openings = [
    { type: 'rollup', wall: 'front', w: 10, h: 10, x: -9 },
    { type: 'rollup', wall: 'front', w: 10, h: 10, x: 9 },
    { type: 'walk', wall: 'front', w: 3, h: 7, x: 0 },
    { type: 'window', wall: 'right', w: 4, h: 3, x: -10 },
    { type: 'window', wall: 'right', w: 4, h: 3, x: 10 }
];
let currentPorchSide = 'front';
let cameraControl = { theta: 0.78, phi: 1.02, radius: 110 };
let cameraTargetY = 8;

const FRAME_WALL_INSET = 0.45;
const FRAME_ROOF_DROP = 0.35;
const FRAME_MEMBER_CLEARANCE = 0.3;

function makePorch() {
    return { active: false, depth: 10, lenPct: 100, offset: 0, height: 10, pitch: 2, slab: true, soffit: false };
}

let config = {
    width: 30,
    length: 40,
    height: 14,
    roofStyle: 'gable',
    roofPitch: 3,
    overhang: 1,
    soffit: true,
    wallColor: COLORS[0],
    roofColor: COLORS[14],
    wainscotOn: false,
    wainscotColor: COLORS[1],
    trimColor: COLORS[1],
    xray: false,
    dimensions: true,
    mezzanine: false,
    mezzDepth: 15,
    mezzHeight: 9,
    porches: {
        front: makePorch(),
        back: makePorch(),
        left: makePorch(),
        right: makePorch()
    }
};

function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
function el(id) { return document.getElementById(id); }
function setText(id, value) { const node = el(id); if (node) node.textContent = value; }
function getValue(id) { const node = el(id); return node ? node.value : ''; }
function isChecked(id) { const node = el(id); return !!(node && node.checked); }

function colorForTarget(target) {
    const key = { wall: 'wallColor', roof: 'roofColor', wainscot: 'wainscotColor', trim: 'trimColor' }[target] || 'wallColor';
    return config[key];
}

function warrantyText(color) {
    if (color.metallic) {
        return '<strong>' + color.warranty + '</strong>26-Gauge Bare Galvalume Sheet • UL Class 4 Hail Impact Rated • Class 90 Wind Uplift Rated';
    }
    return '<strong>' + color.warranty + '</strong>Fade, Chalk &amp; Peel Protection • 26-Gauge Royal Metal Building Panel • UL Class 4 Hail Impact Rated • Class 90 Wind Uplift Rated';
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function makeCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

function qualityTexture(texture) {
    texture.anisotropy = renderer && renderer.capabilities
        ? renderer.capabilities.getMaxAnisotropy()
        : 1;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
}

function makeSkyTexture() {
    const canvas = makeCanvas(16, 512);
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#5c96cf');
    gradient.addColorStop(0.42, '#a8c9e6');
    gradient.addColorStop(0.63, '#e8f1f8');
    gradient.addColorStop(1, '#d2dce6');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 16, 512);
    const texture = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding) texture.encoding = THREE.sRGBEncoding;
    return qualityTexture(texture);
}

function makeRibTexture() {
    const canvas = makeCanvas(128, 128);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 16) {
        const g = ctx.createLinearGradient(x, 0, x + 16, 0);
        g.addColorStop(0, '#c0c0c0');
        g.addColorStop(0.28, '#949494');
        g.addColorStop(0.62, '#5e5e5e');
        g.addColorStop(1, '#a4a4a4');
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, 16, 128);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return qualityTexture(texture);
}

function makeConcreteTexture() {
    const canvas = makeCanvas(256, 256);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#bcbfc2';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const r = 22 + Math.random() * 42;
        const blotch = ctx.createRadialGradient(x, y, 0, x, y, r);
        blotch.addColorStop(0, i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(88,94,100,0.028)');
        blotch.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = blotch;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    for (let i = 0; i < 1100; i++) {
        const v = 184 + Math.floor(Math.random() * 34);
        ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.075)';
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 1, 1);
    }
    ctx.fillStyle = 'rgba(72,78,84,0.26)';
    ctx.fillRect(0, 0, 2, 256);
    ctx.fillRect(0, 0, 256, 2);
    ctx.fillStyle = 'rgba(236,239,241,0.16)';
    ctx.fillRect(2, 2, 2, 254);
    ctx.fillRect(2, 2, 254, 2);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    if (THREE.sRGBEncoding) texture.encoding = THREE.sRGBEncoding;
    return qualityTexture(texture);
}

function makeGravelTexture() {
    const canvas = makeCanvas(256, 256);
    const ctx = canvas.getContext('2d');
    const base = ctx.createLinearGradient(0, 0, 256, 256);
    base.addColorStop(0, '#a8a49b');
    base.addColorStop(1, '#928e86');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    const tones = ['#aaa69d', '#9c988f', '#87847d', '#b5b0a6', '#a29e95'];
    ctx.globalAlpha = 0.34;
    for (let i = 0; i < 780; i++) {
        ctx.fillStyle = tones[Math.floor(Math.random() * tones.length)];
        ctx.beginPath();
        ctx.ellipse(Math.random() * 256, Math.random() * 256, 1.2 + Math.random() * 2.4, 0.8 + Math.random() * 1.6, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    if (THREE.sRGBEncoding) texture.encoding = THREE.sRGBEncoding;
    return qualityTexture(texture);
}

function makeLabelTexture(text) {
    const canvas = makeCanvas(384, 84);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(12,20,30,0.92)';
    ctx.fillRect(2, 2, 380, 80);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 380, 80);
    ctx.fillStyle = '#e8f6ff';
    ctx.font = '700 34px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 192, 44);
    const texture = new THREE.CanvasTexture(canvas);
    if (THREE.sRGBEncoding) texture.encoding = THREE.sRGBEncoding;
    return qualityTexture(texture);
}

function ownTexture(material, texture) {
    if (!material.userData.ownedTextures) material.userData.ownedTextures = [];
    material.userData.ownedTextures.push(texture);
    return texture;
}

function repeatedTexture(source, x, y) {
    const texture = source.clone();
    texture.repeat.set(x, y);
    texture.anisotropy = renderer && renderer.capabilities
        ? renderer.capabilities.getMaxAnisotropy()
        : source.anisotropy;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
}

function initTextures() {
    textures.sky = makeSkyTexture();
    textures.rib = makeRibTexture();
    textures.concrete = makeConcreteTexture();
    textures.gravel = makeGravelTexture();
}

function initEnvironment() {
    const sky = new THREE.Mesh(
        new THREE.SphereGeometry(700, 32, 16),
        new THREE.MeshBasicMaterial({ map: textures.sky, side: THREE.BackSide, depthWrite: false, fog: false })
    );
    sky.renderOrder = -10;
    scene.add(sky);

    scene.fog = new THREE.Fog(0xdbe7f3, 180, 560);

    const groundTex = repeatedTexture(textures.gravel, 56, 56);
    const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, color: '#a9a49b', roughness: 1, metalness: 0 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.6;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(720, 72, 0x7f98b0, 0xaebdca);
    grid.position.y = -0.585;
    grid.material.transparent = true;
    grid.material.opacity = 0.26;
    scene.add(grid);

    const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x9a8a70, 0.92);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4e2, 1.35);
    sun.position.set(85, 130, 65);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -150;
    sun.shadow.camera.right = 150;
    sun.shadow.camera.top = 150;
    sun.shadow.camera.bottom = -150;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 420;
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.025;
    sun.shadow.radius = 3;
    scene.add(sun);
    scene.add(sun.target);

    const fill = new THREE.DirectionalLight(0xd8e8ff, 0.28);
    fill.position.set(-70, 55, -80);
    scene.add(fill);
}

function init() {
    const container = el('building-canvas');
    if (!container || !window.THREE) return;

    scene = new THREE.Scene();
    scene.background = new THREE.Color('#dbe7f3');

    camera = new THREE.PerspectiveCamera(45, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 1800);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
    if (THREE.ACESFilmicToneMapping) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
    }
    container.appendChild(renderer.domElement);

    initTextures();
    initEnvironment();

    buildingGroup = new THREE.Group();
    scene.add(buildingGroup);
    interiorGroup = new THREE.Group();
    buildingGroup.add(interiorGroup);
    exteriorGroup = new THREE.Group();
    buildingGroup.add(exteriorGroup);
    porchGroup = new THREE.Group();
    buildingGroup.add(porchGroup);
    dimGroup = new THREE.Group();
    buildingGroup.add(dimGroup);

    initControls();
    updateCamera();
    initUI();
    updateBuilding();
    animate();

    window.addEventListener('resize', onWindowResize);
}

function initControls() {
    const canvas = renderer.domElement;
    canvas.style.touchAction = 'none';

    canvas.addEventListener('pointerdown', e => {
        cameraControl.dragging = true;
        cameraControl.lastX = e.clientX;
        cameraControl.lastY = e.clientY;
        canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
        if (!cameraControl.dragging) return;
        const dx = e.clientX - cameraControl.lastX;
        const dy = e.clientY - cameraControl.lastY;
        cameraControl.lastX = e.clientX;
        cameraControl.lastY = e.clientY;
        cameraControl.theta -= dx * 0.006;
        cameraControl.phi = clamp(cameraControl.phi - dy * 0.006, 0.28, 1.48);
        updateCamera();
    });
    const stop = () => { cameraControl.dragging = false; };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    canvas.addEventListener('wheel', e => {
        e.preventDefault();
        cameraControl.radius = clamp(cameraControl.radius + e.deltaY * 0.08, 45, 260);
        updateCamera();
    }, { passive: false });
}

function updateCamera() {
    const c = cameraControl;
    const sinPhi = Math.sin(c.phi);
    camera.position.set(
        c.radius * sinPhi * Math.sin(c.theta),
        cameraTargetY + c.radius * Math.cos(c.phi),
        c.radius * sinPhi * Math.cos(c.theta)
    );
    camera.lookAt(0, cameraTargetY, 0);
}

function onWindowResize() {
    const container = el('building-canvas');
    if (!container || !camera || !renderer) return;
    camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

function initUI() {
    const scalarInputs = {
        'b-width': 'width', 'b-length': 'length', 'b-height': 'height',
        'roof-style': 'roofStyle', 'roof-pitch': 'roofPitch', 'roof-ov': 'overhang',
        'soffit-on': 'soffit', 'wainscot-on': 'wainscotOn',
        'mezz-on': 'mezzanine', 'mezz-depth': 'mezzDepth', 'mezz-height': 'mezzHeight'
    };

    Object.entries(scalarInputs).forEach(([id, key]) => {
        const node = el(id);
        if (!node) return;
        node.addEventListener('input', () => {
            config[key] = node.type === 'checkbox' ? node.checked : (isNaN(node.value) ? node.value : parseFloat(node.value));
            updateLabels();
            updateBuilding();
        });
    });

    const porchInputs = {
        'porch-active': 'active', 'porch-depth': 'depth', 'porch-len-pct': 'lenPct',
        'porch-off': 'offset', 'porch-height': 'height', 'porch-pitch': 'pitch',
        'porch-slab': 'slab', 'porch-soffit': 'soffit'
    };

    Object.entries(porchInputs).forEach(([id, key]) => {
        const node = el(id);
        if (!node) return;
        node.addEventListener('input', () => {
            config.porches[currentPorchSide][key] = node.type === 'checkbox' ? node.checked : parseFloat(node.value);
            updateLabels();
            updateBuilding();
        });
    });

    const sideSelect = el('porch-edit-side');
    if (sideSelect) {
        sideSelect.addEventListener('change', () => {
            currentPorchSide = sideSelect.value;
            syncPorchControls();
            updateLabels();
        });
    }
    syncPorchControls();

    [['open-w', 'ow-val'], ['open-h', 'oh-val'], ['open-x', 'ox-val']].forEach(([id, label]) => {
        const node = el(id);
        if (!node) return;
        node.addEventListener('input', () => setText(label, node.value));
    });

    const swatchGrid = el('swatch-grid');
    if (swatchGrid) {
        COLORS.forEach((color, index) => {
            const swatch = document.createElement('div');
            swatch.className = 'swatch';
            swatch.dataset.index = index;
            swatch.style.backgroundColor = color.swatch;
            swatch.setAttribute('role', 'button');
            swatch.setAttribute('tabindex', '0');
            swatch.setAttribute('aria-label', color.name + ', ' + color.warranty);
            swatch.title = color.name + ' — ' + color.warranty;
            swatch.addEventListener('click', () => applyColor(index));
            swatch.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); applyColor(index); }
            });
            swatchGrid.appendChild(swatch);
        });
    }

    const targetSelect = el('color-target');
    if (targetSelect) {
        targetSelect.addEventListener('change', () => {
            updateSwatchSelection();
            updateWarrantyBox();
            updateLabels();
        });
    }
    updateSwatchSelection();
    updateWarrantyBox();

    const xrayButton = el('xray-toggle');
    if (xrayButton) {
        xrayButton.addEventListener('click', () => {
            config.xray = !config.xray;
            xrayButton.classList.toggle('active', config.xray);
            xrayButton.textContent = 'Interior X-Ray Cutaway: ' + (config.xray ? 'ON' : 'OFF');
            updateLabels();
            updateBuilding();
        });
    }

    const dimsButton = el('dims-toggle');
    if (dimsButton) {
        dimsButton.addEventListener('click', () => {
            config.dimensions = !config.dimensions;
            dimsButton.classList.toggle('active', config.dimensions);
            dimsButton.textContent = 'Dimensions: ' + (config.dimensions ? 'ON' : 'OFF');
            updateBuilding();
        });
    }

    const addOpening = el('add-opening');
    if (addOpening) {
        addOpening.addEventListener('click', () => {
            openings.push({
                type: getValue('open-type') || 'rollup',
                wall: getValue('open-wall') || 'front',
                w: parseFloat(getValue('open-w')) || 3,
                h: parseFloat(getValue('open-h')) || 3,
                x: parseFloat(getValue('open-x')) || 0
            });
            updateOpeningList();
            updateLabels();
            updateBuilding();
        });
    }

    const form = el('quote-form');
    if (form) {
        form.addEventListener('submit', e => {
            e.preventDefault();
            if (form.reportValidity && !form.reportValidity()) return;
            const name = (getValue('q-name') || 'There').trim();
            const lines = ['3D Building Designer request', '', 'Name: ' + name,
                'Phone: ' + getValue('q-phone'), 'Email: ' + getValue('q-email'),
                'City / County: ' + getValue('q-city'),
                'Include concrete slab quote: ' + (isChecked('q-slab') ? 'Yes' : 'No'),
                'Notes: ' + getValue('q-notes'), '', 'Design specs:'].concat(specLines());
            const status = el('quote-status');
            if (status) status.textContent = 'Your design is ready in your email app. If it does not open, call (512) 965-6429.';
            window.location.href = 'mailto:luke@lrmobileweldingcontracting.com?subject=' +
                encodeURIComponent('3D design request — ' + name) + '&body=' + encodeURIComponent(lines.join('\n'));
        });
    }

    updateOpeningList();
    updateLabels();
}

function syncPorchControls() {
    const p = config.porches[currentPorchSide];
    const values = {
        'porch-active': p.active, 'porch-depth': p.depth, 'porch-len-pct': p.lenPct,
        'porch-off': p.offset, 'porch-height': p.height, 'porch-pitch': p.pitch,
        'porch-slab': p.slab, 'porch-soffit': p.soffit
    };
    Object.entries(values).forEach(([id, value]) => {
        const node = el(id);
        if (!node) return;
        if (node.type === 'checkbox') node.checked = value;
        else node.value = value;
    });
}

function applyColor(index) {
    const color = COLORS[index];
    if (!color) return;
    const target = getValue('color-target') || 'wall';
    const key = { wall: 'wallColor', roof: 'roofColor', wainscot: 'wainscotColor', trim: 'trimColor' }[target] || 'wallColor';
    config[key] = color;
    updateSwatchSelection();
    updateWarrantyBox();
    updateLabels();
    updateBuilding();
}

function updateSwatchSelection() {
    const current = colorForTarget(getValue('color-target'));
    const index = COLORS.indexOf(current);
    document.querySelectorAll('.swatch').forEach(swatch => {
        swatch.classList.toggle('selected', Number(swatch.dataset.index) === index);
    });
}

function updateWarrantyBox() {
    const box = el('warranty-box');
    if (box) box.innerHTML = warrantyText(colorForTarget(getValue('color-target')));
}

function updateLabels() {
    const p = config.porches[currentPorchSide];
    setText('w-val', config.width);
    setText('l-val', config.length);
    setText('h-val', config.height);
    setText('p-val', config.roofPitch);
    setText('ov-val', config.overhang);
    setText('pd-val', p.depth);
    setText('pl-val', p.lenPct);
    setText('po-val', p.offset);
    setText('ph-val', p.height);
    setText('pp-val', p.pitch);
    setText('md-val', config.mezzDepth);
    setText('mh-val', config.mezzHeight);
    setText('lbl-wall', config.wallColor.name);
    setText('lbl-roof', config.roofColor.name);
    setText('lbl-wainscot', config.wainscotColor.name);
    setText('lbl-trim', config.trimColor.name);

    const sqft = config.width * config.length;
    const covered = sqft + ['front', 'back', 'left', 'right'].reduce((sum, side) => {
        const porch = config.porches[side];
        if (!porch.active) return sum;
        const span = (side === 'front' || side === 'back') ? config.width : config.length;
        return sum + Math.max(4, span * porch.lenPct / 100) * porch.depth;
    }, 0);
    setText('sqft-hud', 'Ground: ' + Math.round(sqft).toLocaleString() + ' sq ft | Covered: ' + Math.round(covered).toLocaleString() + ' sq ft');
    updateSpecSummary();
}

function updateOpeningList() {
    const list = el('opening-list');
    if (!list) return;
    list.innerHTML = '';
    openings.forEach((op, i) => {
        const chip = document.createElement('div');
        chip.className = 'item-chip';
        const label = document.createElement('span');
        label.textContent = op.type + " (" + op.w + "'x" + op.h + "') on " + op.wall;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = 'X';
        remove.setAttribute('aria-label', 'Remove ' + op.type);
        remove.addEventListener('click', () => {
            openings.splice(i, 1);
            updateOpeningList();
            updateLabels();
            updateBuilding();
        });
        chip.appendChild(label);
        chip.appendChild(remove);
        list.appendChild(chip);
    });
}

function specLines() {
    const roofNames = { gable: 'Gable', hip: 'Hip (4-slope)', single: 'Single-slope / lean-to' };
    const lines = [];
    lines.push('Building: ' + config.width + ' ft W x ' + config.length + ' ft L x ' + config.height + ' ft eave height');
    lines.push('Roof: ' + (roofNames[config.roofStyle] || config.roofStyle) + ' at ' + config.roofPitch + ':12 pitch');
    lines.push('Overhangs: ' + config.overhang + ' ft on all sides, boxed soffits ' + (config.soffit ? 'included' : 'omitted'));
    lines.push('Wall sheeting: ' + config.wallColor.name + ' — ' + config.wallColor.warranty);
    lines.push('Roof panels: ' + config.roofColor.name + ' — ' + config.roofColor.warranty);
    lines.push('Trim: ' + config.trimColor.name);
    if (config.wainscotOn) lines.push('Wainscot: 3 ft accent band in ' + config.wainscotColor.name);
    lines.push('Framing: welded red-iron columns, rafters and purlins' + (config.xray ? ' (X-ray view enabled)' : ''));
    const sides = ['front', 'back', 'left', 'right'].filter(side => config.porches[side].active);
    if (sides.length) {
        sides.forEach(side => {
            const p = config.porches[side];
            lines.push('Porch, ' + side + ': ' + p.depth + ' ft depth, ' + p.lenPct + '% of wall, ' + p.offset + ' ft offset, ' +
                p.height + ' ft posts, ' + p.pitch + ':12 pitch, slab ' + (p.slab ? 'yes' : 'no') + ', soffit ' + (p.soffit ? 'yes' : 'no'));
        });
    } else {
        lines.push('Porches: none enabled');
    }
    if (config.mezzanine) lines.push('Mezzanine: ' + config.mezzDepth + ' ft depth at ' + config.mezzHeight + ' ft deck height');
    lines.push('Openings: ' + (openings.length
        ? openings.map(op => op.type + ' ' + op.w + 'x' + op.h + ' on ' + op.wall + ' at ' + op.x + ' ft offset').join('; ')
        : 'none added yet'));
    return lines;
}

function updateSpecSummary() {
    const summary = el('spec-summary');
    if (!summary) return;
    summary.innerHTML = '<strong>Current design specs:</strong><br>' + specLines().map(escapeHtml).join('<br>');
}

function disposeMaterial(material) {
    if (!material) return;
    const owned = material.userData && material.userData.ownedTextures;
    if (owned) owned.forEach(texture => texture.dispose());
    material.dispose();
}

function clearGroup(group) {
    while (group.children.length > 0) {
        const obj = group.children[0];
        obj.traverse(child => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) child.material.forEach(disposeMaterial);
                else disposeMaterial(child.material);
            }
        });
        group.remove(obj);
    }
}

function addQuad(points, material, group) {
    const positions = [];
    points.forEach(p => positions.push(p[0], p[1], p[2]));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const indices = [];
    for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
    geo.setIndex(indices);

    const a = new THREE.Vector3(points[0][0], points[0][1], points[0][2]);
    const b = new THREE.Vector3(points[1][0], points[1][1], points[1][2]);
    const c = new THREE.Vector3(points[2][0], points[2][1], points[2][2]);
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const uvs = [];
    points.forEach(p => {
        let u, v;
        if (Math.abs(normal.y) > 0.6) { u = p[0]; v = p[2]; }
        else if (Math.abs(normal.z) > Math.abs(normal.x)) { u = p[0]; v = p[1]; }
        else { u = p[2]; v = p[1]; }
        uvs.push(u / 4, v / 4);
    });
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
}

function addBox(size, pos, material, group, rot) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
    mesh.position.set(pos[0], pos[1], pos[2]);
    if (rot) mesh.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
}

function addBeamBetween(a, b, thickness, material, group) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.01;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(thickness, thickness, length), material);
    mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(dx / length, dy / length, dz / length));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
}

function addTaperedBeam(a, b, sizeA, sizeB, material, group) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.01;
    const hz = length / 2;
    const ha = sizeA / 2, hb = sizeB / 2;
    const positions = [
        -ha, -ha, -hz, ha, -ha, -hz, ha, ha, -hz, -ha, ha, -hz,
        -hb, -hb, hz, hb, -hb, hz, hb, hb, hz, -hb, hb, hz
    ];
    const indices = [
        0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7,
        0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5,
        2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7
    ];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(dx / length, dy / length, dz / length));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
}

function addIBeamColumn(x, z, height, material, group) {
    const depth = 0.62, flange = 0.14, web = 0.12;
    addBox([flange, height, depth], [x - (depth - flange) / 2, height / 2, z], material, group);
    addBox([flange, height, depth], [x + (depth - flange) / 2, height / 2, z], material, group);
    addBox([depth - 2 * flange, height, web], [x, height / 2, z], material, group);
    addBox([1.4, 0.18, 1.4], [x, 0.09, z], material, group);
    addBox([1.05, 0.16, 1.05], [x, height - 0.08, z], material, group);
}

function addCPurlin(x, y, zStart, zEnd, material, group) {
    const length = Math.max(0.1, zEnd - zStart);
    const cz = (zStart + zEnd) / 2;
    addBox([0.08, 0.34, length], [x, y, cz], material, group);
    addBox([0.22, 0.06, length], [x + 0.07, y + 0.14, cz], material, group);
    addBox([0.22, 0.06, length], [x + 0.07, y - 0.14, cz], material, group);
}

function addZGirt(x, y, zStart, zEnd, material, group) {
    const length = Math.max(0.1, zEnd - zStart);
    const cz = (zStart + zEnd) / 2;
    addBox([0.08, 0.3, length], [x, y, cz], material, group);
    addBox([0.22, 0.06, length], [x + 0.07, y + 0.12, cz], material, group);
    addBox([0.22, 0.06, length], [x - 0.07, y - 0.12, cz], material, group);
}

function makePanelMaterials() {
    const xray = config.xray;
    const ribWall = repeatedTexture(textures.rib, 1, 1);
    const ribRoof = repeatedTexture(textures.rib, 1, 1);
    const wallMat = new THREE.MeshStandardMaterial({
        color: config.wallColor.hex,
        metalness: config.wallColor.metallic ? 0.45 : 0.22,
        roughness: config.wallColor.metallic ? 0.38 : 0.58,
        bumpMap: ribWall, bumpScale: 0.075,
        transparent: xray, opacity: xray ? 0.14 : 1, depthWrite: !xray,
        side: THREE.DoubleSide
    });
    ownTexture(wallMat, ribWall);

    const roofMat = new THREE.MeshStandardMaterial({
        color: config.roofColor.hex,
        metalness: config.roofColor.metallic ? 0.72 : 0.3,
        roughness: config.roofColor.metallic ? 0.3 : 0.42,
        bumpMap: ribRoof, bumpScale: 0.09,
        transparent: xray, opacity: xray ? 0.11 : 1, depthWrite: !xray,
        side: THREE.DoubleSide
    });
    ownTexture(roofMat, ribRoof);

    const wainMat = new THREE.MeshStandardMaterial({
        color: config.wainscotColor.hex,
        metalness: 0.25, roughness: 0.55,
        bumpMap: repeatedTexture(textures.rib, 1, 1), bumpScale: 0.07,
        transparent: xray, opacity: xray ? 0.14 : 1, depthWrite: !xray,
        side: THREE.DoubleSide
    });
    ownTexture(wainMat, wainMat.bumpMap);

    const trimMat = new THREE.MeshStandardMaterial({
        color: config.trimColor.hex, metalness: 0.55, roughness: 0.34,
        transparent: xray, opacity: xray ? 0.32 : 1, depthWrite: !xray,
        side: THREE.DoubleSide
    });
    const trimEdgeMat = new THREE.MeshStandardMaterial({
        color: '#8d97a1', metalness: 0.5, roughness: 0.38,
        transparent: xray, opacity: xray ? 0.45 : 1, depthWrite: !xray,
        side: THREE.DoubleSide
    });
    const revealMat = new THREE.MeshStandardMaterial({
        color: '#20262d', metalness: 0.32, roughness: 0.68,
        transparent: xray, opacity: xray ? 0.35 : 1, depthWrite: !xray,
        side: THREE.DoubleSide
    });
    const soffitMat = new THREE.MeshStandardMaterial({
        color: '#a8adb2', metalness: 0.3, roughness: 0.68,
        bumpMap: repeatedTexture(textures.rib, 1, 1), bumpScale: 0.035,
        transparent: xray, opacity: xray ? 0.16 : 1, depthWrite: !xray,
        side: THREE.DoubleSide
    });
    ownTexture(soffitMat, soffitMat.bumpMap);

    const steelMat = new THREE.MeshStandardMaterial({
        color: '#7c231c', metalness: 0.68, roughness: 0.49,
        emissive: xray ? 0x2b0a06 : 0x000000, side: THREE.DoubleSide
    });
    const slabTex = repeatedTexture(textures.concrete, Math.max(2, config.width / 12), Math.max(2, config.length / 12));
    const slabMat = new THREE.MeshStandardMaterial({ map: slabTex, color: '#ffffff', roughness: 0.94, metalness: 0 });
    ownTexture(slabMat, slabTex);

    const gravelTex = repeatedTexture(textures.gravel, Math.max(4, config.width / 4), Math.max(4, config.length / 4));
    const gravelMat = new THREE.MeshStandardMaterial({ map: gravelTex, color: '#ffffff', roughness: 1, metalness: 0 });
    ownTexture(gravelMat, gravelTex);

    return { wallMat, roofMat, wainMat, trimMat, trimEdgeMat, revealMat, soffitMat, steelMat, slabMat, gravelMat };
}

function roofProfile() {
    const halfW = config.width / 2, halfL = config.length / 2;
    const pitch = config.roofPitch / 12;
    const peakRise = halfW * pitch;
    const peakY = config.height + peakRise;
    const span = halfW + config.overhang;
    const len = halfL + config.overhang;
    const tipY = config.height - config.overhang * pitch;
    const ridgeY = config.roofStyle === 'single'
        ? tipY + (config.width + 2 * config.overhang) * pitch
        : peakY;
    const ridgeHalf = Math.max(0, len - span);
    return { halfW, halfL, pitch, peakRise, peakY, span, len, tipY, ridgeY, ridgeHalf };
}

function updateBuilding() {
    if (!exteriorGroup || !interiorGroup || !porchGroup || !dimGroup) return;
    clearGroup(interiorGroup);
    clearGroup(exteriorGroup);
    clearGroup(porchGroup);
    clearGroup(dimGroup);
    interiorGroup.visible = config.xray;

    const w = config.width, l = config.length, h = config.height;
    const mats = makePanelMaterials();
    const profile = roofProfile();

    addBox([w, 0.5, l], [0, -0.25, 0], mats.slabMat, exteriorGroup);
    createApron(w, l, mats.gravelMat);
    createWalls(w, l, h, mats.wallMat, mats.wainMat, mats.trimMat);
    createRoof(mats.roofMat, mats.trimMat, mats.trimEdgeMat, mats.revealMat, profile);
    createSoffits(mats.soffitMat, mats.trimMat, profile);
    createTrim(w, l, h, mats.trimMat, mats.trimEdgeMat, mats.revealMat, profile);
    createFraming(mats.steelMat, profile);
    createOpenings(w, l, h, mats.trimMat, mats.trimEdgeMat, mats.revealMat);
    createPorches(w, l, mats.roofMat, mats.trimMat, mats.steelMat, mats.slabMat, mats.soffitMat);
    if (config.mezzanine) createMezzanine(w, l, config.mezzDepth, config.mezzHeight, mats.steelMat);
    if (config.dimensions) createDimensions(w, l, h, profile);

    cameraTargetY = clamp(h * 0.42, 6, 16);
    updateCamera();
}

function createApron(w, l, gravelMat) {
    const a = 7;
    const y = -0.57;
    addBox([w + 2 * a, 0.04, a], [0, y, l / 2 + a / 2], gravelMat, exteriorGroup);
    addBox([w + 2 * a, 0.04, a], [0, y, -l / 2 - a / 2], gravelMat, exteriorGroup);
    addBox([a, 0.04, l], [-w / 2 - a / 2, y, 0], gravelMat, exteriorGroup);
    addBox([a, 0.04, l], [w / 2 + a / 2, y, 0], gravelMat, exteriorGroup);
}

function scalePlaneUV(geometry, su, sv) {
    const uv = geometry.attributes.uv;
    if (!uv) return geometry;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
    uv.needsUpdate = true;
    return geometry;
}

function createWalls(w, l, h, wallMat, wainMat, trimMat) {
    const halfW = w / 2, halfL = l / 2;
    const pitch = config.roofPitch / 12;
    const peakRise = halfW * pitch;
    const peakY = h + peakRise;

    const addShapePanel = (group, mat, points) => {
        const shape = new THREE.Shape();
        shape.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
        shape.closePath();
        const mesh = new THREE.Mesh(scalePlaneUV(new THREE.ShapeGeometry(shape), 0.25, 0.25), mat);
        mesh.position.y = h;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
    };

    const addExtrudedPanel = (group, mat, points, depth, zOffset) => {
        const shape = new THREE.Shape();
        shape.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
        shape.closePath();
        const geo = scalePlaneUV(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, steps: 1 }), 0.25, 0.25);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.z = zOffset;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
    };

    const makeWall = (width, name, wallHeight) => {
        const group = new THREE.Group();
        const addPanel = (mat, panelH, y, z = 0) => {
            const geo = scalePlaneUV(new THREE.PlaneGeometry(width, panelH), width / 4, panelH / 4);
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set(0, y, z);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            group.add(mesh);
        };

        if (config.roofStyle === 'gable' && (name === 'front' || name === 'back')) {
            addExtrudedPanel(group, wallMat, [
                [-halfW, 0],
                [halfW, 0],
                [halfW, h],
                [0, peakY],
                [-halfW, h]
            ], 0.14, -0.07);
            if (config.wainscotOn) {
                const bandH = Math.min(3, h);
                addPanel(wainMat, bandH, bandH / 2, 0.09);
            }
            return group;
        }

        if (config.wainscotOn && wallHeight > 3) {
            addPanel(wainMat, 3, 1.5);
            addPanel(wallMat, wallHeight - 3, 3 + (wallHeight - 3) / 2);
        } else {
            addPanel(wallMat, wallHeight, wallHeight / 2);
        }

        if (config.roofStyle === 'single' && (name === 'front' || name === 'back')) {
            const rise = width * pitch;
            const xLeftAt = y => -width / 2 + y / pitch;
            const band = config.wainscotOn ? Math.min(3, rise) : 0;
            if (band > 0) {
                if (band >= rise - 0.001) {
                    addShapePanel(group, wainMat, [[-width / 2, 0], [width / 2, 0], [width / 2, rise]]);
                } else {
                    addShapePanel(group, wainMat, [[-width / 2, 0], [width / 2, 0], [width / 2, band], [xLeftAt(band), band]]);
                }
            }
            if (band < rise - 0.001) {
                addShapePanel(group, wallMat, [[xLeftAt(band), band], [width / 2, band], [width / 2, rise]]);
            }
        }
        return group;
    };

    const front = makeWall(w, 'front', h);
    front.position.set(0, 0, halfL);
    exteriorGroup.add(front);
    const back = makeWall(w, 'back', h);
    back.position.set(0, 0, -halfL);
    back.rotation.y = Math.PI;
    exteriorGroup.add(back);
    const sideRise = config.roofStyle === 'single' ? w * pitch : 0;
    const left = makeWall(l, 'left', h);
    left.position.set(-halfW, 0, 0);
    left.rotation.y = -Math.PI / 2;
    exteriorGroup.add(left);
    const right = makeWall(l, 'right', h + sideRise);
    right.position.set(halfW, 0, 0);
    right.rotation.y = Math.PI / 2;
    exteriorGroup.add(right);
}

function createRoof(roofMat, trimMat, edgeMat, revealMat, profile) {
    const { pitch, span, len, tipY, peakY, ridgeY, ridgeHalf } = profile;
    const style = config.roofStyle;

    const addEaveGutter = (x, y) => {
        const dir = Math.sign(x) || 1;
        addBox([0.42, 0.62, len * 2 + 1], [x + dir * 0.16, y - 0.18, 0], trimMat, exteriorGroup);
        addBox([0.62, 0.16, len * 2 + 1], [x + dir * 0.10, y + 0.14, 0], trimMat, exteriorGroup);
        addBox([0.12, 0.12, len * 2 + 1], [x + dir * 0.43, y + 0.05, 0], edgeMat, exteriorGroup);
        addBox([0.10, 0.30, len * 2 + 1], [x + dir * 0.28, y - 0.46, 0], revealMat, exteriorGroup);
    };

    if (style === 'gable') {
        addQuad([[-span, tipY, -len], [-span, tipY, len], [0, peakY, len], [0, peakY, -len]], roofMat, exteriorGroup);
        addQuad([[0, peakY, -len], [0, peakY, len], [span, tipY, len], [span, tipY, -len]], roofMat, exteriorGroup);
        const angle = Math.atan(pitch);
        const capW = 1.15;
        [-1, 1].forEach(side => {
            const centerX = side * capW * Math.cos(angle) / 2;
            const rot = side < 0 ? angle : -angle;
            addBox([capW, 0.16, len * 2], [centerX, peakY + 0.14, 0], trimMat, exteriorGroup, [0, 0, rot]);
            addBox([capW * 0.4, 0.06, len * 2], [centerX, peakY + 0.24, 0], edgeMat, exteriorGroup, [0, 0, rot]);
        });
        [len, -len].forEach(z => {
            const dir = Math.sign(z) || 1;
            const fasciaZ = z + dir * 0.20;
            const returnZ = z - dir * 0.16;
            addBeamBetween([-span, tipY, z], [0, peakY + 0.12, z], 0.42, trimMat, exteriorGroup);
            addBeamBetween([0, peakY + 0.12, z], [span, tipY, z], 0.42, trimMat, exteriorGroup);
            addBeamBetween([-span, tipY - 0.16, fasciaZ], [0, peakY - 0.02, fasciaZ], 0.26, trimMat, exteriorGroup);
            addBeamBetween([0, peakY - 0.02, fasciaZ], [span, tipY - 0.16, fasciaZ], 0.26, trimMat, exteriorGroup);
            addBeamBetween([-span, tipY - 0.42, returnZ], [0, peakY - 0.30, returnZ], 0.14, revealMat, exteriorGroup);
            addBeamBetween([0, peakY - 0.30, returnZ], [span, tipY - 0.42, returnZ], 0.14, revealMat, exteriorGroup);
            addBeamBetween([-span, tipY + 0.18, fasciaZ + dir * 0.12], [0, peakY + 0.20, fasciaZ + dir * 0.12], 0.10, edgeMat, exteriorGroup);
            addBeamBetween([0, peakY + 0.20, fasciaZ + dir * 0.12], [span, tipY + 0.18, fasciaZ + dir * 0.12], 0.10, edgeMat, exteriorGroup);
        });
        [span, -span].forEach(x => addEaveGutter(x, tipY));
        return;
    }

    if (style === 'hip') {
        const hipY = tipY + span * pitch;
        addQuad([[-span, tipY, -len], [span, tipY, -len], [ridgeHalf, hipY, -ridgeHalf], [-ridgeHalf, hipY, -ridgeHalf]], roofMat, exteriorGroup);
        addQuad([[-span, tipY, len], [span, tipY, len], [ridgeHalf, hipY, ridgeHalf], [-ridgeHalf, hipY, ridgeHalf]], roofMat, exteriorGroup);
        addQuad([[-span, tipY, -len], [-ridgeHalf, hipY, -ridgeHalf], [-ridgeHalf, hipY, ridgeHalf], [-span, tipY, len]], roofMat, exteriorGroup);
        addQuad([[span, tipY, -len], [ridgeHalf, hipY, -ridgeHalf], [ridgeHalf, hipY, ridgeHalf], [span, tipY, len]], roofMat, exteriorGroup);
        if (ridgeHalf > 0.5) {
            addBox([0.8, 0.18, ridgeHalf * 2], [0, hipY + 0.14, 0], trimMat, exteriorGroup);
            addBox([0.3, 0.06, ridgeHalf * 2], [0, hipY + 0.25, 0], edgeMat, exteriorGroup);
        }
        [[-len, -ridgeHalf], [len, ridgeHalf]].forEach(([z, rz]) => {
            const dir = Math.sign(z) || 1;
            const fasciaZ = z + dir * 0.16;
            addBeamBetween([-span, tipY, z], [-ridgeHalf, hipY, rz], 0.36, trimMat, exteriorGroup);
            addBeamBetween([span, tipY, z], [ridgeHalf, hipY, rz], 0.36, trimMat, exteriorGroup);
            addBeamBetween([-span, tipY - 0.14, fasciaZ], [-ridgeHalf, hipY - 0.08, fasciaZ], 0.20, trimMat, exteriorGroup);
            addBeamBetween([span, tipY - 0.14, fasciaZ], [ridgeHalf, hipY - 0.08, fasciaZ], 0.20, trimMat, exteriorGroup);
            addBeamBetween([-span, tipY + 0.16, fasciaZ], [-ridgeHalf, hipY + 0.18, fasciaZ], 0.10, edgeMat, exteriorGroup);
            addBeamBetween([span, tipY + 0.16, fasciaZ], [ridgeHalf, hipY + 0.18, fasciaZ], 0.10, edgeMat, exteriorGroup);
        });
        [span, -span].forEach(x => addEaveGutter(x, tipY));
        return;
    }

    addQuad([[-span, tipY, -len], [-span, tipY, len], [span, ridgeY, len], [span, ridgeY, -len]], roofMat, exteriorGroup);
    addBox([0.6, 0.36, len * 2], [span, ridgeY + 0.12, 0], trimMat, exteriorGroup);
    addBox([0.22, 0.08, len * 2], [span + 0.2, ridgeY + 0.32, 0], edgeMat, exteriorGroup);
    addEaveGutter(-span, tipY);
    addEaveGutter(span, ridgeY);
    [len, -len].forEach(z => {
        const dir = Math.sign(z) || 1;
        const fasciaZ = z + dir * 0.16;
        addBeamBetween([-span, tipY, z], [span, ridgeY + 0.10, z], 0.36, trimMat, exteriorGroup);
        addBeamBetween([-span, tipY - 0.14, fasciaZ], [span, ridgeY - 0.04, fasciaZ], 0.20, trimMat, exteriorGroup);
        addBeamBetween([-span, tipY - 0.34, fasciaZ - dir * 0.12], [span, ridgeY - 0.24, fasciaZ - dir * 0.12], 0.12, revealMat, exteriorGroup);
        addBeamBetween([-span, tipY + 0.16, fasciaZ], [span, ridgeY + 0.22, fasciaZ], 0.10, edgeMat, exteriorGroup);
    });
}

function createSoffits(soffitMat, trimMat, profile) {
    if (!config.soffit || config.overhang <= 0) return;
    const { halfW, halfL, span, len, tipY } = profile;
    const ov = config.overhang;
    const y = Math.min(config.height - 0.12, tipY - 0.14);

    addBox([ov, 0.1, len * 2], [-span + ov / 2, y, 0], soffitMat, exteriorGroup);
    addBox([ov, 0.1, len * 2], [span - ov / 2, y, 0], soffitMat, exteriorGroup);
    addBox([0.2, 0.4, len * 2], [-span, y + 0.06, 0], trimMat, exteriorGroup);
    addBox([0.2, 0.4, len * 2], [span, y + 0.06, 0], trimMat, exteriorGroup);

    if (config.roofStyle === 'gable') {
        addQuad([[-span, y, len], [span, y, len], [0, y, halfL]], soffitMat, exteriorGroup);
        addQuad([[-span, y, -len], [span, y, -len], [0, y, -halfL]], soffitMat, exteriorGroup);
        addBox([span * 2, 0.18, 0.2], [0, y + 0.05, len], trimMat, exteriorGroup);
        addBox([span * 2, 0.18, 0.2], [0, y + 0.05, -len], trimMat, exteriorGroup);
    } else {
        addBox([span * 2, 0.1, ov], [0, y, halfL + ov / 2], soffitMat, exteriorGroup);
        addBox([span * 2, 0.1, ov], [0, y, -halfL - ov / 2], soffitMat, exteriorGroup);
        addBox([span * 2, 0.18, 0.2], [0, y + 0.05, len], trimMat, exteriorGroup);
        addBox([span * 2, 0.18, 0.2], [0, y + 0.05, -len], trimMat, exteriorGroup);
    }
}

function createTrim(w, l, h, trimMat, edgeMat, revealMat, profile) {
    const { halfW, halfL, pitch } = profile;
    const out = 0.12;
    const sideRise = config.roofStyle === 'single' ? w * pitch : 0;
    const rightEaveY = h + sideRise;
    const cornerLeg = 0.46;

    [-1, 1].forEach(sx => {
        [-1, 1].forEach(sz => {
            const x = sx * (halfW + out);
            const z = sz * (halfL + out);
            addBox([cornerLeg, h, 0.18], [x, h / 2, z + sz * 0.10], trimMat, exteriorGroup);
            addBox([0.18, h, cornerLeg], [x + sx * 0.10, h / 2, z], trimMat, exteriorGroup);
            addBox([0.08, h - 0.4, 0.08], [x - sx * 0.18, h / 2, z + sz * 0.20], revealMat, exteriorGroup);
            addBox([0.07, h - 0.6, 0.07], [x + sx * 0.20, h / 2, z + sz * 0.20], edgeMat, exteriorGroup);
        });
    });

    [-1, 1].forEach(sz => {
        addBox([w + 0.95, 0.16, 0.42], [0, 0.08, sz * (halfL + out + 0.14)], trimMat, exteriorGroup);
        addBox([w + 0.95, 0.62, 0.16], [0, 0.31, sz * (halfL + out + 0.32)], trimMat, exteriorGroup);
        addBox([w + 0.95, 0.07, 0.07], [0, 0.60, sz * (halfL + out + 0.42)], edgeMat, exteriorGroup);
        addBox([w + 0.95, 0.10, 0.08], [0, 0.14, sz * (halfL + out + 0.44)], revealMat, exteriorGroup);
    });
    [-1, 1].forEach(sx => {
        addBox([0.42, 0.16, l + 0.95], [sx * (halfW + out + 0.14), 0.08, 0], trimMat, exteriorGroup);
        addBox([0.16, 0.62, l + 0.95], [sx * (halfW + out + 0.32), 0.31, 0], trimMat, exteriorGroup);
        addBox([0.07, 0.07, l + 0.95], [sx * (halfW + out + 0.42), 0.60, 0], edgeMat, exteriorGroup);
        addBox([0.08, 0.10, l + 0.95], [sx * (halfW + out + 0.44), 0.14, 0], revealMat, exteriorGroup);
    });

    [-1, 1].forEach(sx => {
        const eaveY = sx > 0 ? rightEaveY : h;
        addBox([0.20, 0.44, l + 0.7], [sx * (halfW + out), eaveY - 0.16, 0], trimMat, exteriorGroup);
        addBox([0.08, 0.08, l + 0.7], [sx * (halfW + out + 0.14), eaveY - 0.02, 0], edgeMat, exteriorGroup);
    });
}

function createFraming(steelMat, profile) {
    const { halfW, halfL, pitch, ridgeY, ridgeHalf } = profile;
    const h = config.height;
    const clear = FRAME_ROOF_DROP + FRAME_MEMBER_CLEARANCE;
    const frameHalfW = Math.max(1, halfW - FRAME_WALL_INSET - 0.7);
    const frameHalfL = Math.max(1, halfL - FRAME_WALL_INSET - 0.7);
    const frameRidgeHalf = Math.max(0, ridgeHalf - FRAME_WALL_INSET - 0.7);
    const exteriorY = x => config.roofStyle === 'single'
        ? h + (x + halfW) * pitch
        : h + (halfW - Math.abs(x)) * pitch;
    const frameY = x => exteriorY(x) - clear;
    const eaveY = frameY(frameHalfW);
    const columnHeight = Math.max(2, eaveY);
    const frameRidgeY = ridgeY - clear;
    const bays = Math.max(1, Math.ceil((frameHalfL * 2) / 20));
    const bay = (frameHalfL * 2) / bays;

    for (let i = 0; i <= bays; i++) {
        const z = -frameHalfL + i * bay;
        addIBeamColumn(-frameHalfW, z, columnHeight, steelMat, interiorGroup);
        addIBeamColumn(frameHalfW, z, columnHeight, steelMat, interiorGroup);

        const kneeX = Math.max(1, frameHalfW - 3.6);
        addBeamBetween([-frameHalfW, columnHeight - 2.6, z], [-kneeX, frameY(-kneeX), z], 0.26, steelMat, interiorGroup);
        addBeamBetween([frameHalfW, columnHeight - 2.6, z], [kneeX, frameY(kneeX), z], 0.26, steelMat, interiorGroup);

        if (config.roofStyle === 'gable') {
            addTaperedBeam([-frameHalfW, eaveY, z], [0, frameRidgeY, z], 0.55, 0.34, steelMat, interiorGroup);
            addTaperedBeam([frameHalfW, eaveY, z], [0, frameRidgeY, z], 0.55, 0.34, steelMat, interiorGroup);
        } else if (config.roofStyle === 'single') {
            addTaperedBeam([-frameHalfW, frameY(-frameHalfW), z], [frameHalfW, frameY(frameHalfW), z], 0.55, 0.34, steelMat, interiorGroup);
        } else {
            const rz = clamp(z, -frameRidgeHalf, frameRidgeHalf);
            addTaperedBeam([-frameHalfW, eaveY, z], [0, frameRidgeY, rz], 0.55, 0.32, steelMat, interiorGroup);
            addTaperedBeam([frameHalfW, eaveY, z], [0, frameRidgeY, rz], 0.55, 0.32, steelMat, interiorGroup);
        }
    }

    addBeamBetween([-frameHalfW, columnHeight - 0.28, -frameHalfL], [-frameHalfW, columnHeight - 0.28, frameHalfL], 0.4, steelMat, interiorGroup);
    addBeamBetween([frameHalfW, columnHeight - 0.28, -frameHalfL], [frameHalfW, columnHeight - 0.28, frameHalfL], 0.4, steelMat, interiorGroup);
    if (config.roofStyle === 'gable') {
        addBeamBetween([0, frameRidgeY - 0.22, -frameHalfL], [0, frameRidgeY - 0.22, frameHalfL], 0.5, steelMat, interiorGroup);
    } else if (config.roofStyle === 'single') {
        addBeamBetween([frameHalfW, frameY(frameHalfW) - 0.22, -frameHalfL], [frameHalfW, frameY(frameHalfW) - 0.22, frameHalfL], 0.5, steelMat, interiorGroup);
    } else if (frameRidgeHalf > 0.5) {
        addBeamBetween([0, frameRidgeY - 0.22, -frameRidgeHalf], [0, frameRidgeY - 0.22, frameRidgeHalf], 0.5, steelMat, interiorGroup);
    }

    if (config.roofStyle === 'hip') {
        [-0.6, -0.25, 0.25, 0.6].forEach(t => {
            const x = t * frameHalfW;
            const reach = Math.min(frameHalfL, Math.max(1, frameRidgeHalf + frameHalfW - Math.abs(x) - 0.3));
            addCPurlin(x, frameY(x) - 0.24, -reach, reach, steelMat, interiorGroup);
        });
    } else {
        const fractions = config.roofStyle === 'single' ? [0.12, 0.38, 0.62, 0.88] : [0.18, 0.42, 0.68, 0.9];
        fractions.forEach(t => {
            const x = -frameHalfW + t * (frameHalfW * 2);
            addCPurlin(x, frameY(x) - 0.24, -frameHalfL, frameHalfL, steelMat, interiorGroup);
        });
    }

    [-1, 1].forEach(side => {
        addZGirt(side * frameHalfW, Math.min(h - 3.5, columnHeight - 1), -frameHalfL, frameHalfL, steelMat, interiorGroup);
        [h * 0.28, h * 0.62].forEach(y => {
            addZGirt(side * frameHalfW, y, -frameHalfL, frameHalfL, steelMat, interiorGroup);
        });
    });
}

function createOpenings(w, l, h, trimMat, edgeMat, revealMat) {
    const halfW = w / 2, halfL = l / 2;

    openings.forEach(op => {
        const span = (op.wall === 'front' || op.wall === 'back') ? w : l;
        const width = Math.min(Math.max(2, op.w), span - 2);
        const height = Math.min(Math.max(2, op.h), h - 1);
        const offset = clamp(op.x, -span / 2 + width / 2 + 0.5, span / 2 - width / 2 - 0.5);
        const group = new THREE.Group();
        const isWindow = op.type === 'window';
        const isRollup = op.type === 'rollup';

        const darkMat = new THREE.MeshStandardMaterial({ color: '#1c2127', metalness: 0.25, roughness: 0.7, side: THREE.DoubleSide });
        const panelMat = new THREE.MeshStandardMaterial({
            color: isWindow ? '#2d5c78' : '#3a4148', metalness: isWindow ? 0.2 : 0.42,
            roughness: isWindow ? 0.16 : 0.45, side: THREE.DoubleSide
        });
        const glassMat = new THREE.MeshStandardMaterial({
            color: '#9fd4ef', metalness: 0.1, roughness: 0.08,
            transparent: true, opacity: 0.55, side: THREE.DoubleSide
        });
        const backing = new THREE.Mesh(new THREE.PlaneGeometry(width, height), isWindow ? glassMat : darkMat);
        backing.position.z = 0.02;
        group.add(backing);

        const bar = (bw, bh, px, py, pz) => addBox([bw, bh, 0.16], [px, py, pz || 0.1], trimMat, group);
        const addJChannel = (fw, fh) => {
            const z = 0.2;
            addBox([fw + 0.95, 0.24, 0.40], [0, fh / 2 + 0.34, z], trimMat, group);
            addBox([fw + 0.70, 0.09, 0.12], [0, fh / 2 + 0.50, z + 0.22], edgeMat, group);
            addBox([fw + 0.55, 0.28, 0.32], [0, fh / 2 + 0.12, z], trimMat, group);
            addBox([fw + 0.55, 0.28, 0.32], [0, -fh / 2 - 0.12, z], trimMat, group);
            addBox([0.30, fh + 0.52, 0.32], [-fw / 2 - 0.16, 0, z], trimMat, group);
            addBox([0.30, fh + 0.52, 0.32], [fw / 2 + 0.16, 0, z], trimMat, group);
            addBox([0.08, fh + 0.40, 0.08], [-fw / 2 + 0.02, 0, z + 0.20], revealMat, group);
            addBox([0.08, fh + 0.40, 0.08], [fw / 2 - 0.02, 0, z + 0.20], revealMat, group);
            addBox([fw + 0.55, 0.09, 0.10], [0, -fh / 2 - 0.02, z + 0.20], revealMat, group);
        };

        if (isRollup) {
            const doorMat = new THREE.MeshStandardMaterial({ color: '#4a5158', metalness: 0.55, roughness: 0.42 });
            for (let y = -height / 2 + 0.5; y < height / 2 - 0.25; y += 0.78) {
                addBox([width - 0.3, 0.58, 0.16], [0, y, 0.16], doorMat, group);
            }
        } else if (isWindow) {
            bar(0.16, height, 0, 0, 0.14);
            bar(width, 0.16, 0, 0, 0.14);
            bar(width, 0.12, 0, height / 3, 0.14);
            bar(width, 0.12, 0, -height / 3, 0.14);
        } else {
            const doubleDoor = op.type === 'double';
            const leafW = doubleDoor ? (width - 0.3) / 2 : width;
            [-1, 1].forEach(side => {
                if (doubleDoor && side === 1) return;
                const cx = doubleDoor ? -(width - leafW) / 2 : 0;
                addBox([leafW - 0.12, height - 0.2, 0.14], [cx, 0, 0.13], panelMat, group);
                addBox([leafW - 0.65, Math.min(2.6, height * 0.35), 0.05], [cx, height * 0.22, 0.22], glassMat, group);
                bar(leafW - 0.5, 0.1, cx, height * 0.22 + Math.min(2.6, height * 0.35) / 2, 0.26);
                bar(leafW - 0.5, 0.1, cx, height * 0.22 - Math.min(2.6, height * 0.35) / 2, 0.26);
                addBox([0.12, 0.7, 0.18], [cx + leafW * 0.34, -height * 0.1, 0.3], trimMat, group);
            });
            if (doubleDoor) bar(0.2, height, 0, 0, 0.18);
        }

        addJChannel(width, height);

        if (op.wall === 'front') group.position.set(offset, height / 2 + 0.2, halfL + 0.1);
        if (op.wall === 'back') {
            group.position.set(-offset, height / 2 + 0.2, -halfL - 0.1);
            group.rotation.y = Math.PI;
        }
        if (op.wall === 'left') {
            group.position.set(-halfW - 0.1, height / 2 + 0.2, offset);
            group.rotation.y = -Math.PI / 2;
        }
        if (op.wall === 'right') {
            group.position.set(halfW + 0.1, height / 2 + 0.2, -offset);
            group.rotation.y = Math.PI / 2;
        }
        exteriorGroup.add(group);
    });
}

function createPorches(w, l, roofMat, trimMat, steelMat, slabMat, soffitMat) {
    ['front', 'back', 'left', 'right'].forEach(side => {
        const p = config.porches[side];
        if (!p.active) return;

        const wallSpan = (side === 'front' || side === 'back') ? w : l;
        const pLen = Math.max(4, wallSpan * (p.lenPct / 100));
        const offset = clamp(p.offset, -wallSpan / 2 + pLen / 2, wallSpan / 2 - pLen / 2);
        const rise = p.depth * (p.pitch / 12);
        const group = new THREE.Group();
        const innerZ = -0.08;
        const outerZ = p.depth;

        if (p.slab) addBox([pLen + 0.2, 0.4, p.depth + 0.2], [0, -0.2, (outerZ - 0.1) / 2], slabMat, group);

        const postCount = pLen >= 18 ? 4 : 3;
        for (let i = 0; i < postCount; i++) {
            const x = -pLen / 2 + (i * pLen) / (postCount - 1);
            addBox([0.42, p.height, 0.42], [x, p.height / 2, outerZ - 0.3], steelMat, group);
            addBox([0.95, 0.18, 0.95], [x, 0.09, outerZ - 0.3], steelMat, group);
            addBox([0.62, 0.16, 0.62], [x, p.height - 0.08, outerZ - 0.3], steelMat, group);
        }
        addBox([pLen, 0.42, 0.42], [0, p.height - 0.21, outerZ - 0.3], steelMat, group);
        addBox([pLen, 0.34, 0.34], [0, p.height + rise - 0.18, innerZ + 0.15], trimMat, group);

        const rafterCount = Math.max(2, Math.ceil(pLen / 6));
        for (let i = 0; i <= rafterCount; i++) {
            const x = -pLen / 2 + (i * pLen) / rafterCount;
            addBeamBetween([x, p.height + 0.02, outerZ], [x, p.height + rise + 0.02, innerZ], 0.18, steelMat, group);
        }

        addQuad([
            [-pLen / 2, p.height + rise, innerZ], [pLen / 2, p.height + rise, innerZ],
            [pLen / 2, p.height, outerZ], [-pLen / 2, p.height, outerZ]
        ], roofMat, group);
        addBox([pLen + 0.3, 0.34, 0.24], [0, p.height + 0.02, outerZ + 0.02], trimMat, group);
        [-1, 1].forEach(sideSign => {
            addBeamBetween(
                [sideSign * pLen / 2, p.height + rise, innerZ],
                [sideSign * pLen / 2, p.height, outerZ],
                0.28, trimMat, group
            );
        });

        if (p.soffit) {
            addQuad([
                [-pLen / 2, p.height - 0.12, innerZ], [pLen / 2, p.height - 0.12, innerZ],
                [pLen / 2, p.height - 0.12, outerZ], [-pLen / 2, p.height - 0.12, outerZ]
            ], soffitMat, group);
        }

        if (side === 'front') { group.position.set(offset, 0, l / 2); group.rotation.y = 0; }
        if (side === 'back') { group.position.set(-offset, 0, -l / 2); group.rotation.y = Math.PI; }
        if (side === 'left') { group.position.set(-w / 2, 0, offset); group.rotation.y = -Math.PI / 2; }
        if (side === 'right') { group.position.set(w / 2, 0, -offset); group.rotation.y = Math.PI / 2; }

        porchGroup.add(group);
    });
}

function createMezzanine(w, l, depth, height, steelMat) {
    const deckMat = new THREE.MeshStandardMaterial({ color: '#6a7078', metalness: 0.45, roughness: 0.72 });
    addBox([w - 1, 0.2, depth], [0, height, -l / 2 + depth / 2 + 0.5], deckMat, interiorGroup);
    addBox([w - 1, 0.45, 0.45], [0, height - 0.32, -l / 2 + depth + 0.3], steelMat, interiorGroup);
    for (let x = -w / 2 + 2; x <= w / 2 - 2; x += 8) {
        addBox([0.35, height - 0.4, 0.35], [x, (height - 0.4) / 2, -l / 2 + depth + 0.3], steelMat, interiorGroup);
    }
    const railY = height + 3;
    addBeamBetween([-w / 2 + 1, railY, -l / 2 + depth + 0.3], [w / 2 - 1, railY, -l / 2 + depth + 0.3], 0.14, steelMat, interiorGroup);
}

function addDimension(a, b, label, dimMat) {
    const points = [new THREE.Vector3(a[0], a[1], a[2]), new THREE.Vector3(b[0], b[1], b[2])];
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const horizontalX = Math.abs(dx) >= Math.abs(dy) && Math.abs(dx) >= Math.abs(dz);
    const horizontalZ = Math.abs(dz) > Math.abs(dx) && Math.abs(dz) >= Math.abs(dy);
    const tick = 0.7;
    [a, b].forEach(point => {
        const p = new THREE.Vector3(point[0], point[1], point[2]);
        if (horizontalX) points.push(p.clone().add(new THREE.Vector3(0, tick, 0)), p.clone().add(new THREE.Vector3(0, -tick, 0)));
        else if (horizontalZ) points.push(p.clone().add(new THREE.Vector3(tick, 0, 0)), p.clone().add(new THREE.Vector3(-tick, 0, 0)));
        else points.push(p.clone().add(new THREE.Vector3(tick, 0, 0)), p.clone().add(new THREE.Vector3(-tick, 0, 0)));
    });
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.LineSegments(geo, dimMat);
    line.renderOrder = 8;
    dimGroup.add(line);

    const texture = makeLabelTexture(label);
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, fog: false });
    ownTexture(spriteMat, texture);
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1.6, (a[2] + b[2]) / 2);
    sprite.scale.set(6.4, 1.4, 1);
    sprite.renderOrder = 9;
    dimGroup.add(sprite);
}

function createDimensions(w, l, h, profile) {
    const { halfW, halfL, span, len, ridgeY } = profile;
    const dimMat = new THREE.LineBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.92, depthTest: false, fog: false });
    const frontZ = len + 5;
    const sideX = span + 5;

    addDimension([-halfW, 0.7, frontZ], [halfW, 0.7, frontZ], w + ' FT WIDTH', dimMat);
    addDimension([sideX, 0.7, -halfL], [sideX, 0.7, halfL], l + ' FT LENGTH', dimMat);
    addDimension([-sideX, 0, -frontZ], [-sideX, h, -frontZ], h + ' FT EAVE', dimMat);
    const pitchX = -halfW * 0.75;
    const pitchY = h + (halfW + pitchX) * (config.roofPitch / 12);
    addDimension([pitchX, pitchY, len + 2],
        [0, ridgeY, len + 2], config.roofPitch + ':12 PITCH', dimMat);
    if (config.overhang > 0) {
        addDimension([sideX, 0.7, halfL], [sideX, 0.7, len], config.overhang + ' FT OVERHANG', dimMat);
    }
}

function animate() {
    requestAnimationFrame(animate);
    if (renderer && scene && camera) renderer.render(scene, camera);
}

if (document.readyState === 'complete') init();
else window.addEventListener('load', init);
