/* state, seed data, persistence */
export const KEY = 'voffice.v1';
export const SEED_VERSION = 3;

export const STATUSES = [
  { id: 'todo', label: 'قيد الانتظار', color: '#5b6675' },
  { id: 'progress', label: 'قيد التنفيذ', color: '#4f8f81' },
  { id: 'review', label: 'في المراجعة', color: '#c9a87c' },
  { id: 'done', label: 'مكتمل', color: '#6f9d78' }
];
export const AVAIL = [
  { id: 'available', label: 'متاح', color: '#5f9a8b' },
  { id: 'busy', label: 'مشغول', color: '#c9a87c' },
  { id: 'away', label: 'غير متاح', color: '#6f7883' }
];
export const PALETTE = ['#6f7fa8', '#5f9a8b', '#c9a87c', '#b0736a', '#8a8f5f', '#8f7fa6', '#6f9d78', '#a8a29a'];
export const LEAD_STAGES = ['جديد', 'تم التواصل', 'عرض سعر', 'متابعة', 'تم البيع', 'لم يكتمل'];
export const INTEGRATIONS = [
  { name: 'Google Calendar', note: 'مواعيد التسليم والاجتماعات' },
  { name: 'Gmail', note: 'رسائل العملاء والتقديمات' },
  { name: 'WhatsApp Business', note: 'استفسارات العملاء' },
  { name: 'YouTube Studio', note: 'حالة الرفع والمشاهدات' },
  { name: 'متجر منتجات رقمية', note: 'المنتجات الرقمية والطلبات' },
  { name: 'منصة بيع رقمية', note: 'الباكدجات والمدفوعات' },
  { name: 'GitHub', note: 'المشاريع والنشر' },
  { name: 'Notion', note: 'ملاحظات ومستندات' },
  { name: 'Slack', note: 'قناة الفريق' }
];

