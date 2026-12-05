
/* =====================================================================================
   14. INPUT — keyboard, mouse (pointer lock), touch dual-stick
   ===================================================================================== */
const INPUT = {
  keys: {}, down: new Set(), mouseDX: 0, mouseDY: 0, wheel: 0, mouse0Pressed: false, locked: false,
  move: { x: 0, y: 0 }, sprint: false, touch: { stick: { active: false, id: null, vx: 0, vy: 0, cx: 0, cy: 0 }, look: { id: null, x: 0, y: 0 }, holds: {} },
  pressed(c) { return this.down.has(c); }, held(c) { return !!this.keys[c] || !!this.touch.holds[c]; },
  endFrame() { this.down.clear(); this.mouseDX = this.mouseDY = 0; this.wheel = 0; this.mouse0Pressed = false; }
};
function initInput() {
  addEventListener('keydown', e => {
    if (!G.started) { if ((e.code === 'Enter' || e.code === 'Space') && !$('playBtn').classList.contains('hidden')) startGame(); return; }
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(e.code) && !(e.target && e.target.tagName === 'INPUT')) e.preventDefault();
    if (e.ctrlKey || e.metaKey) return;
    if (!e.repeat) INPUT.down.add(e.code);
    INPUT.keys[e.code] = true; AUDIO.resume();
  });
  addEventListener('keyup', e => { INPUT.keys[e.code] = false; });
  addEventListener('blur', () => { INPUT.keys = {}; INPUT.touch.holds = {}; });
  const cv = renderer.domElement;
  cv.addEventListener('mousedown', e => { if (!G.started) return; AUDIO.resume(); if (!INPUT.locked && !IS_TOUCH && wantsLock()) { lockPointer(); return; } if (e.button === 0) INPUT.mouse0Pressed = true; });
  addEventListener('mousemove', e => { if (INPUT.locked) { INPUT.mouseDX += e.movementX || 0; INPUT.mouseDY += e.movementY || 0; } });
  addEventListener('wheel', e => { if (G.started && (INPUT.locked || PHOTO.active)) INPUT.wheel += e.deltaY; }, { passive: true });
  document.addEventListener('pointerlockchange', () => { INPUT.locked = document.pointerLockElement === cv; if (!INPUT.locked && G.started && !G.expectUnlock && !G.ui && !G.paused) openPause(); G.expectUnlock = false; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  if (IS_TOUCH) initTouch();
}
function consumeKey(c) { INPUT.down.delete(c); }
function wantsLock() { return !G.paused && (!G.ui || G.ui === 'photo'); }
function lockPointer() { if (IS_TOUCH) return; try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { /* ignore */ } }
function unlockPointer() { if (document.pointerLockElement) { G.expectUnlock = true; document.exitPointerLock(); } }
function initTouch() {
  $('touch').classList.remove('hidden'); $('reticle').style.display = 'none'; document.body.classList.add('touch');
  const S = INPUT.touch.stick, L = INPUT.touch.look, stick = $('stickL'), knob = $('stickKnob');
  const upd = t => { let dx = t.clientX - S.cx, dy = t.clientY - S.cy; const d = Math.hypot(dx, dy), m = 62; if (d > m) { dx *= m / d; dy *= m / d; } S.vx = dx / m; S.vy = -dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  stick.addEventListener('touchstart', e => { const t = e.changedTouches[0], r = stick.getBoundingClientRect(); S.active = true; S.id = t.identifier; S.cx = r.left + r.width / 2; S.cy = r.top + r.height / 2; upd(t); e.preventDefault(); AUDIO.resume(); }, { passive: false });
  $('lookZone').addEventListener('touchstart', e => { const t = e.changedTouches[0]; L.id = t.identifier; L.x = t.clientX; L.y = t.clientY; e.preventDefault(); AUDIO.resume(); }, { passive: false });
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (t.identifier === S.id) upd(t); else if (t.identifier === L.id) { INPUT.mouseDX += (t.clientX - L.x) * 1.6; INPUT.mouseDY += (t.clientY - L.y) * 1.6; L.x = t.clientX; L.y = t.clientY; } } }, { passive: true });
  const end = e => { for (const t of e.changedTouches) { if (t.identifier === S.id) { S.active = false; S.id = null; S.vx = S.vy = 0; knob.style.transform = ''; } if (t.identifier === L.id) L.id = null; } };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
  document.querySelectorAll('#touch .tb').forEach(el => {
    el.addEventListener('touchstart', e => { const k = el.dataset.k; if (el.dataset.hold) INPUT.touch.holds[k] = true; INPUT.down.add(k); el.classList.add('on'); e.preventDefault(); AUDIO.resume(); if (k === 'KeyE' && PHOTO.active) INPUT.mouse0Pressed = true; }, { passive: false });
    el.addEventListener('touchend', () => { INPUT.touch.holds[el.dataset.k] = false; el.classList.remove('on'); });
  });
}
function computeMove() {
  const k = INPUT.keys; let x = 0, y = 0;
  if (G.ui !== 'dj' && G.ui !== 'mg' && G.ui !== 'dlg' && G.ui !== 'report' && !G.paused) { if (k.KeyW || k.ArrowUp) y += 1; if (k.KeyS || k.ArrowDown) y -= 1; if (k.KeyD || k.ArrowRight) x += 1; if (k.KeyA || k.ArrowLeft) x -= 1; }
  const st = INPUT.touch.stick; if (st.active) { x += st.vx; y += st.vy; }
  INPUT.move.x = clamp(x, -1, 1); INPUT.move.y = clamp(y, -1, 1);
  INPUT.sprint = !!(k.ShiftLeft || k.ShiftRight || INPUT.touch.holds.ShiftLeft || (st.active && Math.hypot(st.vx, st.vy) > 0.97));
  if (G.ui === 'mg' || G.ui === 'dlg') { INPUT.move.x = INPUT.move.y = 0; } else if (G.started) lifeInputNoise();
}

/* =====================================================================================
   15. CAMERA — spring follow 3rd person, wall pull-in, FOV kick, 1st person head rig, cockpit
   ===================================================================================== */
const CAM = { mode: 'third', yaw: Math.PI, pitch: -0.14, dist: 4.4, curDist: 4.4, pivot: new THREE.Vector3(), snap: true, shake: 0, fov: 70, lastMouse: 0, freeYaw: 0, freePitch: 0, bob: 0, cinT: 0, djT: 0 };
const _camPos = new THREE.Vector3(), _camTarget = new THREE.Vector3(), _headPos = new THREE.Vector3();
function shake(v) { CAM.shake = Math.max(CAM.shake, v); }
function toggleCamMode() { CAM.mode = CAM.mode === 'third' ? 'first' : 'third'; CAM.freeYaw = 0; CAM.freePitch = 0; notifyQuick(CAM.mode === 'first' ? '1st-person view' : '3rd-person view'); }
function updateCamera(dt) {
  const sens = CFG.mouseSens * (IS_TOUCH ? 1.4 : 1), dx = INPUT.mouseDX * sens, dy = INPUT.mouseDY * sens * (CFG.invertY ? -1 : 1);
  if (dx || dy) CAM.lastMouse = G.elapsed;
  let fovT = 70, near = 0.25;
  const head = player.h ? player.h.bones.head : null;
  if (head) head.scale.setScalar(1);
  if (G.cinematic) {
    CAM.cinT += dt * 0.04; const a = CAM.cinT;
    camera.position.set(250 + Math.cos(a) * 330, 85 + Math.sin(a * 0.7) * 25, 60 + Math.sin(a) * 330); _camTarget.set(320, 35, -40);
    camera.lookAt(_camTarget); fovT = 55;
  } else if (DJ.active) {
    const c = DJ.club; CAM.djT += dt * 0.15; const inv = c.standYaw;
    const fx = Math.sin(inv), fz = Math.cos(inv), sx = Math.cos(inv), sz = -Math.sin(inv), sw = Math.sin(CAM.djT) * 2.2;
    const by = c.baseY || 0;
    if (c.djBehind) { _camPos.set(c.standX - fx * 5.5 + sx * sw * 0.8, by + 3.6 + Math.sin(CAM.djT * 0.7) * 0.3, c.standZ - fz * 5.5 + sz * sw * 0.8); _camTarget.set(c.standX + fx * 30, by + 0.6, c.standZ + fz * 30); }   // big stages: over the DJ's shoulder, out at the crowd
    else { _camPos.set(c.standX + fx * 6 + sx * sw, by + 2.4 + Math.sin(CAM.djT * 0.7) * 0.4, c.standZ + fz * 6 + sz * sw); _camTarget.set(c.standX, by + 1.5, c.standZ); }
    camera.position.lerp(_camPos, 1 - Math.exp(-dt * 3)); camera.lookAt(_camTarget); fovT = c.djBehind ? 66 : 60;
  } else if (PHOTO.active) {
    CAM.yaw -= dx * (PHOTO.fov / 60); CAM.pitch = clamp(CAM.pitch - dy * (PHOTO.fov / 60), -1.3, 1.2);
    head.getWorldPosition(_headPos); camera.position.set(_headPos.x + Math.sin(CAM.yaw) * 0.12, _headPos.y + 0.12, _headPos.z + Math.cos(CAM.yaw) * 0.12);
    camera.rotation.set(CAM.pitch, CAM.yaw + Math.PI, 0, 'YXZ'); head.scale.setScalar(0.001); fovT = PHOTO.fov; near = 0.1;
  } else if (player.mode === 'car' && CAM.mode === 'first') {
    const v = player.car; CAM.freeYaw = clamp(CAM.freeYaw - dx, -2.2, 2.2); CAM.freePitch = clamp(CAM.freePitch - dy, -0.7, 0.5);
    if (G.elapsed - CAM.lastMouse > 1.2) { CAM.freeYaw = damp(CAM.freeYaw, 0, 3, dt); CAM.freePitch = damp(CAM.freePitch, 0, 3, dt); }
    head.getWorldPosition(_headPos); head.scale.setScalar(0.001);
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    camera.position.set(_headPos.x + fx * 0.06, _headPos.y + 0.1, _headPos.z + fz * 0.06);
    camera.rotation.set(v.pitch * -1 + CAM.freePitch - 0.08, v.yaw + CAM.freeYaw + Math.PI, -v.roll, 'YXZ');
    CAM.yaw = v.yaw + CAM.freeYaw; CAM.pitch = CAM.freePitch; fovT = 74 + Math.min(14, Math.abs(v.speed) * 0.25); near = 0.05;
  } else if (CAM.mode === 'first' && (player.mode === 'foot' || player.mode === 'sit' || player.mode === 'knocked')) {
    CAM.yaw -= dx; CAM.pitch = clamp(CAM.pitch - dy, -1.35, 1.3);
    head.getWorldPosition(_headPos); head.scale.setScalar(0.001);
    const a = player.h.anim, bob = player.onGround ? Math.sin(a.phase * 2) * 0.035 * clamp(a.speed / 3, 0, 1.4) : 0, sway = Math.sin(a.phase) * 0.02 * clamp(a.speed / 3, 0, 1);
    const rx = -Math.cos(CAM.yaw), rz = Math.sin(CAM.yaw);
    camera.position.set(_headPos.x + Math.sin(CAM.yaw) * 0.14 + rx * sway, _headPos.y + 0.08 + bob, _headPos.z + Math.cos(CAM.yaw) * 0.14 + rz * sway);
    camera.rotation.set(CAM.pitch, CAM.yaw + Math.PI, sway * 0.5, 'YXZ'); fovT = player.sprinting ? 80 : 74; near = 0.08;
  } else {
    // third person orbit (on foot, sitting, entering, or in a vehicle)
    CAM.yaw -= dx; CAM.pitch = clamp(CAM.pitch - dy, -1.25, 0.75);
    let pivotTarget, dist = 4.3, shoulder = 0.5, lift = 0;
    if (player.car && (player.mode === 'car')) {
      const v = player.car, sp = Math.abs(v.speed);
      if (G.elapsed - CAM.lastMouse > 1.1 && sp > 2) { const tyaw = v.speed < -1 ? v.yaw : v.yaw; CAM.yaw = dampAngle(CAM.yaw, tyaw, 2.4, dt); CAM.pitch = damp(CAM.pitch, -0.16, 1.5, dt); }
      pivotTarget = _v3.set(v.pos.x, v.pos.y + (v.spec.kind === 'suv' || v.spec.kind === 'pickup' ? 1.7 : v.isBoat ? 1.9 : 1.35), v.pos.z);
      dist = 5.4 + v.spec.len * 0.48 + Math.min(2.5, sp * 0.04); shoulder = 0; fovT = 70 + Math.min(24, sp * 0.42);
    } else {
      const m = player.h.mesh; pivotTarget = _v3.set(m.position.x, m.position.y + (player.mode === 'sit' ? 1.15 : 1.58), m.position.z);
      if (m.parent && m.parent !== scene) m.getWorldPosition(pivotTarget).add(_v1.set(0, 1.3, 0));
      if (player.sprinting) { fovT = 78; dist = 4.7; }
      if (G.interior) { dist = 3.3; shoulder = 0.45; }
    }
    if (CAM.snap) { CAM.pivot.copy(pivotTarget); CAM.curDist = dist; CAM.snap = false; } else CAM.pivot.lerp(pivotTarget, 1 - Math.exp(-dt * (player.car ? 9 : 14)));
    const cp = Math.cos(CAM.pitch), dX = Math.sin(CAM.yaw) * cp, dY = Math.sin(CAM.pitch), dZ = Math.cos(CAM.yaw) * cp;
    const rx = -Math.cos(CAM.yaw), rz = Math.sin(CAM.yaw);
    const ox = CAM.pivot.x + rx * shoulder, oy = CAM.pivot.y + lift, oz = CAM.pivot.z + rz * shoulder;
    const hit = rayStatic(ox, oy, oz, -dX, -dY, -dZ, dist + 0.4, player.car && player.car.isBoat ? 7 : M_FOOT | M_CAR);   // boat-only colliders (bridge decks, piers) don't pull the camera in
    const allowed = Math.max(0.6, hit - 0.35);
    CAM.curDist = allowed < CAM.curDist ? allowed : damp(CAM.curDist, Math.min(dist, allowed), 3, dt);
    let cx = ox - dX * CAM.curDist, cy = oy - dY * CAM.curDist, cz = oz - dZ * CAM.curDist;
    const gy = groundInfo(cx, cz, cy - 0.3); const floor = (gy.water ? WATER_Y : gy.y) + 0.35; if (cy < floor) cy = floor; if (G.interiorDef && G.interiorDef.ceil && cy > G.interiorDef.ceil - 0.3) cy = Math.max(floor, G.interiorDef.ceil - 0.3);
    camera.position.set(cx, cy, cz); camera.rotation.set(CAM.pitch, CAM.yaw + Math.PI, 0, 'YXZ');
    if (player.mode === 'sit' && !dx && !dy && G.elapsed - CAM.lastMouse > 6) CAM.yaw = dampAngle(CAM.yaw, player.yaw, 0.5, dt);
  }
  // shake
  if (CAM.shake > 0.001) { camera.position.x += (Math.random() - 0.5) * CAM.shake * 0.4; camera.position.y += (Math.random() - 0.5) * CAM.shake * 0.4; CAM.shake *= Math.exp(-dt * 6); }
  CAM.fov = damp(CAM.fov, fovT, 6, dt);
  if (Math.abs(camera.fov - CAM.fov) > 0.01 || camera.near !== near) { camera.fov = CAM.fov; camera.near = near; camera.updateProjectionMatrix(); }
}
/* ---------- 1st-person cockpit: working speedometer + mirrors (render-to-texture) ---------- */
const COCK = { group: null, speedo: null, ctx: null, tex: null, rt: null, mcam: null, t: 0, frame: 0 };
function initCockpit() {
  const g = COCK.group = new THREE.Group();
  const c = cnv(256, 256); COCK.ctx = c.getContext('2d'); COCK.tex = new THREE.CanvasTexture(c); COCK.tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Mesh(new THREE.CircleGeometry(0.11, 32), new THREE.MeshBasicMaterial({ map: COCK.tex, toneMapped: false })); g.add(sp); COCK.speedo = sp;
  COCK.rt = new THREE.WebGLRenderTarget(384, 128, { type: THREE.HalfFloatType });
  COCK.mcam = new THREE.PerspectiveCamera(48, 3, 0.5, 500);
  const mirMat = new THREE.MeshBasicMaterial({ map: COCK.rt.texture });
  const mg = new THREE.PlaneGeometry(0.34, 0.1); const uv = mg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const rear = new THREE.Mesh(mg, mirMat); g.add(rear); COCK.rear = rear;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.12, 0.02), new THREE.MeshStandardMaterial({ color: 0x111111 })); frame.position.z = -0.012; rear.add(frame);
  for (const s of [-1, 1]) { const sg = new THREE.PlaneGeometry(0.17, 0.11); const su = sg.attributes.uv; for (let i = 0; i < su.count; i++) su.setX(i, s < 0 ? 0.3 * (1 - su.getX(i)) : 0.7 + 0.3 * (1 - su.getX(i))); const m = new THREE.Mesh(sg, mirMat); g.add(m); (COCK.side ||= []).push({ m, s }); }
  g.visible = false; scene.add(g);
}
function drawSpeedo(v) {
  const x = COCK.ctx, mph = Math.abs(v.speed) * 2.237;
  x.clearRect(0, 0, 256, 256); x.fillStyle = '#07080c'; x.beginPath(); x.arc(128, 128, 126, 0, TAU); x.fill();
  x.strokeStyle = '#2ee6d6'; x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 118, 0.75 * Math.PI, 2.25 * Math.PI); x.stroke();
  x.fillStyle = '#ddd'; x.font = 'bold 15px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (let s = 0; s <= 160; s += 20) { const a = 0.75 * Math.PI + s / 160 * 1.5 * Math.PI; x.fillText(s, 128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95); x.fillRect(128 + Math.cos(a) * 110 - 1, 128 + Math.sin(a) * 110 - 1, 3, 3); }
  const a = 0.75 * Math.PI + clamp(mph, 0, 165) / 160 * 1.5 * Math.PI;
  x.strokeStyle = '#ff2d55'; x.lineWidth = 5; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * 105, 128 + Math.sin(a) * 105); x.stroke();
  x.fillStyle = '#fff'; x.font = 'bold 40px Arial'; x.fillText(Math.round(mph), 128, 168); x.font = '13px Arial'; x.fillStyle = '#9ad'; x.fillText('MPH', 128, 196);
  x.fillStyle = '#ffd166'; x.font = 'bold 13px Arial'; x.fillText(v.radio && v.radioOn ? STATIONS[v.radio].name : 'RADIO OFF', 128, 222);
  if (v.signal) { x.fillStyle = Math.floor(G.elapsed * 3) % 2 ? '#3dff7a' : '#113'; if (v.signal === -1 || v.signal === 2) x.fillText('◀', 70, 70); if (v.signal === 1 || v.signal === 2) x.fillText('▶', 186, 70); }
  if (v.lights === 2) { x.fillStyle = '#4da3ff'; x.fillText('HI', 128, 70); }
  COCK.tex.needsUpdate = true;
}
function updateCockpit() {
  const v = player.car, show = v && !v.isBoat && player.mode === 'car' && CAM.mode === 'first' && !DJ.active;
  COCK.group.visible = !!show; if (!show) return;
  const D = v.D; if (COCK.group.parent !== v.body) v.body.add(COCK.group);
  COCK.speedo.position.set(D.driverX, D.dashY + 0.12, D.dashZ - 0.255); COCK.speedo.rotation.set(-0.35, Math.PI, 0);
  COCK.rear.position.set(D.mirror[0], D.mirror[1], D.mirror[2]); COCK.rear.rotation.set(0.12, Math.PI + 0.1, 0);
  for (const sm of COCK.side) { sm.m.position.set(sm.s * -(v.spec.wid / 2 + 0.08) * -1, D.dashY + 0.02, D.dashZ + 0.04); sm.m.rotation.set(0, Math.PI + sm.s * -0.35 * -1, 0); }
  COCK.t += 1; if (COCK.t % 4 === 0) drawSpeedo(v);
}
function renderMirrors() {
  const v = player.car; if (!COCK.group.visible || !v) return; COCK.frame++; if (COCK.frame % 2) return;
  const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), L = v.spec.len;
  COCK.mcam.position.set(v.pos.x - fx * (L / 2 + 0.3), v.pos.y + 1.25, v.pos.z - fz * (L / 2 + 0.3)); COCK.mcam.lookAt(v.pos.x - fx * 40, v.pos.y + 0.6, v.pos.z - fz * 40);
  const vis = COCK.group.visible; COCK.group.visible = false; const sh = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false;
  renderer.setRenderTarget(COCK.rt); renderer.render(scene, COCK.mcam); renderer.setRenderTarget(null);
  renderer.shadowMap.needsUpdate = sh; COCK.group.visible = vis;
}

