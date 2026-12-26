/* AdMob Kazanç Paneli — kişisel, salt-okunur AdMob paneli.
   Veri: AdMob API v1 (networkReport). Giriş: Google OAuth (tarayıcıda, sunucusuz). */
(function () {
  'use strict';

  const CFG = window.ADMOB_CONFIG || {};
  const THEMES = window.THEMES;
  const SCOPE = 'https://www.googleapis.com/auth/admob.readonly https://www.googleapis.com/auth/analytics.readonly';
  const API = 'https://admob.googleapis.com/v1/';
  const DEMO = !CFG.CLIENT_ID;
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  const S = {
    custom: LS.get('customIcons', {}),
    period: 'bugun', cur: LS.get('cur', 'TRY'), tab: 'ozet', app: 'all',
    theme: LS.get('theme', 'orman'), showThemes: false,
    loading: false, error: '', needLogin: false, updated: null,
    apps: [], daily: {}, lifetime: {}, countries: {}, countriesLoading: false,
    ga: {}, gaLoading: false, gaProps: null, gaErr: '', gaScope: false,
    ads: {}, adsLoading: false, sel: null, goals: LS.get('goals', {}), showGoal: false, alertOff: LS.get('alertOff', '')
  };

  // ---------- yardımcılar ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (n, d) => (isFinite(n) ? n : 0).toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const money = (v) => S.cur === 'TRY' ? '₺' + nf(v, 2) : nf(v, 2) + ' $';
  const pctf = (v, d) => isFinite(v) ? '%' + nf(v * 100, d) : '–';
  const ymd = (dt) => dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') + String(dt.getDate()).padStart(2, '0');
  const dObj = (dt) => ({ year: dt.getFullYear(), month: dt.getMonth() + 1, day: dt.getDate() });
  const addDays = (dt, n) => { const x = new Date(dt); x.setDate(x.getDate() + n); return x; };
  const today0 = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return t; };
  const zero = () => ({ e: 0, imp: 0, clk: 0, req: 0, mat: 0 });
  const add = (a, b) => { a.e += b.e; a.imp += b.imp; a.clk += b.clk; a.req += b.req; a.mat += b.mat; return a; };
  let regionNames = null;
  try { regionNames = new Intl.DisplayNames(['tr'], { type: 'region' }); } catch (e) {}
  const countryName = (c) => { try { return (regionNames && regionNames.of(c)) || c; } catch (e) { return c; } };

  const PERIODS = {
    bugun: { label: 'Bugün', hero: 'Bugünkü kazanç', prevLabel: 'dünle kıyasla', days: 1 },
    dun: { label: 'Dün', hero: 'Dünkü kazanç', prevLabel: 'önceki günle kıyasla', days: 1 },
    hafta: { label: '7 Gün', hero: 'Son 7 günün kazancı', prevLabel: 'önceki 7 günle kıyasla', days: 7 },
    ay: { label: '30 Gün', hero: 'Son 30 günün kazancı', prevLabel: 'önceki 30 günle kıyasla', days: 30 },
    buay: { label: 'Bu ay', hero: 'Bu ayın kazancı', prevLabel: 'geçen ayın aynı gününe göre', get days() { return today0().getDate(); } }
  };
  function ranges(per) {
    const t = today0();
    if (per === 'buay') {
      const first = new Date(t.getFullYear(), t.getMonth(), 1), n = t.getDate();
      const lf = new Date(t.getFullYear(), t.getMonth() - 1, 1), lastLen = new Date(t.getFullYear(), t.getMonth(), 0).getDate();
      return { start: first, end: t, pStart: lf, pEnd: addDays(lf, Math.min(n, lastLen) - 1) };
    }
    const off = per === 'dun' ? 1 : 0;
    const n = PERIODS[per].days;
    const end = addDays(t, -off), start = addDays(end, -(n - 1));
    return { start, end, pStart: addDays(start, -n), pEnd: addDays(start, -1) };
  }
  function sumDaily(start, end, appId) {
    const out = zero();
    for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
      const day = S.daily[ymd(d)];
      if (!day) continue;
      for (const id in day) if (appId === 'all' || appId === id) add(out, day[id]);
    }
    return out;
  }

  // ---------- Google girişi (yönlendirme ile; iPhone ana ekran uygulamasında da çalışır) ----------
  const redirectUri = () => CFG.REDIRECT_URI || (location.origin + location.pathname);
  function readTokenFromHash() {
    if (!location.hash || location.hash.indexOf('access_token=') < 0) return;
    const p = new URLSearchParams(location.hash.slice(1));
    const tok = p.get('access_token'), exp = Number(p.get('expires_in') || 3600);
    if (tok && p.get('state') === LS.get('oauthState', '')) {
      LS.set('tok', { t: tok, exp: Date.now() + (exp - 60) * 1000 });
    }
    LS.del('oauthState');
    history.replaceState(null, '', location.pathname + location.search);
  }
  function token() { const t = LS.get('tok', null); return t && t.exp > Date.now() ? t.t : null; }
  function login() {
    const state = Math.random().toString(36).slice(2) + Date.now().toString(36);
    LS.set('oauthState', state);
    const q = new URLSearchParams({
      client_id: CFG.CLIENT_ID, redirect_uri: redirectUri(), response_type: 'token',
      scope: SCOPE, include_granted_scopes: 'true', state
    });
    const hint = LS.get('loginHint', '');
    if (hint) q.set('login_hint', hint);
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + q.toString();
  }
  function logout() { LS.del('tok'); S.needLogin = true; S.apps = []; S.daily = {}; S.lifetime = {}; S.countries = {}; S.ga = {}; S.gaProps = null; render(); }

  async function api(path, body) {
    const tok = token();
    if (!tok) { const e = new Error('login'); e.login = true; throw e; }
    const r = await fetch(API + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
    if (r.status === 401) { LS.del('tok'); const e = new Error('login'); e.login = true; throw e; }
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error((j && j.error && j.error.message) || ('AdMob hatası ' + r.status));
    return j;
  }
  let account = null;
  async function report(start, end, dims) {
    const body = { reportSpec: {
      dateRange: { startDate: dObj(start), endDate: dObj(end) },
      dimensions: dims,
      metrics: ['ESTIMATED_EARNINGS', 'IMPRESSIONS', 'CLICKS', 'AD_REQUESTS', 'MATCHED_REQUESTS'],
      localizationSettings: { currencyCode: S.cur, languageCode: 'tr-TR' }
    } };
    const res = await api(account + '/networkReport:generate', body);
    const rows = [];
    (res || []).forEach((it) => {
      if (!it.row) return;
      const dv = it.row.dimensionValues || {}, mv = it.row.metricValues || {};
      const iv = (k) => Number((mv[k] && mv[k].integerValue) || 0);
      rows.push({
        dim: dv,
        m: { e: Number((mv.ESTIMATED_EARNINGS && mv.ESTIMATED_EARNINGS.microsValue) || 0) / 1e6,
             imp: iv('IMPRESSIONS'), clk: iv('CLICKS'), req: iv('AD_REQUESTS'), mat: iv('MATCHED_REQUESTS') }
      });
    });
    return rows;
  }

  // App Store ikonları (JSONP; Apple'ın herkese açık arama servisi)
  const ICON_TTL = 24 * 3600 * 1000;
  function jsonp(url) {
    return new Promise((resolve) => {
      const cb = '_jp' + Math.random().toString(36).slice(2);
      const sc = document.createElement('script');
      const done = (v) => { delete window[cb]; sc.remove(); resolve(v); };
      window[cb] = (j) => done(j);
      sc.onerror = () => done(null);
      sc.src = url + (url.indexOf('?') < 0 ? '?' : '&') + 'callback=' + cb;
      document.head.appendChild(sc);
      setTimeout(() => window[cb] && done(null), 8000);
    });
  }
  const artOf = (r) => r && (r.artworkUrl512 || r.artworkUrl100 || r.artworkUrl60);
  async function itunesById(id) {
    for (const c of ['tr', '']) {
      const j = await jsonp('https://itunes.apple.com/lookup?id=' + encodeURIComponent(id) + (c ? '&country=' + c : ''));
      const r = j && j.results && j.results[0];
      if (r && artOf(r)) return { u: artOf(r), seller: r.sellerName || r.artistName || '' };
    }
    return null;
  }
  async function itunesByName(name, sellers) {
    const j = await jsonp('https://itunes.apple.com/search?term=' + encodeURIComponent(name) + '&entity=software&country=tr&limit=15');
    const n = norm(name);
    const r = j && j.results && j.results.find((x) => sellers.indexOf(x.sellerName || x.artistName) >= 0 && (norm(x.trackName) === n || norm(x.trackName).indexOf(n) === 0));
    return r && artOf(r) ? { u: artOf(r) } : null;
  }
  // İkonları tazele: bağlı iOS uygulamalarında mağazadaki güncel ikon, bağlı olmayan/Android'de aynı geliştiricinin aynı adlı iOS uygulaması.
  async function refreshIcons(apps, force) {
    const cache = LS.get('icons2', {});
    const sellers = LS.get('sellers', []);
    const fresh = (c) => c && !force && Date.now() - c.t < ICON_TTL;
    const commit = () => {
      LS.set('icons2', cache); LS.set('sellers', sellers);
      apps.forEach((a) => { const c = cache[a.id]; a.icon = (c && c.u) || null; });
      render();
    };
    await Promise.all(apps.filter((a) => a.platform === 'iOS' && a.storeId && !fresh(cache[a.id])).map(async (a) => {
      const r = await itunesById(a.storeId);
      if (r) { cache[a.id] = { u: r.u, t: Date.now() }; if (r.seller && sellers.indexOf(r.seller) < 0) sellers.push(r.seller); }
    }));
    commit();
    const hasTwin = (a) => apps.some((o) => o.id !== a.id && cache[o.id] && cache[o.id].u && norm(o.name) === norm(a.name));
    await Promise.all(apps.filter((a) => !(a.platform === 'iOS' && a.storeId) && !fresh(cache[a.id]) && !hasTwin(a) && sellers.length).map(async (a) => {
      const r = await itunesByName(a.name, sellers);
      cache[a.id] = { u: r ? r.u : null, t: Date.now() };
    }));
    commit();
  }
  window.__badIcon = (el) => {
    const u = el.getAttribute('src'); if (!u) return;
    S.apps.forEach((a) => { if (a.icon === u) a.icon = null; });
    const c = LS.get('icons2', {}); Object.keys(c).forEach((k) => { if (c[k].u === u) c[k] = { u: null, t: 0 }; }); LS.set('icons2', c);
    render();
  };

  async function loadAll(force) {
    if (DEMO) { loadDemo(); return; }
    if (!token()) { S.needLogin = true; render(); return; }
    S.loading = true; S.error = ''; S.needLogin = false; render();
    try {
      if (!account) {
        const acc = await api('accounts');
        if (!acc || !acc.account || !acc.account.length) throw new Error('Bu Google hesabında AdMob hesabı bulunamadı.');
        account = acc.account[0].name;
      }
      // Uygulamalar
      const appsRes = await api(account + '/apps?pageSize=100');
      const iconCache = LS.get('icons2', {});
      const apps = ((appsRes && appsRes.apps) || []).map((a) => ({
        id: a.appId,
        name: (a.linkedAppInfo && a.linkedAppInfo.displayName) || (a.manualAppInfo && a.manualAppInfo.displayName) || a.appId,
        platform: a.platform === 'IOS' ? 'iOS' : a.platform === 'ANDROID' ? 'Android' : '',
        storeId: a.linkedAppInfo && a.linkedAppInfo.appStoreId,
        icon: (iconCache[a.appId] && iconCache[a.appId].u) || null
      }));
      // Son 60 gün, gün × uygulama
      const t = today0();
      const [dailyRows, lifeRows] = await Promise.all([
        report(new Date(Math.min(addDays(t, -59).getTime(), new Date(t.getFullYear(), t.getMonth() - 1, 1).getTime())), t, ['DATE', 'APP']),
        lifetimeRows(t)
      ]);
      const daily = {};
      dailyRows.forEach((r) => {
        const d = r.dim.DATE && r.dim.DATE.value, id = r.dim.APP && r.dim.APP.value;
        if (!d || !id) return;
        (daily[d] = daily[d] || {})[id] = add(daily[d][id] || zero(), r.m);
        if (!apps.find((a) => a.id === id)) apps.push({ id, name: (r.dim.APP.displayLabel || id), platform: '', icon: null });
      });
      const life = {};
      lifeRows.forEach((r) => { const id = r.dim.APP && r.dim.APP.value; if (id) life[id] = add(life[id] || zero(), r.m); });
      S.apps = apps; S.daily = daily; S.lifetime = life; S.countries = {}; S.ads = {};
      S.updated = new Date();
      if (S.app !== 'all' && !apps.find((a) => a.id === S.app)) S.app = 'all';
      // İkonlar arka planda
      refreshIcons(apps, force);
    } catch (e) {
      if (e.login) S.needLogin = true; else S.error = e.message || String(e);
    }
    S.loading = false; render();
    nav();
    S.ga = {}; S.gaErr = '';
  }
  async function lifetimeRows(t) {
    // Uzun tarih aralığını yıllara bölerek sorgula (2018'den bugüne).
    const calls = [];
    for (let y = 2018; y <= t.getFullYear(); y++) {
      const s = new Date(y, 0, 1), e = y === t.getFullYear() ? t : new Date(y, 11, 31);
      calls.push(report(s, e, ['MONTH', 'APP']).catch(() => []));
    }
    return (await Promise.all(calls)).flat();
  }
  async function loadCountries() {
    const key = S.cur + '|' + S.period;
    if (S.countries[key] || S.countriesLoading) return;
    if (DEMO) { S.countries[key] = demoCountries(); render(); return; }
    S.countriesLoading = true; render();
    try {
      const r = ranges(S.period);
      const rows = await report(r.start, r.end, ['COUNTRY', 'APP']);
      S.countries[key] = rows.map((x) => ({ c: x.dim.COUNTRY && x.dim.COUNTRY.value, app: x.dim.APP && x.dim.APP.value, m: x.m })).filter((x) => x.c);
    } catch (e) {
      if (e.login) S.needLogin = true; else S.error = e.message || String(e);
    }
    S.countriesLoading = false; render();
  }


  function nav() {
    if (S.tab === 'countries') loadCountries();
    else if (S.tab === 'ads') loadAds();
    else if (S.tab === 'hours') loadGA();
  }
  async function loadAds() {
    const key = S.cur + '|' + S.period;
    if (S.ads[key] || S.adsLoading) return;
    if (DEMO) { S.ads[key] = demoAds(); render(); return; }
    S.adsLoading = true; render();
    try {
      const r = ranges(S.period);
      let rows;
      try { rows = await report(r.start, r.end, ['AD_UNIT', 'FORMAT']); }
      catch (e) { if (e.login) throw e; rows = await report(r.start, r.end, ['AD_UNIT']); }
      S.ads[key] = rows.map((x) => {
        const u = x.dim.AD_UNIT || {}, f = x.dim.FORMAT || {};
        return { u: u.value, n: u.displayLabel || u.value, f: f.displayLabel || f.value || '', app: x.dim.APP && x.dim.APP.value, m: x.m };
      }).filter((x) => x.u);
    } catch (e) {
      S.ads[key] = [];
      if (e.login) S.needLogin = true; else S.error = e.message || String(e);
    }
    S.adsLoading = false; render();
  }

  // ---------- Firebase (Google Analytics 4) ----------
  // Firebase Analytics verisi GA4 mülklerinde durur. Mülkler Admin API ile bulunur, raporlar Data API ile alınır.
  async function gaFetch(url, body) {
    const tok = token();
    if (!tok) { const e = new Error('login'); e.login = true; throw e; }
    const r = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    });
    if (r.status === 401) { LS.del('tok'); const e = new Error('login'); e.login = true; throw e; }
    const j = await r.json().catch(() => null);
    if (!r.ok) {
      const msg = (j && j.error && j.error.message) || ('Analytics hatası ' + r.status);
      const e = new Error(msg);
      if (r.status === 403 && /scope|insufficient/i.test(msg)) e.scope = true;
      throw e;
    }
    return j;
  }
  const AD_EVENTS = ['ad_interstitial', 'ad_rewarded'];
  const norm = (s) => String(s || '').toLocaleLowerCase('tr-TR').replace(/akademi/g, 'academy').replace(/ş/g, 's').replace(/[^a-z0-9]/g, '').replace(/susi/g, 'sushi');
  // Saat dilimi farkı (saat): mülkün saatleri cihaz saatine çevrilir
  function tzOffsetH(tz) {
    try {
      const d = new Date();
      const f = (z) => { const p = new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(d); const g = (k) => Number(p.find((x) => x.type === k).value); return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')); };
      return Math.round((f(Intl.DateTimeFormat().resolvedOptions().timeZone) - f(tz)) / 3600000);
    } catch (e) { return 0; }
  }
  async function gaProps() {
    if (S.gaProps) return S.gaProps;
    const out = []; let page = '';
    do {
      const j = await gaFetch('https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200' + (page ? '&pageToken=' + encodeURIComponent(page) : ''));
      ((j && j.accountSummaries) || []).forEach((a) => (a.propertySummaries || []).forEach((p) => out.push({ id: p.property, name: p.displayName, tz: null })));
      page = j && j.nextPageToken;
    } while (page);
    await Promise.all(out.map(async (p) => { try { const d = await gaFetch('https://analyticsadmin.googleapis.com/v1beta/' + p.id); p.tz = d && d.timeZone; } catch (e) {} }));
    S.gaProps = out;
    return out;
  }
  const gaDate = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function gaKey() { return S.period + '|' + S.app; }
  // Seçili AdMob uygulamasına karşılık gelen Firebase mülkü + platform
  function gaTarget(props) {
    if (S.app === 'all') return { props, platform: null };
    const a = S.apps.find((x) => x.id === S.app);
    if (!a) return { props, platform: null };
    const m = props.filter((p) => norm(p.name) === norm(a.name) || norm(p.name).indexOf(norm(a.name)) >= 0 || norm(a.name).indexOf(norm(p.name)) >= 0);
    return { props: m, platform: a.platform || null, none: !m.length };
  }
  async function loadGA() {
    const key = gaKey();
    if (S.ga[key] || S.gaLoading) return;
    if (DEMO) { S.ga[key] = demoGA(); render(); return; }
    if (!token()) return;
    S.gaLoading = true; S.gaErr = ''; render();
    try {
      const props = await gaProps();
      const tg = gaTarget(props);
      const r = ranges(S.period);
      const res = { props: tg.props.length, none: !!tg.none, noAccount: !props.length, users: 0, newUsers: 0, sessions: 0, engage: 0, ads: 0, adHours: new Array(24).fill(0), userHours: new Array(24).fill(0), days: PERIODS[S.period].days, tzShift: 0, dateSet: {} };
      const withPlat = (f) => {
        if (!tg.platform) return f;
        const pf = { filter: { fieldName: 'platform', stringFilter: { value: tg.platform, caseSensitive: false } } };
        return f ? { andGroup: { expressions: [f, pf] } } : pf;
      };
      const dr = [{ startDate: gaDate(r.start), endDate: gaDate(r.end) }];
      await Promise.all(tg.props.map(async (p) => {
        const reqs = [
          { dateRanges: dr, metrics: [{ name: 'activeUsers' }, { name: 'newUsers' }, { name: 'sessions' }, { name: 'userEngagementDuration' }], dimensionFilter: withPlat(null) },
          { dateRanges: dr, dimensions: [{ name: 'hour' }, { name: 'eventName' }], metrics: [{ name: 'eventCount' }], dimensionFilter: withPlat({ filter: { fieldName: 'eventName', inListFilter: { values: AD_EVENTS.concat('ad_impression') } } }), limit: 200 },
          { dateRanges: dr, dimensions: [{ name: 'hour' }], metrics: [{ name: 'activeUsers' }], dimensionFilter: withPlat(null), limit: 50 },
          { dateRanges: dr, dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }], dimensionFilter: withPlat(null), limit: 400 }
        ].map((q) => { if (!q.dimensionFilter) delete q.dimensionFilter; return q; });
        const j = await gaFetch('https://analyticsdata.googleapis.com/v1beta/' + p.id + ':batchRunReports', { requests: reqs });
        const rep = (j && j.reports) || [];
        const num = (row, i) => Number((row.metricValues[i] || {}).value || 0);
        const tot = (rep[0] && rep[0].rows && rep[0].rows[0]) || null;
        if (tot) { res.users += num(tot, 0); res.newUsers += num(tot, 1); res.sessions += num(tot, 2); res.engage += num(tot, 3); }
        const sh = p.tz ? tzOffsetH(p.tz) : 0; res.tzShift = sh;
        const put = (arr, rp) => ((rp && rp.rows) || []).forEach((row) => { const h = (Number(row.dimensionValues[0].value) + sh + 24) % 24; arr[h] += num(row, 0); });
        // Reklam: oyunun kendi olayları (ad_interstitial + ad_rewarded). SDK'nın ad_impression olayı aynı reklamları
        // ikinci kez sayacağı için yalnızca oyun kendi olaylarını göndermiyorsa kullanılır (Sushi 1.0.4).
        const adRows = (rep[1] && rep[1].rows) || [];
        const own = adRows.some((row) => AD_EVENTS.indexOf(row.dimensionValues[1].value) >= 0);
        adRows.forEach((row) => {
          const en = row.dimensionValues[1].value;
          if (own && en === 'ad_impression') return;
          const h = (Number(row.dimensionValues[0].value) + sh + 24) % 24; res.adHours[h] += num(row, 0);
        });
        put(res.userHours, rep[2]);
        ((rep[3] && rep[3].rows) || []).forEach((row) => { if (num(row, 0) > 0) res.dateSet[row.dimensionValues[0].value] = 1; });
      }));
      res.ads = res.adHours.reduce((a, b) => a + b, 0);
      // Ortalama, verinin olduğu günlere göre (Firebase yeni eklendiği için)
      res.days = Math.max(1, Math.min(res.days, Object.keys(res.dateSet).length || res.days));
      S.ga[key] = res; S.gaScope = false;
    } catch (e) {
      if (e.login) S.needLogin = true;
      else if (e.scope) S.gaScope = true;
      else S.gaErr = e.message || String(e);
    }
    S.gaLoading = false; render();
    // Yükleme sırasında dönem/uygulama değiştiyse yenisini de getir
    if (gaKey() !== key && S.tab === 'hours' && !S.ga[gaKey()] && !S.gaErr && !S.gaScope) loadGA();
  }

  // ---------- örnek veri (Client ID girilmeden önce) ----------
  function loadDemo() {
    const rate = S.cur === 'TRY' ? 43 : 1;
    S.apps = [
      { id: 'demo1', name: 'Barista Akademi', platform: 'iOS', icon: null },
      { id: 'demo2', name: 'Suşi Akademi', platform: 'iOS', icon: null },
      { id: 'demo3', name: 'Pizza Akademi', platform: 'iOS', icon: null },
      { id: 'demo4', name: 'Barista Akademi', platform: 'Android', icon: null }
    ];
    const share = { demo1: [0.50, 0.46], demo4: [0.24, 0.24], demo2: [0.17, 0.19], demo3: [0.09, 0.11] };
    const t = today0(); S.daily = {}; S.lifetime = {};
    for (let i = 0; i < 70; i++) {
      const d = addDays(t, -i), base = (3.2 + Math.sin(i * 1.7) * 0.6 + (70 - i) * 0.012) * (i === 1 ? 0.4 : 1);
      const imp = Math.round(base * 120);
      S.daily[ymd(d)] = {};
      for (const id in share) {
        const im = Math.round(imp * share[id][1]);
        const req = Math.round(im / (0.92 * 0.78));
        const m = { e: base * share[id][0] * rate, imp: im, clk: Math.round(im * 0.024), req, mat: Math.round(req * 0.92) };
        S.daily[ymd(d)][id] = m;
        S.lifetime[id] = add(S.lifetime[id] || zero(), m);
      }
    }
    for (const id in S.lifetime) S.lifetime[id].e *= 2.2;
    S.updated = new Date(); S.loading = false; S.countries = {}; S.ga = {};
    render();
  }

  function demoGA() {
    const n = PERIODS[S.period].days, sc = S.app === 'all' ? 1 : 0.45;
    const shape = (h) => Math.max(0.05, Math.sin((h - 7) / 16 * Math.PI)) + (h >= 19 && h <= 22 ? 0.6 : 0);
    const adHours = [], userHours = [];
    for (let h = 0; h < 24; h++) { adHours.push(Math.round(shape(h) * 40 * n * sc)); userHours.push(Math.round(shape(h) * 12 * n * sc)); }
    const ads = adHours.reduce((a, b) => a + b, 0);
    return { props: 1, users: Math.round(140 * Math.sqrt(n) * sc), newUsers: Math.round(30 * n * sc), sessions: Math.round(90 * n * sc), engage: 210 * 90 * n * sc, ads, adHours, userHours, days: n, tzShift: 0 };
  }
  function demoAds() {
    const r = ranges(S.period), rows = [];
    const defs = [['Banner', 'banner', 0.14, 0.52], ['Geçiş', 'interstitial', 0.49, 0.31], ['Ödüllü', 'rewarded', 0.37, 0.17]];
    S.apps.forEach((a) => {
      const m = sumDaily(r.start, r.end, a.id);
      defs.forEach((d) => rows.push({
        u: a.id + '/' + d[1], n: a.name.replace(/ /g, '_') + '_' + d[0], f: d[1], app: a.id,
        m: { e: m.e * d[2], imp: Math.round(m.imp * d[3]), clk: Math.round(m.clk * d[3]), req: Math.round(m.req * d[3]), mat: Math.round(m.mat * d[3]) }
      }));
    });
    return rows;
  }

  function demoCountries() {
    const r = ranges(S.period), out = [];
    const C = [['US', 0.34, 0.10], ['DE', 0.22, 0.14], ['GB', 0.12, 0.08], ['TR', 0.11, 0.46], ['NL', 0.08, 0.07], ['FR', 0.07, 0.08], ['JP', 0.06, 0.07]];
    S.apps.forEach((a) => {
      const tot = sumDaily(r.start, r.end, a.id);
      C.forEach((c) => out.push({ c: c[0], app: a.id, m: { e: tot.e * c[1], imp: Math.round(tot.imp * c[2]), clk: 0, req: 0, mat: 0 } }));
    });
    return out;
  }

  // ---------- görünüm ----------
  function T() {
    const b = THEMES[S.theme] || THEMES.orman;
    return Object.assign({}, b, {
      rs: Math.max(4, Math.round(b.r * 0.7)),
      fontStack: "'" + b.font + "', system-ui, sans-serif",
      headStack: "'" + b.head + "', system-ui, sans-serif"
    });
  }
  function pBadge(a, t, on) {
    if (!a || !a.platform) return '';
    const ios = a.platform === 'iOS';
    const bg = on ? t.onAccent : (ios ? t.chip : t.tagBg), fg = on ? t.accent : (ios ? t.text : t.tagFg);
    return `<span style="flex:none;font-size:10px;font-weight:700;line-height:1;padding:3px 6px;border-radius:6px;background:${bg};color:${fg}">${esc(a.platform)}</span>`;
  }
  function iconUrl(a) {
    if (!a) return null;
    if (S.custom[a.id]) return S.custom[a.id];
    if (a.icon) return a.icon;
    const twin = S.apps.find((o) => o.id !== a.id && (S.custom[o.id] || o.icon) && norm(o.name) === norm(a.name));
    return twin ? (S.custom[twin.id] || twin.icon) : null;
  }
  function appIcon(a, size, t, on) {
    const r = Math.round(size * 0.27);
    const u = iconUrl(a);
    if (u) return `<img class="appicon" src="${esc(u)}" onerror="window.__badIcon&&window.__badIcon(this)" alt="" width="${size}" height="${size}" style="width:${size}px;height:${size}px;border-radius:${r}px;flex:none">`;
    const bg = on ? t.onAccent : t.chip, fg = on ? t.accent : t.text;
    return `<span aria-hidden="true" style="width:${size}px;height:${size}px;flex:none;border-radius:${r}px;background:${bg};color:${fg};display:flex;align-items:center;justify-content:center;font-size:${Math.round(size * 0.42)}px;font-weight:800">${esc((a ? a.name : '?').charAt(0))}</span>`;
  }
  const ICON_REFRESH = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>';
  const ICON_PALETTE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.2" fill="currentColor"/><circle cx="10.5" cy="7" r="1.2" fill="currentColor"/><circle cx="15" cy="7.5" r="1.2" fill="currentColor"/></svg>';
  const ICON_ALL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>';

  function render() {
    const t = T();
    document.documentElement.style.setProperty('--bg', t.bg);
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', t.bg);
    const root = document.getElementById('app');
    root.style.background = t.bg; root.style.color = t.text; root.style.fontFamily = t.fontStack;

    if (S.needLogin && !DEMO) { root.innerHTML = loginView(t); return; }

    const card = `background:${t.surface};border:1px solid ${t.border};border-radius:${t.r}px`;
    const iconBtn = `width:44px;height:44px;flex:none;border:1px solid ${t.border};border-radius:${t.rs}px;background:${t.surface};color:${t.text};display:flex;align-items:center;justify-content:center;padding:0`;
    const r = ranges(S.period), P = PERIODS[S.period];
    const cur = sumDaily(r.start, r.end, 'all'), prev = sumDaily(r.pStart, r.pEnd, 'all');
    const delta = prev.e > 0 ? (cur.e - prev.e) / prev.e : null;
    const upd = S.updated ? S.updated.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + ' · ' + S.updated.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) + '’de güncellendi' : 'Yükleniyor…';

    let h = `<div style="flex:none;padding:16px 20px 0;display:flex;flex-direction:column;gap:12px">
      <div style="display:flex;flex-direction:column;gap:4px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <h1 style="margin:0;font-size:24px;font-weight:700;letter-spacing:-0.02em;font-family:${t.headStack};min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Kazançlar</h1>
          <div style="display:flex;align-items:center;gap:8px;flex:none">
            <button data-act="refresh" aria-label="Verileri yenile" style="${iconBtn}"><span class="${S.loading ? 'spin' : ''}" style="display:flex">${ICON_REFRESH}</span></button>
            <button data-act="themes" aria-label="Tema seç" style="${iconBtn}">${ICON_PALETTE}</button>
            <div style="display:flex;background:${t.chip};border-radius:${t.rs}px;padding:3px;gap:2px">
              ${[['TRY', '₺'], ['USD', '$']].map((c) => `<button data-cur="${c[0]}" aria-pressed="${S.cur === c[0]}" style="min-width:44px;min-height:36px;border:0;border-radius:${Math.max(3, t.rs - 4)}px;font-size:14px;font-weight:700;background:${S.cur === c[0] ? t.surface : 'transparent'};color:${S.cur === c[0] ? t.text : t.muted}">${c[1]}</button>`).join('')}
            </div>
          </div>
        </div>
        <div style="font-size:12px;color:${t.muted}">${esc(upd)}${DEMO ? ' · Örnek veri' : ''}</div>
      </div>
      <div style="${card};padding:14px;display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;gap:4px;background:${t.seg};border-radius:${t.rs}px;padding:4px">
          ${Object.keys(PERIODS).map((k) => `<button data-period="${k}" aria-pressed="${k === S.period}" style="flex:1 1 0;min-width:0;white-space:nowrap;min-height:44px;padding:0 2px;border:0;border-radius:${Math.max(3, t.rs - 4)}px;font-size:12px;font-weight:700;background:${k === S.period ? t.accent : 'transparent'};color:${k === S.period ? t.onAccent : t.segOff}">${PERIODS[k].label}</button>`).join('')}
        </div>
        <div style="display:flex;flex-direction:column;gap:2px">
          <div style="font-size:13px;color:${t.muted}">${P.hero}</div>
          <div style="font-size:40px;font-weight:700;letter-spacing:-0.03em;line-height:1.1;font-family:${t.headStack}">${money(cur.e)}</div>
          <div style="font-size:13px;font-weight:700;color:${delta === null ? t.muted : delta >= 0 ? t.up : t.down}">${delta === null ? '–' : (delta >= 0 ? '▲ +' : '▼ −') + nf(Math.abs(delta * 100), 1) + '%'} <span style="font-weight:400;color:${t.muted}">${P.prevLabel}</span></div>
          ${heroExtra(t, r)}
        </div>
      </div>
      <div role="tablist" style="display:flex;gap:2px;border-bottom:1px solid ${t.border}">
        ${[['ozet', 'Özet'], ['apps', 'Uygulamalar'], ['countries', 'Ülkeler'], ['ads', 'Reklamlar'], ['hours', 'Saatler']].map((x) => `<button role="tab" data-tab="${x[0]}" aria-selected="${S.tab === x[0]}" style="flex:1 1 auto;min-width:0;padding:0 4px;white-space:nowrap;min-height:48px;border:0;background:transparent;border-bottom:3px solid ${S.tab === x[0] ? t.accent : 'transparent'};margin-bottom:-1px;font-size:13px;font-weight:700;font-family:${t.headStack};color:${S.tab === x[0] ? t.text : t.muted}">${x[1]}</button>`).join('')}
      </div>
    </div>
    <div class="scroll">`;

    if (S.error) h += `<div role="alert" style="${card};padding:14px;font-size:13px;line-height:1.5;color:${t.down}">${esc(S.error)}</div>`;
    h += alertsView(t, card);

    if (S.tab === 'ozet') h += ozet(t, r, card);
    else if (S.tab === 'apps') h += appsTab(t, r, card);
    else if (S.tab === 'countries') h += countriesTab(t, card);
    else if (S.tab === 'ads') h += adsTab(t, card);
    else h += hoursTab(t, card);

    h += `<div style="font-size:12px;line-height:1.5;color:${t.muted};padding:0 4px">Bugünün rakamları tahminidir ve AdMob’dan birkaç saat gecikmeyle gelir.${DEMO ? '' : ` <button data-act="logout" style="border:0;background:transparent;color:${t.muted};text-decoration:underline;padding:0;font-size:12px">Çıkış yap</button>`}</div></div>`;

    if (S.showThemes) h += themeSheet(t);
    if (S.showGoal) h += goalSheet(t);
    const sc0 = root.querySelector('.scroll'), top0 = sc0 ? sc0.scrollTop : 0;
    root.innerHTML = h;
    const sc1 = root.querySelector('.scroll'); if (sc1 && top0) sc1.scrollTop = top0;
    const on = root.querySelector('.chips button[aria-pressed="true"]');
    if (on) { const c = on.parentElement; c.scrollLeft = Math.max(0, on.offsetLeft - 20 - c.offsetLeft + 0); }
  }

  function ozet(t, r, card) {
    const A = S.app === 'all' ? null : S.apps.find((a) => a.id === S.app);
    const m = sumDaily(r.start, r.end, S.app);
    let life = zero();
    for (const id in S.lifetime) if (S.app === 'all' || S.app === id) add(life, S.lifetime[id]);
    const chips = [{ id: 'all', name: 'Tümü' }].concat(S.apps).map((a) => {
      const on = S.app === a.id;
      const ic = a.id === 'all'
        ? `<span style="width:28px;height:28px;flex:none;border-radius:8px;background:${on ? t.onAccent : t.chip};color:${on ? t.accent : t.text};display:flex;align-items:center;justify-content:center">${ICON_ALL}</span>`
        : appIcon(a, 28, t, on);
      return `<button data-app="${esc(a.id)}" aria-pressed="${on}" style="flex:none;min-height:40px;padding:0 14px 0 5px;display:flex;align-items:center;gap:8px;border:1px solid ${on ? t.accent : t.border};border-radius:999px;background:${on ? t.accent : t.surface};color:${on ? t.onAccent : t.text};font-size:13px;font-weight:700">${ic}${esc(a.name)}${a.id === 'all' ? '' : pBadge(a, t, on)}</button>`;
    }).join('');
    const tiles = [
      ['Tahmini kazanç', money(m.e)],
      ['Gösterim BGBM', m.imp ? money(m.e / m.imp * 1000) : '–'],
      ['Gösterimler', nf(m.imp, 0)],
      ['Tıklamalar', nf(m.clk, 0)],
      ['İstekler', nf(m.req, 0)],
      ['Gösterim TO', pctf(m.clk / m.imp, 2)],
      ['Eşleşme oranı', pctf(m.mat / m.req, 1)],
      ['Gösterim oranı', pctf(m.imp / m.mat, 1)]
    ].map((x) => `<div style="${card.replace(t.r + 'px', t.rs + 'px')};padding:9px 12px;display:flex;flex-direction:column;gap:2px;min-width:0"><div style="font-size:12px;color:${t.muted};overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${x[0]}</div><div style="font-size:18px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${x[1]}</div></div>`).join('');
    return `<div class="chips">${chips}</div>
      <div style="background:${t.heroBg};color:${t.heroText};border-radius:${t.r}px;padding:14px 16px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 12px">
        <div style="font-size:12px;color:${t.heroMuted}">${A ? esc(A.name) + (A.platform ? ' (' + esc(A.platform) + ')' : '') + ' · toplam kazanç' : 'Şu ana kadar toplam kazanç'}</div>
        <div style="font-size:26px;font-weight:700;letter-spacing:-0.02em;font-family:${t.headStack}">${money(life.e)}</div>
      </div>
      ${S.period === 'buay' ? goalCard(t, card) : ''}
      ${dailyChart(t, r, card)}
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${tiles}</div>`;
  }

  const dlabel = (d) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const FMT = [['rewarded interstitial', 'Ödüllü geçiş'], ['rewarded', 'Ödüllü'], ['interstitial', 'Geçiş reklamı'], ['app open', 'Uygulama açılış'], ['appopen', 'Uygulama açılış'], ['native', 'Yerel'], ['banner', 'Banner']];
  function fmtName(f, n) {
    const hit = (txt) => { const s = String(txt || '').toLowerCase().replace(/[_-]/g, ' '); for (const k of FMT) if (s.includes(k[0])) return k[1]; return ''; };
    return hit(f) || (f ? String(f) : (hit(n) || 'Diğer'));
  }

  // Ay sonu tahmini: ay başından dünün sonuna kadar olan kazanç + son 7 tam günün ortalaması × kalan günler
  function forecast() {
    const t = today0(), dim = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(), dom = t.getDate();
    const first = new Date(t.getFullYear(), t.getMonth(), 1);
    const upto = sumDaily(first, addDays(t, -1), 'all').e;
    const todayE = sumDaily(t, t, 'all').e;
    let sum = 0, n = 0;
    for (let i = 1; i <= 7; i++) {
      const day = S.daily[ymd(addDays(t, -i))];
      if (!day) continue;
      let e = 0; for (const id in day) e += day[id].e;
      sum += e; n++;
    }
    const avg = n ? sum / n : 0;
    return { total: upto + Math.max(todayE, avg) + avg * (dim - dom), avg, dim, dom, soFar: upto + todayE };
  }

  function heroExtra(t, r) {
    if (!S.apps.length) return '';
    let h = '';
    if (S.period === 'buay') h += `<div style="font-size:13px;color:${t.muted}">Ay sonu tahmini <b style="color:${t.text}">${money(forecast().total)}</b></div>`;
    h += `<div style="font-size:12px;color:${t.muted}">Son 3 gün kesinleşmedi, biraz düşebilir.</div>`;
    return h;
  }

  function alertList() {
    if (!Object.keys(S.daily).length) return [];
    const t0 = today0(), y = addDays(t0, -1);
    const Y = sumDaily(y, y, 'all'), Td = sumDaily(t0, t0, 'all'), B = sumDaily(addDays(t0, -8), addDays(t0, -2), 'all');
    const out = [];
    [[Td, 'Bugün'], [Y, 'Dün']].forEach((x) => {
      const m = x[0];
      if (m.imp < 20) return;
      const c = m.clk / m.imp;
      if (c > 0.08 || (c > 0.04 && B.imp > 0 && c > 3 * B.clk / B.imp)) out.push(x[1] + ' tıklama oranı ' + pctf(c, 1) + ', normalden çok yüksek. Kendi reklamına dokunuyorsan hesabın risk altına girer; test cihazı ve test reklamı kullan.');
    });
    if (B.imp >= 200 && Y.imp >= 50) {
      const avgE = B.e / 7, drop = avgE > 0 && Y.e < avgE * 0.5;
      if (drop) out.push('Dünkü kazanç (' + money(Y.e) + ') son 7 günün ortalamasının (' + money(avgE) + ') yarısından az.');
      const be = B.e / B.imp * 1000, ye = Y.e / Y.imp * 1000;
      if (!drop && be > 0 && ye < be * 0.7) out.push('Dünkü gösterim BGBM ' + money(ye) + ', son 7 günün ortalaması ' + money(be) + '. Belirgin düşüş var.');
      if (B.req > 0 && Y.req >= 100 && Y.mat / Y.req < B.mat / B.req - 0.1) out.push('Eşleşme oranı dün ' + pctf(Y.mat / Y.req, 0) + ' oldu (önceki 7 gün ' + pctf(B.mat / B.req, 0) + ').');
    }
    return out.slice(0, 2);
  }
  function alertsView(t, card) {
    if (S.alertOff === ymd(today0())) return '';
    const l = alertList();
    if (!l.length) return '';
    return `<div role="status" style="${card};border-color:${t.down};padding:12px 4px 12px 14px;display:flex;gap:10px;align-items:flex-start">
      <span aria-hidden="true" style="flex:none;width:22px;height:22px;border-radius:50%;background:${t.down};color:${t.surface};display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;margin-top:1px">!</span>
      <div style="flex:1;min-width:0;font-size:13px;line-height:1.5;display:flex;flex-direction:column;gap:6px">${l.map((x) => `<div>${esc(x)}</div>`).join('')}</div>
      <button data-act="alertOff" aria-label="Uyarıyı bugünlük gizle" style="flex:none;min-width:44px;min-height:44px;margin:-10px 0 -10px 0;border:0;background:transparent;color:${t.muted};font-size:22px;line-height:1">×</button>
    </div>`;
  }

  function goalCard(t, card) {
    const G = S.goals[S.cur] || 0;
    if (!G) return `<div style="${card};padding:12px 14px 12px 16px;display:flex;justify-content:space-between;align-items:center;gap:12px">
      <div style="font-size:14px;line-height:1.4;color:${t.muted};min-width:0">Bu ay için kazanç hedefi koy; ilerlemeni ve ay sonu tahminini göster.</div>
      <button data-act="goal" style="flex:none;min-height:44px;padding:0 16px;border:0;border-radius:${t.rs}px;background:${t.accent};color:${t.onAccent};font-size:14px;font-weight:700">Hedef koy</button></div>`;
    const f = forecast(), pct = f.soFar / G * 100, left = Math.max(0, G - f.soFar), rem = Math.max(1, f.dim - f.dom + 1);
    const diff = f.total - G, good = diff >= 0;
    return `<div style="${card};padding:14px 16px;display:flex;flex-direction:column;gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <h2 style="margin:0;font-size:15px;font-weight:700">Aylık hedef</h2>
        <button data-act="goal" style="min-height:44px;margin:-8px -8px -8px 0;padding:0 8px;border:0;background:transparent;color:${t.muted};font-size:13px;font-weight:600;text-decoration:underline">Değiştir</button>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap"><span style="font-size:22px;font-weight:700;letter-spacing:-0.02em;font-family:${t.headStack}">${money(f.soFar)}</span><span style="font-size:13px;color:${t.muted}">/ ${money(G)} · %${nf(Math.min(pct, 999), 0)}</span></div>
      ${bar(pct, t, 8)}
      <div style="font-size:13px;line-height:1.5;color:${t.muted}">${left > 0 ? `Kalan <b style="color:${t.text}">${money(left)}</b> · günde ≈ ${money(left / rem)} gerekiyor` : '<b style="color:' + t.up + '">Hedefe ulaştın ✓</b>'}<br>Bu hızla ay sonu ≈ <b style="color:${t.text}">${money(f.total)}</b> <span style="color:${good ? t.up : t.down};font-weight:700">(hedefin ${money(Math.abs(diff))} ${good ? 'üstünde' : 'altında'})</span></div>
    </div>`;
  }
  function goalSheet(t) {
    const G = S.goals[S.cur] || '';
    return `<div style="position:absolute;inset:0;background:rgba(0,0,0,0.45);display:flex;flex-direction:column;justify-content:flex-end;z-index:6">
      <button data-act="closeGoal" aria-label="Kapat" style="flex:1;border:0;background:transparent"></button>
      <div role="dialog" aria-label="Aylık hedef" style="background:${t.surface};color:${t.text};border-radius:${t.r}px ${t.r}px 0 0;padding:20px 20px calc(20px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:14px">
        <h2 style="margin:0;font-size:18px;font-weight:700;font-family:${t.headStack}">Aylık kazanç hedefi</h2>
        <label style="display:flex;flex-direction:column;gap:6px;font-size:13px;color:${t.muted}">Hedef (${S.cur === 'TRY' ? '₺' : '$'})
          <input id="goalInput" type="number" inputmode="decimal" min="0" step="any" value="${G}" placeholder="örn. 3000" style="min-height:52px;border:1px solid ${t.border};border-radius:${t.rs}px;background:${t.bg};color:${t.text};padding:0 14px;font-size:20px;font-weight:700;font-family:inherit"></label>
        <div style="display:flex;gap:8px">
          ${G ? `<button data-act="clearGoal" style="min-height:48px;padding:0 16px;border:1px solid ${t.border};border-radius:${t.rs}px;background:transparent;color:${t.text};font-size:14px;font-weight:600">Kaldır</button>` : ''}
          <button data-act="saveGoal" style="flex:1;min-height:48px;border:0;border-radius:${t.rs}px;background:${t.accent};color:${t.onAccent};font-size:15px;font-weight:700">Kaydet</button>
        </div>
        <div style="font-size:12px;color:${t.muted}">Hedef, seçili para birimi için ayrı tutulur (₺ ve $ ayrı).</div>
      </div>
    </div>`;
  }

  function dailyChart(t, r, card) {
    if (!S.apps.length) return '';
    const end = r.end, n = S.period === 'ay' ? 30 : S.period === 'buay' ? Math.max(7, end.getDate()) : 7;
    const start = addDays(end, -(n - 1)), days = [];
    for (let i = 0; i < n; i++) { const d = addDays(start, i); days.push({ d, k: ymd(d), e: sumDaily(d, d, S.app).e }); }
    const max = Math.max(0.0001, ...days.map((x) => x.e));
    const cut = ymd(addDays(today0(), -2));
    const sel = days.find((x) => x.k === S.sel) || days[days.length - 1];
    const fresh = days.some((x) => x.k >= cut);
    const done = days.filter((x) => x.k < cut), pool = done.length ? done : days;
    const best = pool.reduce((a, b) => (b.e > a.e ? b : a));
    const avg = days.reduce((s, x) => s + x.e, 0) / n;
    const bars = days.map((x) => {
      const on = x.k === sel.k, hgt = Math.max(2, x.e / max * 100);
      const bg = x.k >= cut ? `repeating-linear-gradient(135deg,${t.accent} 0 3px,transparent 3px 6px)` : t.accent;
      return `<button data-day="${x.k}" aria-label="${dlabel(x.d)}: ${money(x.e)}" aria-pressed="${on}" style="flex:1 1 0;min-width:0;height:100%;border:0;padding:0;background:transparent;display:flex;align-items:flex-end"><span style="display:block;width:100%;height:${hgt}%;background:${bg};opacity:${on ? 1 : 0.5};border-radius:3px 3px 0 0;${on ? `outline:2px solid ${t.text};outline-offset:1px;` : ''}"></span></button>`;
    }).join('');
    return `<div style="${card};padding:14px 16px;display:flex;flex-direction:column;gap:10px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
        <h2 style="margin:0;font-size:15px;font-weight:700">Günlük kazanç</h2>
        <span style="font-size:13px;color:${t.muted};text-align:right"><b style="color:${t.text}">${money(sel.e)}</b> · ${dlabel(sel.d)}${sel.k >= cut ? ' (kesinleşmedi)' : ''}</span>
      </div>
      <div role="group" aria-label="Günlük kazanç grafiği" style="display:flex;align-items:stretch;gap:${n > 14 ? 2 : 5}px;height:96px">${bars}</div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:${t.muted}"><span>${dlabel(start)}</span><span>${dlabel(end)}</span></div>
      <div style="font-size:12px;line-height:1.5;color:${t.muted}">En iyi gün <b style="color:${t.text}">${dlabel(best.d)} · ${money(best.e)}</b> · Ortalama <b style="color:${t.text}">${money(avg)}</b>/gün${fresh ? '<br>Çizgili sütunlar henüz kesinleşmedi.' : ''}</div>
    </div>`;
  }

  function adsTab(t, card) {
    const chips = [{ id: 'all', name: 'Tümü' }].concat(S.apps).map((a) => {
      const on = S.app === a.id;
      return `<button data-app="${esc(a.id)}" aria-pressed="${on}" style="flex:none;min-height:36px;padding:0 12px;border:1px solid ${on ? t.accent : t.border};border-radius:999px;background:${on ? t.accent : t.surface};color:${on ? t.onAccent : t.text};font-size:13px;font-weight:600;white-space:nowrap">${esc(a.name)}${a.platform ? ' · ' + esc(a.platform) : ''}</button>`;
    }).join('');
    const data = S.ads[S.cur + '|' + S.period];
    const box = (inner) => `<div style="${card};padding:18px;display:flex;flex-direction:column;gap:14px">${inner}</div>`;
    const muted = (x) => `<div style="font-size:14px;color:${t.muted}">${x}</div>`;
    if (!data) return `<div class="chips">${chips}</div>${box(muted('Yükleniyor…'))}`;
    const rows = data.filter((x) => S.app === 'all' || !x.app || x.app === S.app);
    if (!rows.length) return `<div class="chips">${chips}</div>${box(muted('Bu dönemde reklam birimi verisi yok.'))}`;
    const agg = {}, tot = zero();
    rows.forEach((x) => { const k = fmtName(x.f, x.n); agg[k] = add(agg[k] || zero(), x.m); add(tot, x.m); });
    const fr = Object.keys(agg).map((k) => ({ k, m: agg[k] })).sort((a, b) => b.m.e - a.m.e);
    const ecpm = (m) => (m.imp ? money(m.e / m.imp * 1000) : '–');
    const fmtCard = box(`<h2 style="margin:0;font-size:15px;font-weight:700">Reklam biçimi</h2>` + fr.map((x) => `
      <div style="display:flex;flex-direction:column;gap:5px">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span style="font-size:15px;font-weight:600">${esc(x.k)}</span><span style="font-size:15px;font-weight:700;flex:none">${money(x.m.e)}</span></div>
        ${bar(tot.e ? x.m.e / tot.e * 100 : 0, t, 6)}
        <div style="font-size:12px;color:${t.muted}">%${nf(tot.e ? x.m.e / tot.e * 100 : 0, 0)} pay · BGBM ${ecpm(x.m)} · ${nf(x.m.imp, 0)} gösterim</div>
      </div>`).join(''));
    const units = rows.slice().sort((a, b) => b.m.e - a.m.e || b.m.imp - a.m.imp).slice(0, 30);
    const unitCard = box(`<h2 style="margin:0;font-size:15px;font-weight:700">Reklam birimleri</h2>` + units.map((x) => {
      const a = S.apps.find((o) => o.id === x.app);
      return `<div style="display:flex;align-items:center;gap:10px">${a ? appIcon(a, 32, t, false) : ''}
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span style="min-width:0;font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.n)}</span><span style="font-size:14px;font-weight:700;flex:none">${money(x.m.e)}</span></div>
          <div style="font-size:12px;color:${t.muted};overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(fmtName(x.f, x.n))}${a && a.platform ? ' · ' + esc(a.platform) : ''} · BGBM ${ecpm(x.m)} · ${nf(x.m.imp, 0)} gösterim</div>
        </div></div>`;
    }).join(''));
    return `<div class="chips">${chips}</div>${fmtCard}${unitCard}`;
  }

  function bar(pct, t, h) {
    return `<div style="height:${h}px;background:${t.track};border-radius:3px"><div style="height:${h}px;width:${Math.max(0, Math.min(100, pct))}%;background:${t.accent};border-radius:3px"></div></div>`;
  }

  function appsTab(t, r, card) {
    const rows = S.apps.map((a) => ({ a, m: sumDaily(r.start, r.end, a.id) })).sort((x, y) => y.m.e - x.m.e);
    const max = Math.max(0.0001, ...rows.map((x) => x.m.e));
    if (!rows.length) return `<div style="${card};padding:18px;font-size:14px;color:${t.muted}">${S.loading ? 'Yükleniyor…' : 'Uygulama bulunamadı.'}</div>`;
    const missing = rows.some((x) => !iconUrl(x.a));
    return `<div style="${card};padding:18px;display:flex;flex-direction:column;gap:14px">${rows.map((x) => {
      const custom = !!S.custom[x.a.id], none = !iconUrl(x.a);
      const ic = (custom || none)
        ? `<button data-icon="${esc(x.a.id)}" aria-label="${esc(x.a.name)} için simge ${custom ? 'değiştir' : 'ekle'}" style="position:relative;border:0;background:transparent;padding:0;flex:none;width:44px;height:44px;color:inherit">${appIcon(x.a, 44, t, false)}${none ? `<span aria-hidden="true" style="position:absolute;right:-4px;bottom:-4px;width:20px;height:20px;border-radius:50%;background:${t.accent};color:${t.onAccent};display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;line-height:1">+</span>` : ''}</button>`
        : appIcon(x.a, 44, t, false);
      return `<div style="display:flex;align-items:center;gap:12px">${ic}
        <button data-app-open="${esc(x.a.id)}" style="flex:1;min-width:0;border:0;background:transparent;padding:0;color:inherit;text-align:left;display:flex;flex-direction:column;gap:6px">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span style="min-width:0;display:flex;align-items:center;gap:6px"><span style="font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.a.name)}</span>${pBadge(x.a, t, false)}</span><span style="font-size:15px;font-weight:700;flex:none">${money(x.m.e)}</span></div>
          ${bar(x.m.e / max * 100, t, 6)}
          <div style="font-size:12px;color:${t.muted}">${nf(x.m.imp, 0)} gösterim</div>
        </button></div>`;
    }).join('')}${missing ? `<div style="font-size:12px;line-height:1.5;color:${t.muted}">Mağazadan simge bulunamayan uygulamada + düğmesine dokunup kendi simgeni seçebilirsin.</div>` : ''}</div>`;
  }

  function countriesTab(t, card) {
    const key = S.cur + '|' + S.period;
    const data = S.countries[key];
    const chips = [{ id: 'all', name: 'Tümü' }].concat(S.apps).map((a) => {
      const on = S.app === a.id;
      return `<button data-app="${esc(a.id)}" aria-pressed="${on}" style="flex:none;min-height:36px;padding:0 12px;border:1px solid ${on ? t.accent : t.border};border-radius:999px;background:${on ? t.accent : t.surface};color:${on ? t.onAccent : t.text};display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700">${esc(a.name)}${a.id === 'all' ? '' : pBadge(a, t, on)}</button>`;
    }).join('');
    if (!data) return `<div class="chips">${chips}</div><div style="${card};padding:18px;font-size:14px;color:${t.muted}">Yükleniyor…</div>`;
    const agg = {};
    data.forEach((x) => { if (S.app === 'all' || x.app === S.app) agg[x.c] = add(agg[x.c] || zero(), x.m); });
    const rows = Object.keys(agg).map((c) => ({ c, m: agg[c] })).sort((a, b) => b.m.e - a.m.e || b.m.imp - a.m.imp);
    const max = Math.max(0.0001, ...rows.map((x) => x.m.e));
    if (!rows.length) return `<div class="chips">${chips}</div><div style="${card};padding:18px;font-size:14px;color:${t.muted}">Bu dönemde veri yok.</div>`;
    return `<div class="chips">${chips}</div><div style="${card};padding:18px;display:flex;flex-direction:column;gap:14px">${rows.map((x) => `
      <div style="display:flex;align-items:center;gap:12px">
        ${/^[A-Z]{2}$/.test(x.c) ? `<img class="flag" src="https://flagcdn.com/${x.c.toLowerCase()}.svg" alt="" onerror="this.style.visibility='hidden'" style="box-shadow:0 0 0 1px ${t.border}">` : `<span class="flag" style="background:${t.chip}"></span>`}
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:5px">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><span style="font-size:14px;font-weight:600">${esc(countryName(x.c))}</span><span style="font-size:14px;font-weight:700;flex:none">${money(x.m.e)}</span></div>
          ${bar(x.m.e / max * 100, t, 5)}
          <div style="font-size:12px;color:${t.muted}">${nf(x.m.imp, 0)} gösterim</div>
        </div>
      </div>`).join('')}</div>`;
  }

  function hoursTab(t, card) {
    const chips = [{ id: 'all', name: 'Tümü' }].concat(S.apps).map((a) => {
      const on = S.app === a.id;
      return `<button data-app="${esc(a.id)}" aria-pressed="${on}" style="flex:none;min-height:36px;padding:0 12px;border:1px solid ${on ? t.accent : t.border};border-radius:999px;background:${on ? t.accent : t.surface};color:${on ? t.onAccent : t.text};display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700">${esc(a.name)}${a.id === 'all' ? '' : pBadge(a, t, on)}</button>`;
    }).join('');
    const box = (inner) => `<div style="${card};padding:18px;display:flex;flex-direction:column;gap:12px">${inner}</div>`;
    const note = (txt) => `<div style="font-size:13px;line-height:1.5;color:${t.muted}">${txt}</div>`;
    const head = (txt) => `<h2 style="margin:0;font-size:15px;font-weight:700">${txt}</h2>`;
    let h = `<div class="chips">${chips}</div>`;
    if (S.gaScope) return h + box(head('Firebase verisi') + note('Firebase verilerini okumak için Google hesabına Analytics okuma izni vermen gerekiyor. Bir kez onaylaman yeterli.') +
      `<button data-act="login" style="min-height:48px;border:0;border-radius:${t.rs}px;background:${t.accent};color:${t.onAccent};font-size:15px;font-weight:700">Analytics iznini ver</button>`);
    if (S.gaErr) return h + box(head('Firebase verisi') + `<div role="alert" style="font-size:13px;line-height:1.5;color:${t.down}">${esc(S.gaErr)}</div>`);
    const g = S.ga[gaKey()];
    if (!g) return h + box(note('Yükleniyor…'));
    if (g.noAccount) return h + box(head('Firebase verisi') + note('Bu Google hesabında Firebase’e bağlı bir Analytics mülkü bulunamadı.'));
    if (g.none) return h + box(head('Firebase verisi') + note('Bu uygulamada henüz Firebase yok. Firebase eklenmiş bir uygulama seç ya da Tümü’ne bak.'));
    const n = g.days || 1;
    const per = (v, d) => nf(v / n, d);
    const peak = (arr) => { let b = -1, i = 0; arr.forEach((v, k) => { if (v > b) { b = v; i = k; } }); return b > 0 ? i : -1; };
    const hh = (k) => String(k).padStart(2, '0') + ':00';
    const chart = (arr, unit) => {
      const max = Math.max(1, ...arr), pk = peak(arr);
      return `<div style="display:flex;align-items:flex-end;gap:2px;height:110px" role="img" aria-label="Saatlere göre ${unit}">
        ${arr.map((v, k) => `<div title="${hh(k)} · ${nf(v / n, 1)} ${unit}" style="flex:1 1 0;min-width:0;height:${Math.max(2, v / max * 100)}%;background:${k === pk ? t.accent : t.track};border-radius:3px 3px 0 0"></div>`).join('')}
      </div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:${t.muted}"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>
      ${pk >= 0 ? `<div style="font-size:13px;color:${t.muted}">En yoğun saat <b style="color:${t.text}">${hh(pk)}–${hh((pk + 1) % 24)}</b> · ${n > 1 ? 'günde ort. ' : ''}${nf(arr[pk] / n, n > 1 ? 1 : 0)} ${unit}</div>` : ''}`;
    };
    const span = n > 1 ? (n < PERIODS[S.period].days ? 'Günlük ortalama, veri olan ' + n + ' gün' : 'Günlük ortalama, son ' + n + ' gün') : PERIODS[S.period].label;
    if (g.ads > 0) h += box(`<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">${head('Saatlere göre reklam')}<span style="font-size:12px;color:${t.muted}">${span}</span></div>` + chart(g.adHours, 'reklam'));
    else h += box(head('Saatlere göre reklam') + note(g.users > 0
      ? 'Firebase’e henüz reklam gösterimi gelmiyor. AdMob’da uygulamanın Firebase’e bağlı olması gerekiyor (Uygulamalar → uygulama → Uygulama ayarları → Bağlı hizmetler).'
      : 'Henüz veri yok. Firebase’li sürüm (1.0.4) kullanıcılara ulaştıkça burası dolacak.'));
    if (g.users > 0) h += box(`<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">${head('Saatlere göre oyuncu')}<span style="font-size:12px;color:${t.muted}">${span}</span></div>` + chart(g.userHours, 'oyuncu'));
    const tile = (k, v) => `<div style="${card.replace(t.r + 'px', t.rs + 'px')};padding:9px 12px;display:flex;flex-direction:column;gap:2px;min-width:0"><div style="font-size:12px;color:${t.muted};overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${k}</div><div style="font-size:18px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${v}</div></div>`;
    const mins = (sec) => sec >= 60 ? nf(sec / 60, 1) + ' dk' : nf(sec, 0) + ' sn';
    const tiles = [
      ['Aktif kullanıcı', nf(g.users, 0)],
      ['Yeni kullanıcı', nf(g.newUsers, 0)],
      ['Oturum', nf(g.sessions, 0)],
      ['Oyun süresi / kullanıcı', g.users ? mins(g.engage / g.users) : '–'],
      ['Reklam / kullanıcı', g.users && g.ads ? nf(g.ads / g.users, 1) : '–'],
      ['Reklam aralığı', g.ads ? mins(g.engage / g.ads) : '–'],
      ['Günlük reklam', g.ads ? per(g.ads, n > 1 ? 1 : 0) : '–'],
      ['Reklam / oturum', g.sessions && g.ads ? nf(g.ads / g.sessions, 1) : '–']
    ].map((x) => tile(x[0], x[1])).join('');
    h += `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:0 4px">${head('Kullanıcılar')}<span style="font-size:12px;color:${t.muted}">Firebase · ${PERIODS[S.period].label}</span></div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${tiles}</div>
      <div style="font-size:12px;line-height:1.5;color:${t.muted};padding:0 4px">Firebase verisi 1.0.4 sürümünden itibaren gelir ve birkaç saat gecikebilir. Reklam aralığı: oyunda geçen süre ÷ reklam sayısı.</div>`;
    return h;
  }

  function themeSheet(t) {
    return `<div style="position:absolute;inset:0;background:rgba(0,0,0,0.45);display:flex;flex-direction:column;justify-content:flex-end;z-index:5">
      <button data-act="closeThemes" aria-label="Kapat" style="flex:1;border:0;background:transparent"></button>
      <div role="dialog" aria-label="Tema seç" style="background:${t.surface};color:${t.text};border-radius:${t.r}px ${t.r}px 0 0;padding:20px 20px calc(20px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:16px">
        <div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:18px;font-weight:700;font-family:${t.headStack}">Tema</h2>
          <button data-act="closeThemes" style="min-height:44px;min-width:44px;border:0;background:transparent;color:${t.accent === t.surface ? t.text : t.accent};font-size:15px;font-weight:700">Bitti</button></div>
        <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px">
          ${Object.keys(THEMES).map((k) => { const o = THEMES[k], on = k === S.theme; return `<button data-theme="${k}" aria-pressed="${on}" aria-label="${esc(o.n)}" style="border:0;background:transparent;padding:0;display:flex;flex-direction:column;align-items:center;gap:6px;color:${on ? t.text : t.muted}">
            <span style="width:52px;height:52px;border-radius:50%;background:${o.bg};box-shadow:0 0 0 ${on ? 3 : 0}px ${t.text},inset 0 0 0 1px rgba(0,0,0,0.12);display:flex;align-items:center;justify-content:center"><span style="width:22px;height:22px;border-radius:50%;background:${o.accent}"></span></span>
            <span style="font-size:11px;font-weight:600">${esc(o.n)}</span></button>`; }).join('')}
        </div>
      </div>
    </div>`;
  }

  function loginView(t) {
    return `<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:16px;padding:32px">
      <h1 style="margin:0;font-size:30px;font-weight:700;font-family:${t.headStack}">Kazançlar</h1>
      <p style="margin:0;font-size:15px;line-height:1.5;color:${t.muted}">AdMob verilerini görmek için AdMob hesabının bağlı olduğu Google hesabıyla giriş yap. Uygulama yalnızca okuma izni ister.</p>
      ${S.error ? `<div role="alert" style="font-size:13px;color:${t.down}">${esc(S.error)}</div>` : ''}
      <button data-act="login" style="min-height:52px;border:0;border-radius:${t.rs}px;background:${t.accent};color:${t.onAccent};font-size:16px;font-weight:700">Google ile giriş yap</button>
    </div>`;
  }

  // ---------- olaylar ----------
  let iconTarget = null;
  const fileInput = document.createElement('input');
  fileInput.type = 'file'; fileInput.accept = 'image/*'; fileInput.hidden = true;
  document.body.appendChild(fileInput);
  fileInput.addEventListener('change', () => {
    const f = fileInput.files && fileInput.files[0], id = iconTarget;
    if (!f || !id) return;
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const m = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 128, 128);
      S.custom[id] = c.toDataURL('image/png'); LS.set('customIcons', S.custom);
      URL.revokeObjectURL(url); render();
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.period) { S.period = d.period; S.sel = null; render(); nav(); }
    else if (d.cur) { if (S.cur !== d.cur) { S.cur = d.cur; LS.set('cur', S.cur); loadAll(); } }
    else if (d.tab) { S.tab = d.tab; render(); nav(); const sc = document.querySelector('.scroll'); if (sc) sc.scrollTop = 0; }
    else if (d.app) { S.app = d.app; render(); if (S.tab === 'hours') loadGA(); }
    else if (d.day) { S.sel = d.day; render(); }
    else if (d.icon) { iconTarget = d.icon; fileInput.value = ''; fileInput.click(); }
    else if (d.appOpen) { S.app = d.appOpen; S.tab = 'ozet'; render(); }
    else if (d.theme) { S.theme = d.theme; LS.set('theme', S.theme); render(); }
    else if (d.act === 'themes') { S.showThemes = true; render(); }
    else if (d.act === 'closeThemes') { S.showThemes = false; render(); }
    else if (d.act === 'refresh') { if (!S.loading) loadAll(true); }
    else if (d.act === 'goal') { S.showGoal = true; render(); }
    else if (d.act === 'closeGoal') { S.showGoal = false; render(); }
    else if (d.act === 'saveGoal') {
      const i = document.getElementById('goalInput'), v = i ? parseFloat(String(i.value).replace(',', '.')) : 0;
      if (v > 0) S.goals[S.cur] = v; else delete S.goals[S.cur];
      LS.set('goals', S.goals); S.showGoal = false; render();
    }
    else if (d.act === 'clearGoal') { delete S.goals[S.cur]; LS.set('goals', S.goals); S.showGoal = false; render(); }
    else if (d.act === 'alertOff') { S.alertOff = ymd(today0()); LS.set('alertOff', S.alertOff); render(); }
    else if (d.act === 'login') login();
    else if (d.act === 'logout') logout();
  });
  // Uygulamaya geri dönülünce (5 dk'dan eskiyse) kendiliğinden yenile
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && S.updated && Date.now() - S.updated > 5 * 60 * 1000 && !S.loading) loadAll();
  });

  readTokenFromHash();
  render();
  loadAll();
})();
