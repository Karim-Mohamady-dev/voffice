/* app wiring: state, events, modals, 3D <-> 2D */
import { STATUSES, AVAIL, LEAD_STAGES, esc, load, save, seed, storageAvailable, uid, nowISO, todayISO, KEY, normalizeState } from './store.js';
import { createOffice } from './scene.js';
import { headerHTML, navHTML, mapHTML, drawerHTML, setBoardFilter, boardFilter, viewToday } from './ui.js';
import { personById, deptById, projectById, arDateTime, emptyBox } from './fmt.js';
import { CLOUD } from './config.js';
import * as SYNC from './sync.js';

const $ = s => document.querySelector(s);
const canvas = $('#scene');
const drawer = $('#drawer');
const navrail = $('#navrail');
const mapEl = $('#map');
const mapRoom = $('#mapRoom');
const modalHost = $('#modalHost');
const toastEl = $('#toast');

let state = load();
function readHash() {
  const h = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (!h) return null;
  const [n, id] = h.split('/');
  const known = ['today', 'map', 'meeting', 'board', 'projects', 'leads', 'settings', 'person', 'dept', 'task', 'project'];
  return known.includes(n) ? { name: n, id } : null;
}
let route = readHash() || { name: state.settings.mode === '2d' ? 'map' : 'today' };

const isMobile = () => window.matchMedia('(max-width: 900px)').matches;

/* first run: pick a sensible mode */
if (!localStorage.getItem(KEY + ':mode-init')) {
  state.settings.mode = isMobile() ? '2d' : '3d';
  if (!readHash()) route = { name: state.settings.mode === '2d' ? 'map' : 'today' };
  try { localStorage.setItem(KEY + ':mode-init', '1'); } catch (e) {}
  save(state);
}

const office = createOffice(canvas, {
  getState: () => state,
  onPick: (hit) => {
    if (!hit) return;
    if (hit.kind === 'person') go('person', hit.id);
    else if (hit.kind === 'dept') go('dept', hit.id);
    else if (hit.kind === 'board') go('board');
    else if (hit.kind === 'reception') go('today');
    else if (hit.kind === 'meeting') go('meeting');
  },
  onHover: () => {}
});

/* ---------- persistence ---------- */
let saveTimer = null;
function commit(msg) {
  const ok = save(state);
  if (SYNC.cloudOn()) SYNC.queuePush();
  if (!ok) toast('تعذر الحفظ: التخزين غير متاح في هذا المتصفح');
  refresh();
  if (msg) toast(msg);
}
function log(text) {
  state.log.unshift({ at: nowISO(), text });
  state.log = state.log.slice(0, 60);
}

/* ---------- rendering ---------- */
function refresh() {
  const h = headerHTML(state);
  $('#coName').textContent = h.name;
  $('#coField').textContent = h.field;
  $('#goals').innerHTML = h.goalsHTML;
  $('#viewMode').value = state.settings.view;

  document.querySelectorAll('.seg-btn').forEach(b => {
    b.setAttribute('aria-pressed', String(b.dataset.mode === state.settings.mode));
  });

  const is2d = state.settings.mode === '2d';
  canvas.classList.toggle('hide', is2d);
  mapEl.classList.toggle('on', is2d);
  office.setRunning(!is2d);
  if (is2d) office.setRunning(false); else { office.setRunning(true); office.resize(); }
  $('#sceneHint').classList.toggle('hide', is2d);

  navrail.innerHTML = navHTML(state, route);
  mapRoom.innerHTML = mapHTML(state);

  if (state.settings.view === 'client') {
    drawer.innerHTML = clientView();
  } else {
    drawer.innerHTML = route.name === 'map' ? '' : drawerHTML(state, route);
  }
  const collapse = route.name === 'map' && state.settings.view !== 'client' && !isMobile();
  drawer.classList.toggle('collapsed', collapse);
  if (isMobile()) drawer.classList.toggle('collapsed', route.name === 'map' && state.settings.view !== 'client');
  drawer.scrollTop = 0;

  office.update();
}