/* =====================================================================================
   16. LIGHT POOL — a fixed set of point/spot lights reassigned to whatever is near Jay
   ===================================================================================== */
const LPOOL = { pts: [], heads: [], flash: null, lampCand: [], t: 0 };
function initLightPool() {
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffc58a, 0, 32, 2); scene.add(l); LPOOL.pts.push(l); }
  for (let i = 0; i < 2; i++) { const s = new THREE.SpotLight(0xfff2d8, 0, 90, 0.5, 0.45, 1.6); scene.add(s); scene.add(s.target); LPOOL.heads.push(s); }
  LPOOL.flash = new THREE.SpotLight(0xe8f0ff, 0, 45, 0.36, 0.5, 1.8); scene.add(LPOOL.flash); scene.add(LPOOL.flash.target);
}
const _lc = new THREE.Color();
function updateLightPool() {
  const P = G.focus, req = [];
  for (const c of INTERIORS) {
    if (!c.lightPos || !c.light) continue; const inside = inInterior(c, P.x, P.y + 0.5, P.z); const near = c.outdoor && LIGHTS.nightF > 0.2 && Math.hypot(P.x - c.lightPos[0].x, P.z - c.lightPos[0].z) < (c.lightNear || 50);
    if (!inside && !near) continue;
    const beat = AUDIO.beatPhase || 0, club = !!c.heads && c.id !== 'studio';
    c.lightPos.forEach((p, i) => { const col = club && (c.id !== 'hq') ? (Math.floor(G.elapsed * (DJ.active ? 2.07 : 1)) + i) % 2 ? c.light[0] : c.light[1] : c.light[i % 2]; const k = DJ.active && DJ.club === c ? (DJ.strobe > 0 ? (Math.sin(G.elapsed * 50) > 0 ? 3 : 0) : 1 + (1 - beat) * 1.4) : 1; req.push({ p, col, i: (c.id === 'studio' ? 55 : 45) * k * (c.lightK || 1), d: c.lightD || 28, pri: 5 }); });
  }
  for (const v of VEHICLES) { if (!v.siren || !v.active) continue; const d = v.pos.distanceTo(P); if (d > 80) continue; const red = Math.sin(G.elapsed * 7) > 0; req.push({ v, col: red ? '#ff1a2a' : '#2a5bff', i: 90, d: 28, pri: 3 + (1 - d / 80) }); }
  if (LIGHTS.lampsOn > 0.05) {
    LPOOL.t--; if (LPOOL.t <= 0) { LPOOL.t = 8; LPOOL.lampCand = LAMPS.map(l => [l, (l.lx - P.x) ** 2 + (l.lz - P.z) ** 2]).filter(a => a[1] < 90 * 90).sort((a, b) => a[1] - b[1]).slice(0, 4).map(a => a[0]); }
    for (const l of LPOOL.lampCand) { const d = Math.hypot(l.lx - P.x, l.lz - P.z); req.push({ lamp: l, col: l.type === 'ybor' ? '#ffd9a8' : '#ffc27a', i: 65 * LIGHTS.lampsOn, d: l.type === 'cobra' ? 34 : 22, pri: 1 - d / 120 }); }
  }
  req.sort((a, b) => b.pri - a.pri);
  LPOOL.pts.forEach((L, k) => {
    const r = req[k]; if (!r) { L.intensity = 0; return; }
    if (r.lamp) L.position.set(r.lamp.lx, r.lamp.ly - 0.35, r.lamp.lz); else if (r.v) L.position.set(r.v.pos.x, r.v.pos.y + 1.9, r.v.pos.z); else L.position.copy(r.p);
    L.color.set(r.col); L.intensity = r.i; L.distance = r.d;
  });
  // headlights of Jay's vehicle
  const v = player.car, on = v && !v.inWater && (v.lights === -1 ? LIGHTS.lampsOn > 0.45 : v.lights > 0);
  LPOOL.heads.forEach((s, i) => {
    if (!on) { s.intensity = 0; return; }
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), lx = Math.cos(v.yaw), lz = -Math.sin(v.yaw), side = i ? -1 : 1, L = v.spec.len / 2, w = v.spec.wid / 2 - 0.3;
    s.position.set(v.pos.x + fx * L + lx * w * side, v.pos.y + 0.75, v.pos.z + fz * L + lz * w * side);
    const hi = v.lights === 2; s.target.position.set(s.position.x + fx * 20, v.pos.y + (hi ? 0.4 : -0.6), s.position.z + fz * 20); s.target.updateMatrixWorld();
    s.intensity = hi ? 900 : 340; s.angle = hi ? 0.4 : 0.52; s.distance = hi ? 160 : 80;
  });
  // phone flashlight
  const f = LPOOL.flash;
  if (player.flashlight && player.mode === 'foot') { player.h.bones.handR.getWorldPosition(_v1); f.position.copy(_v1); f.position.y += 0.1; const cp = Math.cos(CAM.pitch); f.target.position.set(_v1.x + Math.sin(CAM.yaw) * cp * 10, _v1.y + Math.sin(CAM.pitch) * 10 - 1, _v1.z + Math.cos(CAM.yaw) * cp * 10); f.target.updateMatrixWorld(); f.intensity = 140; }
  else f.intensity = 0;
}
function toggleFlashlight() { player.flashlight = !player.flashlight; AUDIO.click(0.1, 2200); notifyQuick(player.flashlight ? 'Phone flashlight ON' : 'Phone flashlight OFF'); }

/* =====================================================================================
   17. INTERACTION SYSTEM — "[E] Drive Blue Sonata", "[E] Sit on Bench", …
   ===================================================================================== */
function updateInteraction() {
  let best = null, bs = 1e9, label = '';
  const busy = G.ui && G.ui !== 'photo';
  if (player.mode === 'foot' && !busy && !PHOTO.active) {
    const px = player.pos.x, pz = player.pos.z, cfx = Math.sin(CAM.yaw), cfz = Math.cos(CAM.yaw);
    for (const it of INTERACT) {
      let x, z, y; if (it.vehicle) { const v = it.vehicle; if (!v.active || v === player.car || v.mode === 'idle') continue; x = v.pos.x; z = v.pos.z; y = v.pos.y; } else if (it.prop) { x = it.prop.x; z = it.prop.z; y = it.prop.y; } else { x = it.x; z = it.z; y = it.y || 0; }
      const dx = x - px, dz = z - pz; if (Math.abs(dx) > 8 || Math.abs(dz) > 8) continue; const d = Math.hypot(dx, dz); if (d > it.r) continue;
      if (!it.vehicle && Math.abs(y - player.pos.y) > 2.6) continue;
      const dot = d > 0.05 ? (dx * cfx + dz * cfz) / d : 1, score = d - dot * 0.9 + (it.vehicle ? 0.6 : 0);
      if (score < bs) { bs = score; best = it; }
    }
    for (const n of NPCS) { if (!n.h.mesh.visible || n.state === 'knocked' || n.state === 'flee' || n.state === 'sit') continue; const d = Math.hypot(n.pos.x - px, n.pos.z - pz); if (d < 2.2 && d - 0.3 < bs) { bs = d - 0.3; best = { npc: n, label: (player.gear === 3 ? 'Hype Up ' : '') + (player.gear === 3 ? n.name : npcTalkLabel(n)), act: () => talkToNPC(n) }; } }
    for (const m of MISSION_MARKERS) { if (!m.mesh.visible) continue; const d = Math.hypot(m.x - px, m.z - pz); if (d < 3 && d - 1 < bs) { bs = d - 1; best = { label: m.label(), act: m.act }; } }
    if (best) label = typeof best.label === 'function' ? best.label() : best.label;
    if (best && INPUT.pressed('KeyE')) { best.act(); AUDIO.tap(); }
  } else if (player.mode === 'car') label = player.car.autopilot || (G.ui && G.ui !== 'photo') ? '' : player.car.isBoat ? 'Step Off the Boat' : 'Exit Vehicle';
  else if (player.mode === 'sit') label = 'Stand Up';
  const pr = $('prompt');
  if (label && !G.cinematic) { pr.classList.remove('hidden'); $('promptText').textContent = label; $('promptKey').textContent = IS_TOUCH ? 'E' : 'E'; } else pr.classList.add('hidden');
}

