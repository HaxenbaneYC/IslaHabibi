// ---------- sync: one data.json in the private GitHub repo, shared by both phones ----------
var Sync = (function () {
  var CFG_KEY = KEY + '_sync';
  var DEFAULT_REPO = 'HaxenbaneYC/Isla-habibi-data';
  var cfg = {};
  try { cfg = JSON.parse(localStorage.getItem(CFG_KEY) || '{}') || {}; } catch (e) { cfg = {}; }
  if (typeof cfg.token !== 'string') cfg.token = '';
  if (typeof cfg.repo !== 'string' || !/^[\w.-]+\/[\w.-]+$/.test(cfg.repo)) cfg.repo = DEFAULT_REPO;
  // the gift link brings the token (&sync=…). Each link counts once, so an old Home Screen address never undoes a newer token or 'Forget token'
  var link = (/[?&]sync=((?:github_pat_|ghp_)[A-Za-z0-9_]{20,})/.exec(location.search) || [])[1];
  if (link && link !== cfg.link) { cfg.token = cfg.link = link; try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {} }
  var state = { busy: false, dirty: false, last: Number(cfg.last) || 0, err: '' };
  var pushTimer = null;

  function saveCfg() { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {} }
  function url() { return 'https://api.github.com/repos/' + cfg.repo + '/contents/data.json'; }
  function headers() {
    return { 'Authorization': 'Bearer ' + cfg.token, 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  }
  function b64encode(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function b64decode(b64) {
    var bin = atob(String(b64).replace(/\s/g, '')), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function fail(res) {
    if (res.status === 401) return 'token is wrong or expired';
    if (res.status === 403) return 'token has no access (needs Contents: read and write)';
    if (res.status === 404) return 'repo not found, or the token can\u2019t see it';
    return 'GitHub said ' + res.status;
  }

  function pull() {
    return fetch(url() + '?t=' + Date.now(), { headers: headers(), cache: 'no-store' }).then(function (res) {
      if (res.status === 404) return res.json().then(function (j) {
        // a missing file is fine (first sync); a missing repo is not
        if (j && /not found/i.test(j.message || '')) return fetch('https://api.github.com/repos/' + cfg.repo, { headers: headers(), cache: 'no-store' })
          .then(function (r) { if (!r.ok) throw new Error(fail(r)); return { data: null, sha: null }; });
        return { data: null, sha: null };
      });
      if (!res.ok) throw new Error(fail(res));
      return res.json().then(function (j) {
        var parsed = null;
        try { parsed = JSON.parse(b64decode(j.content)); } catch (e) { parsed = null; }
        return { data: parsed, sha: j.sha };
      });
    });
  }
  function put(data, sha) {
    var body = { message: 'Sync from ' + nm(me) + ' \u00b7 ' + new Date().toISOString().slice(0, 16), content: b64encode(JSON.stringify(data, null, 1)) };
    if (sha) body.sha = sha;
    return fetch(url(), { method: 'PUT', headers: headers(), body: JSON.stringify(body) }).then(function (res) {
      if (res.status === 409 || res.status === 422) { var e = new Error('conflict'); e.conflict = true; throw e; }
      if (!res.ok) throw new Error(fail(res));
      return res.json();
    });
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  function apply(merged) {
    if (same(merged, DATA)) return;
    DATA = merged; bind(); dataSave();
    renderAll();
  }

  // pull, merge, and push back only if this phone has something the repo lacks
  function run(tries) {
    if (!cfg.token) { setSync(); return Promise.resolve(); }
    if (state.busy) { state.again = true; return Promise.resolve(); }
    state.busy = true; state.dirty = false; setSync();
    return pull().then(function (r) {
      var remote = r.data ? clean(r.data) : null;
      var merged = remote ? merge(DATA, remote) : clean(DATA);
      apply(merged);
      if (remote && same(merged, remote)) return null;
      return put(merged, r.sha);
    }).then(function () {
      state.err = ''; state.last = Date.now(); cfg.last = state.last; saveCfg();
    }).catch(function (e) {
      if (e && e.conflict && (tries || 0) < 3) { state.busy = false; return run((tries || 0) + 1); }
      state.err = (e && e.message) || 'no connection';
      if (/fetch|network|load failed/i.test(state.err)) state.err = 'no connection, will retry';
    }).then(function () {
      state.busy = false; setSync(); renderSettings();
      if (state.again || state.dirty) { state.again = false; schedule(1500); }
    });
  }
  function schedule(ms) { clearTimeout(pushTimer); pushTimer = setTimeout(function () { run(0); }, ms); }

  function ago(t) {
    var s = Math.round((Date.now() - t) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }
  function label() {
    if (!cfg.token) return '📱 Only on this phone · set up sync in Info';
    if (state.busy) return '🔄 Syncing…';
    if (state.err) return '⚠️ Sync: ' + state.err;
    if (state.dirty) return '🔄 Waiting to sync…';
    return state.last ? '☁️ Shared with your partner · synced ' + ago(state.last) : '☁️ Shared with your partner';
  }
  function renderSettings() {
    var st = document.getElementById('syncstatus'); if (!st) return;
    st.textContent = cfg.token ? label() : 'Not set up yet. Paste the token once on this phone. The gift link then brings it to your partner’s phone.';
    document.getElementById('repoName').textContent = cfg.repo;
    document.getElementById('tok').placeholder = cfg.token ? 'Token saved ✓ (paste a new one to replace)' : 'Paste GitHub token (github_pat_…)';
    document.getElementById('tokforget').style.display = cfg.token ? '' : 'none';
    document.getElementById('syncnow').style.display = cfg.token ? '' : 'none';
  }

  document.getElementById('toksave').addEventListener('click', function () {
    var i = document.getElementById('tok'), v = i.value.trim();
    if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(v)) { toast('⚠️ That doesn\u2019t look like a GitHub token'); return; }
    cfg.token = v; i.value = ''; saveCfg(); toast('🔐 Token saved'); renderSettings(); run(0);
  });
  document.getElementById('syncnow').addEventListener('click', function () { run(0); });
  document.getElementById('tokforget').addEventListener('click', function () {
    var old = cfg.token; cfg.token = ''; saveCfg(); setSync(); renderSettings();
    toast('Token removed', function () { cfg.token = old; saveCfg(); setSync(); renderSettings(); });
  });

  // check for the partner's changes when the app comes to the front, and every 45 s while open
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (state.dirty) run(0); } else run(0);
  });
  setInterval(function () { if (!document.hidden) run(0); }, 45000);
  setInterval(setSync, 30000);

  return {
    changed: function () { state.dirty = true; setSync(); schedule(2500); },
    label: label,
    share: function () { return !cfg.token ? { why: 'save the token here' } : state.err ? { why: state.err } : !state.last ? { why: 'wait for the first sync' } : { token: cfg.token }; },
    start: function () { renderSettings(); setSync(); run(0); },
    _cfg: cfg
  };
})();
window.Sync = Sync;
Sync.start();
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
