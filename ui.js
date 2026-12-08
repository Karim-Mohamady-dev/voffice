/* header, navigation, map, today / board / meeting views, drawer dispatcher */
import { STATUSES, esc, todayISO } from './store.js';
import {
  openTasks, personById, deptById, projectById, tasksOfPerson, taskRow, statusChip,
  avatarHTML, dueText, longToday, daysFromToday, emptyBox, availChip, initials
} from './fmt.js';
import { viewPerson, viewDept, viewTask, viewProjects, viewProject, viewLeads, viewSettings } from './views.js';
import { ZONE_SLOTS, MEETING, RECEPTION, ROOM } from './scene.js';

export let boardFilter = 'all';
export function setBoardFilter(f) { boardFilter = f; }

const byDue = (a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'));

export function headerHTML(state) {
  const goals = state.company.goals.filter(Boolean);
  return {
    name: state.company.name || 'شركتي',
    field: state.company.field || '',
    goalsHTML: goals.map((g, i) => `<span class="goal-chip" title="${i === 0 ? 'الأولوية الأولى' : ''}">${i === 0 ? '① ' : ''}${esc(g)}</span>`).join('')
  };
}

export function navHTML(state, route) {
  const { overdue, dueToday, waiting } = todayGroups(state);
  const todayCount = new Set([...overdue, ...dueToday, ...waiting].map(t => t.id)).size;
  const leadsOpen = state.leads.filter(l => l.stage !== 'تم البيع' && l.stage !== 'لم يكتمل').length;
  const view = state.settings.view;
  const item = (label, routeName, id, count, hot, dot) => {
    const active = route.name === routeName && (id ? route.id === id : true);
    return `<button type="button" class="nav-item" data-act="go" data-route="${routeName}"${id ? ` data-id="${id}"` : ''} ${active ? 'aria-current="true"' : ''}>
      ${dot ? `<span class="nav-dot" style="background:${dot}"></span>` : ''}<span>${esc(label)}</span>
      ${count ? `<span class="nav-count ${hot ? 'hot' : ''}">${count}</span>` : ''}
    </button>`;
  };
  let html = item('اليوم', 'today', null, todayCount, true);
  html += item('الخريطة', 'map');
  html += `<div class="nav-group">الأقسام</div>`;
  state.departments.forEach(d => {
    const n = state.people.filter(p => p.deptId === d.id).length;
    html += item(d.name, 'dept', d.id, n, false, d.color);
  });
  html += `<div class="nav-group">العمل</div>`;
  html += item('قاعة الاجتماعات', 'meeting');
  html += item('لوحة المهام', 'board', null, openTasks(state).length);
  html += item('المشاريع', 'projects', null, state.projects.length);
  if (view === 'owner' && state.company.salesGoal && state.company.leadsVisible) html += item('العملاء المحتملون', 'leads', null, leadsOpen);
  if (view === 'owner') html += item('الإعدادات', 'settings');
  return html;
}

function zoneBox(x, z, w, d) {
  return `left:${((x + ROOM.w / 2) / ROOM.w) * 100}%;top:${((z + ROOM.d / 2) / ROOM.d) * 100}%;width:${(w / ROOM.w) * 100}%;height:${(d / ROOM.d) * 100}%`;
}

export function mapHTML(state) {
  let html = '';
  state.departments.forEach((d, i) => {
    const slot = ZONE_SLOTS[i % ZONE_SLOTS.length];
    const people = state.people.filter(p => p.deptId === d.id);
    const open = people.reduce((n, p) => n + tasksOfPerson(state, p.id).length, 0);
    html += `<button type="button" class="map-zone" data-act="go" data-route="dept" data-id="${d.id}" style="${zoneBox(slot.x, slot.z, slot.w, slot.d)}">
      <b>${esc(d.name)}</b><span>${people.length} شخص · ${open} مهمة</span>
      <span class="people">${people.map(p => `<span class="dot" style="background:${d.color};opacity:${p.availability === 'available' ? 1 : 0.45}"></span>`).join('')}</span>
    </button>`;
  });
  html += `<button type="button" class="map-zone" data-act="go" data-route="meeting" style="${zoneBox(MEETING.x, MEETING.z, MEETING.w, MEETING.d)}">
    <b>قاعة الاجتماعات</b><span>مراجعة اليوم</span></button>`;
  html += `<button type="button" class="map-zone" data-act="go" data-route="today" style="${zoneBox(RECEPTION.x, RECEPTION.z, 4.6, 3.2)}">
    <b>الاستقبال</b><span>لوحة اليوم</span></button>`;
  html += `<button type="button" class="map-zone" data-act="go" data-route="board" style="${zoneBox(0, -8.2, 7.6, 1.4)}">
    <b>لوحة المهام</b><span>${openTasks(state).length} مهمة مفتوحة</span></button>`;
  return html;
}

export function todayGroups(state) {
  const open = openTasks(state);
  const today = todayISO();
  const overdue = open.filter(t => t.dueDate && t.dueDate < today).sort(byDue);
  const dueToday = open.filter(t => t.dueDate === today).sort(byDue);
  const waiting = open.filter(t => t.nextOwnerId === 'owner').sort(byDue);
  return { open, overdue, dueToday, waiting };
}

function group(title, items, emptyText) {
  return `<div class="group">
    <div class="group-head">${esc(title)}<span class="n">${items.length}</span></div>
    <div class="group-body">${items.length ? items.map(t => taskRow(stateRef, t)).join('') : emptyBox(emptyText)}</div>
  </div>`;
}
let stateRef = null;

export function viewToday(state) {
  stateRef = state;
  const { open, overdue, dueToday, waiting } = todayGroups(state);
  const doneWeek = state.tasks.filter(t => t.status === 'done').length;
  return `<div class="drawer-head">
      <div><h2>اليوم</h2><p>${esc(longToday())}</p></div>
      <div class="spacer"></div>
      <button type="button" class="close-x" data-act="close" aria-label="إغلاق">✕</button>
    </div>
    <div class="row-line" style="gap:6px;margin-bottom:10px">
      <span class="chip gray">${open.length} مهمة مفتوحة</span>
      <span class="chip ${overdue.length ? 'bad' : 'gray'}">${overdue.length} متأخر</span>
      <span class="chip gray">${waiting.length} بانتظارك</span>
      <span class="chip done">${doneWeek} مكتمل</span>
    </div>
    ${state.settings.seenIntro ? '' : `<div class="note"><b>طلبات مقترحة:</b> دي طلبات مبنية على شغلك الحالي (Payhip، Gumroad، القنوات، صفحة الكورس، صفقة ودوبيزل، تقديمات إسلام)، والأشخاص أدوار مش أسماء. كل حاجة قابلة للتعديل أو الحذف من الإعدادات.</div>`}
    <div class="sec">
      ${group('متأخر', overdue, 'لا متأخرات.')}
      ${group('مستحق اليوم', dueToday, 'لا شيء مستحق اليوم.')}
      ${group('بانتظار المالك', waiting, 'لا شيء بانتظارك.')}
    </div>
    <div class="btn-row">
      <button type="button" class="btn primary" data-act="add-task">مهمة جديدة</button>
      <button type="button" class="btn" data-act="go" data-route="meeting">مراجعة اليوم</button>
    </div>`;
}

export function viewMeeting(state) {
  stateRef = state;
  const { overdue, dueToday, waiting, open } = todayGroups(state);
  const done = state.tasks.filter(t => t.status === 'done');
  const goals = state.company.goals.filter(Boolean);
  const top = [...overdue, ...dueToday].slice(0, 5);
  const peopleLoad = state.people.map(p => ({ p, n: tasksOfPerson(state, p.id).length })).sort((a, b) => b.n - a.n);
  return `<div class="drawer-head">
      <div><h2>مراجعة اليوم</h2><p>قاعة الاجتماعات · ${esc(longToday())}</p></div>
      <div class="spacer"></div>
      <button type="button" class="close-x" data-act="close" aria-label="إغلاق">✕</button>
    </div>
    <div class="sec">
      <div class="sec-title">الصورة العامة</div>
      <div class="kv"><span class="k">مهام مفتوحة</span><span>${open.length}</span></div>
      <div class="kv"><span class="k">متأخرة</span><span>${overdue.length}</span></div>
      <div class="kv"><span class="k">مستحقة اليوم</span><span>${dueToday.length}</span></div>
      <div class="kv"><span class="k">بانتظار قرارك</span><span>${waiting.length}</span></div>
      <div class="kv"><span class="k">مكتملة</span><span>${done.length}</span></div>
    </div>
    <div class="sec">
      <div class="sec-title">أولويات العمل</div>
      ${goals.map((g, i) => `<div class="kv"><span class="k">${i + 1}</span><span>${esc(g)}</span></div>`).join('') || emptyBox('لم تحدد أولويات بعد.')}
    </div>
    <div class="sec">
      <div class="sec-title">أهم ما يحتاج انتباهك <span class="n">${top.length}</span></div>
      ${top.length ? top.map(t => taskRow(state, t)).join('') : emptyBox('لا شيء متأخر أو مستحق اليوم.')}
    </div>
    <div class="sec">
      <div class="sec-title">توزيع الحمل</div>
      ${peopleLoad.map(x => `<div class="kv"><span class="k">${esc(x.p.name)}</span><span>${x.n} مهمة</span></div>`).join('')}
    </div>`;
}

export function viewBoard(state) {
  stateRef = state;
  const filters = [{ id: 'all', label: 'الكل' }, ...STATUSES.map(s => ({ id: s.id, label: s.label }))];
  const items = state.tasks.filter(t => boardFilter === 'all' || t.status === boardFilter).sort(byDue);
  return `<div class="drawer-head">
      <div><h2>لوحة المهام</h2><p>${state.tasks.length} مهمة · ${openTasks(state).length} مفتوحة</p></div>
      <div class="spacer"></div>
      <button type="button" class="close-x" data-act="close" aria-label="إغلاق">✕</button>
    </div>
    <div class="btn-row" style="margin-bottom:10px">
      ${filters.map(f => `<button type="button" class="btn sm ${boardFilter === f.id ? 'active' : ''}" data-act="filter" data-filter="${f.id}">${esc(f.label)}</button>`).join('')}
    </div>
    ${items.length ? items.map(t => taskRow(state, t)).join('') : emptyBox('لا مهام بهذه الحالة.')}
    <div class="btn-row"><button type="button" class="btn primary" data-act="add-task">مهمة جديدة</button></div>`;
}

export function viewClientPortal(state) {
  const pid = state.settings.clientProjectId;
  const pr = projectById(state, pid) || state.projects[0];
  if (!pr) return `<div class="drawer-head"><div><h2>بوابة العميل</h2></div></div>` + emptyBox('لا مشروع محدد.');
  const all = state.tasks.filter(t => t.projectId === pr.id);
  const done = all.filter(t => t.status === 'done').length;
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;
  return `<div class="drawer-head">
      <div><h2>${esc(pr.name)}</h2><p>بوابة العميل — عرض فقط</p></div>
      <div class="spacer"></div>
      <button type="button" class="close-x" data-act="close" aria-label="إغلاق">✕</button>
    </div>
    <div class="mode-banner">هذه معاينة لصلاحية العميل: تقدّم التسليم فقط، بدون أسماء داخلية أو ملاحظات أو مبالغ.</div>
    <div class="kv"><span class="k">التقدم</span><span>${pct}%</span></div>
    <div class="bar"><i class="done" style="width:${pct}%"></i><i class="todo" style="width:${100 - pct}%"></i></div>
    <div class="sec">
      <div class="sec-title">ما يتم تسليمه <span class="n">${all.length}</span></div>
      ${all.length ? all.map(t => `<div class="card">
        <div class="card-top"><span class="card-title">${esc(t.title)}</span></div>
        <div class="card-meta"><span class="chip ${t.status === 'done' ? 'done' : 'gray'}">${t.status === 'done' ? 'تم التسليم' : 'قيد العمل'}</span><span class="chip gray">${esc(dueText(t.dueDate))}</span></div>
      </div>`).join('') : emptyBox('لا مهام في هذا المشروع.')}
    </div>`;
}

export function drawerHTML(state, route) {
  switch (route.name) {
    case 'today': return viewToday(state);
    case 'meeting': return viewMeeting(state);
    case 'board': return viewBoard(state);
    case 'person': return viewPerson(state, route.id);
    case 'dept': return viewDept(state, route.id);
    case 'task': return viewTask(state, route.id);
    case 'projects': return viewProjects(state);
    case 'project': return viewProject(state, route.id);
    case 'leads': return viewLeads(state);
    case 'settings': return viewSettings(state);
    case 'map': return '';
    default: return viewToday(state);
  }
}
