import * as THREE from './three.module.js';

export const STATUS_ORDER = ['todo', 'progress', 'review', 'done'];
const STATUS_COLOR = { todo: '#5b6675', progress: '#4f8f81', review: '#c9a87c', done: '#6f9d78' };
const STATUS_LABEL = { todo: 'قيد الانتظار', progress: 'قيد التنفيذ', review: 'في المراجعة', done: 'مكتمل' };
const AVAIL_COLOR = { available: '#5f9a8b', busy: '#c9a87c', away: '#6f7883' };

export const ROOM = { w: 26, d: 18, h: 4.4 };
export const ZONE_SLOTS = [
  { x: -5.4, z: -6.2, w: 4.8, d: 3.2 },
  { x: 0, z: -6.2, w: 4.8, d: 3.2 },
  { x: 5.4, z: -6.2, w: 4.8, d: 3.2 },
  { x: -9.8, z: -0.4, w: 3.2, d: 4.8 },
  { x: 9.8, z: -0.4, w: 3.2, d: 4.8 },
  { x: -9.8, z: 3.2, w: 3.2, d: 3.0 },
  { x: 9.8, z: 3.2, w: 3.2, d: 3.0 }
];
export const MEETING = { x: -9.2, z: 5.4, w: 6.4, d: 4.0 };
export const RECEPTION = { x: 6.6, z: 5.6 };