function clientView() {
  const pid = state.settings.clientProjectId;
  const pr = projectById(state, pid) || state.projects[0];
  if (!pr) return `<div class="drawer-head"><div><h2>بوابة العميل</h2></div></div>` + emptyBox('لا مشروع محدد.');
  const all = state.tasks.filter(t => t.projectId === pr.id);
  const done = all.filter(t => t.status === 'done').length;
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;
  return `<div class="drawer-head"><div><h2>${esc(pr.name)}</h2><p>بوابة العميل — عرض فقط</p></div>
      <div class="spacer"></div><button type="button" class="close-x" data-act="close">✕</button></div>
    <div class="mode-banner">معاينة صلاحية العميل: تقدّم التسليم فقط، بدون أسماء داخلية أو ملاحظات أو أرقام.</div>
    <div class="kv"><span class="k">التقدم</span><span>${pct}%</span></div>
    <div class="bar"><i class="done" style="width:${pct}%"></i><i class="todo" style="width:${100 - pct}%"></i></div>
    <div class="sec"><div class="sec-title">ما يتم تسليمه <span class="n">${all.length}</span></div>
      ${all.length ? all.map(t => `<div class="card"><div class="card-top"><span class="card-title">${esc(t.title)}</span></div>
        <div class="card-meta"><span class="chip ${t.status === 'done' ? 'done' : 'gray'}">${t.status === 'done' ? 'تم التسليم' : 'قيد العمل'}</span></div></div>`).join('') : emptyBox('لا مهام.')}
    </div>`;
}

function focusRoute() {
  if (state.settings.mode !== '3d') return;
  const n = route.name;
  if (n === 'person') office.focusPoint('person', route.id);
  else if (n === 'dept') office.focusPoint('dept', route.id);
  else if (n === 'board') office.focusPoint('board');
  else if (n === 'today') office.focusPoint('reception');
  else if (n === 'meeting') office.focusPoint('meeting');
  else office.resetView();
}

function go(name, id) {
  route = { name, id };
  const h = name + (id ? '/' + id : '');
  if (location.hash.replace(/^#/, '') !== h) { try { history.replaceState(null, '', '#' + h); } catch (e) { location.hash = h; } }
  focusRoute();
  refresh();
}

function setPill(text, tone) {
  const el = $('#syncPill');
  if (!el) return;
  el.className = 'sync-pill ' + (tone || '');
  el.querySelector('.txt').textContent = text;
}

/* ---------- toast & modal ---------- */
let toastTimer = null;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2600);
}
function openModal(html) {
  modalHost.innerHTML = `<div class="modal">${html}</div>`;
  modalHost.hidden = false;
}
function closeModal() {
  modalHost.hidden = true;
  modalHost.innerHTML = '';
}
modalHost.addEventListener('click', (e) => { if (e.target === modalHost) closeModal(); });