const pad = n => String(n).padStart(2, '0');
export const iso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const shift = days => { const d = new Date(); d.setDate(d.getDate() + days); return iso(d); };
export const todayISO = () => iso();
export const nowISO = () => new Date().toISOString();
export const uid = p => p + '-' + Math.random().toString(36).slice(2, 8);
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function seed() {
  const now = nowISO();
  const T = t => Object.assign({ id: uid('t'), nextOwnerId: null, handoffs: [], demo: true }, t);
  const depts = [
    { id: 'd-adm', name: 'إدارة', color: PALETTE[0], focus: 'القرارات والأولويات ومراجعة التسليم' },
    { id: 'd-ops', name: 'تشغيل', color: PALETTE[1], focus: 'الجدولة والنشر ومتابعة التنفيذ' },
    { id: 'd-prod', name: 'إنتاج أو تنفيذ', color: PALETTE[2], focus: 'الفيديو والمواقع والملفات الرقمية' },
    { id: 'd-sales', name: 'تسويق ومبيعات', color: PALETTE[3], focus: 'العروض والعملاء المحتملون والحملات' },
    { id: 'd-care', name: 'خدمة عملاء', color: PALETTE[4], focus: 'الردود والدعم ومتابعة الطلبات' }
  ];
  const people = [
    { id: 'owner', isOwner: true, name: 'أنت (المالك)', deptId: 'd-adm', title: 'صاحب العمل', availability: 'busy',
      responsibilities: ['تحديد أولويات اليوم', 'الموافقة على التسليم النهائي', 'متابعة المبيعات والعروض'],
      lastUpdate: { text: 'راجعت أولويات اليوم وحددت أهم ثلاث مهام.', at: now } },
    { id: 'p-adm', isOwner: false, name: 'مدير المكتب', deptId: 'd-adm', title: 'إدارة', availability: 'available',
      responsibilities: ['توزيع المهام على الأقسام', 'متابعة التسليمات المتأخرة', 'تجهيز مراجعة اليوم'],
      lastUpdate: { text: 'جهّز قائمة المتأخرات ورفعها للمالك.', at: now } },
    { id: 'p-ops', isOwner: false, name: 'منسق تشغيل', deptId: 'd-ops', title: 'تشغيل', availability: 'busy',
      responsibilities: ['جدولة النشر على القنوات', 'تحديث حالة المهام', 'تجهيز ملفات التسليم'],
      lastUpdate: { text: 'جدول نشر أسبوعي جاهز للمراجعة.', at: now } },
    { id: 'p-prod', isOwner: false, name: 'منفذ', deptId: 'd-prod', title: 'إنتاج أو تنفيذ', availability: 'available',
      responsibilities: ['مونتاج الحلقات', 'تنفيذ صفحات ومتاجر', 'تجهيز المنتجات الرقمية'],
      lastUpdate: { text: 'سلم الحلقة الأخيرة للمراجعة.', at: now } },
    { id: 'p-sales', isOwner: false, name: 'مسؤول تسويق ومبيعات', deptId: 'd-sales', title: 'تسويق ومبيعات', availability: 'available',
      responsibilities: ['تجهيز عروض الأسعار', 'متابعة العملاء المحتملين', 'كتابة منشورات الحملات'],
      lastUpdate: { text: 'أضاف عميلين جدد إلى سجل العملاء.', at: now } },
    { id: 'p-care', isOwner: false, name: 'مسؤول خدمة عملاء', deptId: 'd-care', title: 'خدمة عملاء', availability: 'away',
      responsibilities: ['الرد على استفسارات المتجر', 'متابعة الطلبات المشكلة', 'تجميع ملاحظات العملاء'],
      lastUpdate: { text: 'أغلق ثلاث تذاكر دعم.', at: now } }
  ];
  const projects = [
    { id: 'pr-a', name: 'مشروع تجريبي أ', kind: 'نموذج' },
    { id: 'pr-b', name: 'مشروع تجريبي ب', kind: 'نموذج' },
    { id: 'pr-web', name: 'مشروع تجريبي ج', kind: 'نموذج' }
  ];
  /* بيانات وهمية فقط. الملف ده منشور علنًا، فمفيش أي اسم مشروع أو عميل أو رقم حقيقي فيه.
     الشغل الحقيقي بيتحمّل باستيراد نسخة من الإعدادات ويفضل في حساب صاحبه. */
  const tasks = [
    T({ title: 'مهمة تجريبية: تجهيز ملف التسليم', projectId: 'pr-a', ownerId: 'p-prod', dueDate: todayISO(), status: 'progress',
      output: 'ملف نهائي + ملاحظات قصيرة' }),
    T({ title: 'مهمة تجريبية: مراجعة المسودة', projectId: 'pr-a', ownerId: 'p-adm', dueDate: shift(1), status: 'review',
      output: 'ملاحظات مراجعة مكتوبة' }),
    T({ title: 'مهمة تجريبية: تحديث جدول النشر', projectId: 'pr-b', ownerId: 'p-ops', dueDate: shift(2), status: 'todo',
      output: 'جدول محدث للشهر' }),
    T({ title: 'مهمة تجريبية: الرد على استفسار', projectId: 'pr-b', ownerId: 'p-care', dueDate: todayISO(), status: 'todo',
      output: 'رد مرسل + ملخص' }),
    T({ title: 'مهمة تجريبية: تجهيز عرض سعر', projectId: 'pr-b', ownerId: 'p-sales', dueDate: shift(3), status: 'todo',
      output: 'عرض سعر PDF' }),
    T({ title: 'مهمة تجريبية: تأكيد استلام التسليم', projectId: 'pr-web', ownerId: 'owner', dueDate: shift(-1), status: 'todo',
      output: 'تأكيد مكتوب من العميل' })
  ];
  /* مفيش عملاء محتملين حقيقيين مسجلين، فالسجل بيفضل فاضي لحد ما تضيفهم بنفسك. */
  const leads = [];
  return {
    version: SEED_VERSION,
    company: { name: 'شركتي', field: 'تطوير ويب ومحتوى رقمي', goals: ['متابعة التسليم', 'تنظيم الشغل', 'إدارة المبيعات'], salesGoal: true, leadsVisible: true },
    settings: { mode: '3d', view: 'owner', clientProjectId: 'pr-web', seenIntro: false },
    departments: depts,
    people,
    projects,
    tasks,
    leads,
    log: [{ at: now, text: 'دي نسخة تجريبية بمشاريع ومهام وهمية. شغلك الحقيقي بيتحمّل من الإعدادات ← استيراد نسخة.' }]
  };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seed();
    const s = JSON.parse(raw);
    return normalize(s);
  } catch (e) {
    return seed();
  }
}

function normalize(s) {
  const base = seed();
  const out = Object.assign({}, base, s || {});
  out.company = Object.assign({}, base.company, s && s.company);
  out.settings = Object.assign({}, base.settings, s && s.settings);
  out.departments = Array.isArray(s && s.departments) && s.departments.length ? s.departments : base.departments;
  out.people = Array.isArray(s && s.people) && s.people.length ? s.people : base.people;
  out.projects = Array.isArray(s && s.projects) ? s.projects : base.projects;
  out.tasks = Array.isArray(s && s.tasks) ? s.tasks : base.tasks;
  out.leads = Array.isArray(s && s.leads) ? s.leads : base.leads;
  out.log = Array.isArray(s && s.log) ? s.log : [];

  const storedVersion = (s && s.version) || 1;
  if (storedVersion < SEED_VERSION) {
    /* seed refresh: swap the seeded orders, keep anything the owner created himself */
    const mine = out.tasks.filter(t => t.demo === false);
    const myLeads = out.leads.filter(l => l.demo === false);
    out.tasks = base.tasks.concat(mine);
    out.leads = base.leads.concat(myLeads);
    out.log = out.log.concat([{ at: nowISO(), text: 'اتحدثت الطلبات المقترحة على شغلك الحالي. أي مهمة أو عميل ضفتهم أنت باقيين زي ما هما.' }]);
  }
  out.version = SEED_VERSION;
  out.tasks.forEach(t => { if (!Array.isArray(t.handoffs)) t.handoffs = []; });
  return out;
}

export function normalizeState(s) { return normalize(s); }

let storageOk = true;
export function save(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch (e) { storageOk = false; }
  return storageOk;
}
export function storageAvailable() { return storageOk; }
