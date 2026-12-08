/* Supabase backend: email+password auth, one state row per user, polling sync with a 3-way merge.
   Nothing here runs until config.js holds a project URL and anon key. */

export const SESSION_KEY = 'voffice.session';
const TABLE = 'office_state';

export function cloudConfigured(CFG) {
  return !!(CFG && CFG.url && CFG.anonKey);
}

function headers(CFG, token) {
  const h = { apikey: CFG.anonKey, 'Content-Type': 'application/json' };
  if (token) h.Authorization = 'Bearer ' + token;
  return h;
}

async function call(CFG, path, opts = {}) {
  const res = await fetch(CFG.url.replace(/\/$/, '') + path, opts);
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch (e) { body = { raw: text }; }
  if (!res.ok) {
    const msg = (body && (body.msg || body.message || body.error_description || body.error)) || ('HTTP ' + res.status);
    const err = new Error(msg);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

/* ---------- auth ---------- */
export function readSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
}
export function writeSession(s) {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch (e) {}
}

function sessionFrom(body) {
  if (!body || !body.access_token) return null;
  return {
    access_token: body.access_token,
    refresh_token: body.refresh_token,
    expires_at: Date.now() + (body.expires_in || 3600) * 1000 - 30000,
    user: body.user ? { id: body.user.id, email: body.user.email } : null
  };
}

export async function signIn(CFG, email, password) {
  const body = await call(CFG, '/auth/v1/token?grant_type=password', {
    method: 'POST', headers: headers(CFG),
    body: JSON.stringify({ email, password })
  });
  const s = sessionFrom(body);
  if (!s) throw new Error('لم يرجع الخادم جلسة صالحة');
  writeSession(s);
  return s;
}

export async function signUp(CFG, email, password) {
  const body = await call(CFG, '/auth/v1/signup', {
    method: 'POST', headers: headers(CFG),
    body: JSON.stringify({ email, password })
  });
  const s = sessionFrom(body);
  if (s) { writeSession(s); return s; }
  // confirmation still on: no session yet
  const err = new Error('تم إنشاء الحساب لكنه يحتاج تأكيد البريد قبل الدخول');
  err.needsConfirm = true;
  throw err;
}

export async function refresh(CFG, session) {
  if (!session || !session.refresh_token) return null;
  try {
    const body = await call(CFG, '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: headers(CFG),
      body: JSON.stringify({ refresh_token: session.refresh_token })
    });
    const s = sessionFrom(body);
    if (s && !s.user) s.user = session.user;
    if (s) writeSession(s);
    return s;
  } catch (e) {
    writeSession(null);
    return null;
  }
}

export async function signOutRemote(CFG, session) {
  if (session && session.access_token) {
    try {
      await call(CFG, '/auth/v1/logout', { method: 'POST', headers: headers(CFG, session.access_token) });
    } catch (e) {}
  }
  writeSession(null);
}

export async function validSession(CFG) {
  let s = readSession();
  if (!s) return null;
  if (!s.expires_at || s.expires_at < Date.now()) s = await refresh(CFG, s);
  return s;
}

/* ---------- state row ---------- */
export async function loadRow(CFG, session) {
  const uid = session.user && session.user.id;
  if (!uid) throw new Error('جلسة بلا مستخدم');
  const rows = await call(CFG, `/rest/v1/${TABLE}?user_id=eq.${uid}&select=data,rev,updated_at`, {
    headers: headers(CFG, session.access_token)
  });
  if (!Array.isArray(rows) || !rows.length) return null;
  return rows[0];
}

export async function insertRow(CFG, session, doc) {
  const uid = session.user.id;
  const rows = await call(CFG, `/rest/v1/${TABLE}?select=data,rev,updated_at`, {
    method: 'POST',
    headers: Object.assign(headers(CFG, session.access_token), { Prefer: 'return=representation' }),
    body: JSON.stringify({ user_id: uid, data: doc, rev: 1 })
  });
  return Array.isArray(rows) ? rows[0] : null;
}

export async function updateRow(CFG, session, doc, rev) {
  const uid = session.user.id;
  const rows = await call(CFG, `/rest/v1/${TABLE}?user_id=eq.${uid}&rev=eq.${rev}&select=data,rev,updated_at`, {
    method: 'PATCH',
    headers: Object.assign(headers(CFG, session.access_token), { Prefer: 'return=representation' }),
    body: JSON.stringify({ data: doc, rev: rev + 1, updated_at: new Date().toISOString() })
  });
  if (!Array.isArray(rows) || !rows.length) return null; // rev changed under us
  return rows[0];
}

/* ---------- merge ----------
   base = last snapshot both sides agreed on, local = this device, server = other device.
   A field that differs locally from base wins (this device changed it); everything else takes the server. */
export function mergeState(base, local, server) {
  const out = {};
  const keys = new Set([...Object.keys(base || {}), ...Object.keys(local || {}), ...Object.keys(server || {})]);
  for (const k of keys) {
    const b = base ? JSON.stringify(base[k]) : undefined;
    const l = local ? JSON.stringify(local[k]) : undefined;
    const s = server ? JSON.stringify(server[k]) : undefined;
    if (l !== undefined && l !== b) out[k] = local[k];
    else if (s !== undefined) out[k] = server[k];
    else if (l !== undefined) out[k] = local[k];
  }
  return out;
}

/* device-only settings never leave this browser */
export function splitDevice(state) {
  const copy = Object.assign({}, state);
  const settings = copy.settings;
  delete copy.settings;
  return { doc: copy, settings };
}
export function joinDevice(doc, settings) {
  return Object.assign({}, doc, { settings });
}
