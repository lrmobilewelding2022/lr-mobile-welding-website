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
let buildingGroup, interiorGroup, exteriorGroup, porchGroup;
let openings = [];
let currentPorchSide = 'front';
let cameraControl = { theta: 0.78, phi: 1.02, radius: 110 };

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

function init() {
    const container = el('building-canvas');
    if (!container || !window.THREE) return;

    scene = new THREE.Scene();
    scene.background = null;

    camera = new THREE.PerspectiveCamera(45, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 1200);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.68));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
    dirLight.position.set(60, 110, 45);
    dirLight.castShadow = true;
    dirLight.shadow.camera.left = -140;
    dirLight.shadow.camera.right = 140;
    dirLight.shadow.camera.top = 140;
    dirLight.shadow.camera.bottom = -140;
    scene.add(dirLight);

    buildingGroup = new THREE.Group();
    scene.add(buildingGroup);
    interiorGroup = new THREE.Group();
    buildingGroup.add(interiorGroup);
    exteriorGroup = new THREE.Group();
    buildingGroup.add(exteriorGroup);
    porchGroup = new THREE.Group();
    buildingGroup.add(porchGroup);

    const grid = new THREE.GridHelper(240, 24, 0x334155, 0x1e293b);
    scene.add(grid);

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
        cameraControl.radius = clamp(cameraControl.radius + e.deltaY * 0.08, 45, 240);
        updateCamera();
    }, { passive: false });
}