/* =====================================================================================
   18. MISSIONS & SIDE HUSTLES
   ===================================================================================== */
const MISSIONS = {
  vip: { id: 'vip', title: 'VIP Set in Ybor', giver: 'Dre (Manager)', icon: '🎧', color: '#ffd166', reward: 2500, fame: 25, marker: SPOTS.vipMarker, done: false,
    blurb: 'Grab your vinyl crates at The Hollander in St. Pete, then race back across the bay to headline Showbar in Ybor City before midnight.' },
  golden: { id: 'golden', title: 'Golden Hour Shoot', giver: 'Mia (Client)', icon: '📸', color: '#ff9f43', reward: 1800, fame: 15, marker: SPOTS.goldenMarker, done: false,
    blurb: 'Photograph the supercars and the model at the Courtney Campbell Causeway overlook during golden hour with the Nikon DSLR.' },
  pursuit: { id: 'pursuit', title: 'Bayfront Pursuit', giver: 'Unknown Number', icon: '🚨', color: '#ff4d6d', reward: 3000, fame: 20, marker: SPOTS.pursuit, done: false,
    blurb: 'A rival crew tipped off Tampa PD. Survive a 3-star pursuit and shake the cops within 4 minutes.' },
};
const MISSION = { active: null };
const MISSION_MARKERS = [];
let CHECKPOINT = null, WAYBEAM = null;
function columnMat(color) { return new THREE.ShaderMaterial({ uniforms: { uColor: { value: C(color) }, uTime: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 uColor; uniform float uTime; varying vec2 vUv; void main(){ float a=pow(1.0-vUv.y,1.6)*(0.65+0.35*sin(uTime*3.0-vUv.y*8.0)); gl_FragColor=vec4(uColor*2.2,a*0.75); }' }); }
function iconSprite(emoji, color) { const c = cnv(128, 128), x = c.getContext('2d'); x.fillStyle = color; x.beginPath(); x.arc(64, 64, 58, 0, TAU); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.stroke(); x.font = '64px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, toneMapped: false })); s.scale.set(1.3, 1.3, 1); return s; }
function initMissions() {
  for (const M of Object.values(MISSIONS)) {
    const g = new THREE.Group(); const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 4, 24, 1, true), columnMat(M.color)); col.position.y = 2; g.add(col);
    const sp = iconSprite(M.icon, M.color); sp.position.y = 2.6; g.add(sp); g.position.set(M.marker.x, groundY(M.marker.x, M.marker.z), M.marker.z); g.visible = false; scene.add(g);
    MISSION_MARKERS.push({ M, mesh: g, col, sp, x: M.marker.x, z: M.marker.z, label: () => `Start: ${M.title} — ${M.giver}`, act: () => startMission(M.id) });
  }
  CHECKPOINT = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 5, 28, 1, true), columnMat('#ffd166')); CHECKPOINT.visible = false; scene.add(CHECKPOINT);
  WAYBEAM = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 80, 12, 1, true), columnMat('#ff3e9a')); WAYBEAM.visible = false; scene.add(WAYBEAM);
}
function startMission(id) {
  const M = MISSIONS[id]; if (MISSION.active) { notify('Side Hustles', 'Finish your current hustle first.'); return; }
  if (M.done) { notify('Side Hustles', `${M.title} already completed — replaying for fun!`); }
  MISSION.active = { id, M, stage: 0, t: 0, shots: 0 };
  bigMessage(M.title.toUpperCase(), M.blurb, M.color);
  if (id === 'vip') { const abs = G.time; MISSION.active.deadline = abs < 21.5 ? 24 : abs + 2.5; setWaypoint(-749.5, 20, 'The Hollander — vinyl crates'); setCheckpoint(-749.5, 20); }
  if (id === 'golden') { setWaypoint(SPOTS.photoshoot.x, SPOTS.photoshoot.z, 'Causeway overlook'); setCheckpoint(SPOTS.photoshoot.x + 8, SPOTS.photoshoot.z); }
  if (id === 'pursuit') { addWanted(3, 'Rival crew snitched'); MISSION.active.timer = 240; for (let i = 0; i < 3; i++) spawnPolicePursuit(); }
  AUDIO.notif();
}
function missionPass() {
  const A = MISSION.active; if (!A) return; const M = A.M;
  bigMessage('HUSTLE COMPLETE', `${M.title} · +${fmtMoney(M.reward)} · +${M.fame} fame`, '#ffd166'); AUDIO.missionPass();
  G.money += M.reward; G.fame += M.fame; M.done = true; MISSION.active = null; clearWaypoint(); CHECKPOINT.visible = false;
  confetti(player.pos.x, player.pos.y + 2, player.pos.z, 90);
}
function missionFail(reason) { const A = MISSION.active; if (!A) return; bigMessage('HUSTLE FAILED', reason, '#ff5a5a'); AUDIO.missionFail(); MISSION.active = null; clearWaypoint(); CHECKPOINT.visible = false; }
function missionEvent(e) { const A = MISSION.active; if (!A) return; if (A.id === 'pursuit' && e === 'escaped') missionPass(); if (A.id === 'vip' && e === 'hype100' && A.stage === 1) missionPass(); }
function setCheckpoint(x, z) { CHECKPOINT.position.set(x, groundY(x, z) + 2.5, z); CHECKPOINT.visible = true; }
function updateMission(dt) {
  for (const m of MISSION_MARKERS) { m.mesh.visible = !MISSION.active && !G.cinematic; m.col.material.uniforms.uTime.value = G.elapsed; m.sp.position.y = 2.6 + Math.sin(G.elapsed * 2) * 0.15; }
  CHECKPOINT.material.uniforms.uTime.value = G.elapsed; WAYBEAM.material.uniforms.uTime.value = G.elapsed;
  const A = MISSION.active, obj = $('objective');
  if (!A) { obj.innerHTML = G.waypoint ? `GPS: <em>${G.waypoint.label}</em> · ${distLabel()}` : ''; return; }
  A.t += dt; const P = G.focus; let html = '';
  if (A.id === 'vip') {
    const left = A.deadline - (G.time + (G.time < 12 && A.deadline >= 24 ? 24 : 0));
    if (left <= 0 && A.stage < 2 && !(DJ.active && DJ.missionMode)) return missionFail('You missed your midnight set at Showbar.');
    const tl = `<span class="timer">Set time in ${Math.floor(left)}h ${Math.floor((left % 1) * 60)}m (game time)</span>`;
    if (A.stage === 0) { html = `Pick up your vinyl crates at <em>The Hollander</em> in St. Pete · ${distLabel()}${tl}`; if (Math.hypot(P.x + 749.5, P.z - 20) < 7) { A.stage = 1; notify('Dre (Manager)', 'Crates loaded! Now get to Showbar in Ybor — the crowd is waiting.'); AUDIO.cash(); setWaypoint(458, -192.5, 'Showbar · Ybor City'); setCheckpoint(458, -192.5); } }
    else if (A.stage === 1) { const inside = inRect(player.pos.x, player.pos.z, INTERIORS.find(c => c.id === 'showbar').rect); html = DJ.active ? `Get the Showbar crowd to <em>100% hype</em>!` : inside ? `Step up to the <em>DJ booth</em> and press E to headline your set${tl}` : `Get to <em>Showbar</em> in Ybor City before midnight · ${distLabel()}${tl}`; if (inside) CHECKPOINT.visible = false; }
  } else if (A.id === 'golden') {
    const near = Math.hypot(player.pos.x - SPOTS.photoshoot.x, player.pos.z - SPOTS.photoshoot.z) < 45, golden = G.time >= 17 && G.time <= 19.75;
    if (A.stage === 0) { html = `Drive to the <em>Courtney Campbell Causeway overlook</em> · ${distLabel()}`; if (near) { A.stage = 1; CHECKPOINT.visible = false; notify('Mia (Client)', 'Cars are prepped, model is ready. Wait for that golden light!'); } }
    else html = !golden ? `Wait for <em>golden hour</em> (5:00–7:45 PM) — Phone › Clock can skip ahead` : `Equip the <em>Nikon</em> [2] and shoot the supercars & model — <em>${A.shots}/3</em> shots`;
  } else if (A.id === 'pursuit') {
    A.timer -= dt; html = `Lose the <em>Tampa PD</em>! <span class="timer">${Math.max(0, Math.floor(A.timer / 60))}:${String(Math.max(0, Math.floor(A.timer % 60))).padStart(2, '0')}</span>`;
    if (WANTED.level === 0 && A.t > 2) return missionPass();
    if (A.timer <= 0) { clearWanted(null); return missionFail('Tampa PD stayed on your tail.'); }
  }
  obj.innerHTML = html;
}
function photoMissionCheck() {
  const A = MISSION.active; if (!A || A.id !== 'golden' || A.stage < 1) return;
  if (!(G.time >= 17 && G.time <= 19.75)) { notify('Mia (Client)', 'The light’s too harsh — wait for golden hour.'); return; }
  const targets = [WORLD.model ? WORLD.model.pos : null, ...(WORLD.supercars || []).map(v => v.pos)].filter(Boolean);
  let seen = 0; for (const t of targets) { _v2.set(t.x, t.y + 1, t.z); const d = _v2.distanceTo(camera.position); _v2.project(camera); if (_v2.z < 1 && Math.abs(_v2.x) < 0.8 && Math.abs(_v2.y) < 0.8 && d < 55) seen++; }
  if (seen >= 2) { A.shots++; notify('Mia (Client)', A.shots >= 3 ? 'Those are FIRE. Sending payment now!' : mpick(['Gorgeous! Keep going.', 'The light on that paint… chef’s kiss.', 'Love that angle!'])); if (A.shots >= 3) setTimeout(missionPass, 900); }
  else notify('Mia (Client)', 'Get the cars AND the model in frame (closer, centered).');
}
/* ---------- GPS ---------- */
function setWaypoint(x, z, label = 'Waypoint') { G.waypoint = { x, z, label }; G.routeT = 0; WAYBEAM.visible = true; WAYBEAM.position.set(x, groundY(x, z) + 40, z); }
function clearWaypoint() { G.waypoint = null; G.route = null; WAYBEAM.visible = false; }
function distLabel() { if (!G.waypoint) return ''; const d = Math.hypot(G.waypoint.x - G.focus.x, G.waypoint.z - G.focus.z); return d > 400 ? (d / 1609).toFixed(1) + ' mi' : Math.round(d * 3.28) + ' ft'; }
function updateRoute(dt) {
  const W = G.waypoint; if (!W) return; const P = G.focus;
  if (Math.hypot(W.x - P.x, W.z - P.z) < 12 && !MISSION.active) { notify('GPS', 'You have arrived.'); clearWaypoint(); return; }
  G.routeT -= dt; if (G.routeT > 0) return; G.routeT = 1.2;
  if (player.car && player.car.isBoat) { G.route = [[P.x, P.z], [W.x, W.z]]; return; }
  const a = nearestNode(P.x, P.z), b = nearestNode(W.x, W.z), path = findPath(a, b);
  G.route = [[P.x, P.z], ...path.map(i => [NODES[i].x, NODES[i].z]), [W.x, W.z]];
}

/* =====================================================================================
   19. DJ MIXER MINI-MODE
   ===================================================================================== */
