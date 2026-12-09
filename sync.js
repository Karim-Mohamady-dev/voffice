/* cloud sync engine + sign-in gate */
import * as C from './cloud.js';

let cfg = null, getState = null, setState = null, onRemote = null, onStatusCb = null;
let session = null, rev = 0, base = null;
let pushTimer = null, pollTimer = null, busy = false, online = true, signedOut = false;

const POLL_MS = 10000;
const PUSH_DEBOUNCE = 700;

export function cloudOn() { return !!(cfg && cfg.url && cfg.anonKey); }
export function accountEmail() { return session && session.user ? session.user.email : ''; }

function setStatus(text, tone) {
  if (onStatusCb) onStatusCb(text, tone);
}

function docOf(state) { return C.splitDevice(state).doc; }

function applyDoc(doc) {
  const settings = getState().settings;
  setState(C.joinDevice(doc, settings));
}

/* ---------- gate ---------- */
function gateHTML() {
  return `<div class="gate-card">
    <h2>الدخول إلى مكتبك</h2>
    <p class="gate-sub">سجّل بالبريد وكلمة المرور مرة واحدة، ثم افتح نفس المكتب من أي جهاز.</p>
    <div class="field"><label>البريد الإلكتروني</label><input id="gEmail" type="email" autocomplete="username" inputmode="email"></div>
    <div class="field"><label>كلمة المرور</label><input id="gPass" type="password" autocomplete="current-password"></div>
    <p class="gate-msg" id="gMsg"></p>
    <div class="btn-row">
      <button type="button" class="btn primary" id="gIn">دخول</button>
      <button type="button" class="btn" id="gUp">إنشاء حساب</button>
    </div>
    <button type="button" class="btn ghost gate-skip" id="gSkip">متابعة بنسخة هذا الجهاز فقط</button>
    <p class="gate-note">بدون حساب تبقى البيانات في هذا المتصفح وحده، كما كانت قبل.</p>
  </div>`;
}

function showGate() {
  return new Promise((resolve) => {
    let host = document.getElementById('gate');
    if (!host) {
      host = document.createElement('div');
      host.id = 'gate';
      document.body.appendChild(host);
    }
    host.innerHTML = gateHTML();
    host.hidden = false;
    const msg = host.querySelector('#gMsg');
    const email = host.querySelector('#gEmail');
    const pass = host.querySelector('#gPass');
    const say = (t, bad) => { msg.textContent = t; msg.className = 'gate-msg' + (bad ? ' bad' : ''); };

    async function submit(kind) {
      const e = (email.value || '').trim();
      const p = pass.value || '';
      if (!e || !p) { say('اكتب البريد وكلمة المرور', true); return; }
      if (p.length < 6) { say('كلمة المرور 6 أحرف على الأقل', true); return; }
      say(kind === 'up' ? 'جارٍ إنشاء الحساب…' : 'جارٍ الدخول…');
      try {
        const s = kind === 'up' ? await C.signUp(cfg, e, p) : await C.signIn(cfg, e, p);
        host.hidden = true;
        resolve(s);
      } catch (err) {
        const m = String(err.message || err);
        if (err.needsConfirm) say('الحساب أُنشئ لكنه يحتاج تأكيد البريد قبل الدخول', true);
        else if (/Invalid login credentials/i.test(m)) say('البريد أو كلمة المرور غير صحيحة', true);
        else if (/already registered/i.test(m)) say('هذا البريد مسجل بالفعل — استخدم دخول', true);
        else say('تعذر: ' + m, true);
      }
    }

    host.querySelector('#gIn').addEventListener('click', () => submit('in'));
    host.querySelector('#gUp').addEventListener('click', () => submit('up'));
    pass.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') submit('in'); });
    host.querySelector('#gSkip').addEventListener('click', () => { host.hidden = true; resolve(null); });
  });
}

/* ---------- first account rule ----------
   Only the earliest account in the project gets the starter orders that are seeded from
   the public source. Any later account starts with an empty office: the department and
   role structure stays, but no projects, no tasks and no leads. The server tells us the
   account's rank; anything unexpected counts as the first account, so a failure here can
   never leave the owner looking at an empty office. */
