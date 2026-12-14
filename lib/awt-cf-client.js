/* AreWarin Tutor OS 5.3 — Cloudflare D1 Browser Client (Zero Supabase CDN) */
(() => {
  const TOKEN_KEY = 'awt_cf_session_v1';

  function loadStored() {
    try {
      const raw = localStorage.getItem(TOKEN_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveStored(session) {
    try {
      if (session) localStorage.setItem(TOKEN_KEY, JSON.stringify(session));
      else localStorage.removeItem(TOKEN_KEY);
    } catch {}
  }

  function getToken() {
    return loadStored()?.access_token || '';
  }

  async function apiJson(url, opts = {}) {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    const r = await fetch(url, { ...opts, headers });
    const text = await r.text();
    let json = {};
    try { json = text ? JSON.parse(text) : {}; } catch { json = { error: text || `HTTP ${r.status}` }; }
    return { ok: r.ok, status: r.status, json };
  }

  class CfQuery {
    constructor(table) {
      this._table = table;
      this._op = 'select';
      this._select = '*';
      this._payload = null;
      this._filters = [];
      this._orders = [];
      this._limit = null;
      this._single = false;
      this._maybeSingle = false;
    }
    select(cols = '*') { this._select = cols; return this; }
    insert(rows) { this._op = 'insert'; this._payload = rows; return this; }
    upsert(rows, opts = {}) { this._op = 'upsert'; this._payload = rows; this._upsertOpts = opts; return this; }
    update(patch) { this._op = 'update'; this._payload = patch; return this; }
    delete() { this._op = 'delete'; return this; }
    eq(col, val) { this._filters.push({ op: 'eq', col, val }); return this; }
    neq(col, val) { this._filters.push({ op: 'neq', col, val }); return this; }
    gt(col, val) { this._filters.push({ op: 'gt', col, val }); return this; }
    gte(col, val) { this._filters.push({ op: 'gte', col, val }); return this; }
    lt(col, val) { this._filters.push({ op: 'lt', col, val }); return this; }
    lte(col, val) { this._filters.push({ op: 'lte', col, val }); return this; }
    is(col, val) { this._filters.push({ op: 'is', col, val }); return this; }
    in(col, vals) { this._filters.push({ op: 'in', col, val: vals }); return this; }
    order(col, opts = {}) { this._orders.push({ col, ascending: opts.ascending !== false }); return this; }
    limit(n) { this._limit = n; return this; }
    single() { this._single = true; return this; }
    maybeSingle() { this._maybeSingle = true; return this; }

    async _exec() {
      const { ok, json } = await apiJson('/api/db', {
        method: 'POST',
        body: JSON.stringify({
          table: this._table,
          op: this._op,
          select: this._select,
          payload: this._payload,
          filters: this._filters,
          orders: this._orders,
          limit: this._limit,
          single: this._single,
          maybeSingle: this._maybeSingle
        })
      });
      if (!ok || json.error) {
        const msg = typeof json.error === 'string' ? json.error : (json.error?.message || 'Database request failed');
        return { data: null, error: { message: msg } };
      }
      return { data: json.data ?? null, error: null };
    }

    then(resolve, reject) {
      return this._exec().then(resolve, reject);
    }
  }

  function createClient() {
    const auth = {
      async getSession() {
        const stored = loadStored();
        if (!stored?.access_token) return { data: { session: null }, error: null };
        const { ok, json } = await apiJson('/api/auth/me', { method: 'GET' });
        if (!ok || !json.user) {
          saveStored(null);
          return { data: { session: null }, error: null };
        }
        const session = { access_token: stored.access_token, user: json.user };
        saveStored(session);
        return { data: { session }, error: null };
      },
      async getUser() {
        const stored = loadStored();
        if (!stored?.access_token) return { data: { user: null }, error: null };
        const { ok, json } = await apiJson('/api/auth/me', { method: 'GET' });
        if (!ok || !json.user) {
          saveStored(null);
          return { data: { user: null }, error: null };
        }
        saveStored({ access_token: stored.access_token, user: json.user });
        return { data: { user: json.user }, error: null };
      },
      async signInWithPassword({ email, password }) {
        const { ok, json } = await apiJson('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        if (!ok || !json.session) {
          return { data: { user: null, session: null }, error: { message: json.error || 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' } };
        }
        saveStored(json.session);
        return { data: { user: json.session.user, session: json.session }, error: null };
      },
      async signUp({ email, password }) {
        const { ok, json } = await apiJson('/api/auth/signup', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        if (!ok || !json.session) {
          return { data: { user: null, session: null }, error: { message: json.error || 'สมัครสมาชิกไม่สำเร็จ' } };
        }
        saveStored(json.session);
        return { data: { user: json.session.user, session: json.session }, error: null };
      },
      async signOut() {
        saveStored(null);
        return { error: null };
      },
      onAuthStateChange() {
        return { data: { subscription: { unsubscribe() {} } } };
      }
    };

    return {
      auth,
      from(table) {
        return new CfQuery(table);
      },
      async rpc(fnName, args = {}) {
        const { ok, json } = await apiJson(`/api/rpc/${encodeURIComponent(fnName)}`, {
          method: 'POST',
          body: JSON.stringify(args || {})
        });
        if (!ok || json.error) {
          const msg = typeof json.error === 'string' ? json.error : (json.error?.message || 'RPC failed');
          return { data: null, error: { message: msg } };
        }
        return { data: json.data ?? null, error: null };
      }
    };
  }

  window.supabase = { createClient };
})();