const DJ = { active: false, club: null, hype: 0, xf: 0, filt: 0.5, lp: 18000, hp: 20, pulse: 0, strobe: 0, combo: 0, beatIdx: -1, wild: false, missionMode: false, lastXfSide: 0, micT: 0, mic: false, rot: [0, 0] };
function startDJ(club) {
  if (player.mode !== 'foot') return;
  DJ.active = true; DJ.club = club; DJ.hype = 12; DJ.xf = 0; DJ.filt = 0.5; DJ.combo = 0; DJ.wild = false; DJ.strobe = 0;
  DJ.missionMode = !!(MISSION.active && MISSION.active.id === 'vip' && MISSION.active.stage === 1 && club.id === 'showbar');
  G.ui = 'dj'; player.mode = 'dj'; setGear(0, true); unlockPointer(); document.body.classList.add('dj');
  player.pos.set(club.standX, club.standY ?? ((club.id === 'hq' ? 0 : 0.3) + groundY(club.standX, club.standZ)), club.standZ); player.yaw = club.standYaw; placePlayerMesh();
  $('djUI').classList.remove('hidden'); $('xfader').value = 0; $('filterKnob').value = 50;
  DJ.genre = DJ.genre || 'tileo'; if (!AUDIO.djStart(DJ.genre)) { AUDIO.setStation(DJ.genre, 0); AUDIO.setStation('ybor', 1); } applyDJMix(); lifeGigStart(club);
  notify(club.name, DJ.missionMode ? 'Showtime! Get the crowd to 100% hype.' : 'You’re on the decks. Hit the drops on the beat!', '#ffd166');
  speak(mpick(['Tampa Bay, are you ready?!', 'DJ TILEO in the building!', 'Let’s get it!']));
}
function stopDJ() {
  if (!DJ.active) return; if (DJ.club && DJ.club.onStop) DJ.club.onStop(); lifeGigEnd(); DJ.active = false; G.ui = null; player.mode = 'foot'; document.body.classList.remove('dj');
  $('djUI').classList.add('hidden'); AUDIO.songStop(1); AUDIO.decks[1].track = null; if (AUDIO.sdecks.length && AUDIO.sdecks[0].dj) { AUDIO.songStop(0); AUDIO.decks[0].track = null; } AUDIO.decks[0].gain.gain.value = 1; AUDIO.decks[0].rev.gain.value = 1;
  const c = DJ.club; player.pos.set(c.standX + Math.sin(c.standYaw) * 2.2, 0, c.standZ + Math.cos(c.standYaw) * 2.2); player.pos.y = groundInfo(player.pos.x, player.pos.z, (c.baseY || 0) + 0.4).y; placePlayerMesh(); CAM.snap = true; CAM.yaw = c.standYaw;
  lockPointer();
}
function applyDJMix() {
  const a = Math.cos(DJ.xf * Math.PI / 2), b = Math.sin(DJ.xf * Math.PI / 2), d = AUDIO.decks; if (!d.length) return;
  d[0].gain.gain.value = a; d[0].rev.gain.value = a; d[1].gain.gain.value = b; d[1].rev.gain.value = b;
  const f = DJ.filt; DJ.lp = f < 0.5 ? 250 * Math.pow(18000 / 250, f / 0.5) : 18000; DJ.hp = f > 0.5 ? 20 * Math.pow(2600 / 20, (f - 0.5) / 0.5) : 20;
}
function djAction(kind) {
  const ph = AUDIO.beatPhase, onBeat = ph < 0.14 || ph > 0.86;
  let gain = onBeat ? 8 : 2.5;
  if (kind === 'drop') { AUDIO.bassDrop(); shake(0.25); confetti(DJ.club.standX + Math.sin(DJ.club.standYaw) * 5, 3 + (DJ.club.baseY || 0), DJ.club.standZ + Math.cos(DJ.club.standYaw) * 5, 40); gain *= 1.4; player.h.anim.fist = 1; }
  else if (kind === 'horn') { AUDIO.airhorn(); gain *= 0.8; }
  else if (kind === 'scratch') { AUDIO.scratch(); player.h.anim.scratch = 0.5; }
  else if (kind === 'strobe') { DJ.strobe = 1.2; gain *= 0.7; }
  else if (kind === 'mic') { if (DJ.micT > 0) return; DJ.micT = 3; if (DJ.club.onDJ) DJ.club.onDJ('mic'); AUDIO.say(mpick(['Tampa! Make some noise!', 'Ybor City, put your hands up!', 'DJ TILEO on the decks!', 'Eight one three, let me hear you!'])); gain = 6; }
  if (DJ.club.onDJ && kind !== 'mic') DJ.club.onDJ(kind, onBeat);   // venue effects (stadium pyro, lasers...)
  DJ.combo = onBeat ? DJ.combo + 1 : 0; gain *= (1 + Math.min(DJ.combo, 6) * 0.12) * djGenreMult();
  DJ.hype = Math.min(100, DJ.hype + gain);
  $('djCombo').textContent = onBeat ? (DJ.combo > 1 ? `ON BEAT ×${DJ.combo}!` : 'ON BEAT!') : 'Off beat — time it with the pulse';
  document.querySelectorAll('.djBtn').forEach(b => { if (b.dataset.act === kind) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 150); } });
}
function updateDJ(dt) {
  if (!DJ.active) return;
  const P = k => INPUT.pressed(k), H = k => INPUT.held(k);
  if (P('KeyE') || P('Escape')) { stopDJ(); consumeKey('KeyE'); return; }
  djGenreKey(P); DJ.hypeSum = (DJ.hypeSum || 0) + DJ.hype * dt; DJ.hypeN = (DJ.hypeN || 0) + dt;
  if (H('KeyA') || H('ArrowLeft')) DJ.xf = Math.max(0, DJ.xf - dt * 1.2); if (H('KeyD') || H('ArrowRight')) DJ.xf = Math.min(1, DJ.xf + dt * 1.2);
  if (H('KeyW') || H('ArrowUp')) DJ.filt = Math.min(1, DJ.filt + dt * 0.6); if (H('KeyS') || H('ArrowDown')) DJ.filt = Math.max(0, DJ.filt - dt * 0.6);
  if (IS_TOUCH && INPUT.touch.stick.active) { DJ.xf = clamp(DJ.xf + INPUT.touch.stick.vx * dt, 0, 1); DJ.filt = clamp(DJ.filt + INPUT.touch.stick.vy * dt * 0.6, 0, 1); }
  if (P('Space')) djAction('drop'); if (P('KeyH')) djAction('horn'); if (P('KeyR')) djAction('scratch'); if (P('KeyF')) djAction('strobe'); if (P('KeyM') || P('KeyT')) djAction('mic');
  $('xfader').value = Math.round(DJ.xf * 100); $('filterKnob').value = Math.round(DJ.filt * 100);
  const side = DJ.xf < 0.2 ? -1 : DJ.xf > 0.8 ? 1 : 0; if (side && side !== DJ.lastXfSide) { if (DJ.lastXfSide) DJ.hype = Math.min(100, DJ.hype + 4); DJ.lastXfSide = side; }
  applyDJMix();
  const bi = Math.floor((AUDIO.ctx ? AUDIO.ctx.currentTime - AUDIO.startT : G.elapsed) / (60 / AUDIO.bpm));
  if (bi !== DJ.beatIdx) { DJ.beatIdx = bi; DJ.pulse = 1; document.querySelectorAll('#djBeats i').forEach((el, i) => el.classList.toggle('on', i === ((bi % 4) + 4) % 4)); }
  DJ.pulse *= Math.exp(-dt * 6); DJ.strobe -= dt; DJ.micT -= dt;
  player.h.anim.scratch = (player.h.anim.scratch || 0) - dt; player.h.anim.fist = (player.h.anim.fist || 0) - dt;
  DJ.hype = Math.max(0, DJ.hype - dt * (DJ.hype > 80 ? 1.8 : 1.1));
  $('djHype').style.width = DJ.hype + '%'; $('djHypeTxt').textContent = `CROWD HYPE ${Math.round(DJ.hype)}%`;
  if (DJ.hype >= 99.5 && !DJ.wild) {
    DJ.wild = true; bigMessage('THE CROWD GOES WILD!', DJ.club.practice ? 'Practice makes legendary.' : `${DJ.club.name} is going crazy for DJ TILEO`, '#ff3e9a'); AUDIO.cheer(1.2);
    confetti(DJ.club.standX + Math.sin(DJ.club.standYaw) * 6, 4 + (DJ.club.baseY || 0), DJ.club.standZ + Math.cos(DJ.club.standYaw) * 6, 120);
    if (!DJ.club.practice) { const tips = 250 + Math.floor(Math.random() * 300); G.money += tips; G.fame += 8; notify('Tips', `The crowd tipped ${fmtMoney(tips)}!`); AUDIO.cash(); }
    if (DJ.missionMode) setTimeout(() => missionEvent('hype100'), 1500);
  }
  if (DJ.hype < 70) DJ.wild = false;
  // spinning decks
  for (let k = 0; k < 2; k++) { const g = k ? Math.sin(DJ.xf * Math.PI / 2) : Math.cos(DJ.xf * Math.PI / 2); DJ.rot[k] += dt * (0.5 + g * 3.5); drawDeck(k ? 'deckB' : 'deckA', DJ.rot[k], g, k); }
  player.h.anim.mode = 'dj';
}
function drawDeck(id, rot, level, k) {
  const c = $(id), x = c.getContext('2d'), W = c.width, R = W / 2 - 6;
  x.clearRect(0, 0, W, W); x.save(); x.translate(W / 2, W / 2);
  x.fillStyle = '#1a1a20'; x.beginPath(); x.arc(0, 0, R + 4, 0, TAU); x.fill();
  x.rotate(rot); x.fillStyle = '#0a0a0c'; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.06)'; for (let r = 30; r < R; r += 6) { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
  x.fillStyle = k ? '#19d3c5' : '#ffd166'; x.beginPath(); x.arc(0, 0, R * 0.34, 0, TAU); x.fill();
  x.fillStyle = '#111'; x.font = 'bold 22px Arial'; x.textAlign = 'center'; x.fillText('TILEO', 0, -4); x.font = '12px Arial'; x.fillText(k ? 'YBOR SUNRISE' : 'BAY NIGHTS', 0, 14);
  x.fillStyle = '#fff'; x.fillRect(R * 0.5, -3, R * 0.4, 6);
  x.restore(); x.strokeStyle = `rgba(255,62,154,${0.2 + level * 0.8})`; x.lineWidth = 6; x.beginPath(); x.arc(W / 2, W / 2, R + 2, -Math.PI / 2, -Math.PI / 2 + TAU * level); x.stroke();
}

/* =====================================================================================
   20. PRO PHOTO MODE — Nikon DSLR (zoom, depth of field, color grading, gallery)
   ===================================================================================== */
const PHOTO = { active: false, fov: 50, filter: 0, filters: ['NATURAL', 'VIVID', 'NOIR', 'GOLDEN HOUR', 'TEAL & ORANGE', 'VINTAGE', 'MIAMI NEON'], ap: 1, aps: [1.8, 2.8, 5.6, 11], focus: 20, capture: false, grid: true, subject: false };
function enterPhoto() {
  if (player.mode !== 'foot') { notify('Visuals by Ja-Rell', 'Get on foot to shoot with the Nikon.'); return false; }
  PHOTO.active = true; G.ui = 'photo'; $('photoUI').classList.remove('hidden'); document.body.classList.add('photo'); $('reticle').style.display = 'none';
  bokehPass.enabled = QUALITY.level !== 'low'; gradePass.uniforms.uMode.value = PHOTO.filter; CAM.pitch = clamp(CAM.pitch, -0.6, 0.6); PHOTO.fov = 50; AUDIO.click(0.12, 900);
  return true;
}
function exitPhoto() { document.body.classList.remove('photo'); PHOTO.active = false; if (G.ui === 'photo') G.ui = null; $('photoUI').classList.add('hidden'); if (!IS_TOUCH) $('reticle').style.display = ''; bokehPass.enabled = false; gradePass.uniforms.uMode.value = 0; }
function updatePhoto(dt) {
  if (!PHOTO.active) return;
  const P = k => INPUT.pressed(k);
  if (INPUT.wheel) PHOTO.fov = clamp(PHOTO.fov * Math.exp(INPUT.wheel * 0.0012), 7, 72);
  if (INPUT.held('Equal') || INPUT.held('NumpadAdd')) PHOTO.fov = clamp(PHOTO.fov * Math.exp(-dt * 1.4), 7, 72);
  if (INPUT.held('Minus') || INPUT.held('NumpadSubtract')) PHOTO.fov = clamp(PHOTO.fov * Math.exp(dt * 1.4), 7, 72);
  if (P('KeyF')) { PHOTO.filter = (PHOTO.filter + 1) % PHOTO.filters.length; gradePass.uniforms.uMode.value = PHOTO.filter; AUDIO.click(0.08, 1200); }
  if (P('KeyT')) { PHOTO.ap = (PHOTO.ap + 1) % PHOTO.aps.length; AUDIO.click(0.08, 1000); }
  if (P('KeyG')) { PHOTO.grid = !PHOTO.grid; $('photoGrid').style.display = PHOTO.grid ? '' : 'none'; }
  if (P('Digit1') || P('Escape')) { setGear(0); return; }
  // autofocus: nearest subject near the center ray, else static geometry
  const cfx = -Math.sin(camera.rotation.y) * Math.cos(camera.rotation.x), cfy = Math.sin(camera.rotation.x), cfz = -Math.cos(camera.rotation.y) * Math.cos(camera.rotation.x);
  const o = camera.position; let best = rayStatic(o.x, o.y, o.z, cfx, cfy, cfz, 300, 7), subj = false;
  const test = (p, h) => { const dx = p.x - o.x, dy = p.y + h - o.y, dz = p.z - o.z, t = dx * cfx + dy * cfy + dz * cfz; if (t < 0.5 || t > best) return; const px = dx - cfx * t, py = dy - cfy * t, pz = dz - cfz * t; if (px * px + py * py + pz * pz < (1.2 + t * 0.02) ** 2) { best = t; subj = true; } };
  for (const n of NPCS) if (n.h.mesh.visible) test(n.pos, 1.3); for (const v of VEHICLES) if (v.active && v.root.visible) test(v.pos, 0.8);
  PHOTO.focus = damp(PHOTO.focus, Math.min(best, 400), 8, dt); PHOTO.subject = subj;
  const u = bokehPass.uniforms; u.focus.value = PHOTO.focus; u.aperture.value = [0.0009, 0.0005, 0.00022, 0.00008][PHOTO.ap] * (50 / PHOTO.fov) * 0.6; u.maxblur.value = 0.014;
  $('afBox').classList.toggle('ok', subj);
  const night = LIGHTS.nightF > 0.5, mm = Math.round(12 / Math.tan(PHOTO.fov * Math.PI / 360));
  $('piL').textContent = `${night ? '1/60' : LIGHTS.sunsetF > 0.3 ? '1/250' : '1/1000'} · f/${PHOTO.aps[PHOTO.ap]} · ISO ${night ? 3200 : LIGHTS.sunsetF > 0.3 ? 400 : 100}`;
  $('piC').textContent = `${mm}mm · focus ${PHOTO.focus < 100 ? PHOTO.focus.toFixed(1) + 'm' : '∞'}`;
  $('piR').textContent = `${PHOTO.filters[PHOTO.filter]} · ${G.photos.length} shots`;
  if (INPUT.mouse0Pressed || P('Enter') || P('NumpadEnter')) { PHOTO.capture = true; }
}
function capturePhoto() {
  PHOTO.capture = false;
  try {
    const src = renderer.domElement, w = 640, h = Math.round(640 * src.height / src.width), c = cnv(w, h);
    c.getContext('2d').drawImage(src, 0, 0, w, h);
    const url = c.toDataURL('image/jpeg', 0.88); const [d1] = districtAt(player.pos.x, player.pos.z);
    G.photos.unshift({ url, place: d1, time: fmtTime(G.time), filter: PHOTO.filters[PHOTO.filter] }); if (G.photos.length > 40) G.photos.pop();
    updateGalleryWall();
  } catch (e) { /* capture unavailable */ }
  AUDIO.shutter(); const f = $('flash'); f.style.transition = 'none'; f.style.opacity = 0.85; requestAnimationFrame(() => { f.style.transition = 'opacity .35s'; f.style.opacity = 0; });
  photoMissionCheck(); G.fame += 0.2; lifePhoto();
}
function updateGalleryWall() {
  if (!WORLD.galleryFrames) return;
  WORLD.galleryFrames.forEach((m, i) => { const p = G.photos[i]; if (!p) return; const img = new Image(); img.onload = () => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; if (m.material.map) m.material.map.dispose(); m.material.map = t; m.material.color.set(0xffffff); m.material.emissiveMap = t; m.material.emissiveIntensity = 0.35; m.material.needsUpdate = true; }; img.src = p.url; });
}