/* ---------- actions ---------- */
function needOwner() {
  if (state.settings.view !== 'owner') { toast('غير متاح في وضع ' + (state.settings.view === 'team' ? 'الفريق' : 'العميل')); return false; }
  return true;
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const id = el.dataset.id;

  if (act === 'go') { go(el.dataset.route, id); return; }
  if (act === 'close') { go(state.settings.mode === '2d' ? 'map' : 'today'); return; }
  if (act === 'mode') { state.settings.mode = el.dataset.mode; save(state); if (el.dataset.mode === '2d') route = { name: 'map' }; refresh(); return; }
  if (act === 'filter') { setBoardFilter(el.dataset.filter); refresh(); return; }
  if (act === 'modal-close') { closeModal(); return; }

  if (act === 'avail') {
    const p = personById(state, id);
    if (!p) return;
    p.availability = el.dataset.avail;
    log(`تحديث حالة ${p.name}: ${(AVAIL.find(a => a.id === el.dataset.avail) || {}).label}`);
    commit('تم تحديث الحالة');
    return;
  }

  if (act === 'status') {
    const t = state.tasks.find(x => x.id === id);
    if (!t) return;
    const st = el.dataset.status;
    if (st === 'review') { openHandoff(t, 'review'); return; }
    t.status = st;
    if (st === 'done') t.nextOwnerId = null;
    log(`حالة المهمة "${t.title}" → ${(STATUSES.find(s => s.id === st) || {}).label}`);
    commit('تم تحديث الحالة');
    return;
  }

  if (act === 'save-task') {
    const t = state.tasks.find(x => x.id === id);
    if (!t) return;
    const title = $('#fTitle').value.trim();
    if (!title) { toast('العنوان مطلوب'); return; }
    const newOwner = $('#fOwner').value;
    if (newOwner !== t.ownerId) {
      t.handoffs.push({ at: nowISO(), fromId: t.ownerId, toId: newOwner, delivered: 'تحويل مسؤولية المهمة', nextStep: 'استكمال المهمة' });
      t.nextOwnerId = newOwner;
      t.ownerId = newOwner;
    }
    t.title = title;
    t.projectId = $('#fProject').value;
    t.dueDate = $('#fDue').value;
    t.output = $('#fOutput').value;
    log(`تعديل المهمة "${t.title}"`);
    commit('تم الحفظ');
    return;
  }

  if (act === 'handoff') {
    const t = state.tasks.find(x => x.id === id);
    if (t) openHandoff(t, t.status === 'review' ? 'progress' : 'review');
    return;
  }

  if (act === 'handoff-save') {
    const t = state.tasks.find(x => x.id === el.dataset.id);
    if (!t) return;
    const delivered = $('#hDelivered').value.trim();
    if (!delivered) { toast('اكتب ما تم تسليمه'); return; }
    const toId = $('#hNext').value;
    const nextStep = $('#hStep').value.trim();
    const st = $('#hStatus').value;
    t.handoffs.push({ at: nowISO(), fromId: t.ownerId, toId, delivered, nextStep });
    t.nextOwnerId = toId;
    t.status = st;
    if (st === 'done') t.nextOwnerId = null;
    log(`تسليم "${t.title}" إلى ${(personById(state, toId) || {}).name || '—'}`);
    closeModal();
    commit('تم تسجيل التسليم');
    return;
  }

  if (act === 'del-task') {
    const t = state.tasks.find(x => x.id === id);
    if (!t) return;
    if (!confirm('حذف المهمة؟')) return;
    state.tasks = state.tasks.filter(x => x.id !== id);
    log(`حذف المهمة "${t.title}"`);
    commit('تم الحذف');
    go('board');
    return;
  }

  if (act === 'add-task') { openTaskModal(el.dataset.owner, el.dataset.project); return; }
  if (act === 'task-create') {
    const title = $('#nTitle').value.trim();
    if (!title) { toast('العنوان مطلوب'); return; }
    const t = {
      id: uid('t'), title, projectId: $('#nProject').value, ownerId: $('#nOwner').value,
      dueDate: $('#nDue').value, status: 'todo', output: $('#nOutput').value.trim(),
      nextOwnerId: null, handoffs: [], demo: false
    };
    state.tasks.unshift(t);
    log(`مهمة جديدة: ${t.title}`);
    closeModal();
    commit('تمت إضافة المهمة');
    go('task', t.id);
    return;
  }

  if (act === 'add-person') { openPersonModal(el.dataset.dept); return; }
  if (act === 'person-create') {
    const name = $('#pName').value.trim();
    if (!name) { toast('الاسم مطلوب'); return; }
    const p = {
      id: uid('p'), isOwner: false, name, deptId: $('#pDept').value, title: $('#pTitle').value.trim(),
      availability: 'available', responsibilities: $('#pResp').value.split('\n').map(s => s.trim()).filter(Boolean),
      lastUpdate: { text: 'تمت إضافته للفريق.', at: nowISO() }
    };
    state.people.push(p);
    log(`إضافة عضو: ${p.name}`);
    closeModal();
    commit('تمت الإضافة');
    go('person', p.id);
    return;
  }

  if (act === 'person-update') {
    openModal(`<h3>تحديث حالة الشخص</h3><p class="sub">ماذا أنجز أو أين وصل؟</p>
      <div class="field"><label>التحديث</label><textarea id="uText" placeholder="مثال: سلم الحلقة للمراجعة"></textarea></div>
      <div class="btn-row"><button type="button" class="btn primary" data-act="person-update-save" data-id="${id}">حفظ</button>
      <button type="button" class="btn ghost" data-act="modal-close">إلغاء</button></div>`);
    return;
  }
  if (act === 'person-update-save') {
    const p = personById(state, id);
    if (!p) return;
    const text = $('#uText').value.trim();
    if (!text) { toast('اكتب التحديث'); return; }
    p.lastUpdate = { text, at: nowISO() };
    closeModal();
    commit('تم تسجيل التحديث');
    return;
  }

  if (act === 'del-person') {
    if (!needOwner()) return;
    const p = personById(state, id);
    if (!p) return;
    if (!confirm(`حذف ${p.name}؟ مهامه المفتوحة ستُنقل إلى المالك.`)) return;
    state.tasks.forEach(t => { if (t.ownerId === id) { t.ownerId = 'owner'; t.nextOwnerId = 'owner'; } });
    state.people = state.people.filter(x => x.id !== id);
    log(`حذف عضو: ${p.name}`);
    commit('تم الحذف');
    return;
  }

  if (act === 'add-dept') {
    openModal(`<h3>قسم جديد</h3><p class="sub">الاسم يظهر في المكتب والخريطة.</p>
      <div class="field"><label>اسم القسم</label><input id="dName" placeholder="مثال: محتوى"></div>
      <div class="field"><label>دور القسم</label><input id="dFocus" placeholder="ماذا يفعل هذا القسم"></div>
      <div class="btn-row"><button type="button" class="btn primary" data-act="dept-create">إضافة</button>
      <button type="button" class="btn ghost" data-act="modal-close">إلغاء</button></div>`);
    return;
  }
  if (act === 'dept-create') {
    const name = $('#dName').value.trim();
    if (!name) { toast('الاسم مطلوب'); return; }
    const colors = ['#6f7fa8', '#5f9a8b', '#c9a87c', '#b0736a', '#8a8f5f', '#8f7fa6'];
    state.departments.push({ id: uid('d'), name, color: colors[state.departments.length % colors.length], focus: $('#dFocus').value.trim() });
    closeModal();
    commit('تمت إضافة القسم');
    return;
  }
  if (act === 'del-dept') {
    if (!needOwner()) return;
    const d = deptById(state, id);
    if (!d) return;
    if (!confirm(`حذف قسم ${d.name}؟ من فيه سيُنقل إلى أول قسم.`)) return;
    const fallback = state.departments.find(x => x.id !== id);
    state.people.forEach(p => { if (p.deptId === id) p.deptId = fallback ? fallback.id : null; });
    state.departments = state.departments.filter(x => x.id !== id);
    commit('تم حذف القسم');
    return;
  }
  if (act === 'save-depts') {
    if (!needOwner()) return;
    document.querySelectorAll('[data-dept-name]').forEach(inp => {
      const d = deptById(state, inp.dataset.deptName);
      if (d) d.name = inp.value.trim() || d.name;
    });
    document.querySelectorAll('[data-dept-focus]').forEach(inp => {
      const d = deptById(state, inp.dataset.deptFocus);
      if (d) d.focus = inp.value.trim();
    });
    office.refreshLabels();
    commit('تم حفظ الأقسام');
    return;
  }
  if (act === 'save-people') {
    if (!needOwner()) return;
    document.querySelectorAll('[data-person-name]').forEach(inp => {
      const p = personById(state, inp.dataset.personName);
      if (p) p.name = inp.value.trim() || p.name;
    });
    document.querySelectorAll('[data-person-dept]').forEach(selEl => {
      const p = personById(state, selEl.dataset.personDept);
      if (p) p.deptId = selEl.value;
    });
    document.querySelectorAll('[data-person-title]').forEach(inp => {
      const p = personById(state, inp.dataset.personTitle);
      if (p) p.title = inp.value.trim();
    });
    document.querySelectorAll('[data-person-resp]').forEach(inp => {
      const p = personById(state, inp.dataset.personResp);
      if (p) p.responsibilities = inp.value.split('\n').map(s => s.trim()).filter(Boolean);
    });
    office.refreshLabels();
    commit('تم حفظ الفريق');
    return;
  }

  if (act === 'add-project') {
    openModal(`<h3>مشروع جديد</h3>
      <div class="field"><label>اسم المشروع</label><input id="prName" placeholder="مثال: متجر عميل جديد"></div>
      <div class="field"><label>النوع</label><input id="prKind" placeholder="خدمات / يوتيوب / منتجات"></div>
      <div class="btn-row"><button type="button" class="btn primary" data-act="project-create">إضافة</button>
      <button type="button" class="btn ghost" data-act="modal-close">إلغاء</button></div>`);
    return;
  }
  if (act === 'project-create') {
    const name = $('#prName').value.trim();
    if (!name) { toast('الاسم مطلوب'); return; }
    const p = { id: uid('pr'), name, kind: $('#prKind').value.trim() || 'عام' };
    state.projects.push(p);
    closeModal();
    commit('تمت إضافة المشروع');
    go('project', p.id);
    return;
  }
  if (act === 'del-project') {
    if (!needOwner()) return;
    const p = projectById(state, id);
    if (!p) return;
    if (!confirm(`حذف مشروع ${p.name} ومهامه؟`)) return;
    state.tasks = state.tasks.filter(t => t.projectId !== id);
    state.projects = state.projects.filter(x => x.id !== id);
    commit('تم حذف المشروع');
    return;
  }
  if (act === 'save-projects') {
    if (!needOwner()) return;
    document.querySelectorAll('[data-project-name]').forEach(inp => {
      const p = projectById(state, inp.dataset.projectName);
      if (p) p.name = inp.value.trim() || p.name;
    });
    commit('تم حفظ المشاريع');
    return;
  }

  if (act === 'save-company') {
    if (!needOwner()) return;
    state.company.name = $('#cName').value.trim() || 'شركتي';
    state.company.field = $('#cField').value.trim();
    state.company.goals = [$('#g0').value.trim(), $('#g1').value.trim(), $('#g2').value.trim()].filter(Boolean);
    state.company.salesGoal = $('#cSales').checked;
    state.company.leadsVisible = $('#cLeads').checked;
    commit('تم حفظ بيانات الشركة');
    return;
  }
  if (act === 'save-client-project') {
    state.settings.clientProjectId = $('#clientProject').value;
    commit('تم الحفظ');
    return;
  }

  if (act === 'add-lead') {
    if (!needOwner()) return;
    const name = $('#lName').value.trim();
    if (!name) { toast('الاسم مطلوب'); return; }
    state.leads.unshift({ id: uid('l'), name, contact: 'غير مسجل', source: $('#lSource').value.trim() || 'غير معروف', stage: 'جديد', nextFollowUp: $('#lNext').value, notes: $('#lNotes').value.trim(), demo: false });
    commit('تمت إضافة العميل');
    return;
  }
  if (act === 'del-lead') {
    if (!needOwner()) return;
    state.leads = state.leads.filter(l => l.id !== id);
    commit('تم الحذف');
    return;
  }

  if (act === 'signout') { if (confirm('تسجيل الخروج من هذا الجهاز؟')) SYNC.signOutNow(); return; }

  if (act === 'export') {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `voffice-backup-${todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('تم تصدير النسخة');
    return;
  }
  if (act === 'import') { $('#importFile').click(); return; }
  if (act === 'reset') {
    if (!needOwner()) return;
    if (!confirm('إعادة الطلبات المقترحة؟ سيتم استبدال كل ما عدلته.')) return;
    state = seed();
    save(state);
    refresh();
    toast('تمت إعادة الطلبات المقترحة');
    return;
  }
});

document.addEventListener('change', (e) => {
  const selEl = e.target.closest('[data-act="lead-stage"]');
  if (selEl) {
    const l = state.leads.find(x => x.id === selEl.dataset.id);
    if (l) { l.stage = selEl.value; commit('تم تحديث المرحلة'); }
    return;
  }
  if (e.target.id === 'viewMode') {
    state.settings.view = e.target.value;
    save(state);
    refresh();
    return;
  }
  if (e.target.id === 'importFile' && e.target.files && e.target.files[0]) {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || !Array.isArray(data.tasks)) throw new Error('bad file');
        state = Object.assign(seed(), data);
        save(state);
        refresh();
        toast('تم استيراد النسخة');
      } catch (err) {
        toast('الملف غير صالح');
      }
    };
    reader.readAsText(file);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modalHost.hidden) closeModal();
});

/* ---------- modals ---------- */
function openHandoff(t, defaultStatus) {
  openModal(`<h3>تسليم المهمة</h3><p class="sub">${esc(t.title)}</p>
    <div class="field"><label>ماذا سلّمت؟</label><textarea id="hDelivered" placeholder="مثال: فيديو نهائي + وصف جاهز"></textarea></div>
    <div class="field"><label>من يملك الخطوة التالية؟</label>
      <select id="hNext">${state.people.map(p => `<option value="${p.id}" ${p.id === (t.nextOwnerId || t.ownerId) ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
    <div class="field"><label>الخطوة التالية</label><input id="hStep" placeholder="مثال: مراجعة نهائية ثم الرفع"></div>
    <div class="field"><label>الحالة بعد التسليم</label>
      <select id="hStatus">${STATUSES.map(s => `<option value="${s.id}" ${s.id === defaultStatus ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select></div>
    <div class="btn-row"><button type="button" class="btn primary" data-act="handoff-save" data-id="${t.id}">تسجيل التسليم</button>
    <button type="button" class="btn ghost" data-act="modal-close">إلغاء</button></div>`);
}

function openTaskModal(ownerId, projectId) {
  openModal(`<h3>مهمة جديدة</h3><p class="sub">عنوان واضح + مسؤول واحد + موعد + ناتج مطلوب.</p>
    <div class="field"><label>العنوان</label><input id="nTitle" placeholder="مثال: مراجعة حلقة الأسبوع"></div>
    <div class="grid2">
      <div class="field"><label>المشروع</label><select id="nProject">${state.projects.map(p => `<option value="${p.id}" ${p.id === projectId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
      <div class="field"><label>المسؤول</label><select id="nOwner">${state.people.map(p => `<option value="${p.id}" ${p.id === ownerId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label>تاريخ التسليم</label><input id="nDue" type="date" value="${todayISO()}"></div>
    <div class="field"><label>الناتج المطلوب</label><textarea id="nOutput" placeholder="ما يجب أن يكون جاهزًا عند التسليم"></textarea></div>
    <div class="btn-row"><button type="button" class="btn primary" data-act="task-create">إضافة</button>
    <button type="button" class="btn ghost" data-act="modal-close">إلغاء</button></div>`);
}

function openPersonModal(deptId) {
  openModal(`<h3>عضو جديد في الفريق</h3><p class="sub">دور فقط — بدون اسم شخص حقيقي.</p>
    <div class="field"><label>الاسم أو الدور</label><input id="pName" placeholder="مثال: منسق نشر"></div>
    <div class="grid2">
      <div class="field"><label>القسم</label><select id="pDept">${state.departments.map(d => `<option value="${d.id}" ${d.id === deptId ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}</select></div>
      <div class="field"><label>المسمى</label><input id="pTitle" placeholder="مثال: تشغيل"></div>
    </div>
    <div class="field"><label>المسؤوليات (سطر لكل واحدة)</label><textarea id="pResp" placeholder="جدولة النشر&#10;تحديث حالة المهام"></textarea></div>
    <div class="btn-row"><button type="button" class="btn primary" data-act="person-create">إضافة</button>
    <button type="button" class="btn ghost" data-act="modal-close">إلغاء</button></div>`);
}

/* ---------- boot ---------- */
window.addEventListener('resize', () => office.resize());
document.fonts && document.fonts.ready.then(() => office.refreshLabels());
window.addEventListener('storage', (e) => {
  if (e.key === KEY && e.newValue) {
    try { state = JSON.parse(e.newValue); refresh(); } catch (err) {}
  }
});

window.addEventListener('hashchange', () => {
  const r = readHash();
  if (r && (r.name !== route.name || r.id !== route.id)) { route = r; refresh(); }
});

refresh();
focusRoute();
if (!storageAvailable()) toast('التخزين غير متاح: التغييرات لن تُحفظ');
const pillEl = document.getElementById('syncPill');
if (pillEl) {
  pillEl.style.cursor = 'pointer';
  pillEl.title = 'اضغط للدخول بالحساب';
  pillEl.addEventListener('click', () => { SYNC.openSignIn(); });
}
SYNC.initSync({
  cfg: CLOUD,
  getState: () => state,
  setState: (next) => { state = next; },
  onRemote: () => { save(state); refresh(); },
  onStatus: (text, tone) => setPill(text, tone)
}).then((res) => {
  if (res && res.mode === 'cloud') {
    const before = state.version || 1;
    state = normalizeState(state);   // a row saved by an older build gets the current orders
    save(state);
    refresh();
    focusRoute();
    if ((state.version || 1) > before) SYNC.queuePush();
  }
});

window.__voffice = { get state() { return state; }, refresh, go };
