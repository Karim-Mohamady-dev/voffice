/* state, seed data, persistence */
export const KEY = 'voffice.v1';
export const SEED_VERSION = 2;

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
  { name: 'Payhip', note: 'المنتجات الرقمية والطلبات' },
  { name: 'Gumroad', note: 'الباكدجات والمدفوعات' },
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
    { id: 'pr-kids', name: 'قناة حكايات نونو', kind: 'يوتيوب' },
    { id: 'pr-course', name: 'قناة كورس في السريع', kind: 'يوتيوب' },
    { id: 'pr-money', name: 'قناة قصص فلوس', kind: 'يوتيوب' },
    { id: 'pr-dmagh', name: 'قناة دماغ', kind: 'يوتيوب' },
    { id: 'pr-digital', name: 'متجر المنتجات الرقمية', kind: 'منتجات' },
    { id: 'pr-sell', name: 'بيع صفقة ودوبيزل', kind: 'مبيعات' },
    { id: 'pr-web', name: 'بناء مواقع ومتاجر للعملاء', kind: 'خدمات' },
    { id: 'pr-jobs', name: 'حملة التقديم على وظايف إسلام', kind: 'تشغيل' }
  ];
  const T = (o) => Object.assign({ id: uid('t'), dueDate: '', output: '', nextOwnerId: null, handoffs: [], demo: true }, o);
  /* طلبات مبنية على الشغل الحقيقي الجاري: Payhip، Gumroad، القنوات الأربع، صفحة الكورس،
     صفقة ودوبيزل، وحملة تقديمات إسلام. كل واحدة قابلة للتعديل أو الحذف. */
  const tasks = [
    T({ title: 'رفع دفعة منتجات رقمية جديدة على Payhip', projectId: 'pr-digital', ownerId: 'p-prod', dueDate: todayISO(), status: 'progress',
      output: 'ملف المنتج + الغلاف + وصف عربي لكل منتج، وتأكيد ظهوره في المتجر' }),
    T({ title: 'تجهيز حزمة كتب التلوين على Gumroad', projectId: 'pr-digital', ownerId: 'p-ops', dueDate: shift(2), status: 'todo',
      output: 'صفحة حزمة 5 كتب بسعر 4.99$ للكتاب + وصف عربي؛ النشر مستني بيانات الدفع من المالك' }),
    T({ title: 'توصيل بوابة دفع للمتجر (PayTabs مصر أو Gumroad)', projectId: 'pr-digital', ownerId: 'owner', dueDate: shift(3), status: 'todo',
      output: 'قرار بالطريقة + الخطوات المطلوبة منك بالاسم، لأن مفيش منتج بيقبل دفع لحد الآن', nextOwnerId: 'owner' }),
    T({ title: 'تجهيز حلقة أرنوب الجديدة (المشاركة) للرفع', projectId: 'pr-kids', ownerId: 'p-prod', dueDate: todayISO(), status: 'todo',
      output: 'صوت الطفل + مونتاج 1080p + وصف عربي. الصوت مستني رصيد Fish، ولو مش متاح نمشي بصوت Edge مؤقت' }),
    T({ title: 'قص شورت من حلقة أرنوب والوعد', projectId: 'pr-kids', ownerId: 'p-prod', dueDate: shift(1), status: 'todo',
      output: 'شورت 45 ثانية + عنوان فيه عبارة البحث + 3 هاشتاجات' }),
    T({ title: 'فتح حساب قناة حكايات نونو لتطبيق البلاي ليست', projectId: 'pr-kids', ownerId: 'owner', dueDate: shift(1), status: 'todo',
      output: 'دخول على حساب القناة (eslammohamady.dev) عشان 5 بلاي ليست جاهزة تتنشر', nextOwnerId: 'owner' }),
    T({ title: 'رفع حلقة Evergrande (ep14) على قصص فلوس', projectId: 'pr-money', ownerId: 'p-prod', dueDate: todayISO(), status: 'todo',
      output: 'فيديو 1080p + وصف عربي + ثامبنيل' }),
    T({ title: 'نشر حلقة قصص فلوس ep13', projectId: 'pr-money', ownerId: 'p-prod', dueDate: todayISO(), status: 'done',
      output: 'فيديو منشور + وصف',
      handoffs: [{ at: now, fromId: 'p-prod', toId: 'p-ops', delivered: 'الحلقة منشورة على القناة', nextStep: 'متابعة المشاهدات وأول تعليقات' }] }),
    T({ title: 'تجهيز درس اليوم كريل على صفحة كورس في السريع', projectId: 'pr-course', ownerId: 'p-prod', dueDate: todayISO(), status: 'todo',
      output: 'ريل 60 ثانية + كابشن + هاشتاجات (درس واحد كل يوم)' }),
    T({ title: 'رفع دفعة الهوكس الجديدة لقناة كورس في السريع', projectId: 'pr-course', ownerId: 'p-ops', dueDate: todayISO(), status: 'progress',
      output: '8 فيديوهات مرفوعة + البلاي ليست بالترتيب (24 من 98 خلصوا)' }),
    T({ title: 'تجهيز شورت من حلقة دماغ', projectId: 'pr-dmagh', ownerId: 'p-prod', dueDate: shift(1), status: 'todo',
      output: 'شورت 30–45 ثانية + ترجمة' }),
    T({ title: 'منشور منتج صفقة اليوم على ماركت بليس', projectId: 'pr-sell', ownerId: 'p-sales', dueDate: todayISO(), status: 'todo',
      output: 'منشور بصور وسعر ووصف + متابعة الرسائل' }),
    T({ title: 'إصلاح صور إعلانات دوبيزل وتحديثها', projectId: 'pr-sell', ownerId: 'p-sales', dueDate: todayISO(), status: 'todo',
      output: '5 إعلانات بصور ظاهرة + قراءة المشاهدات والمحادثات' }),
    T({ title: 'الرد على رسائل المشترين (دوبيزل وماركت بليس)', projectId: 'pr-sell', ownerId: 'p-care', dueDate: todayISO(), status: 'todo',
      output: 'ردود مرسلة + ملخص الفرص اللي اتكلمنا فيها' }),
    T({ title: 'إضافة دفعة تقديمات جديدة لحملة إسلام', projectId: 'pr-jobs', ownerId: 'p-ops', dueDate: todayISO(), status: 'progress',
      output: 'عدد التقديمات الجديدة + روابطها + تحديث السجل (110 مؤكد، صفر ردود بشرية)' }),
    T({ title: 'تجميع بيانات إسلام الناقصة لإكمال التقديمات', projectId: 'pr-jobs', ownerId: 'owner', dueDate: shift(-1), status: 'todo',
      output: 'الراتب الحالي، تاريخ الميلاد، الاسم الأوسط، والانتقال (المنصورة / العاشر) — 3 شركات متوقفة على ده', nextOwnerId: 'owner' })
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
    log: [{ at: now, text: 'المقر اتعمل بطلبات مبنية على شغلك الحالي. كل حاجة قابلة للتعديل والحذف.' }]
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