function updateCamera() {
    const c = cameraControl;
    const sinPhi = Math.sin(c.phi);
    camera.position.set(
        c.radius * sinPhi * Math.sin(c.theta),
        8 + c.radius * Math.cos(c.phi),
        c.radius * sinPhi * Math.cos(c.theta)
    );
    camera.lookAt(0, 8, 0);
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
    setText('sqft-hud', 'Ground: ' + sqft.toLocaleString() + ' sq ft | Total: ' + sqft.toLocaleString() + ' sq ft');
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

function clearGroup(group) {
    while (group.children.length > 0) {
        const obj = group.children[0];
        obj.traverse(child => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
                else child.material.dispose();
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
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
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
    group.add(mesh);
    return mesh;
}

function updateBuilding() {
    if (!exteriorGroup || !interiorGroup || !porchGroup) return;
    clearGroup(interiorGroup);
    clearGroup(exteriorGroup);
    clearGroup(porchGroup);

    const w = config.width, l = config.length, h = config.height;

    const wallMat = new THREE.MeshStandardMaterial({
        color: config.wallColor.hex, transparent: config.xray, opacity: config.xray ? 0.18 : 1,
        roughness: 0.72, side: THREE.DoubleSide
    });
    const roofMat = new THREE.MeshStandardMaterial({
        color: config.roofColor.hex, transparent: config.xray, opacity: config.xray ? 0.12 : 1,
        metalness: config.roofColor.metallic ? 0.6 : 0.15, roughness: 0.48, side: THREE.DoubleSide
    });
    const wainMat = new THREE.MeshStandardMaterial({
        color: config.wainscotColor.hex, transparent: config.xray, opacity: config.xray ? 0.18 : 1,
        roughness: 0.72, side: THREE.DoubleSide
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: config.trimColor.hex, roughness: 0.55 });
    const soffitMat = new THREE.MeshStandardMaterial({ color: '#9ea1a3', roughness: 0.7, side: THREE.DoubleSide });
    const steelMat = new THREE.MeshStandardMaterial({
        color: '#8b1f14', metalness: 0.4, roughness: 0.5,
        emissive: config.xray ? 0x310904 : 0x000000
    });
    const slabMat = new THREE.MeshStandardMaterial({ color: '#b9bcc0', roughness: 0.95 });

    addBox([w, 0.5, l], [0, -0.25, 0], slabMat, exteriorGroup);
    createWalls(w, l, h, wallMat, wainMat);
    createRoof(w, l, h, roofMat, trimMat);
    createSoffits(w, l, h, soffitMat, trimMat);
    createFraming(w, l, h, steelMat);
    createOpenings(w, l, h, trimMat);
    createPorches(w, l, h, roofMat, trimMat, steelMat, slabMat);
    if (config.mezzanine) createMezzanine(w, l, config.mezzDepth, config.mezzHeight, steelMat);
}

function createWalls(w, l, h, wallMat, wainMat) {
    const halfW = w / 2, halfL = l / 2;

    const makeWall = (width, name) => {
        const group = new THREE.Group();
        if (config.wainscotOn && h > 3) {
            const wain = new THREE.Mesh(new THREE.PlaneGeometry(width, 3), wainMat);
            wain.position.y = 1.5;
            group.add(wain);
            const main = new THREE.Mesh(new THREE.PlaneGeometry(width, h - 3), wallMat);
            main.position.y = 3 + (h - 3) / 2;
            group.add(main);
        } else {
            const main = new THREE.Mesh(new THREE.PlaneGeometry(width, h), wallMat);
            main.position.y = h / 2;
            group.add(main);
        }

        if (config.roofStyle === 'gable' && (name === 'front' || name === 'back')) {
            const peakH = halfW * (config.roofPitch / 12);
            const shape = new THREE.Shape();
            shape.moveTo(-width / 2, 0);
            shape.lineTo(width / 2, 0);
            shape.lineTo(0, peakH);
            shape.lineTo(-width / 2, 0);
            const peak = new THREE.Mesh(new THREE.ShapeGeometry(shape), wallMat);
            peak.position.y = h;
            group.add(peak);
        }

        if (config.roofStyle === 'single' && (name === 'front' || name === 'back')) {
            const rise = width * (config.roofPitch / 12);
            const shape = new THREE.Shape();
            shape.moveTo(-width / 2, 0);
            shape.lineTo(width / 2, 0);
            shape.lineTo(width / 2, rise);
            shape.lineTo(-width / 2, 0);
            const panel = new THREE.Mesh(new THREE.ShapeGeometry(shape), wallMat);
            panel.position.y = h;
            group.add(panel);
        }
        return group;
    };

    const front = makeWall(w, 'front');
    front.position.set(0, 0, halfL);
    exteriorGroup.add(front);
    const back = makeWall(w, 'back');
    back.position.set(0, 0, -halfL);
    back.rotation.y = Math.PI;
    exteriorGroup.add(back);
    const left = makeWall(l, 'left');
    left.position.set(-halfW, 0, 0);
    left.rotation.y = -Math.PI / 2;
    exteriorGroup.add(left);
    const right = makeWall(l, 'right');
    right.position.set(halfW, 0, 0);
    right.rotation.y = Math.PI / 2;
    exteriorGroup.add(right);
}

function createRoof(w, l, h, roofMat, trimMat) {
    const halfW = w / 2, halfL = l / 2;
    const ov = config.overhang;
    const pitch = config.roofPitch / 12;
    const span = halfW + ov, len = halfL + ov;
    const tipY = h - ov * pitch;
    const ridgeY = h + halfW * pitch;

    if (config.roofStyle === 'gable') {
        addQuad([[-span, tipY, -len], [-span, tipY, len], [0, ridgeY, len], [0, ridgeY, -len]], roofMat, exteriorGroup);
        addQuad([[0, ridgeY, -len], [0, ridgeY, len], [span, tipY, len], [span, tipY, -len]], roofMat, exteriorGroup);
        addBox([0.6, 0.25, len * 2], [0, ridgeY + 0.08, 0], trimMat, exteriorGroup);
        return;
    }

    if (config.roofStyle === 'hip') {
        const ridgeHalf = Math.max(0, len - span);
        const ry = tipY + span * pitch;
        addQuad([[-span, tipY, -len], [span, tipY, -len], [ridgeHalf, ry, -ridgeHalf], [-ridgeHalf, ry, -ridgeHalf]], roofMat, exteriorGroup);
        addQuad([[-span, tipY, len], [span, tipY, len], [ridgeHalf, ry, ridgeHalf], [-ridgeHalf, ry, ridgeHalf]], roofMat, exteriorGroup);
        addQuad([[-span, tipY, -len], [-ridgeHalf, ry, -ridgeHalf], [-ridgeHalf, ry, ridgeHalf], [-span, tipY, len]], roofMat, exteriorGroup);
        addQuad([[span, tipY, -len], [ridgeHalf, ry, -ridgeHalf], [ridgeHalf, ry, ridgeHalf], [span, tipY, len]], roofMat, exteriorGroup);
        if (ridgeHalf > 0.5) addBox([0.6, 0.25, ridgeHalf * 2], [0, ry + 0.08, 0], trimMat, exteriorGroup);
        return;
    }

    const highY = tipY + (w + 2 * ov) * pitch;
    addQuad([[-span, tipY, -len], [-span, tipY, len], [span, highY, len], [span, highY, -len]], roofMat, exteriorGroup);
    addBox([0.4, 0.3, len * 2], [span, highY, 0], trimMat, exteriorGroup);
}

function createSoffits(w, l, h, soffitMat, trimMat) {
    if (!config.soffit || config.overhang <= 0) return;
    const ov = config.overhang;
    const halfW = w / 2, halfL = l / 2;
    const y = h - 0.12;

    addBox([ov, 0.12, l + 2 * ov], [-halfW - ov / 2, y, 0], soffitMat, exteriorGroup);
    addBox([ov, 0.12, l + 2 * ov], [halfW + ov / 2, y, 0], soffitMat, exteriorGroup);
    addBox([0.18, 0.4, l + 2 * ov], [-halfW - ov, y + 0.1, 0], trimMat, exteriorGroup);
    addBox([0.18, 0.4, l + 2 * ov], [halfW + ov, y + 0.1, 0], trimMat, exteriorGroup);

    if (config.roofStyle === 'gable') {
        addQuad([[-halfW - ov, y, halfL + ov], [halfW + ov, y, halfL + ov], [0, y, halfL]], soffitMat, exteriorGroup);
        addQuad([[-halfW - ov, y, -halfL - ov], [halfW + ov, y, -halfL - ov], [0, y, -halfL]], soffitMat, exteriorGroup);
    } else {
        addBox([w + 2 * ov, 0.12, ov], [0, y, halfL + ov / 2], soffitMat, exteriorGroup);
        addBox([w + 2 * ov, 0.12, ov], [0, y, -halfL - ov / 2], soffitMat, exteriorGroup);
        addBox([w + 2 * ov, 0.18, ov * 2], [0, y + 0.1, halfL + ov], trimMat, exteriorGroup);
        addBox([w + 2 * ov, 0.18, ov * 2], [0, y + 0.1, -halfL - ov], trimMat, exteriorGroup);
    }
}

function createFraming(w, l, h, steelMat) {
    const halfW = w / 2, halfL = l / 2;
    const pitch = config.roofPitch / 12;
    const bays = Math.max(1, Math.ceil(l / 20));
    const bay = l / bays;
    const ridgeY = h + halfW * pitch;
    const ridgeHalf = Math.max(0, halfL - halfW);

    for (let i = 0; i <= bays; i++) {
        const z = -halfL + i * bay;
        addBox([0.6, h, 0.6], [-halfW + 0.3, h / 2, z], steelMat, interiorGroup);
        addBox([0.6, h, 0.6], [halfW - 0.3, h / 2, z], steelMat, interiorGroup);
        addBox([1.3, 0.25, 1.3], [-halfW + 0.3, 0.12, z], steelMat, interiorGroup);
        addBox([1.3, 0.25, 1.3], [halfW - 0.3, 0.12, z], steelMat, interiorGroup);
        addBeamBetween([-halfW + 0.3, h - 2.5, z], [-halfW + 3.5, h, z], 0.28, steelMat, interiorGroup);
        addBeamBetween([halfW - 0.3, h - 2.5, z], [halfW - 3.5, h, z], 0.28, steelMat, interiorGroup);

        if (config.roofStyle === 'gable') {
            addBeamBetween([-halfW, h, z], [0, ridgeY, z], 0.45, steelMat, interiorGroup);
            addBeamBetween([halfW, h, z], [0, ridgeY, z], 0.45, steelMat, interiorGroup);
        } else if (config.roofStyle === 'single') {
            addBeamBetween([-halfW, h, z], [halfW, h + w * pitch, z], 0.45, steelMat, interiorGroup);
        } else {
            const rz = clamp(z, -ridgeHalf, ridgeHalf);
            addBeamBetween([-halfW, h, z], [0, ridgeY, rz], 0.45, steelMat, interiorGroup);
            addBeamBetween([halfW, h, z], [0, ridgeY, rz], 0.45, steelMat, interiorGroup);
        }
    }

    if (config.roofStyle === 'gable') {
        addBeamBetween([0, ridgeY, -halfL], [0, ridgeY, halfL], 0.5, steelMat, interiorGroup);
    } else if (config.roofStyle === 'hip' && ridgeHalf > 0.5) {
        addBeamBetween([0, ridgeY, -ridgeHalf], [0, ridgeY, ridgeHalf], 0.5, steelMat, interiorGroup);
    }

    if (config.roofStyle !== 'hip') {
        [0.25, 0.5, 0.75].forEach(t => {
            const x = -halfW + t * w;
            const y = h + t * w * pitch;
            addBeamBetween([x, y + 0.25, -halfL], [x, y + 0.25, halfL], 0.25, steelMat, interiorGroup);
        });
    }
}

function createOpenings(w, l, h, trimMat) {
    const halfW = w / 2, halfL = l / 2;

    openings.forEach(op => {
        const span = (op.wall === 'front' || op.wall === 'back') ? w : l;
        const width = Math.min(Math.max(2, op.w), span - 2);
        const height = Math.min(Math.max(2, op.h), h - 1);
        const offset = clamp(op.x, -span / 2 + width / 2 + 0.5, span / 2 - width / 2 - 0.5);
        const group = new THREE.Group();
        const isWindow = op.type === 'window';
        const panelMat = new THREE.MeshStandardMaterial({
            color: isWindow ? '#1d3242' : '#2c3137', metalness: isWindow ? 0.35 : 0.2,
            roughness: isWindow ? 0.2 : 0.65, side: THREE.DoubleSide
        });
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), panelMat);
        group.add(panel);

        const bar = (bw, bh, px, py) => addBox([bw, bh, 0.18], [px, py, 0.06], trimMat, group);
        bar(width + 0.45, 0.28, 0, height / 2);
        bar(width + 0.45, 0.28, 0, -height / 2);
        bar(0.28, height + 0.45, -width / 2, 0);
        bar(0.28, height + 0.45, width / 2, 0);

        if (op.type === 'rollup') {
            for (let y = -height / 2 + 1; y < height / 2; y += 1.2) bar(width, 0.07, 0, y);
        } else if (isWindow) {
            bar(0.18, height, 0, 0);
            bar(width, 0.18, 0, 0);
        } else {
            bar(0.18, height, 0, 0);
        }

        if (op.wall === 'front') group.position.set(offset, height / 2 + 0.2, halfL + 0.08);
        if (op.wall === 'back') {
            group.position.set(-offset, height / 2 + 0.2, -halfL - 0.08);
            group.rotation.y = Math.PI;
        }
        if (op.wall === 'left') {
            group.position.set(-halfW - 0.08, height / 2 + 0.2, offset);
            group.rotation.y = -Math.PI / 2;
        }
        if (op.wall === 'right') {
            group.position.set(halfW + 0.08, height / 2 + 0.2, -offset);
            group.rotation.y = Math.PI / 2;
        }
        exteriorGroup.add(group);
    });
}

function createPorches(w, l, h, roofMat, trimMat, steelMat, slabMat) {
    ['front', 'back', 'left', 'right'].forEach(side => {
        const p = config.porches[side];
        if (!p.active) return;

        const wallSpan = (side === 'front' || side === 'back') ? w : l;
        const pLen = Math.max(4, wallSpan * (p.lenPct / 100));
        const offset = clamp(p.offset, -wallSpan / 2 + pLen / 2, wallSpan / 2 - pLen / 2);
        const rise = p.depth * (p.pitch / 12);
        const group = new THREE.Group();

        if (p.slab) addBox([pLen, 0.4, p.depth], [0, -0.2, p.depth / 2], slabMat, group);

        const postCount = pLen >= 16 ? 4 : 3;
        for (let i = 0; i < postCount; i++) {
            const x = -pLen / 2 + (i * pLen) / (postCount - 1);
            addBox([0.42, p.height, 0.42], [x, p.height / 2, p.depth - 0.25], steelMat, group);
            addBox([0.9, 0.2, 0.9], [x, 0.1, p.depth - 0.25], steelMat, group);
        }
        addBox([pLen, 0.4, 0.4], [0, p.height - 0.2, p.depth - 0.25], steelMat, group);
        addBox([pLen, 0.35, 0.35], [0, p.height + rise - 0.18, 0], trimMat, group);

        addQuad([
            [-pLen / 2, p.height + rise, 0], [pLen / 2, p.height + rise, 0],
            [pLen / 2, p.height, p.depth], [-pLen / 2, p.height, p.depth]
        ], roofMat, group);
        addBox([0.2, 0.35, p.depth], [-pLen / 2, p.height + rise / 2, p.depth / 2], trimMat, group);
        addBox([0.2, 0.35, p.depth], [pLen / 2, p.height + rise / 2, p.depth / 2], trimMat, group);

        if (p.soffit) {
            const soffitMat = new THREE.MeshStandardMaterial({ color: '#9ea1a3', roughness: 0.75, side: THREE.DoubleSide });
            addQuad([
                [-pLen / 2, p.height - 0.12, 0], [pLen / 2, p.height - 0.12, 0],
                [pLen / 2, p.height - 0.12, p.depth], [-pLen / 2, p.height - 0.12, p.depth]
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
    const deckMat = new THREE.MeshStandardMaterial({ color: '#626871', roughness: 0.8 });
    addBox([w - 1, 0.2, depth], [0, height, -l / 2 + depth / 2 + 0.5], deckMat, interiorGroup);
    addBox([w - 1, 0.45, 0.45], [0, height - 0.32, -l / 2 + depth + 0.3], steelMat, interiorGroup);
    for (let x = -w / 2 + 2; x <= w / 2 - 2; x += 8) {
        addBox([0.35, height - 0.4, 0.35], [x, (height - 0.4) / 2, -l / 2 + depth + 0.3], steelMat, interiorGroup);
    }
}

function animate() {
    requestAnimationFrame(animate);
    if (renderer && scene && camera) renderer.render(scene, camera);
}

if (document.readyState === 'complete') init();
else window.addEventListener('load', init);