/* =====================================================================================
   21. GEAR, RADIO, VEHICLE CONTROLS
   ===================================================================================== */
const GEAR_NAMES = [['✋', 'Hands'], ['📷', 'Nikon DSLR'], ['📱', 'Smartphone'], ['🎤', 'Microphone']];
function setGear(i, silent) {
  if (i === 1 && player.mode !== 'foot') { if (!silent) notify('Visuals by Ja-Rell', 'Get on foot to use the Nikon.'); return; }
  if (player.gear === 1 && i !== 1) exitPhoto();
  if (i === 2) { player.gear = 0; openPhone(); refreshHeldProps(); showGearBar(2); return; }
  player.gear = i;
  if (i === 1 && !enterPhoto()) player.gear = 0;
  if (!silent) { showGearBar(i); AUDIO.click(0.08, 1400); if (i === 3) speak(mpick(['Mic check, one two.', 'TILEO on the mic!'])); }
  refreshHeldProps();
}
let _gearTO = 0, _radioTO = 0;
function showGearBar(sel) { const el = $('gearBar'); el.innerHTML = GEAR_NAMES.map((g, i) => `<div class="gearItem ${i === sel ? 'sel' : ''}"><span class="ic">${g[0]}</span>${i + 1} · ${g[1]}</div>`).join(''); el.classList.add('show'); clearTimeout(_gearTO); _gearTO = setTimeout(() => el.classList.remove('show'), 1600); }
function showRadioName(v) { const el = $('radioDial'); el.innerHTML = RADIO_LIST.map(id => `<div class="radioItem ${(id === (v.radioOn ? v.radio : null)) ? 'sel' : ''}"><span class="ic">${id ? STATIONS[id].icon : '⏻'}</span>${id ? STATIONS[id].name : 'Radio Off'}</div>`).join(''); el.classList.add('show'); clearTimeout(_radioTO); _radioTO = setTimeout(() => el.classList.remove('show'), 2000); }
function cycleRadio(v) { const cur = v.radioOn ? v.radio : null; const i = RADIO_LIST.indexOf(cur); const nx = RADIO_LIST[(i + 1) % RADIO_LIST.length]; if (nx) { v.radio = nx; v.radioOn = true; } else v.radioOn = false; showRadioName(v); AUDIO.click(0.08, 900); }
function setRadio(id) { const v = player.car || G.lastCar || G.sonata; if (id) { v.radio = id; v.radioOn = true; } else v.radioOn = false; showRadioName(v); if (!player.car) notify('Radio', `${v.name} radio → ${id ? STATIONS[id].name : 'off'}`); }
function radioOnFoot() { const v = G.lastCar; if (v && v.pos.distanceTo(player.pos) < 22) { cycleRadio(v); } else notifyQuick('Get in (or near) a vehicle to change stations — or use Phone › Radio'); }
function onEnterVehicleHint(v) {
  if (!G.hintCar) { G.hintCar = true; notify('Driving', IS_TOUCH ? 'Stick: drive · JUMP: handbrake · 📻 radio · HORN · 💡 lights' : 'W/S throttle · A/D steer · Space handbrake · H horn · L lights · R radio · Z/X signals · N sunroof · V cockpit view'); }
  if (v.type === 'sonata' && !G.hintSonata) { G.hintSonata = true; speak('My baby. 2018 Sonata Sport — sunroof open, windows down.'); }
}
function summonCar(v) {
  const P = player.pos; let best = null, bd = 1e9;
  for (const n of NODES) { const d = Math.hypot(n.x - P.x, n.z - P.z); if (d > 18 && d < bd) { bd = d; best = n; } }
  if (!best) return; const nb = NODES[best.adj[0]], yaw = Math.atan2(nb.x - best.x, nb.z - best.z), dx = Math.sin(yaw), dz = Math.cos(yaw);
  v.pos.set(best.x + dx * 12 - dz * 5.4, 0, best.z + dz * 12 + dx * 5.4); v.pos.y = groundY(v.pos.x, v.pos.z); v.yaw = yaw; v.vel.set(0, 0); v.speed = 0; v.mode = 'parked'; v.active = true; v.inWater = false;
  v.root.position.copy(v.pos); v.root.rotation.y = yaw;
  setWaypoint(v.pos.x, v.pos.z, v.name); notify('Garage', `Your ${v.name} is parked at the curb nearby.`); AUDIO.honk(v.pos, 0.6);
}

/* ---------- shopping: vending machines, food trucks, bars, ATMs ---------- */
const SHOP = { soda: ['Ice-cold soda', 2, 0, 100], drink: ['Craft cocktail', 9, 10, 40], beer: ['Draft beer', 6, 5, 30], shot: ['Shot', 7, 0, 20], cuban: ['Cuban sandwich', 9, 100, 40], taco: ['Fish tacos', 8, 60, 40], gelato: ['Mango gelato', 6, 20, 100], slice: ['NY slice', 4, 60, 30], kava: ['Kava / botanical tea', 6, 10, 60], cafecito: ['Cafecito + pastelito', 4, 30, 90], margarita: ['Frozen margarita', 9, 10, 40], wings: ['Wings + a drink', 11, 80, 40], mojito: ['Mojito', 8, 10, 50], rumpunch: ['Rum punch', 8, 10, 40], water: ['Bottle of water', 2, 5, 60], cigar: ['Hand-rolled cigar', 12, 0, 20], bread: ['Cuban bread', 3, 40, 20], homemeal: ['Home-cooked dinner', 0, 60, 60] };
function buyItem(id) {
  const [name, base, hp, st] = SHOP[id], price = itemPrice(id), fx = ITEM_FX[id] || {};
  if (fx.booze && LIFE.buzz >= 85) { notify('Bartender', 'I’m cutting you off, TILEO. Water’s on the house — and take a Waymo home.', '#ffb347'); lifeConsume('water'); lifeVoice('I’m cutting you off. Water’s on the house.', 'bartender'); return; }
  if (price > 0 && G.money < price) { notify('Declined', `You need ${fmtMoney(price)} for that.`, '#ff5a5a'); return; }
  G.money -= price; player.health = Math.min(100, player.health + hp); player.stamina = Math.min(100, player.stamina + st);
  if (price) AUDIO.cash(); notify(price ? 'Purchased' : 'Home Kitchen', `${name} · ${price ? '−' + fmtMoney(price) : 'free'}${price < base ? ' (event special ½ off!)' : ''}${fx.booze ? ' · 🍸 Buzz up' : fx.food ? ' · 🍔 Hunger down' : ''}`, '#45e07a');
  if (id === 'cuban') speak('Best Cuban sandwich in the 813. No debate.');
  lifeConsume(id);
}
function useATM() {
  AUDIO.click(0.1, 1600);
  if (G.atmDay !== G.day) { G.atmDay = G.day; const roy = 120 + Math.floor(G.fame * 3); G.money += roy; notify('Bay City Credit Union', `Streaming royalties deposited: +${fmtMoney(roy)} · Balance ${fmtMoney(G.money)}`, '#3dff7a'); AUDIO.cash(); }
  else notify('Bay City Credit Union', `Balance: ${fmtMoney(G.money)} · Fame ${Math.floor(G.fame)} · Royalties paid today ✓`, '#3dff7a');
}

/* =====================================================================================
   22. UI — notifications, banners, bubbles, phone, wardrobe, gallery, pause, HUD, minimap
   ===================================================================================== */