async function accountRank() {
  try {
    const res = await fetch(cfg.url.replace(/\/$/, '') + '/rest/v1/rpc/office_account_rank', {
      method: 'POST',
      headers: { apikey: cfg.anonKey, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
      body: '{}'
    });
    if (!res.ok) return 1;
    const n = await res.json();
    return typeof n === 'number' ? n : 1;
  } catch (e) {
    return 1;
  }
}

function emptyOfficeDoc(doc) {
  return Object.assign({}, doc, {
    projects: [],
    tasks: [],
    leads: [],
    log: [{ at: new Date().toISOString(), text: 'المكتب فاضي وجاهز للشغل. ضيف أول مشروع أو قسم من الإعدادات.' }]
  });
}

/* ---------- sync ---------- */
export async function initSync(opts) {
  cfg = opts.cfg; getState = opts.getState; setState = opts.setState;
  onRemote = opts.onRemote; onStatusCb = opts.onStatus;
  if (!cloudOn()) { setStatus('نسخة هذا الجهاز', 'local'); return { mode: 'local' }; }

  setStatus('جارٍ الاتصال…', 'wait');
  let s = await C.validSession(cfg);
  if (!s) s = await showGate();
  if (!s) { setStatus('نسخة هذا الجهاز', 'local'); return { mode: 'local' }; }
  session = s;

  try {
    const row = await C.loadRow(cfg, session);
    if (row) {
      rev = row.rev || 1;
      base = row.data || {};
      applyDoc(base);
      setStatus('متزامن', 'ok');
    } else {
      let doc = docOf(getState());
      if ((await accountRank()) > 1) {
        doc = emptyOfficeDoc(doc);
        applyDoc(doc);
      }
      const created = await C.insertRow(cfg, session, doc);
      if (created) { rev = created.rev || 1; base = created.data || doc; }
      setStatus('متزامن', 'ok');
    }
  } catch (e) {
    setStatus('تعذر الاتصال — نسخة محلية', 'bad');
    return { mode: 'local', error: e };
  }

  startPolling();
  return { mode: 'cloud' };
}

export function startPolling() {
  stopPolling();
  pollTimer = setInterval(pull, POLL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pull();
  });
}

export function stopPolling() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } }

async function pull() {
  if (!cloudOn() || !session || busy || document.visibilityState === 'hidden') return;
  busy = true;
  try {
    const row = await C.loadRow(cfg, session);
    if (row && row.rev > rev) {
      const server = row.data || {};
      const merged = C.mergeState(base, docOf(getState()), server);
      rev = row.rev;
      base = server;
      applyDoc(merged);
      if (onRemote) onRemote(merged);
      setStatus('متزامن', 'ok');
    }
    if (!online) { online = true; setStatus('متزامن', 'ok'); }
  } catch (e) {
    if (online) { online = false; setStatus('غير متصل — نسخة محلية', 'bad'); }
  } finally {
    busy = false;
  }
}

export function queuePush() {
  if (!cloudOn() || !session) return;
  setStatus('جارٍ الحفظ…', 'wait');
  clearTimeout(pushTimer);
  pushTimer = setTimeout(push, PUSH_DEBOUNCE);
}

async function push(attempt = 0) {
  if (!cloudOn() || !session) return;
  if (busy) { clearTimeout(pushTimer); pushTimer = setTimeout(() => push(attempt), 900); return; }
  busy = true;
  try {
    const local = docOf(getState());
    const merged = local;
    const row = await C.updateRow(cfg, session, merged, rev);
    if (row) {
      rev = row.rev; base = merged; online = true;
      setStatus('متزامن', 'ok');
    } else if (attempt < 1) {
      const fresh = await C.loadRow(cfg, session);
      if (fresh) { base = fresh.data || {}; rev = fresh.rev; }
      busy = false;
      return push(attempt + 1);
    } else {
      setStatus('تعارض في الحفظ — أعد المحاولة', 'bad');
    }
  } catch (e) {
    online = false;
    setStatus('غير متصل — نسخة محلية', 'bad');
  } finally {
    busy = false;
  }
}

export async function signOutNow() {
  if (cfg && cloudOn()) await C.signOutRemote(cfg, session);
  session = null; signedOut = true;
  stopPolling();
  location.reload();
}

export function isSignedOut() { return signedOut; }