function roundRect(ctx, x, y, w, h, r) {
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function makeLabel(text, opts = {}) {
  const { w = 3.4, h = 0.85, size = 46, color = '#e9e6df', bg = 'rgba(10,13,17,.78)', border = 'rgba(90,104,120,.55)' } = opts;
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  if (bg) {
    ctx.fillStyle = bg;
    roundRect(ctx, 6, 14, 500, 100, 26);
    ctx.fill();
    if (border) { ctx.strokeStyle = border; ctx.lineWidth = 3; ctx.stroke(); }
  }
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${size}px Cairo, "Segoe UI", Tahoma, sans-serif`;
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 66, 470);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(w, h, 1);
  sp.userData.isLabel = true;
  return sp;
}

function drawBoard(state) {
  const c = document.createElement('canvas');
  c.width = 1200; c.height = 600;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1a2129';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#202932';
  roundRect(ctx, 18, 18, c.width - 36, c.height - 36, 18);
  ctx.fill();
  ctx.direction = 'rtl';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#e9e6df';
  ctx.font = '700 40px Cairo, "Segoe UI", Tahoma, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('لوحة المهام', c.width - 46, 36);

  const cols = STATUS_ORDER;
  const pad = 34;
  const colW = (c.width - pad * 2) / cols.length;
  const top = 104;
  const colH = c.height - top - 34;
  cols.forEach((st, i) => {
    const x = c.width - pad - colW * (i + 1);
    ctx.fillStyle = '#161d24';
    roundRect(ctx, x + 8, top, colW - 16, colH, 14);
    ctx.fill();
    ctx.fillStyle = STATUS_COLOR[st];
    ctx.font = '700 30px Cairo, "Segoe UI", Tahoma, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(STATUS_LABEL[st], x + colW / 2, top + 12);
    const items = state.tasks.filter(t => t.status === st);
    ctx.font = '600 24px Cairo, "Segoe UI", Tahoma, sans-serif';
    let y = top + 62;
    items.slice(0, 5).forEach((t) => {
      const txt = t.title.length > 26 ? t.title.slice(0, 25) + '…' : t.title;
      ctx.fillStyle = 'rgba(233,230,223,.08)';
      roundRect(ctx, x + 20, y, colW - 40, 44, 8);
      ctx.fill();
      ctx.fillStyle = '#d8d4cc';
      ctx.textAlign = 'right';
      ctx.fillText(txt, x + colW - 30, y + 9, colW - 62);
      y += 54;
    });
    if (items.length > 5) {
      ctx.fillStyle = '#8d949f';
      ctx.textAlign = 'center';
      ctx.fillText(`+${items.length - 5}`, x + colW / 2, y + 4);
    }
    if (!items.length) {
      ctx.fillStyle = '#5f6873';
      ctx.textAlign = 'center';
      ctx.fillText('—', x + colW / 2, y + 4);
    }
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createOffice(canvas, opts) {
  const { getState, onPick, onHover } = opts;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(canvas.clientWidth || 800, canvas.clientHeight || 600, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a0d11');
  scene.fog = new THREE.Fog('#0a0d11', 42, 70);

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);
  const cam = { az: 0.0, pol: 0.78, dist: 34, target: new THREE.Vector3(0, 0.5, 0) };
  const goal = { az: 0.0, pol: 0.78, dist: 34, target: new THREE.Vector3(0, 0.5, 0) };

  // lights
  scene.add(new THREE.HemisphereLight('#a8bccd', '#252c34', 1.3));
  const dir = new THREE.DirectionalLight('#ffe9cf', 1.6);
  dir.position.set(7, 14, 9);
  scene.add(dir);
  const fill = new THREE.DirectionalLight('#9fc3d6', 0.45);
  fill.position.set(-10, 8, -6);
  scene.add(fill);
  const warm = new THREE.PointLight('#ffd9a8', 26, 26, 2);
  warm.position.set(0, 3.4, 3.5);
  scene.add(warm);

  const staticGroup = new THREE.Group();
  const dynamicGroup = new THREE.Group();
  scene.add(staticGroup, dynamicGroup);

  const pickables = [];
  let boardTex = null;
  let boardMesh = null;

  // ---------- static room ----------
  const floorMat = new THREE.MeshStandardMaterial({ color: '#232b35', roughness: 0.9, metalness: 0.05 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), floorMat);
  floor.rotation.x = -Math.PI / 2;
  staticGroup.add(floor);

  // centre carpet
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 6),
    new THREE.MeshStandardMaterial({ color: '#252f3b', roughness: 1 })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.012, 1.6);
  staticGroup.add(carpet);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#2b343f', roughness: 0.95, side: THREE.DoubleSide });
  const wallBack = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.h), wallMat);
  wallBack.position.set(0, ROOM.h / 2, -ROOM.d / 2);
  staticGroup.add(wallBack);
  const wallL = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.d, ROOM.h), wallMat);
  wallL.rotation.y = Math.PI / 2;
  wallL.position.set(-ROOM.w / 2, ROOM.h / 2, 0);
  staticGroup.add(wallL);
  const wallR = wallL.clone();
  wallR.rotation.y = -Math.PI / 2;
  wallR.position.set(ROOM.w / 2, ROOM.h / 2, 0);
  staticGroup.add(wallR);


  // task board on back wall
  boardTex = drawBoard(getState());
  boardMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, 3.8 / 2),
    new THREE.MeshBasicMaterial({ map: boardTex })
  );
  boardMesh.position.set(0, 2.75, -ROOM.d / 2 + 0.06);
  boardMesh.userData.pick = { kind: 'board', id: 'board' };
  staticGroup.add(boardMesh);
  pickables.push(boardMesh);

  // reception
  const deskMat = new THREE.MeshStandardMaterial({ color: '#2b3540', roughness: 0.7 });
  const deskTop = new THREE.MeshStandardMaterial({ color: '#39424d', roughness: 0.6 });
  const desk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.2), deskMat);
  desk.position.set(RECEPTION.x, 0.52, RECEPTION.z);
  desk.userData.pick = { kind: 'reception', id: 'reception' };
  staticGroup.add(desk);
  pickables.push(desk);
  const topSlab = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.09, 1.5), deskTop);
  topSlab.position.set(RECEPTION.x, 1.09, RECEPTION.z);
  staticGroup.add(topSlab);
  const recLabel = makeLabel('الاستقبال · اليوم', { w: 3.6, h: 0.9 });
  recLabel.position.set(RECEPTION.x, 2.35, RECEPTION.z);
  staticGroup.add(recLabel);
  const recPick = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.5, 3.2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  recPick.position.set(RECEPTION.x, 0.3, RECEPTION.z);
  recPick.userData.pick = { kind: 'reception', id: 'reception' };
  staticGroup.add(recPick);
  pickables.push(recPick);

  // meeting room
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#a9ccdb', transparent: true, opacity: 0.09, roughness: 0.1, metalness: 0, side: THREE.DoubleSide
  });
  const mFrame = new THREE.MeshStandardMaterial({ color: '#2f3a46', roughness: 0.6 });
  const mWallBack = new THREE.Mesh(new THREE.BoxGeometry(MEETING.w, 1.3, 0.05), glassMat);
  mWallBack.position.set(MEETING.x, 0.65, MEETING.z - MEETING.d / 2);
  staticGroup.add(mWallBack);
  const mWallSide = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.3, MEETING.d), glassMat);
  mWallSide.position.set(MEETING.x + MEETING.w / 2, 0.65, MEETING.z);
  staticGroup.add(mWallSide);
  const mWallSide2 = mWallSide.clone();
  mWallSide2.position.set(MEETING.x - MEETING.w / 2, 0.65, MEETING.z);
  staticGroup.add(mWallSide2);
  const table = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 1.8), deskTop);
  table.position.set(MEETING.x, 0.76, MEETING.z);
  staticGroup.add(table);
  for (const s of [-1, 1]) {
    for (const i of [-1.5, 0, 1.5]) {
      const chair = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.5, 12), mFrame);
      chair.position.set(MEETING.x + i, 0.26, MEETING.z + s * 1.4);
      staticGroup.add(chair);
    }
  }
  const meetLabel = makeLabel('قاعة الاجتماعات', { w: 3.8, h: 0.8, size: 42 });
  meetLabel.position.set(MEETING.x, 2.6, MEETING.z);
  staticGroup.add(meetLabel);
  const meetPick = new THREE.Mesh(
    new THREE.BoxGeometry(MEETING.w, 1.4, MEETING.d),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  meetPick.position.set(MEETING.x, 0.7, MEETING.z);
  meetPick.userData.pick = { kind: 'meeting', id: 'meeting' };
  staticGroup.add(meetPick);
  pickables.push(meetPick);

  // plants
  function plant(x, z) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.4, 10),
      new THREE.MeshStandardMaterial({ color: '#2a3239', roughness: 0.9 }));
    pot.position.set(x, 0.2, z);
    staticGroup.add(pot);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: '#3c5546', roughness: 0.95, flatShading: true }));
    bush.position.set(x, 0.78, z);
    staticGroup.add(bush);
  }
  plant(-12.2, 8.2); plant(12.2, 8.2); plant(-12.2, -8.2); plant(12.2, -8.2); plant(2.6, 5.6);

  // ---------- dynamic: zones + people ----------
  let structureSig = '';
  let personGroups = [];

  // ---------- people movement ----------
  const WALK_SPEED = 1.35;
  const AISLE_Z = 1.6;
  const agentState = new Map();

  const pad2 = n => String(n).padStart(2, '0');
  function localISO() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  function hashIdx(id, n) {
    let h = 7;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973;
    return h % n;
  }
  function lerpAngle(a, b, t) {
    let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }
  /* route along the middle aisle so people walk through the office, not over the desks */
  function pathTo(x0, z0, x1, z1, lane) {
    const lz = lane == null ? AISLE_Z : lane;
    const pts = [];
    if (Math.hypot(x1 - x0, z1 - z0) > 3.4) {
      if (Math.abs(z0 - lz) > 0.6) pts.push({ x: x0, z: lz });
      if (Math.abs(z1 - lz) > 0.6) pts.push({ x: x1, z: lz });
    }
    pts.push({ x: x1, z: z1 });
    return pts;
  }
  function meetingSpot(i) {
    const k = i % 6;
    return { x: MEETING.x + ((k % 3) - 1) * 1.5, z: MEETING.z + (k < 3 ? 1.95 : -1.95) };
  }
  function boardSpot(i) {
    const k = i % 6;
    return { x: ((k % 3) - 1) * 1.7, z: -7.9 + (k >= 3 ? 0.75 : 0) };
  }
  function receptionSpot(i) {
    const k = i % 6;
    return { x: RECEPTION.x + ((k % 3) - 1) * 1.15, z: RECEPTION.z + 1.4 + (k >= 3 ? 0.8 : 0) };
  }
  /* where a person has work right now: a task in review takes them to the meeting room,
     work in progress to the task board, and anything due today or late to reception (اليوم). */
  function spotsFor(p, st, home, idx) {
    const spots = [{ x: home.x, z: home.z }];
    if (p.availability === 'away') return spots;
    const mine = st.tasks.filter(t => t.ownerId === p.id && t.status !== 'done');
    const today = localISO();
    if (mine.some(t => t.status === 'review')) spots.push(meetingSpot(idx));
    if (mine.some(t => t.status === 'progress')) spots.push(boardSpot(idx));
    if (mine.some(t => t.dueDate && t.dueDate <= today)) spots.push(receptionSpot(idx));
    return spots;
  }
  function agentOf(p, x, z, idx) {
    let a = agentState.get(p.id);
    if (!a) {
      a = { x, z, yaw: 0, phase: Math.random() * 6.28, mode: 'idle', idleUntil: null, path: [], spot: 0, home: { x, z }, lane: AISLE_Z + (hashIdx(p.id, 5) - 2) * 0.5, speed: 1.15 + (idx % 5) * 0.09 };
      agentState.set(p.id, a);
    }
    a.home = { x, z };
    a.idx = idx;
    return a;
  }
  function startLeg(a, p, nowS) {
    const spots = spotsFor(p, getState(), a.home, a.idx || 0);
    if (spots.length < 2) {
      if (Math.hypot(a.home.x - a.x, a.home.z - a.z) > 0.7) {
        a.path = pathTo(a.x, a.z, a.home.x, a.home.z, a.lane);
        a.mode = 'walk';
        return;
      }
      a.idleUntil = nowS + 7 + Math.random() * 6;
      return;
    }
    for (let i = 0; i < spots.length; i++) {
      a.spot = (a.spot + 1) % spots.length;
      const tgt = spots[a.spot];
      if (Math.hypot(tgt.x - a.x, tgt.z - a.z) > 0.7) {
        a.path = pathTo(a.x, a.z, tgt.x, tgt.z, a.lane);
        a.mode = 'walk';
        return;
      }
    }
    a.idleUntil = nowS + 7 + Math.random() * 6;
  }
  function updateAgents(dt, nowS) {
    for (const entry of personGroups) {
      const g = entry.g, p = entry.p;
      const a = agentState.get(p.id);
      const L = g.userData.limbs;
      if (!a || !L) continue;
      if (a.idleUntil == null) a.idleUntil = nowS + 2 + Math.random() * 7;
      if (a.mode === 'walk' && a.path.length) {
        const tgt = a.path[0];
        const dx = tgt.x - a.x, dz = tgt.z - a.z;
        const d = Math.hypot(dx, dz) || 1e-6;
        const step = (a.speed || WALK_SPEED) * dt;
        if (d <= step) {
          a.x = tgt.x; a.z = tgt.z;
          a.path.shift();
          if (!a.path.length) { a.mode = 'idle'; a.idleUntil = nowS + 5 + Math.random() * 6; }
        } else {
          a.x += (dx / d) * step;
          a.z += (dz / d) * step;
          a.yaw = lerpAngle(a.yaw, Math.atan2(dx, dz), Math.min(1, dt * 7));
        }
        a.phase += step * 5.6;
        const s = Math.sin(a.phase), c = Math.cos(a.phase);
        L.legL.rotation.x = s * 0.62;
        L.legR.rotation.x = -s * 0.62;
        L.armL.rotation.x = -s * 0.52;
        L.armR.rotation.x = s * 0.52;
        L.armL.rotation.z = 0.05;
        L.armR.rotation.z = -0.05;
        L.upper.rotation.x = 0.05;
        L.upper.rotation.z = s * 0.045;
        g.position.y = Math.abs(c) * 0.05;
      } else {
        if (a.mode === 'walk') { a.mode = 'idle'; a.idleUntil = nowS + 5; }
        const br = Math.sin(nowS * 1.7 + (g.userData.phase || 0));
        L.legL.rotation.x = 0;
        L.legR.rotation.x = 0;
        L.armL.rotation.x = br * 0.05;
        L.armR.rotation.x = -br * 0.05;
        L.armL.rotation.z = 0.05;
        L.armR.rotation.z = -0.05;
        L.upper.rotation.x = 0.02 + br * 0.012;
        L.upper.rotation.z = 0;
        g.position.y = br * 0.014;
        if (nowS >= a.idleUntil) startLeg(a, p, nowS);
      }
      g.position.x = a.x;
      g.position.z = a.z;
      g.rotation.y = a.yaw;
    }
  }

  function disposeGroup(g) {
    g.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
      }
    });
    g.clear();
  }

  function zoneSlot(i) { return ZONE_SLOTS[i % ZONE_SLOTS.length]; }

  function buildStructure(state) {
    disposeGroup(dynamicGroup);
    personGroups = [];
    for (let i = pickables.length - 1; i >= 0; i--) {
      if (pickables[i].userData.dynamic) pickables.splice(i, 1);
    }
    const depts = state.departments;
    depts.forEach((d, i) => {
      const slot = zoneSlot(i);
      const rug = new THREE.Mesh(
        new THREE.PlaneGeometry(slot.w, slot.d),
        new THREE.MeshStandardMaterial({ color: d.color, roughness: 1, transparent: true, opacity: 0.3 })
      );
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(slot.x, 0.02, slot.z);
      rug.userData.pick = { kind: 'dept', id: d.id };
      rug.userData.dynamic = true;
      dynamicGroup.add(rug);
      pickables.push(rug);

      const pts = [
        new THREE.Vector3(-slot.w / 2, 0, -slot.d / 2), new THREE.Vector3(slot.w / 2, 0, -slot.d / 2),
        new THREE.Vector3(slot.w / 2, 0, slot.d / 2), new THREE.Vector3(-slot.w / 2, 0, slot.d / 2)
      ];
      const outline = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: d.color, transparent: true, opacity: 0.85 })
      );
      outline.position.set(slot.x, 0.035, slot.z);
      outline.userData.dynamic = true;
      dynamicGroup.add(outline);

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(slot.w, 1.1, slot.d),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(slot.x, 0.55, slot.z);
      hit.userData.pick = { kind: 'dept', id: d.id };
      hit.userData.dynamic = true;
      dynamicGroup.add(hit);
      pickables.push(hit);

      const lbl = makeLabel(d.name, { w: 3.0, h: 0.74, size: 44 });
      lbl.position.set(slot.x, 3.05, slot.z + (slot.d > slot.w ? 0 : 1.2));
      lbl.userData.dynamic = true;
      dynamicGroup.add(lbl);

      // a desk for the department
      const dsk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 0.9),
        new THREE.MeshStandardMaterial({ color: '#252e38', roughness: 0.75 }));
      const off = slot.d > slot.w ? { x: -0.4, z: -0.9 } : { x: -1.2, z: -0.6 };
      dsk.position.set(slot.x + off.x, 0.36, slot.z + off.z);
      dsk.userData.dynamic = true;
      dynamicGroup.add(dsk);
    });

    // people
    const byDept = new Map();
    state.people.forEach(p => {
      const arr = byDept.get(p.deptId) || [];
      arr.push(p);
      byDept.set(p.deptId, arr);
    });
    const offsets = [[0, 0.3], [-1.15, -0.5], [1.15, -0.5], [0, -1.2], [-1.15, 1.1], [1.15, 1.1]];
    state.people.forEach((p) => {
      const di = depts.findIndex(d => d.id === p.deptId);
      const slot = di >= 0 ? zoneSlot(di) : { x: 0, z: 2.6 };
      const list = byDept.get(p.deptId) || [p];
      const k = list.findIndex(x => x.id === p.id);
      const o = offsets[k % offsets.length];
      const px = slot.x + o[0];
      const pz = slot.z + o[1] + (di < 0 ? 1.4 : 0);
      const a = agentOf(p, px, pz, state.people.indexOf(p));
      const g = buildAvatar(p, state, a.x, a.z);
      g.rotation.y = a.yaw;
      personGroups.push({ g, p });
      dynamicGroup.add(g);
    });

    structureSig = sig(state);
  }

  function sig(state) {
    return JSON.stringify({
      d: state.departments.map(d => [d.id, d.name, d.color]),
      p: state.people.map(p => [p.id, p.name, p.deptId, p.availability, p.isOwner ? 1 : 0]),
      t: state.tasks.map(t => [t.id, t.title, t.status]).length
    });
  }

  function buildAvatar(p, state, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(1.18);
    const dept = state.departments.find(d => d.id === p.deptId);
    const bodyColor = dept ? dept.color : '#6f7fa8';
    // legs, pivoting at the hip so they swing like a stride
    const legMat = new THREE.MeshStandardMaterial({ color: '#39424e', roughness: 0.85 });
    const legGeo = new THREE.BoxGeometry(0.15, 0.54, 0.17);
    const legL = new THREE.Group();
    legL.position.set(-0.135, 0.58, 0);
    const legLMesh = new THREE.Mesh(legGeo, legMat);
    legLMesh.position.y = -0.27;
    legL.add(legLMesh);
    const legR = new THREE.Group();
    legR.position.set(0.135, 0.58, 0);
    const legRMesh = new THREE.Mesh(legGeo, legMat);
    legRMesh.position.y = -0.27;
    legR.add(legRMesh);
    g.add(legL, legR);

    // upper body on its own pivot at the hips, so it can lean and sway while walking
    const upper = new THREE.Group();
    upper.position.y = 0.58;
    g.add(upper);

    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.28, 0.62, 6, 12),
      new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.72, emissive: new THREE.Color(bodyColor).multiplyScalar(0.12) })
    );
    body.position.y = 0.44;
    upper.add(body);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.235, 18, 14),
      new THREE.MeshStandardMaterial({ color: '#d9c6ab', roughness: 0.85 })
    );
    head.position.y = 1.12;
    upper.add(head);

    // arms, pivoting at the shoulder
    const armMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(bodyColor).multiplyScalar(0.78), roughness: 0.8
    });
    const armGeo = new THREE.BoxGeometry(0.11, 0.48, 0.13);
    const armL = new THREE.Group();
    armL.position.set(-0.33, 0.72, 0);
    const armLMesh = new THREE.Mesh(armGeo, armMat);
    armLMesh.position.y = -0.24;
    armL.add(armLMesh);
    const armR = new THREE.Group();
    armR.position.set(0.33, 0.72, 0);
    const armRMesh = new THREE.Mesh(armGeo, armMat);
    armRMesh.position.y = -0.24;
    armR.add(armRMesh);
    upper.add(armL, armR);

    if (p.isOwner) {
      const crown = new THREE.Mesh(
        new THREE.TorusGeometry(0.19, 0.035, 8, 20),
        new THREE.MeshStandardMaterial({ color: '#c9a87c', emissive: '#3a2f1c', roughness: 0.5 })
      );
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 1.36;
      upper.add(crown);
    }
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.44, 24),
      new THREE.MeshBasicMaterial({ color: AVAIL_COLOR[p.availability] || '#6f7883', transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    g.add(ring);
    const lbl = makeLabel(p.name, { w: 2.3, h: 0.58, size: 48 });
    lbl.position.y = 2.42;
    g.add(lbl);

    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 2.5, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 1.2;
    hit.userData.pick = { kind: 'person', id: p.id };
    hit.userData.dynamic = true;
    g.add(hit);
    pickables.push(hit);
    g.userData.personId = p.id;
    g.userData.body = body;
    g.userData.baseY = 0;
    g.userData.phase = Math.random() * Math.PI * 2;
    g.userData.limbs = { legL, legR, armL, armR, upper, body, head };
    return g;
  }

  // ---------- camera control ----------
  function applyCamera() {
    const x = cam.dist * Math.sin(cam.pol) * Math.sin(cam.az);
    const y = cam.dist * Math.cos(cam.pol);
    const z = cam.dist * Math.sin(cam.pol) * Math.cos(cam.az);
    camera.position.set(cam.target.x + x, cam.target.y + y, cam.target.z + z);
    camera.lookAt(cam.target);
  }
  applyCamera();

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let dragging = false, moved = 0, lastX = 0, lastY = 0;

  function toNdc(ev) {
    const r = canvas.getBoundingClientRect();
    ndc.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
  }
  function pickAt(ev) {
    toNdc(ev);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    for (const h of hits) {
      const d = h.object.userData.pick;
      if (d) return d;
    }
    return null;
  }

  canvas.addEventListener('pointerdown', (ev) => {
    dragging = true; moved = 0; lastX = ev.clientX; lastY = ev.clientY;
    canvas.classList.add('dragging');
    canvas.setPointerCapture?.(ev.pointerId);
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (dragging) {
      const dx = ev.clientX - lastX, dy = ev.clientY - lastY;
      moved += Math.abs(dx) + Math.abs(dy);
      lastX = ev.clientX; lastY = ev.clientY;
      goal.az -= dx * 0.005;
      goal.pol = Math.min(1.35, Math.max(0.28, goal.pol - dy * 0.004));
      return;
    }
    const hit = pickAt(ev);
    canvas.style.cursor = hit ? 'pointer' : 'grab';
    if (onHover) onHover(hit);
  });
  canvas.addEventListener('pointerup', (ev) => {
    dragging = false;
    canvas.classList.remove('dragging');
    if (moved < 8) {
      const hit = pickAt(ev);
      if (hit && onPick) onPick(hit);
    }
  });
  canvas.addEventListener('pointerleave', () => { dragging = false; canvas.classList.remove('dragging'); });
  canvas.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    goal.dist = Math.min(40, Math.max(7, goal.dist + Math.sign(ev.deltaY) * 1.6));
  }, { passive: false });

  // ---------- public API ----------
  function focusPoint(kind, id) {
    const st = getState();
    if (kind === 'person') {
      const p = st.people.find(x => x.id === id);
      if (!p) return;
      const depts = st.departments;
      const di = depts.findIndex(d => d.id === p.deptId);
      const slot = di >= 0 ? zoneSlot(di) : { x: 0, z: 2.6 };
      goal.target.set(slot.x, 1.2, slot.z);
      goal.dist = 11; goal.pol = 0.95; goal.az = slot.x > 0 ? -0.25 : 0.25;
    } else if (kind === 'dept') {
      const di = st.departments.findIndex(d => d.id === id);
      const slot = di >= 0 ? zoneSlot(di) : { x: 0, z: 0 };
      goal.target.set(slot.x, 1.0, slot.z);
      goal.dist = 13; goal.pol = 0.95; goal.az = slot.x > 0 ? -0.3 : slot.x < 0 ? 0.3 : 0;
    } else if (kind === 'board') {
      goal.target.set(0, 2.2, -7.5); goal.dist = 12; goal.pol = 1.16; goal.az = 0;
    } else if (kind === 'reception') {
      goal.target.set(RECEPTION.x, 1.0, RECEPTION.z); goal.dist = 11; goal.pol = 1.0; goal.az = -0.4;
    } else if (kind === 'meeting') {
      goal.target.set(MEETING.x, 1.0, MEETING.z); goal.dist = 12; goal.pol = 1.0; goal.az = 0.4;
    } else {
      goal.target.set(0, 0.5, 0); goal.dist = 34; goal.pol = 0.78; goal.az = 0;
    }
  }

  let running = true;
  let rafId = null;
  let lastT = 0;

  function loop(t) {
    rafId = requestAnimationFrame(loop);
    if (!running) return;
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
    lastT = t;
    cam.az += (goal.az - cam.az) * Math.min(1, dt * 6);
    cam.pol += (goal.pol - cam.pol) * Math.min(1, dt * 6);
    cam.dist += (goal.dist - cam.dist) * Math.min(1, dt * 6);
    cam.target.lerp(goal.target, Math.min(1, dt * 6));
    applyCamera();
    updateAgents(dt, t / 1000);
    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(loop);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  function update() {
    const st = getState();
    if (sig(st) !== structureSig) buildStructure(st);
    if (boardTex) boardTex.dispose();
    boardTex = drawBoard(st);
    if (boardMesh) { boardMesh.material.map = boardTex; boardMesh.material.needsUpdate = true; }
  }

  function refreshLabels() {
    buildStructure(getState());
  }

  buildStructure(getState());
  update();

  return {
    update,
    refreshLabels,
    focusPoint,
    resize,
    setRunning(v) { running = v; },
    resetView() { goal.target.set(0, 0.5, 0); goal.dist = 34; goal.pol = 0.78; goal.az = 0; }
  };
}