function notify(title, text, color = '#ff3e9a') {
  const box = $('notifs'), el = document.createElement('div'); el.className = 'notif'; el.style.borderLeftColor = color; el.innerHTML = `<b>${title}</b>${text}`;
  box.appendChild(el); while (box.children.length > 4) box.firstChild.remove(); AUDIO.notif();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, 5200);
}
function notifyQuick(text) { const s = $('subtitle'); s.innerHTML = text; clearTimeout(s._t); s._t = setTimeout(() => s.innerHTML = '', 1800); }
function speak(text, who = 'Jay') { const s = $('subtitle'); s.innerHTML = `<b>${who}:</b> ${text}`; clearTimeout(s._t); s._t = setTimeout(() => s.innerHTML = '', 3400); }
let _bigTO = 0;
function bigMessage(t1, t2, color = '#ffd166') { const b = $('bigMsg'); b.querySelector('.t1').textContent = t1; b.querySelector('.t1').style.color = color; b.querySelector('.t2').textContent = t2 || ''; b.classList.add('show'); clearTimeout(_bigTO); _bigTO = setTimeout(() => b.classList.remove('show'), 3800); }
function fadeOut(cb, delay = 0) { setTimeout(() => { $('fade').style.opacity = 1; setTimeout(cb, 450); }, delay); }
function fadeIn() { setTimeout(() => { $('fade').style.opacity = 0; }, 150); }
const BUBBLES = [];
function showBubble(obj, text, dur = 3, h = 2) { if (BUBBLES.length > 4) { BUBBLES[0].el.remove(); BUBBLES.shift(); } const el = document.createElement('div'); el.className = 'bubble'; el.textContent = text; $('bubbles').appendChild(el); BUBBLES.push({ obj, el, t: dur, h }); }
function updateBubbles(dt) {
  for (let i = BUBBLES.length - 1; i >= 0; i--) {
    const b = BUBBLES[i]; b.t -= dt; if (b.t <= 0) { b.el.remove(); BUBBLES.splice(i, 1); continue; }
    b.obj.getWorldPosition(_v2); _v2.y += b.h; const d = _v2.distanceTo(camera.position); _v2.project(camera);
    if (_v2.z > 1 || d > 40) { b.el.style.display = 'none'; continue; } b.el.style.display = ''; b.el.style.left = ((_v2.x + 1) / 2 * innerWidth) + 'px'; b.el.style.top = ((1 - _v2.y) / 2 * innerHeight) + 'px'; b.el.style.opacity = Math.min(1, b.t * 2);
  }
}
/* ---------- smartphone ---------- */
const PHONE = { screen: 'home', stack: [] };
const CONTACTS = [
  { name: 'Dre (Manager)', av: '🎧', col: '#ffd166', lines: ['TILEO! Showbar wants you headlining tonight.', 'Your crates are at The Hollander in St. Pete — grab ’em and get to Ybor before midnight.', 'Don’t be late, superstar.'], mission: 'vip' },
  { name: 'Mia (Client)', av: '📸', col: '#ff9f43', lines: ['Hey Jay! Supercar brand shoot today at the Causeway overlook.', 'Golden hour only — we need that sunset glow.', 'Bring the Nikon!'], mission: 'golden' },
  { name: 'Unknown Number', av: '❓', col: '#ff4d6d', lines: ['Word is a rival crew just snitched on you to Tampa PD.', 'Meet me at the Bayfront marina if you think you can lose ’em…'], mission: 'pursuit' },
  { name: 'Mom', av: '💖', col: '#ff7ab8', lines: ['Hey baby! Just checking on you. You eating?', 'I saw your billboard on the Howard Frankland — so proud of you!', 'Call me after your set. Love you!'] },
  { name: 'Hood Stardom Crew', av: '⭐', col: '#c4161c', lines: ['Yo TILEO! New merch drop is moving crazy.', 'The whole 813 is talking about your last set!'] },
  { name: 'Tampa Tow', av: '🚚', col: '#4fd8e8', lines: ['Tampa Tow & Valet, how can we help?', 'Bringing your Blue Sonata around now.'], action: () => summonCar(G.sonata) },
];
function openPhone() { if (G.ui && G.ui !== 'photo') return; if (PHOTO.active) setGear(0, true); G.ui = 'phone'; unlockPointer(); $('phone').classList.add('open'); PHONE.stack = []; phoneShow('home'); refreshHeldProps(); AUDIO.tap(); }
function closePhone() { $('phone').classList.remove('open'); if (G.ui === 'phone') G.ui = null; refreshHeldProps(); lockPointer(); }
function phoneBack() { if (PHONE.stack.length) phoneShow(PHONE.stack.pop(), true); else closePhone(); }
function phoneShow(screen, back) {
  if (!back && PHONE.screen !== screen) PHONE.stack.push(PHONE.screen); PHONE.screen = screen;
  const b = $('phoneBody'), title = t => `<div class="pTitle"><span class="pBack" data-a="back">‹ Back</span>${t}</div>`;
  if (screen === 'home') {
    PHONE.stack = [];
    const apps = [['contacts', '📇', 'Contacts', '#2a9d8f'], ['hustles', '💼', 'Side Hustles', '#e76f51'], ['map', '🗺️', 'GPS Map', '#3a86ff'], ['radio', '📻', 'Radio', '#8338ec'], ['garage', '🚗', 'Garage', '#1d4fb0'], ['teleport', '🌀', 'Teleport Map', '#00b4d8'], ['camera', '📷', 'Nikon Cam', '#111'], ['gallery', '🖼️', 'Gallery', '#ff006e'], ['clock', '⏰', 'Clock', '#ffb703'], ['settings', '⚙️', 'Settings', '#555'], ['weather', '⛅', 'Weather', '#4a90d9'], ['tonight', '📅', 'Tonight', '#ff3e9a'], ['waymo', '🚙', 'Waymo', '#4da3ff'], ['park', '🅿️', 'Park Tampa', '#1f9a4a'], ['socials', '📲', '@undrayped', '#c13584']];
    b.innerHTML = `<div style="text-align:center;margin-top:16px"><div style="font-size:52px;font-weight:200">${fmtTime(G.time).replace(/ (AM|PM)/, '')}</div><div style="opacity:.8">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][(G.day + 4) % 7]} · Bay City · ${G.money ? fmtMoney(G.money) : ''}</div></div>
      <div class="appGrid">${apps.map(a => `<div class="app" data-s="${a[0]}"><div class="ico" style="background:${a[3]}">${a[1]}</div>${a[2]}</div>`).join('')}</div>`;
  } else if (screen === 'contacts') {
    b.innerHTML = title('Contacts') + CONTACTS.map((c, i) => `<div class="pRow" data-call="${i}"><div class="av" style="background:${c.col}">${c.av}</div><div>${c.name}<small>${c.mission ? (MISSIONS[c.mission].done ? 'Hustle complete ✓' : 'Has a hustle for you') : 'Tap to call'}</small></div></div>`).join('');
  } else if (screen === 'hustles') {
    b.innerHTML = title('Side Hustles') + Object.values(MISSIONS).map(M => `<div class="pRow ${M.done ? 'done' : ''}" style="flex-direction:column;align-items:flex-start"><div style="font-weight:800">${M.icon} ${M.title} ${M.done ? '✓' : ''}</div><small>${M.blurb}</small><small>Reward ${fmtMoney(M.reward)} · from ${M.giver}</small><div><button class="pBtn" data-start="${M.id}">${MISSION.active && MISSION.active.id === M.id ? 'In progress' : 'Accept'}</button><button class="pBtn" data-gps="${M.id}">Set GPS</button></div></div>`).join('') + (MISSION.active ? `<button class="pBtn" data-a="abandon">Abandon current hustle</button>` : '');
  } else if (screen === 'map') {
    b.innerHTML = title('Tampa Bay GPS') + `<canvas id="phoneMap" width="280" height="520"></canvas><div style="font-size:12px;opacity:.8;margin-top:6px">Tap to set a waypoint · ↑ is East · <span class="pBack" data-a="clearwp">Clear GPS</span></div>`;
    drawPhoneMap();
  } else if (screen === 'radio') {
    const v = player.car || G.lastCar || G.sonata;
    const np = AUDIO.nowPlaying(0), st = AUDIO.decks.length ? AUDIO.decks[0].track : null;
    b.innerHTML = title('Radio') + (np ? `<div class="pRow" data-skip="1"><div class="av" style="background:#ff3e9a">♪</div><div>${np.title}<small>${np.artist} · ${st && STATIONS[st] ? STATIONS[st].name : ''} · tap to skip ⏭</small></div></div>` : '')
      + `<div class="pRow" data-ear="1"><div class="av" style="background:#222">🎧</div><div>Earbuds ${AUDIO.earbuds ? 'ON' : 'OFF'}<small>${AUDIO.earbuds ? 'TILEO FM follows you on foot · tap to turn off' : 'Hear TILEO FM while walking around'}</small></div></div>`
      + `<div style="font-size:12px;opacity:.8;margin:8px 0">Tuning: ${v.name}</div>` + RADIO_LIST.map(id => `<div class="pRow" data-radio="${id || 'off'}"><div class="av" style="background:#8338ec">${id ? STATIONS[id].icon : '⏻'}</div><div>${id ? STATIONS[id].name : 'Radio Off'}<small>${id ? STATIONS[id].sub : ''}${(v.radioOn ? v.radio : null) === id ? ' · NOW PLAYING' : ''}</small></div></div>`).join('')
      + `<div style="margin:12px 0 4px;font-weight:800">DJ TILEO — Catalogue</div>` + SONGS.map(x => `<div class="pRow" data-song="${x.id}"><div class="av" style="background:${np && np.id === x.id ? '#ff3e9a' : '#333'}">${np && np.id === x.id ? '▶' : '♫'}</div><div>${x.title}<small>${x.artist} · ${Math.round(x.bpm)} BPM · ${Math.floor(x.dur / 60)}:${String(Math.round(x.dur % 60)).padStart(2, '0')} · tap to play</small></div></div>`).join('');
  } else if (screen === 'garage') {
    b.innerHTML = title('Garage') + [G.sonata, G.convertible].map((v, i) => `<div class="pRow" data-summon="${i}"><div class="av" style="background:${v.color}">🚗</div><div>${v.name}<small>${v.spec.model} · Tap to have it brought to you</small></div></div>`).join('');
  } else if (screen === 'weather') {
    b.innerHTML = title('Weather · Tampa Bay') + `<div style="text-align:center;margin:6px 0 12px"><div style="font-size:44px">${WX_NAMES[WEATHER.kind].split(' ')[0]}</div><div style="font-weight:800">${WX_NAMES[WEATHER.kind].split(' ').slice(1).join(' ')}</div><small>Streets ${WEATHER.wet > 0.5 ? 'soaked' : WEATHER.wet > 0.15 ? 'damp' : 'dry'} · ${WEATHER.mode === 'auto' ? 'live forecast' : 'manual'}</small></div>` + ['auto', 'clear', 'cloudy', 'overcast', 'rain', 'storm'].map(k => `<div class="pRow" data-wx="${k}"><div class="av" style="background:#4a90d9">${k === 'auto' ? '📡' : WX_NAMES[k].split(' ')[0]}</div><div>${k === 'auto' ? 'Live forecast' : WX_NAMES[k].split(' ').slice(1).join(' ')}<small>${WEATHER.mode === k ? 'SELECTED' : 'Tap to set'}</small></div></div>`).join('');
  } else if (lifePhone(screen, b, title)) { /* life-sim apps */
  } else if (screen === 'camera') { closePhone(); setGear(1); return; }
  else if (screen === 'gallery') { closePhone(); openGallery(); return; }
  else if (screen === 'clock') {
    b.innerHTML = title('Clock') + `<div style="font-size:40px;font-weight:300;text-align:center;margin:8px 0">${fmtTime(G.time)}</div>` + [['Sunrise', 6.3], ['Noon', 12], ['Golden Hour', 17.6], ['Sunset', 18.6], ['Night', 21], ['Midnight', 23.6]].map(([n, h]) => `<div class="pRow" data-time="${h}"><div class="av" style="background:#ffb703">⏩</div><div>Skip to ${n}<small>${fmtTime(h)}</small></div></div>`).join('') + `<div class="pRow" data-speed="1"><div class="av" style="background:#555">⏱</div><div>Time speed: ${CFG.timeScale === 60 ? 'Normal (1 hr / min)' : 'Fast (4 hr / min)'}<small>Tap to toggle</small></div></div>`;
  } else if (screen === 'settings') {
    b.innerHTML = title('Settings') + `<div class="pRow" data-a="pause"><div class="av" style="background:#555">⚙️</div><div>Game Settings & Controls<small>Sensitivity, volume, graphics</small></div></div><div class="pRow" data-a="cam"><div class="av" style="background:#3a86ff">👁</div><div>Camera: ${CAM.mode === 'third' ? '3rd person' : '1st person'}<small>Tap to toggle (V)</small></div></div><div class="pRow" data-a="flash"><div class="av" style="background:#ffd166">🔦</div><div>Flashlight: ${player.flashlight ? 'ON' : 'OFF'}<small>Tap to toggle (F)</small></div></div>`;
  }
}
function drawPhoneMap() {
  const c = $('phoneMap'); if (!c) return; const x = c.getContext('2d'), WB = WORLD_BOUNDS, s = Math.min(c.width / (WB.z1 - WB.z0), c.height / (WB.x1 - WB.x0)), Wm = MAPC.width;
  x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#0d3346'; x.fillRect(0, 0, c.width, c.height);
  // rotate the world map so East points up (fits the tall phone screen)
  x.setTransform(0, -s, s, 0, 0, s * Wm); x.drawImage(MAPC, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
  const tx = (wx, wz) => [(wz - WB.z0) * s, (WB.x1 - wx) * s];
  const dot = (wx, wz, col, r = 5) => { const [u, v] = tx(wx, wz); x.fillStyle = col; x.beginPath(); x.arc(u, v, r, 0, TAU); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 1.5; x.stroke(); };
  for (const [lab, wx, wz] of [['Downtown', 330, -60], ['Ybor City', 600, -230], ['Westshore', 90, -150], ['St. Pete Beach', -690, 210], ['Clearwater', -690, -260], ['Hollander', -790, 95], ['Old Tampa Bay', -260, 160], ['Gulf', -1000, 200]]) { const [u, v] = tx(wx, wz); x.fillStyle = 'rgba(255,255,255,0.8)'; x.font = 'bold 10px Arial'; x.textAlign = 'center'; x.fillText(lab, u, v); }
  if (G.route) { x.strokeStyle = '#ff3e9a'; x.lineWidth = 3; x.beginPath(); G.route.forEach((p, i) => { const [u, v] = tx(p[0], p[1]); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.stroke(); }
  for (const M of Object.values(MISSIONS)) if (!M.done) dot(M.marker.x, M.marker.z, M.color, 5);
  if (G.waypoint) dot(G.waypoint.x, G.waypoint.z, '#ff3e9a', 6);
  dot(G.sonata.pos.x, G.sonata.pos.z, '#4da3ff', 4); dot(G.focus.x, G.focus.z, '#ffffff', 5);
  x.fillStyle = '#fff'; x.font = 'bold 12px Arial'; x.textAlign = 'left'; x.fillText('E ↑', 6, 16);
  c.onclick = e => { const r = c.getBoundingClientRect(), u = (e.clientX - r.left) * c.width / r.width, v = (e.clientY - r.top) * c.height / r.height; const wz = u / s + WB.z0, wx = WB.x1 - v / s; setWaypoint(wx, wz, 'Map waypoint'); updateRoute(10); G.routeT = 0; AUDIO.tap(); drawPhoneMap(); };
}
function initPhoneHandlers() {
  $('phoneBody').addEventListener('click', e => {
    const t = e.target.closest('[data-s],[data-a],[data-call],[data-start],[data-gps],[data-radio],[data-summon],[data-time],[data-speed],[data-life],[data-wx],[data-skip],[data-ear],[data-song]'); if (!t) return; AUDIO.tap();
    const d = t.dataset; if (d.life) { lifePhoneClick(d); return; } if (d.wx) { setWeather(d.wx); phoneShow('weather', true); return; }
    if (d.s === 'teleport') { closePhone(); openBigMap(); }
    else if (d.s) phoneShow(d.s);
    else if (d.a === 'back') phoneBack();
    else if (d.a === 'clearwp') { clearWaypoint(); drawPhoneMap(); }
    else if (d.a === 'abandon') { missionFail('Hustle abandoned.'); clearWanted(null); phoneShow('hustles', true); }
    else if (d.a === 'pause') { closePhone(); openPause(); }
    else if (d.a === 'cam') { toggleCamMode(); phoneShow('settings', true); }
    else if (d.a === 'flash') { toggleFlashlight(); phoneShow('settings', true); }
    else if (d.call !== undefined) callContact(CONTACTS[+d.call]);
    else if (d.start) { closePhone(); startMission(d.start); }
    else if (d.gps) { const M = MISSIONS[d.gps]; setWaypoint(M.marker.x, M.marker.z, M.title); notify('GPS', `Route set to ${M.title}.`); }
    else if (d.radio) { setRadio(d.radio === 'off' ? null : d.radio); phoneShow('radio', true); }
    else if (d.skip) { AUDIO.songSkip(); setTimeout(() => phoneShow('radio', true), 400); }
    else if (d.ear) { AUDIO.earbuds = AUDIO.earbuds ? null : 'tileo'; notifyQuick(AUDIO.earbuds ? '🎧 Earbuds in — TILEO FM' : '🎧 Earbuds out'); phoneShow('radio', true); }
    else if (d.song) { const v = player.car || G.lastCar; if (player.mode !== 'car' && !(v && v.pos.distanceTo(player.pos) < 22)) AUDIO.earbuds = 'tileo'; else { v.radio = 'tileo'; v.radioOn = true; } AUDIO.songCue(d.song, 'tileo'); notifyQuick('🎛 Cued on TILEO FM: ' + SONGBOOK.byId[d.song].title); setTimeout(() => phoneShow('radio', true), 500); }
    else if (d.summon !== undefined) { summonCar(+d.summon ? G.convertible : G.sonata); closePhone(); }
    else if (d.time) { G.time = +d.time; updateEnvMap(true); notify('Clock', `Skipped to ${fmtTime(G.time)}.`); phoneShow('clock', true); }
    else if (d.speed) { CFG.timeScale = CFG.timeScale === 60 ? 240 : 60; phoneShow('clock', true); }
  });
  $('homeBar').addEventListener('click', () => { AUDIO.tap(); phoneShow('home'); });
}
function callContact(c) {
  closePhone(); AUDIO.ring(); let i = 0; G.call = c;
  const next = () => { if (i >= c.lines.length) { G.call = null; if (c.mission && !MISSION.active) startMission(c.mission); if (c.action) c.action(); if (c.name === 'Mom') G.fame += 1; return; } speak(c.lines[i++], c.name.split(' ')[0]); setTimeout(next, 3300); };
  setTimeout(next, 1400);
}
/* ---------- wardrobe & gallery ---------- */
function openWardrobe() {
  G.ui = 'wardrobe'; unlockPointer(); $('wardrobe').classList.remove('hidden');
  $('outfitCards').innerHTML = OUTFITS.map((o, i) => `<div class="card ${i === player.outfit ? 'sel' : ''}" data-o="${i}"><h3>${i + 1}. ${o.name}</h3><div class="sw">${o.sw.map(c => `<i style="background:${c}"></i>`).join('')}</div><p>${o.desc}</p></div>`).join('');
}
function closeWardrobe() { $('wardrobe').classList.add('hidden'); if (G.ui === 'wardrobe') G.ui = null; lockPointer(); }
function setOutfit(i) { player.outfit = i; const o = OUTFITS[i]; player.opts.cap = !!o.hat; player.opts.shades = o.shades; player.opts.chain = o.chain; buildPlayerRig(); placePlayerMesh(); notify('Wardrobe', `Switched to ${o.name}.`, '#ffd166'); openWardrobe(); AUDIO.whoosh(1); }
function openGallery() {
  G.ui = 'gallery'; unlockPointer(); $('gallery').classList.remove('hidden'); const big = $('galleryBig'); big.classList.add('hidden'); G.gallerySel = null;
  $('gallerySub').textContent = G.photos.length ? `${G.photos.length} saved shots — click one to view` : 'No photos yet — equip the Nikon (2) and start shooting!';
  $('galleryGrid').innerHTML = G.photos.map((p, i) => `<img src="${p.url}" data-i="${i}" title="${p.place} · ${p.time} · ${p.filter}">`).join('');
}
function closeGallery() { $('gallery').classList.add('hidden'); if (G.ui === 'gallery') G.ui = null; lockPointer(); }
/* ---------- pause ---------- */
function openPause() {
  if (G.ui === 'phone') closePhone(); if (G.ui === 'dj') stopDJ(); if (PHOTO.active) setGear(0, true);
  G.ui = 'pause'; G.paused = true; unlockPointer(); $('pause').classList.remove('hidden');
  const rows = [['WASD / Stick', 'Move · drive (throttle/steer)'], ['Mouse / Right side drag', 'Look around (click to lock mouse)'], ['Shift', 'Sprint'], ['Space', 'Jump / vault · Handbrake drift'], ['M', 'Full map — click anywhere to TELEPORT (right-click: GPS)'], ['E', 'Interact: drive, sit, buy, DJ, talk, exit'], ['V', 'Toggle 1st / 3rd person'], ['Tab / P', 'Smartphone (contacts, GPS, radio, garage)'], ['1–4 / Q', 'Gear: Hands · Nikon DSLR · Phone · Microphone'], ['F', 'Phone flashlight (photo mode: filter)'], ['R', 'Radio station (in vehicle)'], ['H / L', 'Horn · Headlights (auto → low → high → off)'], ['Z / X / C', 'Left / right / hazard signals'], ['N / G', 'Sonata sunroof · Police siren'], ['DJ booth', 'A/D crossfader · W/S filter · Space drop · H airhorn · R scratch · F strobe · M mic'], ['Nikon', 'Click shutter · Wheel zoom · F filter · T aperture · G grid']];
  $('ctrlTable').innerHTML = rows.map(r => `<span>${r[0]}</span><span>${r[1]}</span>`).join('');
  $('setSens').value = Math.round(CFG.mouseSens * 10000); $('setInv').checked = CFG.invertY; $('setVol').value = Math.round(CFG.volume * 100); $('setMus').value = Math.round(CFG.music * 100); $('setQ').value = CFG.quality; $('setFps').checked = CFG.showFps; $('setFL').checked = CFG.florida !== false; $('setPP').checked = CFG.people !== false; $('setW').value = WEATHER.mode; $('setMB').checked = !CFG.noMB;
}
function closePause() { $('pause').classList.add('hidden'); G.paused = false; G.ui = null; lockPointer(); }
function initUI() {
  initPhoneHandlers(); initBigMap();
  $('outfitCards').addEventListener('click', e => { const c = e.target.closest('[data-o]'); if (c) setOutfit(+c.dataset.o); });
  $('tglCap').onclick = () => { player.opts.cap = !player.opts.cap; buildPlayerRig(); placePlayerMesh(); };
  $('tglShades').onclick = () => { player.opts.shades = !player.opts.shades; buildPlayerRig(); placePlayerMesh(); };
  $('tglChain').onclick = () => { player.opts.chain = !player.opts.chain; buildPlayerRig(); placePlayerMesh(); };
  $('wardClose').onclick = closeWardrobe; $('galClose').onclick = closeGallery;
  $('galleryGrid').addEventListener('click', e => { const im = e.target.closest('img'); if (!im) return; const p = G.photos[+im.dataset.i]; G.gallerySel = p; const big = $('galleryBig'); big.src = p.url; big.classList.remove('hidden'); });
  $('galDl').onclick = () => { const p = G.gallerySel || G.photos[0]; if (!p) return; const a = document.createElement('a'); a.href = p.url; a.download = `visuals-by-ja-rell-${Date.now()}.jpg`; document.body.appendChild(a); a.click(); a.remove(); };
  $('resumeBtn').onclick = closePause;
  $('setSens').oninput = e => { CFG.mouseSens = e.target.value / 10000; saveSettings(); };
  $('setInv').onchange = e => { CFG.invertY = e.target.checked; saveSettings(); };
  $('setVol').oninput = e => { CFG.volume = e.target.value / 100; if (AUDIO.master) AUDIO.master.gain.value = CFG.volume; saveSettings(); };
  $('setMus').oninput = e => { CFG.music = e.target.value / 100; saveSettings(); };
  $('setQ').onchange = e => { CFG.quality = e.target.value; saveSettings(); applyQuality(); };
  $('setW').onchange = e => setWeather(e.target.value);
  $('setMB').onchange = e => { CFG.noMB = !e.target.checked; saveSettings(); };
  $('setFps').onchange = e => { CFG.showFps = e.target.checked; saveSettings(); };
  $('setFL').onchange = e => { CFG.florida = e.target.checked; saveSettings(); };
  $('setPP').onchange = e => { CFG.people = e.target.checked; saveSettings(); peopleApplyAll(); };
  document.querySelectorAll('.djBtn').forEach(b => b.addEventListener('click', () => { const a = b.dataset.act; if (a === 'exit') stopDJ(); else djAction(a); }));
  $('xfader').oninput = e => { DJ.xf = e.target.value / 100; }; $('filterKnob').oninput = e => { DJ.filt = e.target.value / 100; };
  if (IS_TOUCH) $('startCtrls').innerHTML = '<div><b>Left stick</b> move / drive</div><div><b>Drag right side</b> look</div><div><b>E</b> interact · enter/exit</div><div><b>JUMP</b> jump · handbrake</div><div><b>RUN</b> sprint</div><div><b>📱</b> phone · <b>👁</b> camera · <b>GEAR</b> Nikon/mic</div>';
}
/* ---------- minimap ---------- */
let MAPC = null;
function buildMapCanvas() {
  const WB = WORLD_BOUNDS, W = Math.ceil(WB.x1 - WB.x0), H = Math.ceil(WB.z1 - WB.z0); MAPC = cnv(W, H); const x = MAPC.getContext('2d');
  const R = (x0, x1, z0, z1, col) => { x.fillStyle = col; x.fillRect(x0 - WB.x0, z0 - WB.z0, x1 - x0, z1 - z0); };
  x.fillStyle = '#0e3a4e'; x.fillRect(0, 0, W, H);
  R(BEACH.x0 + 28, BEACH.x1, BEACH.z0, BEACH.z1, '#cdb57f');
  for (const L of LANDS) R(L.x0, L.x1, L.z0, L.z1, '#3a414c');
  for (const g of GRASS) R(g.x0, g.x1, g.z0, g.z1, '#2f6040');
  R(170, 189, -420, 386, '#6e5b47'); R(170, 240, 386, 400, '#6e5b47');
  R(PIER.x0, PIER.x1, PIER.z - PIER.hw, PIER.z + PIER.hw, '#7a6650'); for (const d of DOCKS) R(d.x0, d.x1, d.z0, d.z1, '#7a6650');
  for (const b of BUILDINGS) { R(b.x0, b.x1, b.z0, b.z1, b.kind === 'club' ? '#5a2a52' : b.kind === 'hq' ? '#6b5a1a' : '#4d5664'); }
  x.fillStyle = '#a9b0ba';
  for (const r of ROADS) { if (r.ew) { for (const [a, b] of landSpanX(r.z)) { const s = Math.max(a, r.a - 7), e = Math.min(b, r.b + 7); if (e > s) x.fillRect(s - WB.x0, r.z - 7 - WB.z0, e - s, 14); } } else { const sp = landSpanZ(r.x); if (sp) x.fillRect(r.x - 7 - WB.x0, Math.max(sp[0], r.a - 7) - WB.z0, 14, Math.min(sp[1], r.b + 7) - Math.max(sp[0], r.a - 7)); } }
  x.fillRect(BRIDGE.x0 - WB.x0, -9.5 - WB.z0, BRIDGE.x1 - BRIDGE.x0, 19); x.fillRect(CAUSEWAY.x0 - WB.x0, -9.5 - WB.z0, CAUSEWAY.x1 - CAUSEWAY.x0, 19); for (const zb of RIVER_BRIDGES) x.fillRect(139 - WB.x0, zb - 9.5 - WB.z0, 32, 19);
  R(POOL.x0, POOL.x1, POOL.z0, POOL.z1, '#3fd0e0');
}
const _mm = { ctx: null };
function drawMinimap() {
  const c = $('minimap'), x = _mm.ctx ||= c.getContext('2d'), W = c.width, R = W / 2, P = G.focus;
  const sp = player.car ? Math.abs(player.car.speed) : 0, zoom = (player.car ? lerp(1.35, 0.75, clamp(sp / 45, 0, 1)) : 1.9) * (W / 428);
  const th = -Math.PI / 2 - Math.atan2(Math.cos(CAM.yaw), Math.sin(CAM.yaw)), cs = Math.cos(th), sn = Math.sin(th);
  const w2m = (wx, wz) => { const dx = (wx - P.x) * zoom, dz = (wz - P.z) * zoom; return [R + dx * cs - dz * sn, R + dx * sn + dz * cs]; };
  x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(R, R, R - 14, 0, TAU); x.clip();
  x.fillStyle = '#0e3a4e'; x.fillRect(0, 0, W, W);
  x.save(); x.translate(R, R); x.rotate(th); x.scale(zoom, zoom); x.drawImage(MAPC, WORLD_BOUNDS.x0 - P.x, WORLD_BOUNDS.z0 - P.z);
  if (G.route && G.route.length > 1) { x.strokeStyle = '#ff3e9a'; x.lineWidth = 7 / zoom; x.lineJoin = 'round'; x.beginPath(); G.route.forEach((p, i) => { const px = p[0] - P.x, pz = p[1] - P.z; i ? x.lineTo(px, pz) : x.moveTo(px, pz); }); x.stroke(); }
  x.restore();
  const night = LIGHTS.nightF; if (night > 0.3) { x.fillStyle = `rgba(0,0,20,${night * 0.25})`; x.fillRect(0, 0, W, W); }
  const blip = (wx, wz, col, r, edge, ch) => { let [u, v] = w2m(wx, wz); const dx = u - R, dy = v - R, d = Math.hypot(dx, dy); if (d > R - 24) { if (!edge) return; u = R + dx / d * (R - 24); v = R + dy / d * (R - 24); } x.fillStyle = col; x.beginPath(); x.arc(u, v, r, 0, TAU); x.fill(); x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 2; x.stroke(); if (ch) { x.fillStyle = '#111'; x.font = `bold ${r * 1.2}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, u, v + 1); } };
  if (!MISSION.active) for (const M of Object.values(MISSIONS)) blip(M.marker.x, M.marker.z, M.color, 11, true, M.done ? '✓' : '!');
  if (CHECKPOINT.visible) blip(CHECKPOINT.position.x, CHECKPOINT.position.z, '#ffd166', 12, true, '★');
  if (G.waypoint) blip(G.waypoint.x, G.waypoint.z, '#ff3e9a', 11, true, '◆');
  blip(466, 30, '#ffd166', 9, false, 'T'); for (const v of VENUES) if (v.cat !== 'landmark' || v.id === 'centro') blip(v.door.x, v.door.z, v.cat === 'club' ? '#b04dff' : v.color, 7, false, v.cat === 'club' ? '♪' : v.cat === 'food' ? '●' : v.cat === 'museum' ? 'M' : v.cat === 'hotel' ? 'H' : '•'); blip(-800, 75, '#ff7ab8', 8, false, '♪');
  if (G.sonata && player.car !== G.sonata) blip(G.sonata.pos.x, G.sonata.pos.z, '#4da3ff', 7, false);
  for (const v of VEHICLES) if (v.police && v.active && (v.siren || v.mode === 'traffic')) blip(v.pos.x, v.pos.z, v.siren ? (Math.sin(G.elapsed * 10) > 0 ? '#ff2a3a' : '#3a6bff') : '#7a8cff', v.siren ? 7 : 5, v.siren);
  x.restore();
  // rim: health + stamina arcs, north marker
  x.lineWidth = 10; x.lineCap = 'round';
  x.strokeStyle = 'rgba(0,0,0,0.45)'; x.beginPath(); x.arc(R, R, R - 7, 0, TAU); x.stroke();
  x.strokeStyle = player.health > 30 ? '#45e07a' : '#ff4d4d'; x.beginPath(); x.arc(R, R, R - 7, Math.PI * 0.55, Math.PI * 0.55 + Math.PI * 0.9 * player.health / 100); x.stroke();
  x.strokeStyle = '#3ac7ff'; x.beginPath(); x.arc(R, R, R - 7, Math.PI * 1.55, Math.PI * 1.55 + Math.PI * 0.9 * player.stamina / 100); x.stroke();
  const n = w2m(P.x, P.z - 1000); const nd = Math.hypot(n[0] - R, n[1] - R); const nu = R + (n[0] - R) / nd * (R - 7), nv = R + (n[1] - R) / nd * (R - 7);
  x.fillStyle = '#111'; x.beginPath(); x.arc(nu, nv, 13, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 15px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('N', nu, nv + 1);
  // player arrow
  const fy = player.car ? player.car.yaw : player.yaw, fdx = Math.sin(fy), fdz = Math.cos(fy), ax = fdx * cs - fdz * sn, ay = fdx * sn + fdz * cs, ang = Math.atan2(ay, ax);
  x.save(); x.translate(R, R); x.rotate(ang + Math.PI / 2); x.fillStyle = '#fff'; x.strokeStyle = '#111'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -15); x.lineTo(10, 11); x.lineTo(0, 6); x.lineTo(-10, 11); x.closePath(); x.stroke(); x.fill(); x.restore();
}
/* ---------- HUD ---------- */
const HUD = { money: 0, districtT: 0, lastDistrict: '', bannerTO: 0 };
function updateHUD(dt) {
  if (G.cinematic) return;
  $('clock').textContent = `${DOW_NAMES[(G.day + 4) % 7]} · ${fmtTime(G.time)}`;
  HUD.money = Math.abs(HUD.money - G.money) < 1 ? G.money : lerp(HUD.money, G.money, 1 - Math.exp(-dt * 6)); $('money').textContent = fmtMoney(HUD.money);
  const st = $('stars'); [...st.children].forEach((s, i) => s.classList.toggle('on', i < WANTED.level)); st.classList.toggle('flash', WANTED.flashing && WANTED.level > 0);
  $('fame').textContent = `FAME ${Math.floor(G.fame)}${G.fame >= 100 ? ' · ICON' : G.fame >= 40 ? ' · RISING STAR' : ''}`;
  const v = player.car, sp = $('speedo');
  if (v && player.mode === 'car') { sp.classList.remove('hidden'); $('spdNum').textContent = Math.round(Math.abs(v.speed) * (v.isBoat ? 1.944 : 2.237)); $('spdUnit').textContent = v.isBoat ? 'KNOTS' : 'MPH'; $('spdRadio').textContent = v.radioOn && v.radio ? '♪ ' + STATIONS[v.radio].name : '♪ Radio off';
    $('carIcons').innerHTML = `<span class="${(v.lights === -1 ? LIGHTS.lampsOn > 0.45 : v.lights > 0) ? 'on' : ''}">${v.lights === 2 ? '◉ HIGH' : v.lights === -1 ? '◉ AUTO' : v.lights === 0 ? '◌ OFF' : '◉ LOW'}</span> ${v.signal === -1 ? '◀' : v.signal === 1 ? '▶' : v.signal === 2 ? '◀▶' : ''} ${v.sunroof ? (v.sunroofOpen ? '☀ ROOF OPEN' : '') : ''} ${v.police ? (v.siren ? '🚨' : '') : ''}`; }
  else sp.classList.add('hidden');
  const hb = $('hintBar');
  hb.innerHTML = IS_TOUCH ? '' : player.mode === 'car' ? 'H horn · L lights · R radio · Z/X signals · N sunroof · V view · E exit' : player.mode === 'foot' && !G.ui ? 'Tab phone · 1–4 gear · V view · F flashlight' : '';
  // district banner
  HUD.districtT -= dt; if (HUD.districtT <= 0) { HUD.districtT = 0.5; const [d1, d2] = districtAt(G.focus.x, G.focus.z); const r = roadAt(G.focus.x, G.focus.z); $('mmDistrict').textContent = r ? r.name : d1;
    if (d1 !== HUD.lastDistrict) { HUD.lastDistrict = d1; const b = $('districtBanner'); b.querySelector('.d1').textContent = d1; b.querySelector('.d2').textContent = d2; b.classList.add('show'); clearTimeout(HUD.bannerTO); HUD.bannerTO = setTimeout(() => b.classList.remove('show'), 3200); } }
  if (G.frame % 2 === 0) drawMinimap();
  G.fpsAcc += dt; G.fpsN++; if (G.fpsAcc > 0.5) { G.fps = G.fpsN / G.fpsAcc; G.fpsAcc = 0; G.fpsN = 0; $('fps').textContent = CFG.showFps ? `${G.fps.toFixed(0)} FPS · ${QUALITY.level} · ${renderer.info.render.calls} draws` : ''; autoQuality(); }
  $('reticle').style.display = IS_TOUCH || PHOTO.active || DJ.active || CAM.mode !== 'first' && player.mode !== 'foot' ? 'none' : '';
}
const AQ = { t: 0, samples: [] };
function autoQuality() {
  if (CFG.quality !== 'auto' || G.paused || G.cinematic) return; AQ.t += 0.5; if (AQ.t < 4 || AQ.t > 14) return;
  AQ.samples.push(G.fps); if (AQ.samples.length < 8) return;
  const avg = AQ.samples.reduce((a, b) => a + b, 0) / AQ.samples.length; AQ.samples = [];
  if (avg < 34 && QUALITY.level !== 'low') { CFG.quality = QUALITY.level === 'high' ? 'medium' : 'low'; applyQuality(); CFG.quality = 'auto'; notify('Graphics', `Auto-adjusted to ${QUALITY.level} quality for smoother play.`, '#4fd8e8'); }
}

/* =====================================================================================
   23. GLOBAL KEYS + MAIN LOOP + BOOT
   ===================================================================================== */
function handleKeys() {
  const P = k => INPUT.pressed(k);
  if (P('Escape')) { if (G.ui === 'assets') { closeAssetStudio(); return; } if (G.ui === 'pause') closePause(); else if (G.ui === 'phone') closePhone(); else if (G.ui === 'wardrobe') closeWardrobe(); else if (G.ui === 'gallery') closeGallery(); else if (G.ui === 'dj') { /* handled in DJ */ } else if (G.ui === 'map') closeBigMap(); else if (UIX[G.ui]) UIX[G.ui].esc(); else if (PHOTO.active) setGear(0); else openPause(); if (G.ui !== 'dj') return; }
  if (G.ui === 'pause') return;
  if (G.ui === 'map') { if (P('KeyM')) closeBigMap(); return; }
  if (G.ui && UIX[G.ui]) { UIX[G.ui].keys(P); return; }
  if (P('KeyM') && (!G.ui || G.ui === 'photo') && !DJ.active) { openBigMap(); return; }
  if ((P('Tab') || P('KeyP')) && G.ui !== 'dj') { if (G.ui === 'phone') closePhone(); else if (!G.ui || G.ui === 'photo') openPhone(); return; }
  if (G.ui === 'phone') { if (P('Backspace')) phoneBack(); return; }
  if (G.ui === 'wardrobe') { if (P('Digit1')) setOutfit(0); if (P('Digit2')) setOutfit(1); if (P('Digit3')) setOutfit(2); if (P('KeyE')) { closeWardrobe(); consumeKey('KeyE'); } return; }
  if (G.ui === 'gallery') { if (P('KeyE')) { closeGallery(); consumeKey('KeyE'); } return; }
  if (G.ui === 'dj') return;
  if (P('KeyV') && !PHOTO.active) toggleCamMode();
  if (P('KeyB')) toggleLifeMode();
  if (player.mode === 'foot') {
    if (!PHOTO.active) { if (P('Digit1')) setGear(0); if (P('Digit3')) setGear(2); if (P('Digit4')) setGear(3); if (P('KeyF')) toggleFlashlight(); if (P('KeyR')) radioOnFoot(); }
    if (P('Digit2')) setGear(player.gear === 1 ? 0 : 1);
    if (P('KeyQ')) setGear(player.gear === 3 ? 0 : player.gear === 1 ? 3 : 1);
    if (PHOTO.active && LIFE.shoot) for (let i = 5; i <= 8; i++) if (P('Digit' + i) && LIFE.shoot.model) { LIFE.shoot.model.h.anim.style = i - 5; notifyQuick(['Pose: hand on hip', 'Pose: over the shoulder', 'Pose: walking', 'Pose: candid laugh'][i - 5]); }
    if (player.gear === 3 && (P('KeyY') || INPUT.mouse0Pressed)) { AUDIO.say(mpick(['Tampa Bay, make some noise!', 'Eight one three!', 'DJ TILEO in your city!'])); for (const n of NPCS) if (n.pos.distanceTo(player.pos) < 14 && n.state !== 'knocked') { n.state = 'cheerShort'; n.stateT = 0; n.beh.returnTo = n.beh.type === 'dance' ? 'dance' : n.beh.type === 'watch' ? 'idle' : 'walk'; } AUDIO.cheer(0.6); G.fame += 0.5; }
  } else if (player.mode === 'car') {
    const v = player.car;
    if (P('KeyE')) { exitVehicle(); consumeKey('KeyE'); }
    if (P('KeyR')) cycleRadio(v);
    if (P('KeyL')) { v.lights = v.lights === -1 ? 1 : v.lights === 1 ? 2 : v.lights === 2 ? 0 : -1; notifyQuick('Headlights: ' + (v.lights === -1 ? 'AUTO' : ['OFF', 'LOW BEAM', 'HIGH BEAM'][v.lights])); AUDIO.click(0.08, 700); }
    if (P('KeyZ')) { v.signal = v.signal === -1 ? 0 : -1; v.signalYaw = v.yaw; } if (P('KeyX')) { v.signal = v.signal === 1 ? 0 : 1; v.signalYaw = v.yaw; } if (P('KeyC')) v.signal = v.signal === 2 ? 0 : 2;
    if (P('KeyN')) { if (v.sunroof) { v.sunroofOpen = !v.sunroofOpen; notifyQuick(v.sunroofOpen ? 'Sunroof open ☀' : 'Sunroof closed'); AUDIO.whoosh(0.6); } else notifyQuick(v.spec.convertible ? 'Already topless 😎' : 'No sunroof on this ride'); }
    if (P('KeyG') && v.police) { v.siren = !v.siren; }
  } else if (player.mode === 'sit') { if (P('KeyE') || P('Space')) { standUp(); consumeKey('KeyE'); } }
}
let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000)); lastT = now;
  G.elapsed += dt; G.frame++;
  computeMove();
  if (G.started && !G.paused) {
    G.time += dt * CFG.timeScale / 3600; if (G.time >= 24) { G.time -= 24; G.day++; }
    handleKeys();
    switch (player.mode) {
      case 'foot': updatePlayerFoot(dt); break;
      case 'car': updatePlayerVehicle(dt); if (player.car) player.pos.copy(player.car.pos); break;   // Jay rides with the car: everything that measures distance to the player (vehicle/NPC culling, police, audio) follows the car
      case 'enter': case 'exit': updateEnterExit(dt); break;
      case 'sit': updatePlayerSit(dt); break;
      case 'dj': updateDJ(dt); break;
      case 'knocked': updatePlayerKnocked(dt); break;
    }
    if (player.mode !== 'enter' && player.mode !== 'exit') animateHumanoid(player.h, dt, onPlayerStep);
    updatePhoto(dt); updateInteraction(); updateVehicles(dt); updateYbor(dt); hrUpdate(dt); dmUpdate(dt); rjsUpdate(dt); updateBigMap(dt); updateLife(dt); updateWanted(dt); updateNPCs(dt); updateDynProps(dt); updateParticles(dt); updateMission(dt); updateRoute(dt); updateBubbles(dt);
  } else if (G.cinematic) { updateNPCs(dt); updateVehicles(dt); updateParticles(dt); G.time += dt * 0.05; if (G.time >= 24) G.time -= 24; }
  else if (G.paused) handleKeys();
  G.focus.copy(player.car ? player.car.pos : player.pos);
  if (G.cinematic) G.focus.set(320, 0, -20);
  const wasInterior = G.interior; G.interiorDef = INTERIORS.find(c => !c.outdoor && inInterior(c, G.focus.x, G.focus.y + 0.5, G.focus.z)) || null; G.interior = !!G.interiorDef; if (wasInterior !== G.interior) CAM.snap = false;
  updateDayNight(dt); updateWater(); updateWorldLights(dt); updateCamera(dt); if (G.started) lifePostCamera(dt); updateGfx(dt); updateCockpit(); updateLightPool();
  gradePass.uniforms.uTime.value = G.elapsed;
  AUDIO.update(dt); updateHUD(dt);
  renderMirrors();
  renderer.shadowMap.needsUpdate = true;
  composer.render(dt);
  if (PHOTO.capture) capturePhoto();
  INPUT.endFrame();
}
function startGame() {
  if (G.started) return;
  AUDIO.init(); AUDIO.resume();
  G.started = true; G.cinematic = false; G.paused = false;
  $('start').classList.add('hidden'); $('hud').classList.remove('hidden');
  G.time = CFG.startHour; updateEnvMap(true);
  teleportPlayer(SPOTS.spawn.x, SPOTS.spawn.z, SPOTS.spawn.yaw); CAM.yaw = SPOTS.spawn.yaw; CAM.pitch = -0.1; CAM.snap = true;
  lockPointer();
  setTimeout(() => bigMessage('BAY CITY', 'Tampa Bay · starring Jay aka DJ TILEO', '#ff9fd0'), 400);
  setTimeout(() => notify(`${DOW_NAMES[lifeDow()]} · ${EVENTS[lifeDow()].icon} ${EVENTS[lifeDow()].name}`, `You’re home in Brandon. Get ready: shower & groom (Freshness), pick a fit in the closet (dress code!), eat before you drink.`, '#ffd166'), 4500);
  setTimeout(() => notify('Dre (Manager)', 'Paid set at Club TILEO, 11:30 PM tonight 🎧 Press B for Business mode to see your bookings & hustles.', '#ffd166'), 10000);
  setTimeout(() => notify('Getting there', IS_TOUCH ? 'Drive the Sonata (Ybor parking is brutal on Fridays) or pre-game and order a Waymo from your phone. Never drive buzzed.' : 'Drive the Sonata out front (Ybor parking is brutal on Fridays) — or pre-game and order a Waymo (Tab → Waymo). Never drive buzzed.', '#4fd8e8'), 16000);

}
async function boot() {
  const prog = async (p, txt) => { $('loadBar').style.width = Math.round(p * 100) + '%'; $('loadText').textContent = txt; await tick(); };
  try {
    await prog(0.04, 'Starting the WebGL engine…'); initRenderer();
    await prog(0.1, 'Mixing asphalt, concrete & Ybor brick…'); genAsphalt(); genConcrete(); genBrick();
    await prog(0.18, 'Raking Clearwater sand…'); genSand(); genGrass(); genWood(); genRoof();
    await prog(0.26, 'Glazing the skyline…'); genFacades();
    await prog(0.34, 'Charging the neon…'); genMisc();
    initSky(); initWater();
    await buildWorld(prog);
    await prog(0.72, 'Rigging DJ TILEO…'); initHumanoidAssets(); buildPlayerRig(); placePlayerMesh();
    await prog(0.78, 'Waking up Tampa…'); spawnAllNPCs();
    await prog(0.84, 'Fueling the Blue Sonata…'); initVehicleAssets(); spawnVehicles(); initSkids(); initParticles(); initDynProps();
    await prog(0.9, 'Wiring the HUD & phone…'); initLightPool(); initStreaks(); initCockpit(); buildMapCanvas(); initUI(); initInput(); initMissions(); initLife(); initMiniGames(); initAssetStudio();
    G.time = 18.2; updateDayNight(0); updateEnvMap(true); camera.position.set(500, 80, 300); camera.lookAt(320, 35, -40);
    await prog(0.96, 'Compiling shaders…'); try { renderer.compile(scene, camera); } catch (e) { /* optional */ }
    await prog(1, 'Ready — welcome to Bay City.');
    window.__bcReady = true;
    $('playBtn').classList.remove('hidden'); $('start').classList.add('ready'); $('playBtn').onclick = startGame;
    requestAnimationFrame(t => { lastT = t; frame(t); });
    assetsInit().catch(e => console.warn('assets', e));
  } catch (err) {
    console.error(err); $('errBox').textContent = 'Something went wrong while building Bay City: ' + (err && err.message ? err.message : err);
  }
}
boot();
