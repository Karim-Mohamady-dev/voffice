/* drawer views: person, department, task, projects, leads, settings */
import { STATUSES, AVAIL, LEAD_STAGES, INTEGRATIONS, PALETTE, esc, todayISO, storageAvailable } from './store.js';
import { accountEmail, cloudOn } from './sync.js';
import {
  personById, deptById, projectById, tasksOfPerson, tasksOfDept, taskRow, statusChip, availChip,
  avatarHTML, dueText, arDate, arDateTime, emptyBox, initials, statusOf
} from './fmt.js';

const sel = (a, b) => (String(a) === String(b) ? 'selected' : '');
const check = v => (v ? 'checked' : '');

function head(title, sub, extra = '') {
  return `<div class="drawer-head">
    <div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
    <div class="spacer"></div>${extra}
    <button type="button" class="close-x" data-act="close" aria-label="إغلاق">✕</button>
  </div>`;
}

export function viewPerson(state, id) {
  const p = personById(state, id);
  if (!p) return head('شخص غير موجود', '') + emptyBox('تم حذف هذا الشخص.');
  const dept = deptById(state, p.deptId);
  const list = tasksOfPerson(state, p.id);
  return `${head(p.name, `${p.title || ''}${dept ? ' · ' + dept.name : ''}`,
    `<span class="avatar-lg" style="background:${dept ? dept.color : '#6f7fa8'}">${esc(initials(p.name))}</span>`)}
    <div class="sec">
      <div class="sec-title">الحالة الآن ${availChip(p.availability)}</div>
      <div class="btn-row" style="margin-top:2px">
        ${AVAIL.map(a => `<button type="button" class="btn sm ${p.availability === a.id ? 'active' : ''}" data-act="avail" data-id="${p.id}" data-avail="${a.id}">${esc(a.label)}</button>`).join('')}
      </div>
    </div>
    <div class="sec">
      <div class="sec-title">المسؤوليات</div>
      ${(p.responsibilities && p.responsibilities.length)
        ? `<ul style="margin:0;padding-inline-start:18px;font-size:12.5px;color:#c6c2ba">${p.responsibilities.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`
        : emptyBox('لا مسؤوليات مسجلة.')}
    </div>
    <div class="sec">
      <div class="sec-title">المهام الحالية <span class="n">${list.length}</span></div>
      ${list.length ? list.map(t => taskRow(state, t, { showOwner: false })).join('') : emptyBox('لا مهام مفتوحة لهذا الشخص.')}
    </div>
    <div class="sec">
      <div class="sec-title">آخر تحديث</div>
      <div class="note">${esc((p.lastUpdate && p.lastUpdate.text) || 'لا يوجد تحديث بعد.')}
        <div style="margin-top:4px;font-size:10.5px">${esc(arDateTime(p.lastUpdate && p.lastUpdate.at))}</div>
      </div>
      <div class="btn-row">
        <button type="button" class="btn sm" data-act="person-update" data-id="${p.id}">تسجيل تحديث</button>
        <button type="button" class="btn sm" data-act="add-task" data-owner="${p.id}">مهمة جديدة لهذا الشخص</button>
      </div>
    </div>`;
}

export function viewDept(state, id) {
  const d = deptById(state, id);
  if (!d) return head('قسم غير موجود', '') + emptyBox('تم حذف هذا القسم.');
  const people = state.people.filter(p => p.deptId === d.id);
  const list = tasksOfDept(state, d.id);
  return `${head(d.name, d.focus || 'قسم', `<span class="avatar-lg" style="background:${d.color}">${esc(d.name.slice(0, 2))}</span>`)}
    <div class="sec">
      <div class="sec-title">الفريق <span class="n">${people.length}</span></div>
      ${people.length ? people.map(p => `<div class="card click" data-act="go" data-route="person" data-id="${p.id}">
        <div class="card-top"><span class="card-title">${esc(p.name)}</span><span class="spacer" style="margin-inline-start:auto">${availChip(p.availability)}</span></div>
        <div class="card-meta">${esc(p.title || '')} · ${tasksOfPerson(state, p.id).length} مهمة مفتوحة</div>
      </div>`).join('') : emptyBox('لا أحد في هذا القسم.')}
      <div class="btn-row"><button type="button" class="btn sm" data-act="add-person" data-dept="${d.id}">إضافة شخص لهذا القسم</button></div>
    </div>
    <div class="sec">
      <div class="sec-title">مهام القسم المفتوحة <span class="n">${list.length}</span></div>
      ${list.length ? list.map(t => taskRow(state, t)).join('') : emptyBox('لا مهام مفتوحة في هذا القسم.')}
    </div>`;
}

export function viewTask(state, id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return head('مهمة غير موجودة', '') + emptyBox('تم حذف هذه المهمة.');
  const owner = personById(state, t.ownerId);
  const nextOwner = personById(state, t.nextOwnerId);
  const handoffs = (t.handoffs || []).slice().reverse();
  return `${head(t.title, 'تفاصيل المهمة')}
    <div class="field"><label>العنوان</label><input id="fTitle" value="${esc(t.title)}"></div>
    <div class="grid2">
      <div class="field"><label>المشروع</label><select id="fProject">${state.projects.map(p => `<option value="${p.id}" ${sel(p.id, t.projectId)}>${esc(p.name)}</option>`).join('')}</select></div>
      <div class="field"><label>تاريخ التسليم</label><input id="fDue" type="date" value="${esc(t.dueDate || '')}"></div>
    </div>
    <div class="field"><label>المسؤول الوحيد</label><select id="fOwner">${state.people.map(p => `<option value="${p.id}" ${sel(p.id, t.ownerId)}>${esc(p.name)}</option>`).join('')}</select></div>
    <div class="field"><label>الناتج المطلوب</label><textarea id="fOutput">${esc(t.output || '')}</textarea></div>
    <div class="field"><label>الحالة</label>
      <div class="btn-row" style="margin-top:0">
        ${STATUSES.map(s => `<button type="button" class="btn sm ${t.status === s.id ? 'active' : ''}" data-act="status" data-id="${t.id}" data-status="${s.id}">${esc(s.label)}</button>`).join('')}
      </div>
    </div>
    <div class="btn-row">
      <button type="button" class="btn primary" data-act="save-task" data-id="${t.id}">حفظ التعديلات</button>
      <button type="button" class="btn" data-act="handoff" data-id="${t.id}">تسليم لخطوة تالية</button>
    </div>
    <div class="sec">
      <div class="sec-title">الملكية والخطوة التالية</div>
      <div class="kv"><span class="k">المسؤول الحالي</span><span>${esc(owner ? owner.name : 'بدون مسؤول')}</span></div>
      <div class="kv"><span class="k">صاحب الخطوة التالية</span><span>${esc(nextOwner ? nextOwner.name : (owner ? owner.name : '—'))}</span></div>
      <div class="kv"><span class="k">التسليم</span><span>${esc(dueText(t.dueDate))}</span></div>
    </div>
    <div class="sec">
      <div class="sec-title">سجل التسليم <span class="n">${handoffs.length}</span></div>
      ${handoffs.length ? handoffs.map(h => `<div class="handoff">
        <div class="who">${esc((personById(state, h.fromId) || {}).name || '—')} ← ${esc((personById(state, h.toId) || {}).name || '—')}</div>
        <div>سلّم: ${esc(h.delivered || '—')}</div>
        <div>الخطوة التالية: ${esc(h.nextStep || '—')}</div>
        <div style="font-size:10.5px;color:#717b87">${esc(arDateTime(h.at))}</div>
      </div>`).join('') : emptyBox('لا يوجد تسليم مسجل بعد.')}
    </div>
    <div class="btn-row">
      <button type="button" class="btn warn" data-act="del-task" data-id="${t.id}">حذف المهمة</button>
    </div>`;
}

export function viewProjects(state) {
  const rows = state.projects.map(p => {
    const all = state.tasks.filter(t => t.projectId === p.id);
    const done = all.filter(t => t.status === 'done').length;
    const open = all.length - done;
    const pct = all.length ? Math.round((done / all.length) * 100) : 0;
    const seg = STATUSES.map(s => {
      const n = all.filter(t => t.status === s.id).length;
      return n ? `<i class="${s.id}" style="width:${(n / all.length) * 100}%"></i>` : '';
    }).join('');
    return `<div class="card click" data-act="go" data-route="project" data-id="${p.id}">
      <div class="card-top"><span class="card-title">${esc(p.name)}</span><span class="chip gray" style="margin-inline-start:auto">${esc(p.kind || '')}</span></div>
      <div class="card-meta">${open} مهمة مفتوحة · ${done} مكتملة · ${pct}%</div>
      <div class="bar">${seg || '<i class="todo" style="width:100%"></i>'}</div>
    </div>`;
  }).join('');
  return `${head('المشاريع', `${state.projects.length} مشروع`)}
    ${rows || emptyBox('لا مشاريع.')}
    <div class="btn-row"><button type="button" class="btn sm" data-act="add-project">مشروع جديد</button></div>`;
}

export function viewProject(state, id) {
  const p = projectById(state, id);
  if (!p) return head('مشروع غير موجود', '') + emptyBox('تم حذف هذا المشروع.');
  const all = state.tasks.filter(t => t.projectId === p.id);
  const groups = STATUSES.map(s => ({ s, items: all.filter(t => t.status === s.id) }));
  return `${head(p.name, p.kind || 'مشروع')}
    <div class="btn-row" style="margin-bottom:10px">
      <button type="button" class="btn sm primary" data-act="add-task" data-project="${p.id}">مهمة جديدة</button>
    </div>
    ${groups.map(g => `<div class="group">
      <div class="group-head">${esc(g.s.label)}<span class="n">${g.items.length}</span></div>
      <div class="group-body">${g.items.length ? g.items.map(t => taskRow(state, t)).join('') : emptyBox('لا شيء هنا.')}</div>
    </div>`).join('')}`;
}

export function viewLeads(state) {
  const leads = state.leads;
  const open = leads.filter(l => l.stage !== 'تم البيع' && l.stage !== 'لم يكتمل').length;
  return `${head('سجل العملاء المحتملين', `${leads.length} عميل · ${open} مفتوح`)}
    <div class="note">مفيش عملاء محتملين مسجلين لحد الآن — ضيف أول عميل من تحت. المراحل قابلة للتغيير من نفس المكان.</div>
    ${leads.length ? leads.map(l => {
      const d = l.nextFollowUp ? dueText(l.nextFollowUp) : 'بدون موعد';
      return `<div class="lead-row">
        <div>
          <div class="nm">${esc(l.name)}</div>
          <div class="sub">${esc(l.source || '—')} · متابعة: ${esc(d)}${l.notes ? ' · ' + esc(l.notes) : ''}</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          <select data-act="lead-stage" data-id="${l.id}">
            ${LEAD_STAGES.map(s => `<option value="${esc(s)}" ${sel(s, l.stage)}>${esc(s)}</option>`).join('')}
          </select>
          <button type="button" class="btn sm" data-act="del-lead" data-id="${l.id}" title="حذف">✕</button>
        </div>
      </div>`;
    }).join('') : emptyBox('لا عملاء محتملين.')}
    <div class="sec">
      <div class="sec-title">إضافة عميل محتمل</div>
      <div class="field"><label>الاسم أو الوصف</label><input id="lName" placeholder="مثال: عيادة أسنان — القاهرة"></div>
      <div class="grid2">
        <div class="field"><label>المصدر</label><input id="lSource" placeholder="فيسبوك / توصية / واتساب"></div>
        <div class="field"><label>متابعة في</label><input id="lNext" type="date" value="${esc(todayISO())}"></div>
      </div>
      <div class="field"><label>ملاحظات</label><textarea id="lNotes" placeholder="ما يريده العميل والميزانية"></textarea></div>
      <div class="btn-row"><button type="button" class="btn primary" data-act="add-lead">إضافة</button></div>
    </div>`;
}

export function viewSettings(state) {
  const c = state.company;
  const acct = accountEmail();
  return `${head('الإعدادات', 'كل شيء هنا قابل للتعديل والحذف')}
    <div class="sec">
      <div class="sec-title">الحساب والمزامنة</div>
      ${acct
        ? `<div class="kv"><span class="k">مسجّل الدخول</span><span>${esc(acct)}</span></div>
           <div class="note">البيانات محفوظة في السحابة وتظهر على أي جهاز تسجّل فيه بنفس الحساب. النسخة المحلية تبقى للتخزين المؤقت.</div>
           <div class="btn-row"><button type="button" class="btn sm" data-act="signout">تسجيل الخروج</button></div>`
        : `<div class="note">${cloudOn() ? 'تعمل الآن بنسخة هذا الجهاز فقط. اضغط على حالة المزامنة بالأعلى (أو هنا) للدخول بالحساب.' : 'نسخة هذا الجهاز فقط — لا يوجد اتصال بخادم.'}</div>`}
    </div>
    <div class="sec">
      <div class="sec-title">الشركة</div>
      <div class="field"><label>اسم الشركة</label><input id="cName" value="${esc(c.name)}"><div class="hint">اسم محايد مبدئي — غيّره لاسمك الحقيقي.</div></div>
      <div class="field"><label>مجال العمل</label><input id="cField" value="${esc(c.field)}"></div>
      <div class="field"><label>الأولويات (بالترتيب)</label>
        <input id="g0" value="${esc(c.goals[0] || '')}" placeholder="الأولوية الأولى">
        <input id="g1" value="${esc(c.goals[1] || '')}" placeholder="الثانية" style="margin-top:6px">
        <input id="g2" value="${esc(c.goals[2] || '')}" placeholder="الثالثة" style="margin-top:6px">
      </div>
      <label style="display:flex;gap:8px;align-items:center;font-size:12.5px;color:#c6c2ba;margin:8px 0">
        <input type="checkbox" id="cSales" ${check(c.salesGoal)}> المبيعات هدف أساسي (يظهر سجل العملاء)
      </label>
      <label style="display:flex;gap:8px;align-items:center;font-size:12.5px;color:#c6c2ba">
        <input type="checkbox" id="cLeads" ${check(c.leadsVisible)}> إظهار سجل العملاء المحتملين في التنقل
      </label>
      <div class="btn-row"><button type="button" class="btn primary" data-act="save-company">حفظ</button></div>
    </div>

    <div class="sec">
      <div class="sec-title">الأقسام <span class="n">${state.departments.length}</span></div>
      ${state.departments.map(d => `<div class="card">
        <div class="card-top"><span class="dot" style="background:${d.color}"></span>
          <input data-dept-name="${d.id}" value="${esc(d.name)}" style="flex:1;background:#0f141a;border:1px solid #242c36;border-radius:8px;padding:5px 8px;font-size:12.5px">
          <button type="button" class="btn sm" data-act="del-dept" data-id="${d.id}">حذف</button>
        </div>
        <input data-dept-focus="${d.id}" value="${esc(d.focus || '')}" placeholder="دور القسم" style="width:100%;background:#0f141a;border:1px solid #242c36;border-radius:8px;padding:5px 8px;font-size:12px">
      </div>`).join('')}
      <div class="btn-row"><button type="button" class="btn sm" data-act="add-dept">قسم جديد</button><button type="button" class="btn sm" data-act="save-depts">حفظ الأقسام</button></div>
    </div>

    <div class="sec">
      <div class="sec-title">الفريق <span class="n">${state.people.length}</span></div>
      ${state.people.map(p => `<div class="card">
        <div class="card-top">
          <span class="dot" style="background:${(deptById(state, p.deptId) || {}).color || '#666'}"></span>
          <input data-person-name="${p.id}" value="${esc(p.name)}" style="flex:1;background:#0f141a;border:1px solid #242c36;border-radius:8px;padding:5px 8px;font-size:12.5px">
          ${p.isOwner ? '<span class="chip demo">المالك</span>' : `<button type="button" class="btn sm" data-act="del-person" data-id="${p.id}">حذف</button>`}
        </div>
        <div class="grid2" style="margin-top:6px">
          <select data-person-dept="${p.id}" style="background:#0f141a;border:1px solid #242c36;border-radius:8px;padding:5px 8px;font-size:12px">
            ${state.departments.map(d => `<option value="${d.id}" ${sel(d.id, p.deptId)}>${esc(d.name)}</option>`).join('')}
          </select>
          <input data-person-title="${p.id}" value="${esc(p.title || '')}" placeholder="المسمى" style="background:#0f141a;border:1px solid #242c36;border-radius:8px;padding:5px 8px;font-size:12px">
        </div>
        <textarea data-person-resp="${p.id}" placeholder="المسؤوليات، سطر لكل واحدة" style="width:100%;margin-top:6px;background:#0f141a;border:1px solid #242c36;border-radius:8px;padding:6px 8px;font-size:12px;min-height:52px">${esc((p.responsibilities || []).join('\n'))}</textarea>
      </div>`).join('')}
      <div class="btn-row"><button type="button" class="btn sm" data-act="add-person">شخص جديد</button><button type="button" class="btn sm" data-act="save-people">حفظ الفريق</button></div>
    </div>

    <div class="sec">
      <div class="sec-title">المشاريع <span class="n">${state.projects.length}</span></div>
      ${state.projects.map(p => `<div class="card" style="display:flex;gap:6px;align-items:center">
        <input data-project-name="${p.id}" value="${esc(p.name)}" style="flex:1;background:#0f141a;border:1px solid #242c36;border-radius:8px;padding:5px 8px;font-size:12.5px">
        <button type="button" class="btn sm" data-act="del-project" data-id="${p.id}">حذف</button>
      </div>`).join('')}
      <div class="btn-row"><button type="button" class="btn sm" data-act="add-project">مشروع جديد</button><button type="button" class="btn sm" data-act="save-projects">حفظ المشاريع</button></div>
    </div>

    <div class="sec">
      <div class="sec-title">الصلاحيات</div>
      <div class="note"><b>المالك:</b> كل شيء — الإعدادات، السجل، الحذف.<br>
      <b>الفريق:</b> المهام والأقسام فقط، بدون إعدادات أو سجل عملاء.<br>
      <b>بوابة العميل:</b> عرض تقدّم مشروع واحد فقط بدون بيانات داخلية.<br>
      التبديل من الشريط الأعلى. هذه معاينة واجهة فقط — بدون تسجيل دخول حقيقي، أي فتح للموقع يرى كل شيء.</div>
      <div class="field"><label>مشروع بوابة العميل</label>
        <select id="clientProject">${state.projects.map(p => `<option value="${p.id}" ${sel(p.id, state.settings.clientProjectId)}>${esc(p.name)}</option>`).join('')}</select>
      </div>
      <div class="btn-row"><button type="button" class="btn sm" data-act="save-client-project">حفظ</button></div>
    </div>

    <div class="sec">
      <div class="sec-title">التكاملات</div>
      ${INTEGRATIONS.map(i => `<div class="integ off">
        <span class="nm">${esc(i.name)}</span>
        <span class="st"><span class="dot" style="background:#5b6675"></span>غير متصل</span>
      </div>`).join('')}
      <div class="note">كل التكاملات معطّلة لأنها تحتاج ربطًا خارجيًا (تسجيل دخول وتصريح لكل خدمة). لن تُفعّل من داخل التطبيق.</div>
    </div>

    <div class="sec">
      <div class="sec-title">البيانات</div>
      <div class="note">${!storageAvailable() ? 'تحذير: التخزين غير متاح في هذا المتصفح — التغييرات لن تُحفظ.'
        : (cloudOn() && acct ? 'البيانات محفوظة على الخادم وتظهر على أي جهاز تسجّل فيه. النسخة المحلية في المتصفح تبقى كاحتياطي.'
          : 'البيانات محفوظة في هذا المتصفح على هذا الجهاز فقط (localStorage). لا مزامنة بين الأجهزة.')}</div>
      <div class="btn-row">
        <button type="button" class="btn sm" data-act="export">تصدير نسخة (JSON)</button>
        <button type="button" class="btn sm" data-act="import">استيراد نسخة</button>
        <button type="button" class="btn sm warn" data-act="reset">إعادة الطلبات المقترحة</button>
      </div>
      <input type="file" id="importFile" accept="application/json,.json" class="hide">
    </div>`;
}
