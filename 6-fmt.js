/* small shared helpers for rendering */
import { STATUSES, AVAIL, esc, todayISO } from './store.js';

export const statusOf = id => STATUSES.find(s => s.id === id) || STATUSES[0];
export const availOf = id => AVAIL.find(a => a.id === id) || AVAIL[0];

export const personById = (state, id) => state.people.find(p => p.id === id);
export const deptById = (state, id) => state.departments.find(d => d.id === id);
export const projectById = (state, id) => state.projects.find(p => p.id === id);

export const openTasks = state => state.tasks.filter(t => t.status !== 'done');
export const tasksOfPerson = (state, id) => state.tasks.filter(t => t.ownerId === id && t.status !== 'done');
export const tasksOfDept = (state, deptId) => {
  const ids = state.people.filter(p => p.deptId === deptId).map(p => p.id);
  return state.tasks.filter(t => ids.includes(t.ownerId) && t.status !== 'done');
};

export function daysFromToday(isoDate) {
  if (!isoDate) return null;
  const a = new Date(isoDate + 'T00:00:00');
  const b = new Date(todayISO() + 'T00:00:00');
  return Math.round((a - b) / 86400000);
}

export function dueText(isoDate) {
  const d = daysFromToday(isoDate);
  if (d === null) return 'بدون موعد';
  if (d === 0) return 'اليوم';
  if (d === 1) return 'غدًا';
  if (d === -1) return 'متأخر يوم';
  if (d < -1) return `متأخر ${Math.abs(d)} يوم`;
  if (d > 1 && d < 8) return `بعد ${d} أيام`;
  return arDate(isoDate);
}

export function arDate(isoDate) {
  if (!isoDate) return '—';
  try {
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' }).format(new Date(isoDate + 'T00:00:00'));
  } catch (e) { return isoDate; }
}

export function arDateTime(isoTs) {
  if (!isoTs) return '—';
  try {
    const d = new Date(isoTs);
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(d);
  } catch (e) { return '—'; }
}

export function longToday() {
  try {
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  } catch (e) { return todayISO(); }
}

export const initials = name => String(name || '؟').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('');

export function avatarHTML(state, personId, size = 20) {
  const p = personById(state, personId);
  const dept = p ? deptById(state, p.deptId) : null;
  const color = dept ? dept.color : '#6f7fa8';
  const title = p ? p.name : 'بدون مسؤول';
  return `<span class="avatar-mini" style="width:${size}px;height:${size}px;background:${color}" title="${esc(title)}">${esc(initials(p ? p.name : '؟'))}</span>`;
}

export function statusChip(status) {
  const s = statusOf(status);
  return `<span class="chip ${s.id}">${esc(s.label)}</span>`;
}

export function availChip(a) {
  const v = availOf(a);
  return `<span class="chip gray"><span class="dot" style="background:${v.color}"></span>${esc(v.label)}</span>`;
}

export function ownerLine(state, t) {
  const p = personById(state, t.ownerId);
  return `<span class="row-line" style="margin:0">${avatarHTML(state, t.ownerId)} ${esc(p ? p.name : 'بدون مسؤول')}</span>`;
}

export function taskRow(state, t, opts = {}) {
  const pr = projectById(state, t.projectId);
  const d = daysFromToday(t.dueDate);
  const late = d !== null && d < 0 && t.status !== 'done';
  return `<div class="card click" data-act="go" data-route="task" data-id="${t.id}">
    <div class="card-top">
      <span class="card-title">${esc(t.title)}</span>
    </div>
    <div class="card-meta">
      ${statusChip(t.status)}
      ${pr ? `<span class="chip gray">${esc(pr.name)}</span>` : ''}
      <span class="chip ${late ? 'bad' : 'gray'}">${esc(dueText(t.dueDate))}</span>
    </div>
    ${opts.showOwner !== false ? `<div class="row-line">${avatarHTML(state, t.ownerId)}<span>${esc((personById(state, t.ownerId) || {}).name || 'بدون مسؤول')}</span></div>` : ''}
  </div>`;
}

export function emptyBox(text) {
  return `<p class="empty">${esc(text)}</p>`;
}
