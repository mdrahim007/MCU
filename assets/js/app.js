/* MCU Story Tracker: app logic. Title data lives in data.js (window.MCU). */
(function () {
  "use strict";

  const DATA = window.MCU;
  const $ = (id) => document.getElementById(id);
  const reduceMotion = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const SCROLL = reduceMotion ? "auto" : "smooth";

  /* ---------- Dates ---------- */
  const pad = (n) => String(n).padStart(2, "0");
  const isoDate = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const TODAY = isoDate(new Date());
  function parseISO(s) { const p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function fmtDate(s, withYear) {
    const opts = { day: "numeric", month: "short" };
    if (withYear || s.slice(0, 4) !== TODAY.slice(0, 4)) opts.year = "numeric";
    return parseISO(s).toLocaleDateString(undefined, opts);
  }
  const daysUntil = (s) => Math.round((parseISO(s) - parseISO(TODAY)) / 864e5);
  function addDays(n) { const d = parseISO(TODAY); d.setDate(d.getDate() + n); return isoDate(d); }
  function whenText(s) {
    const d = daysUntil(s);
    return d === 0 ? "today" : d === 1 ? "tomorrow" : d > 1 ? "in " + d + " days" : fmtDate(s);
  }

  /* ---------- Text helpers ---------- */
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const fold = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "");
  function fmt(m) { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? h + "h" + (r ? " " + r + "m" : "") : r + "m"; }
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many || one + "s");

  /* ---------- Titles ---------- */
  const PH = DATA.phases;
  const T = {}, O = [], deps = {};
  PH.forEach((ph, pi) => {
    DATA.titles.forEach((t) => {
      if (t.phase !== ph.key) return;
      const o = Object.assign({}, t, { pi: pi, ix: O.length, main: t.tier !== "optional", buildsOn: t.buildsOn || [] });
      o.search = [o.title].concat(o.aliases || [], [String(o.year)]).map(fold).join("|");
      o.recapSearch = fold(o.recap);
      T[o.id] = o;
      O.push(o);
    });
  });
  O.forEach((o) => o.buildsOn.forEach((p) => (deps[p] = deps[p] || []).push(o.id)));
  const MAIN = O.filter((o) => o.main);
  const TL = MAIN.slice().sort((a, b) => a.timeline - b.timeline || a.ix - b.ix);
  const nEp = (id) => (T[id].episodes ? T[id].episodes.length : 0);
  const isSoon = (o) => !!(o.released && o.released > TODAY);

  /* ---------- Saved state (keys and formats are kept compatible with earlier versions) ---------- */
  const KEY = "mcu-rel-v1", UK = "mcu-ui-v1", EK = "mcu-ep-v1";
  let S = {}, E = {}, N = {}, PC = {}, WD = false;
  const prefs = { ord: "release", pace: 120, relax: false, goal: null, th: "", hide: {} };
  const PACES = [30, 60, 90, 120, 180, 240];

  let STO = false;
  try { localStorage.setItem("mcu-t", "1"); localStorage.removeItem("mcu-t"); STO = true; } catch (e) { /* blocked */ }
  function readPrefs(u) {
    if (!u) return;
    if (u.th === "light" || u.th === "dark") prefs.th = u.th;
    if (u.ord === "timeline") prefs.ord = "timeline";
    if (PACES.indexOf(+u.pace) >= 0) prefs.pace = +u.pace;
    prefs.relax = !!u.relax;
    if (u.goal && T[u.goal]) prefs.goal = u.goal;
    if (u.hide && typeof u.hide === "object") prefs.hide = u.hide;
  }
  try {
    const raw = STO ? localStorage.getItem(KEY) : (String(window.name).indexOf("mcu1:") === 0 ? String(window.name).slice(5) : null);
    if (raw !== null) {
      const pd = JSON.parse(raw) || {};
      if (STO) S = pd;
      else { S = pd.s || {}; E = pd.e || {}; WD = !!pd.wd; readPrefs(pd.p); }
    }
  } catch (e) { /* corrupt or missing */ }
  if (STO) {
    try { E = JSON.parse(localStorage.getItem(EK) || "{}") || {}; } catch (e) { E = {}; }
    try {
      const u = JSON.parse(localStorage.getItem(UK) || "{}") || {};
      N = u.n || {}; PC = u.pc || {}; WD = !!u.wd;
      readPrefs(u);
    } catch (e) { /* ignore */ }
  }

  const prefsForStore = () => ({ th: prefs.th, ord: prefs.ord, pace: prefs.pace, relax: prefs.relax, goal: prefs.goal, hide: prefs.hide });
  function save() {
    if (STO) {
      try { localStorage.setItem(KEY, JSON.stringify(S)); localStorage.setItem(EK, JSON.stringify(E)); } catch (e) { /* quota */ }
    } else {
      try { window.name = "mcu1:" + JSON.stringify({ s: S, wd: WD, e: E, p: prefsForStore() }); } catch (e) { /* ignore */ }
    }
  }
  let uiTimer = 0;
  function writeUI() {
    clearTimeout(uiTimer);
    if (!STO) { save(); return; }
    try { localStorage.setItem(UK, JSON.stringify(Object.assign({ n: N, pc: PC, wd: WD }, prefsForStore()))); } catch (e) { /* quota */ }
  }
  function saveUI(debounce) {
    if (debounce) { clearTimeout(uiTimer); uiTimer = setTimeout(writeUI, 300); } else writeUI();
  }
  addEventListener("pagehide", () => { if (uiTimer) writeUI(); });

  /* ---------- Story rules ---------- */
  const unres = (id) => T[id].buildsOn.filter((p) => !S[p]);
  const locked = (id) => !prefs.relax && !S[id] && unres(id).length > 0;
  function allDeps(id, seen) { seen = seen || {}; (deps[id] || []).forEach((d) => { if (!seen[d]) { seen[d] = 1; allDeps(d, seen); } }); return seen; }
  function ups(id, seen) { seen = seen || {}; T[id].buildsOn.forEach((p) => { if (!seen[p]) { seen[p] = 1; ups(p, seen); } }); return seen; }
  function markedChain(id, set) { set = set || {}; (deps[id] || []).forEach((d) => { if (S[d] && !set[d]) { set[d] = 1; markedChain(d, set); } }); return set; }
  const blockers = (id) => (prefs.relax ? [] : (deps[id] || []).filter((d) => S[d]));
  function pathSet(goal) { const s = ups(goal); s[goal] = 1; return s; }
  const seq = () => (prefs.ord === "timeline" ? TL : MAIN);
  const titleNames = (ids, max) => ids.slice(0, max || 3).map((x) => T[x].title).join(", ") + (ids.length > (max || 3) ? " and " + (ids.length - (max || 3)) + " more" : "");

  /* ---------- Episodes ---------- */
  function epCount(id) { const a = E[id] || []; let n = 0; for (let i = 0; i < nEp(id); i++) if (a[i]) n++; return n; }
  function setEps(id, v) { const a = []; for (let i = 0; i < nEp(id); i++) a.push(v ? 1 : 0); E[id] = a; }
  const inProgress = (o) => !!(o.episodes && !S[o.id] && epCount(o.id) > 0);
  const remaining = (o) => (o.runtime ? (o.episodes ? o.runtime * (1 - epCount(o.id) / nEp(o.id)) : o.runtime) : 0);
  function normalize() {
    Object.keys(S).forEach((k) => { if (!T[k] || (S[k] !== "w" && S[k] !== "s")) delete S[k]; });
    Object.keys(E).forEach((k) => { if (!T[k] || !T[k].episodes || !Array.isArray(E[k])) delete E[k]; });
    O.forEach((o) => {
      if (!o.episodes) return;
      const st = S[o.id];
      if (st === "w") setEps(o.id, 1);
      else if (st === "s") E[o.id] = [];
      else if (epCount(o.id) === nEp(o.id) && !locked(o.id)) S[o.id] = "w";
      else if (!E[o.id]) E[o.id] = [];
    });
  }
  function finishSeries(id) {
    if (epCount(id) === nEp(id)) { S[id] = "w"; return true; }
    if (S[id] === "w") { if (blockers(id).length) return false; delete S[id]; }
    return true;
  }

  /* ---------- Toasts (phase-complete news is folded into the next message) ---------- */
  let CELEB = [];
  const celebText = () => (CELEB.length > 2 ? CELEB.length + " phases" : CELEB.join(" and ")) + " complete";
  function toast(msg, label, fn) {
    if (CELEB.length) { msg += " · " + celebText(); CELEB = []; }
    const t = $("toast");
    t.textContent = msg;
    if (label) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "tb"; b.textContent = label;
      b.onclick = () => { t.classList.remove("show"); fn(); };
      t.appendChild(b);
    }
    t.classList.toggle("act", !!label);
    t.classList.add("show");
    clearTimeout(toast.h);
    toast.h = setTimeout(() => t.classList.remove("show"), label ? 6000 : 3200);
  }
  function flushCeleb() { if (CELEB.length) { const m = celebText(); CELEB = []; toast(m); } }

  /* ---------- Undo ---------- */
  let UNDO = null;
  const snap = () => { UNDO = JSON.stringify({ s: S, e: E }); };
  function undo() { if (!UNDO) return; const d = JSON.parse(UNDO); S = d.s; E = d.e; UNDO = null; save(); prevDone = null; render(); }

  /* ---------- Dialog ---------- */
  const DL = $("dlg");
  function openDlg(title, body, btns) {
    $("dt").textContent = title;
    $("db").innerHTML = body;
    const bx = $("dbtn");
    bx.innerHTML = "";
    btns.forEach((b) => {
      const e = document.createElement("button");
      e.type = "button";
      e.textContent = b[0];
      e.className = "btn " + (b[1] === "primary" ? "pri" : b[1] || "");
      e.onclick = () => { DL.close(); if (b[2]) b[2](); };
      bx.appendChild(e);
    });
    if (!DL.open) DL.showModal();
  }
  const bold = (ids, max) => {
    let s = ids.slice(0, max).map((i) => "<b>" + esc(T[i].title) + "</b>").join(", ");
    if (ids.length > max) s += " and " + (ids.length - max) + " more";
    return s;
  };

  /* ---------- Actions on titles ---------- */
  function showRecap(id) {
    const d = deps[id] || [];
    openDlg("Recap: " + T[id].title, "<p>" + esc(T[id].recap) + "</p>" + (d.length ? "<p class=sm>Later stories that build on this: " + bold(d, 6) + ".</p>" : "") + "<p class=sm>Contains spoilers.</p>", [["Close", "primary"]]);
  }
  function doSkip(id, offer) {
    snap(); S[id] = "s"; if (T[id].episodes) E[id] = []; save(); render();
    if (offer) openDlg("Skipped: " + T[id].title, "<p>Want a short recap so you don’t lose the thread?</p>", [["No thanks"], ["Read short recap", "primary", () => showRecap(id)]]);
    else toast("Skipped “" + T[id].title + "”", "Undo", undo);
  }
  function askSkip(id) {
    if (isSoon(T[id])) { soonToast(id); return; }
    const d = deps[id] || [];
    if (!d.length) { doSkip(id, false); return; }
    const more = Object.keys(allDeps(id)).length - d.length;
    openDlg("Skip “" + T[id].title + "”?", "<p>This story is connected to: " + bold(d, 6) + (more > 0 ? " (plus " + more + " further down the chain)" : "") + ".</p><p>If you skip it, you may have trouble following those stories.</p>",
      [["Watch it instead"], ["Skip anyway", "danger", () => doSkip(id, true)]]);
  }
  function clearMarks(ids) { ids.forEach((x) => { delete S[x]; if (T[x].episodes) E[x] = []; }); }
  function unmark(id) {
    if (blockers(id).length) {
      const chain = Object.keys(markedChain(id)).sort((a, b) => T[a].ix - T[b].ix);
      openDlg("Unmark “" + T[id].title + "”?", "<p>" + plural(chain.length, "title") + " you’ve marked " + (chain.length === 1 ? "builds" : "build") + " on it: " + bold(chain, 6) + ".</p><p>To keep your watch order consistent, they would be unmarked too. You can undo this.</p>",
        [["Cancel"], ["Unmark " + (chain.length + 1) + " titles", "danger", () => {
          snap(); clearMarks([id].concat(chain)); save(); computeAuto(); render();
          toast("Unmarked " + (chain.length + 1) + " titles", "Undo", undo);
        }]]);
      return;
    }
    snap(); clearMarks([id]); save(); render();
    toast("Unmarked “" + T[id].title + "”", "Undo", undo);
  }
  function soonToast(id) { const o = T[id]; toast(o.title + " comes out " + (daysUntil(o.released) > 1 ? "on " + fmtDate(o.released, true) : whenText(o.released)) + "."); }
  function lockToast(id) { toast("Locked. Watch or skip first: " + titleNames(unres(id))); }
  function watch(id) {
    const o = T[id];
    if (isSoon(o)) { soonToast(id); return; }
    if (locked(id)) { lockToast(id); return; }
    if (o.episodes) { snap(); setEps(id, 1); S[id] = "w"; save(); render(); toast("Marked all " + nEp(id) + " episodes watched", "Undo", undo); }
    else { S[id] = "w"; save(); render(); }
  }
  function epGuard(id) {
    if (locked(id)) { lockToast(id); return false; }
    if (S[id] === "s") { toast("Undo the skip first"); return false; }
    return true;
  }
  function epTap(id, i) {
    if (!epGuard(id)) return;
    const old = (E[id] || []).slice(), a = old.slice();
    a[i] = a[i] ? 0 : 1; E[id] = a;
    if (!finishSeries(id)) { E[id] = old; toast("Titles after this one are marked. Unmark “" + T[id].title + "” to change its episodes."); return; }
    save(); render();
  }
  function epUpTo(id, i) {
    if (!epGuard(id)) return;
    snap(); const a = (E[id] || []).slice(); for (let k = 0; k <= i; k++) a[k] = 1; E[id] = a; finishSeries(id); save(); render();
    toast("Marked episodes 1 to " + (i + 1), "Undo", undo);
  }
  function epClear(id) {
    if (S[id] === "w") { unmark(id); return; }
    snap(); E[id] = []; save(); render(); toast("Cleared episodes", "Undo", undo);
  }
  function bulkCandidates(id) {
    const list = seq(), end = list.indexOf(T[id]);
    return list.slice(0, end + 1).filter((o) => !S[o.id] && !isSoon(o));
  }
  function bulk(id) {
    const list = bulkCandidates(id);
    snap(); list.forEach((o) => { S[o.id] = "w"; }); normalize(); WD = true; save(); saveUI(); computeAuto(); prevDone = null; render();
    toast("Marked " + plural(list.length, "title") + " as watched", "Undo", undo);
  }
  const orderName = () => (prefs.ord === "timeline" ? "timeline order" : "release order");
  function askUpTo(id) {
    const n = bulkCandidates(id).length;
    openDlg("Mark everything up to here?", "<p>This marks <b>" + n + "</b> " + (n === 1 ? "title" : "titles") + ", up to and including “" + esc(T[id].title) + "” in " + orderName() + ", as watched.</p>", [["Cancel"], ["Mark them", "primary", () => bulk(id)]]);
  }
  function titleOptions(filterFn, selected) {
    let h = "";
    if (prefs.ord === "timeline") {
      TL.filter(filterFn).forEach((o) => { h += "<option value='" + o.id + "'" + (o.id === selected ? " selected" : "") + ">" + esc(o.title) + "</option>"; });
      return h;
    }
    PH.forEach((ph, i) => {
      const items = MAIN.filter((o) => o.pi === i && filterFn(o));
      if (!items.length) return;
      h += "<optgroup label='" + esc(ph.name + ": " + ph.title) + "'>";
      items.forEach((o) => { h += "<option value='" + o.id + "'" + (o.id === selected ? " selected" : "") + ">" + esc(o.title) + "</option>"; });
      h += "</optgroup>";
    });
    return h;
  }
  function upToDialog() {
    const nx = nextUp(null), prev = nx ? seq()[Math.max(0, seq().indexOf(nx) - 1)] : null;
    openDlg("Mark what you’ve watched", "<p>Pick the last title you’ve watched. Everything before it in " + orderName() + " is marked as watched.</p><select id=us aria-label='Last watched title'>" + titleOptions((o) => !isSoon(o), prev && prev.id) + "</select>",
      [["Cancel"], ["Mark as watched", "primary", () => bulk($("us").value)]]);
  }

  /* ---------- Path planner ("get ready for X") ---------- */
  function pathStats(goal) {
    const set = pathSet(goal);
    let tot = 0, done = 0, rem = 0, unknown = false;
    O.forEach((o) => {
      if (!set[o.id]) return;
      tot++;
      if (S[o.id]) done++;
      else if (!isSoon(o)) { rem += remaining(o); if (!o.runtime) unknown = true; }
    });
    return { set: set, tot: tot, done: done, rem: rem, unknown: unknown };
  }
  function setGoal(id) {
    prefs.goal = id; saveUI(); render();
    toast("Path set: " + plural(Object.keys(ups(id)).length, "title") + " lead to " + T[id].title);
  }
  function clearGoal() { prefs.goal = null; if (filter === "path") filter = "all"; saveUI(); render(); }
  function planDialog(id) {
    const def = id || prefs.goal || (suggestTarget() || {}).id || "doom";
    openDlg("Plan a path", "<p>Pick a title. The tracker works out the shortest set of stories that lead to it, how long they take, and keeps “Up next” on that path.</p><select id=pps aria-label='Title to prepare for'>" + titleOptions((o) => o.buildsOn.length > 0, def) + "</select>",
      [["Cancel"], ["Plan my path", "primary", () => setGoal($("pps").value)]]);
  }
  function suggestTarget() {
    let best = null, bestScore = Infinity;
    MAIN.forEach((o) => {
      if (!o.released || !o.buildsOn.length || S[o.id] || prefs.hide[o.id]) return;
      const d = daysUntil(o.released);
      if (d > 120 || d < -60) return;
      const score = d >= 0 ? d : 1000 - d;
      if (score < bestScore) { bestScore = score; best = o; }
    });
    return best;
  }
  const paceText = (m) => fmt(m) + " a day";
  function finishText(mins) {
    if (mins <= 0) return "";
    const days = Math.max(1, Math.ceil(mins / prefs.pace));
    return "done around " + fmtDate(addDays(days - 1)) + " at " + paceText(prefs.pace);
  }

  /* ---------- Share, back up and restore ---------- */
  function b64url(bytes) { let s = ""; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64url(str) { str = str.replace(/-/g, "+").replace(/_/g, "/"); while (str.length % 4) str += "="; const bin = atob(str), out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  async function streamBytes(bytes, transform) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(transform)).arrayBuffer()); }
  function liveEpisodes() { const e = {}; Object.keys(E).forEach((k) => { if (!S[k] && epCount(k) > 0) e[k] = E[k]; }); return e; }
  async function encodeProgress() {
    const bytes = new TextEncoder().encode(JSON.stringify({ v: 2, s: S, e: liveEpisodes() }));
    if (window.CompressionStream) { try { return "z" + b64url(await streamBytes(bytes, new CompressionStream("deflate-raw"))); } catch (e) { /* fall through */ } }
    return "j" + b64url(bytes);
  }
  async function decodeProgress(code) {
    const kind = code.charAt(0), bytes = unb64url(code.slice(1));
    let raw;
    if (kind === "z") raw = await streamBytes(bytes, new DecompressionStream("deflate-raw"));
    else if (kind === "j") raw = bytes;
    else throw new Error("Unknown progress code");
    return JSON.parse(new TextDecoder().decode(raw));
  }
  function cleanImport(d) {
    if (!d || typeof d !== "object") throw new Error("Not progress data");
    const ns = {}, ne = {};
    Object.keys(d.s || {}).forEach((k) => { if (T[k] && (d.s[k] === "w" || d.s[k] === "s")) ns[k] = d.s[k]; });
    Object.keys(d.e || {}).forEach((k) => { if (T[k] && T[k].episodes && Array.isArray(d.e[k])) ne[k] = d.e[k].slice(0, nEp(k)).map((x) => (x ? 1 : 0)); });
    let nn = null;
    if (d.n && typeof d.n === "object") { nn = {}; Object.keys(d.n).forEach((k) => { if (T[k] && typeof d.n[k] === "string") nn[k] = d.n[k].slice(0, 2000); }); }
    return { s: ns, e: ne, n: nn };
  }
  function applyImport(c, msg) {
    S = c.s; E = c.e; if (c.n) N = c.n;
    normalize(); WD = true; save(); saveUI(); computeAuto(); prevDone = null; render(); toast(msg || "Progress imported");
  }
  async function parseAny(text) {
    text = text.trim();
    const m = text.match(/#p=([A-Za-z0-9_-]+)/);
    if (m) return cleanImport(await decodeProgress(m[1]));
    if (/^[zj][A-Za-z0-9_-]+$/.test(text)) return cleanImport(await decodeProgress(text));
    return cleanImport(JSON.parse(text));
  }
  const backupJSON = () => JSON.stringify({ v: 2, app: "mcu-story-tracker", saved: TODAY, s: S, n: N, e: E });
  function copyText(t, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(t).then(() => toast(okMsg), () => showCopyBox(t));
    }
    showCopyBox(t);
  }
  function showCopyBox(t) {
    const out = $("xout");
    if (!out) { toast("Couldn’t copy. Select the text and copy it by hand."); return; }
    out.innerHTML = "<p class=sm>Copy this by hand:</p><textarea id=xc readonly rows=4 aria-label='Text to copy'>" + esc(t) + "</textarea>";
    $("xc").select();
  }
  function exportDialog() {
    openDlg("Share or back up", "<p>Copy a link to open your progress on another device, or save a backup file. Notes are only included in the file and the code.</p><div class=acts><button type=button class='btn pri' data-x=link>Copy link</button><button type=button class=btn data-x=file>Download backup</button><button type=button class='btn ghost' data-x=code>Show code</button></div><div id=xout></div>", [["Close"]]);
  }
  async function exportAct(kind) {
    if (kind === "link") {
      const url = location.origin + location.pathname + "#p=" + (await encodeProgress());
      copyText(url, "Link copied. Open it on any device to load your progress.");
    } else if (kind === "file") {
      const blob = new Blob([backupJSON()], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "mcu-progress-" + TODAY + ".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast("Backup saved");
    } else if (kind === "code") {
      const code = backupJSON();
      $("xout").innerHTML = "<p class=sm>Your progress code:</p><textarea id=xc readonly rows=4 aria-label='Progress code'>" + esc(code) + "</textarea><div class=acts><button type=button class='btn sm' data-x=copycode>Copy code</button></div>";
      $("xc").select();
    } else if (kind === "copycode") {
      copyText(backupJSON(), "Progress code copied");
    } else if (kind === "pick") {
      $("ifile").click();
    }
  }
  function importDialog() {
    openDlg("Import progress", "<p>Paste a progress link or code, or choose a backup file. It replaces your current progress.</p><textarea id=ic rows=4 aria-label='Progress link or code'></textarea><div class=acts><button type=button class='btn sm' data-x=pick>Choose a backup file</button><input type=file id=ifile accept='.json,application/json,text/plain' class=hide></div>",
      [["Cancel"], ["Import", "primary", () => {
        parseAny($("ic").value).then((c) => applyImport(c), () => toast("That code isn’t valid."));
      }]]);
    $("ifile").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      f.text().then((t) => { $("ic").value = t; });
    });
  }
  async function hashImport() {
    const m = location.hash.match(/^#p=([A-Za-z0-9_-]+)/);
    if (!m) return;
    history.replaceState(null, "", location.pathname + location.search);
    try {
      const c = cleanImport(await decodeProgress(m[1]));
      const w = Object.keys(c.s).filter((k) => c.s[k] === "w").length, s = Object.keys(c.s).length - w;
      openDlg("Load shared progress?", "<p>This link has <b>" + w + "</b> watched and <b>" + s + "</b> skipped " + (s === 1 ? "title" : "titles") + ".</p><p>Loading it replaces the progress saved in this browser. Your notes are kept.</p>",
        [["Keep mine"], ["Load progress", "primary", () => applyImport(c, "Progress loaded from the link")]]);
    } catch (e) { toast("That progress link isn’t valid."); }
  }
  function resetDialog() {
    openDlg("Reset progress?", "<p>This clears everything you have marked. Your notes are kept.</p>", [["Cancel"], ["Clear everything", "danger", () => {
      snap(); S = {}; E = {}; normalize(); save(); sel = null; msel = null; computeAuto(); prevDone = null; render(); toast("All progress cleared", "Undo", undo);
    }]]);
  }
  function paceDialog() {
    openDlg("Viewing pace", "<p>How much do you usually watch a day? It’s used to estimate when you’ll finish.</p><select id=pd aria-label='Viewing pace'>" + PACES.map((p) => "<option value=" + p + (p === prefs.pace ? " selected" : "") + ">" + paceText(p) + "</option>").join("") + "</select>",
      [["Cancel"], ["Save", "primary", () => { prefs.pace = +$("pd").value; saveUI(); render(); }]]);
  }

  /* ---------- Theme ---------- */
  const THEME_BG = { light: "#f6f5f2", dark: "#0c0c0e" };
  function applyTheme() {
    const r = document.documentElement;
    if (prefs.th) r.setAttribute("data-theme", prefs.th); else r.removeAttribute("data-theme");
    document.querySelectorAll("meta[name=theme-color]").forEach((m) => {
      if (!m.dataset.def) m.dataset.def = m.content;
      m.content = prefs.th ? THEME_BG[prefs.th] : m.dataset.def;
    });
  }
  function cycleTheme() {
    prefs.th = prefs.th === "" ? "light" : prefs.th === "light" ? "dark" : "";
    applyTheme(); saveUI(); render();
    toast("Theme: " + themeName());
  }
  const themeName = () => (prefs.th === "" ? "match system" : prefs.th);
  function toggleLocks() {
    prefs.relax = !prefs.relax;
    if (prefs.relax && filter === "lock") filter = "all";
    saveUI(); render();
    toast(prefs.relax ? "Story locks off: watch in any order" : "Story locks on");
  }

  /* ---------- Menu ---------- */
  const TOOLS = [
    ["wu", () => "Mark what I’ve watched"],
    ["pp", () => (prefs.goal ? "Change my path" : "Plan a path to a title")],
    ["ex", () => "Share or back up progress"],
    ["im", () => "Import progress"],
    ["lk", () => "Story locks", () => (prefs.relax ? "Off" : "On")],
    ["th", () => "Theme", () => (prefs.th === "" ? "Auto" : prefs.th === "light" ? "Light" : "Dark")],
    ["pc", () => "Viewing pace", () => paceText(prefs.pace), true],
    ["rs", () => "Reset progress"],
  ];
  const toolButtons = (mobile) => TOOLS.filter((t) => mobile || !t[3]).map((t) => "<button type=button data-m=" + t[0] + "><span>" + t[1]() + "</span>" + (t[2] ? "<span class=v>" + t[2]() + "</span>" : "") + "</button>").join("");
  function menuAct(m) {
    ({ wu: upToDialog, pp: () => planDialog(null), ex: exportDialog, im: importDialog, lk: toggleLocks, th: cycleTheme, pc: paceDialog, rs: resetDialog })[m]();
  }
  const openMenu = () => openDlg("Menu", '<div class="menu">' + toolButtons(true) + "</div>", [["Close"]]);

  /* ---------- Icons ---------- */
  const IC = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    skip: '<path d="M5 6l8 6-8 6V6z"/><path d="M18 6v12"/>',
    star: '<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9-4.3-4.1 5.9-.8L12 3.6z"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    clock: '<circle cx="12" cy="12" r="7.5"/><path d="M12 8v4.5l3 2"/>',
    ext: '<path d="M14 5h5v5M19 5l-8 8M17 13.5V18a1 1 0 01-1 1H6a1 1 0 01-1-1V8a1 1 0 011-1h4.5"/>',
  };
  const ic = (n, c) => '<svg class="ic' + (c ? " " + c : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + "</svg>";
  const tag = (text, cls) => '<span class="tag' + (cls ? " " + cls : "") + '">' + text + "</span>";

  /* ---------- View state ---------- */
  let filter = "all", sort = "order", q = "", view = "list", sel = null, msel = null, NX = null;
  let mapDir = window.matchMedia && matchMedia("(max-width: 959px)").matches ? "v" : "h";
  const X = {}, R = {};
  let prevDone = null, prevAll = false, AUTO = {};

  const phaseItems = (i) => O.filter((o) => o.pi === i);
  function phaseDone(i) { const items = phaseItems(i).filter((o) => !isSoon(o)); return items.length > 0 && items.every((o) => S[o.id]); }
  function computeAuto() { AUTO = {}; PH.forEach((ph, i) => { if (!ph.optional) AUTO[i] = phaseDone(i); }); }
  function phaseCollapsed(i) {
    if (q || filter !== "all") return false;
    if (PC[i] !== undefined) return PC[i];
    return !!AUTO[i];
  }
  function vis(o) {
    if (q && o.search.indexOf(q) < 0 && !(q.length >= 3 && o.recapSearch.indexOf(q) >= 0)) return false;
    if (filter === "avail") return !S[o.id] && !locked(o.id) && !isSoon(o);
    if (filter === "lock") return locked(o.id);
    if (filter === "ess") return o.tier === "essential";
    if (filter === "prog") return inProgress(o);
    if (filter === "path") return !!(prefs.goal && pathSet(prefs.goal)[o.id]);
    return true;
  }
  function nextUp(path) {
    return seq().find((o) => !S[o.id] && !locked(o.id) && !isSoon(o) && (!path || path[o.id])) || null;
  }
  function relSets(x) { return x ? { up: ups(x), dn: allDeps(x) } : { up: {}, dn: {} }; }

  /* ---------- Rendering: one title ---------- */
  function item(o, rel) {
    const id = o.id, st = S[id], lk = locked(id), soon = isSoon(o), part = inProgress(o), open = !!X[id];
    const cls = st === "w" ? "w" : st === "s" ? "s" : soon ? "u" : lk ? "l" : part ? "p" : "a";
    let c = "item " + cls + (open ? " open" : "") + (sel === id ? " cur" : "");
    if (sel && sel !== id) c += rel.up[id] ? " up" : rel.dn[id] ? " dn" : " dim";
    const lbl = st ? "Unmark " + o.title : soon ? o.title + " comes out " + fmtDate(o.released, true) : lk ? o.title + " is locked" : "Mark " + o.title + " watched";
    const inner = st === "w" ? ic("check") : st === "s" ? ic("skip") : soon ? ic("clock") : lk ? ic("lock") : "";
    const meta = [String(o.year)];
    if (soon) meta.push("Out " + fmtDate(o.released, true));
    if (o.runtime) meta.push((o.kind === "series" ? "≈ " : "") + fmt(o.runtime));
    if (o.episodes) meta.push(epCount(id) + " of " + nEp(id) + " episodes");
    let tags = "";
    if (o.tier === "essential") tags += tag("Essential");
    if (o.tier === "optional") tags += tag("Optional", "mu");
    if (o.kind === "special") tags += tag("Special", "mu");
    if (prefs.goal === id) tags += tag("Your goal", "bl");
    if (st === "s") tags += tag("Skipped", "mu");
    else if (soon) tags += tag("Coming soon");
    else if (lk) tags += tag("Locked", "mu");
    const pct = o.episodes ? Math.round(epCount(id) / nEp(id) * 100) : 0;
    const score = o.rating ? '<span class="ir" title="IMDb user rating">' + ic("star", "fill") + o.rating.toFixed(1) + "</span>" : soon ? '<span class="ir mu">Soon</span>' : "";
    let h = '<article class="' + c + '" id="c-' + id + '" style="--p:' + pct + '"><div class="ih">' +
      '<button type="button" class="st" data-a="q" data-id="' + id + '" aria-label="' + esc(lbl) + '">' + inner + "</button>" +
      '<button type="button" class="ib" data-a="t" data-id="' + id + '" aria-expanded="' + open + '"><span class="itx"><span class="it">' + esc(o.title) + '</span><span class="im">' + meta.join(" · ") + tags + "</span></span>" + score + ic("chev") + "</button></div>";
    if (open) h += panel(o, st, lk, soon);
    return h + "</article>";
  }
  function panel(o, st, lk, soon) {
    const id = o.id;
    let h = '<div class="panel"><div class="acts">';
    if (st === "w") h += '<button type="button" class="btn" data-a="u" data-id="' + id + '">Unmark watched</button>';
    else if (st === "s") h += '<button type="button" class="btn" data-a="u" data-id="' + id + '">Undo skip</button>';
    else if (!soon) {
      h += '<button type="button" class="btn pri" data-a="w" data-id="' + id + '"' + (lk ? " disabled" : "") + ">" + (o.episodes ? "Mark all episodes" : "Mark as watched") + "</button>" +
        '<button type="button" class="btn" data-a="s" data-id="' + id + '">Skip</button>' +
        '<button type="button" class="btn ghost" data-a="ut" data-id="' + id + '">Mark everything up to here</button>';
    }
    h += '<button type="button" class="btn ghost" data-a="sc" data-id="' + id + '">' + (sel === id ? "Hide connections" : "Show connections") + "</button>";
    if (o.main && o.buildsOn.length) h += prefs.goal === id ? '<button type="button" class="btn ghost" data-a="px">Stop planning</button>' : '<button type="button" class="btn ghost" data-a="pp" data-id="' + id + '">Plan my path here</button>';
    h += "</div>";
    if (soon) h += '<p class="soonmsg">Comes out on ' + fmtDate(o.released, true) + " (" + whenText(o.released) + ").</p>";
    else if (lk) h += '<p class="lockmsg">Locked until you watch or skip: ' + unres(id).map((p) => esc(T[p].title)).join(", ") + ".</p>";
    if (o.episodes) {
      const ec = epCount(id), en = nEp(id), dis = lk || st === "s" || soon;
      h += '<div class="sec"><div class="eph"><span class="lab">Episodes · ' + ec + " of " + en + "</span><span>" +
        (ec < en ? '<button type="button" class="lnk" data-a="eca" data-id="' + id + '"' + (dis ? " disabled" : "") + ">Mark all</button>" : "") +
        (ec > 0 ? '<button type="button" class="lnk" data-a="ecl" data-id="' + id + '">Clear</button>' : "") + '</span></div><div class="eplist">';
      o.episodes.forEach((t, i) => {
        const on = S[id] === "w" || (E[id] && E[id][i]);
        h += '<div class="ep' + (on ? " on" : "") + '"><button type="button" class="box" role="checkbox" aria-checked="' + !!on + '" aria-label="Episode ' + (i + 1) + ": " + esc(t) + '" data-a="ep" data-id="' + id + '" data-n="' + i + '"' + (dis ? " disabled" : "") + ">" + (on ? ic("check") : "") + "</button>" +
          '<span class="n">' + (i + 1) + '</span><span class="t">' + esc(t) + "</span>" +
          (!on && !dis && i > 0 ? '<button type="button" class="lnk mu" data-a="epu" data-id="' + id + '" data-n="' + i + '">Up to here</button>' : "") + "</div>";
      });
      h += "</div></div>";
    }
    const d = deps[id] || [], hp = o.helpful || [];
    if (o.buildsOn.length || d.length || hp.length) {
      h += '<div class="sec"><span class="lab">Story connections</span>';
      if (o.buildsOn.length) {
        h += '<span class="cl">Builds on</span><p style="margin:0">';
        o.buildsOn.forEach((p) => { h += '<button type="button" class="lnk ' + (S[p] ? "ok" : "no") + '" data-a="g" data-id="' + p + '">' + esc(T[p].title) + (S[p] === "s" ? " (skipped)" : "") + "</button>"; });
        h += "</p>";
      }
      if (d.length) {
        h += '<span class="cl">Needed for</span><p style="margin:0">';
        d.forEach((x) => { h += '<button type="button" class="lnk ok" data-a="g" data-id="' + x + '">' + esc(T[x].title) + "</button>"; });
        h += "</p>";
      }
      if (hp.length) {
        h += '<span class="cl">Helpful background</span><p style="margin:0">';
        hp.forEach((x) => { h += '<button type="button" class="lnk ok" data-a="g" data-id="' + x + '">' + esc(T[x].title) + "</button>"; });
        h += "</p>";
      }
      h += "</div>";
    }
    const qy = encodeURIComponent(o.title + " " + String(o.year).slice(0, 4));
    h += '<div class="sec"><span class="lab">Find it</span><p class="links" style="margin:0"><a href="https://www.imdb.com/find/?q=' + qy + '" target="_blank" rel="noopener noreferrer">IMDb' + ic("ext") + '</a><a href="https://www.google.com/search?q=' + encodeURIComponent("where to watch " + o.title) + '" target="_blank" rel="noopener noreferrer">Where to watch' + ic("ext") + "</a></p></div>";
    if (soon) h += '<div class="sec"><span class="lab">What we know</span><p class="about">' + esc(o.recap) + "</p></div>";
    else h += '<div class="sec"><span class="lab">Recap</span><div class="rcp' + (R[id] ? " rev" : "") + '" data-a="rv" data-id="' + id + '" role="button" tabindex="0" aria-expanded="' + !!R[id] + '"><span class="rcl">Tap to reveal the recap. Contains spoilers.</span><span class="rct">' + esc(o.recap) + "</span></div></div>";
    h += '<div class="sec"><span class="lab">Your notes</span><textarea data-id="' + id + '" placeholder="Write a note" aria-label="Notes for ' + esc(o.title) + '">' + esc(N[id] || "") + "</textarea></div></div>";
    return h;
  }

  /* ---------- Rendering: list ---------- */
  function phaseSection(i, items, rel) {
    const ph = PH[i], all = phaseItems(i), counted = all.filter((o) => !isSoon(o));
    const dn = counted.filter((o) => S[o.id]).length, col = phaseCollapsed(i), pct = counted.length ? Math.round(dn / counted.length * 100) : 0;
    let h = '<section class="group" id="ph-' + i + '"><h2><button type="button" class="ghead" data-a="ph" data-p="' + i + '" aria-expanded="' + !col + '"><span class="gnum">' + ph.num + '</span><span class="gname">' + esc(ph.title) + '</span><span class="gcount">' + dn + " of " + counted.length + "</span>" + ic("chev") + '<span class="gprog" style="width:' + pct + '%"></span></button></h2>';
    if (!col) { h += "<div>"; items.forEach((o) => { h += item(o, rel); }); h += "</div>"; }
    return h + "</section>";
  }
  function flatSection(title, sub, items, rel) {
    let h = '<section class="group"><h2 class="ghead static"><span class="gname">' + title + "</span></h2>" + (sub ? '<p class="gsub">' + sub + "</p>" : "") + "<div>";
    items.forEach((o) => { h += item(o, rel); });
    return h + "</div></section>";
  }
  function renderList() {
    const rel = relSets(sel);
    let h = "", any = false;
    if (sel) h += '<div class="selbar"><span>Connections for <b>' + esc(T[sel].title) + '</b></span><span class="lg up">Builds on</span><span class="lg dn">Builds on it</span><button type="button" class="btn ghost sm" data-a="cl" style="margin-left:auto">Clear</button></div>';
    if (sort === "order" && prefs.ord === "release") {
      PH.forEach((ph, i) => {
        const items = phaseItems(i).filter(vis);
        if (!items.length) return;
        any = true; h += phaseSection(i, items, rel);
      });
    } else if (sort === "order") {
      const items = TL.filter(vis);
      if (items.length) { any = true; h += flatSection("In-universe timeline", "Follows Marvel’s official timeline order where one exists. Placements for the newest titles are approximate.", items, rel); }
      PH.forEach((ph, i) => {
        if (!ph.optional) return;
        const extra = phaseItems(i).filter(vis);
        if (extra.length) { any = true; h += phaseSection(i, extra, rel); }
      });
    } else {
      const arr = O.filter(vis);
      any = arr.length > 0;
      arr.sort((a, b) => (sort === "rating" ? (b.rating || 0) - (a.rating || 0) : (a.runtime || 9999) - (b.runtime || 9999)) || a.ix - b.ix);
      if (any) h += flatSection("Sorted by " + (sort === "rating" ? "IMDb rating" : "runtime"), "", arr, rel);
    }
    if (!any) h += '<div class="empty"><p>No titles match your filters.</p><button type="button" class="btn" data-a="cf">Clear filters</button></div>';
    $("list").innerHTML = h;
  }

  /* ---------- Rendering: story map ---------- */
  function renderMap() {
    const M = MAIN, lay = {};
    const depth = (id) => {
      if (lay[id] !== undefined) return lay[id];
      let m = 0;
      T[id].buildsOn.forEach((p) => { if (T[p].main) m = Math.max(m, depth(p) + 1); });
      return (lay[id] = m);
    };
    M.forEach((o) => depth(o.id));
    const cols = [];
    M.forEach((o) => { (cols[lay[o.id]] = cols[lay[o.id]] || []).push(o.id); });
    const mx = Math.max.apply(null, cols.map((c) => c.length));
    const vert = mapDir === "v";
    const avail = Math.max(260, ($("mapv").clientWidth || window.innerWidth - 36) - 18);
    const STEP = 80, LANE = vert ? Math.max(22, Math.min(34, Math.floor((avail - 20) / mx))) : 34, NR = LANE < 26 ? 9 : 10;
    const across = cols.length * STEP + (vert ? 10 : 140), side = mx * LANE + (vert ? 20 : 30);
    const W = vert ? side : across, H = vert ? across : side;
    const pos = {};
    cols.forEach((c, i) => c.forEach((id, j) => {
      const a = 28 + i * STEP, b = (side - c.length * LANE) / 2 + j * LANE + LANE / 2;
      pos[id] = vert ? [b, a] : [a, b];
    }));
    const rel = relSets(msel), hi = (id) => !msel || id === msel || rel.up[id] || rel.dn[id];
    let s = '<div class="mapbar"><span class="sm">' + (vert ? "Top to bottom" : "Left to right") + ": earlier stories lead to later ones.</span>" +
      '<button type="button" class="btn ghost sm" data-a="md">' + (vert ? "Show left to right" : "Show top to bottom") + "</button></div>";
    s += '<div class="mapwrap"><svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="group" aria-label="Story connection map">';
    M.forEach((o) => o.buildsOn.forEach((p) => {
      if (!pos[p]) return;
      const a = pos[p], b = pos[o.id], on = msel && hi(p) && hi(o.id);
      const d = vert
        ? "M" + a[0] + " " + a[1] + " C" + a[0] + " " + (a[1] + 36) + "," + b[0] + " " + (b[1] - 36) + "," + b[0] + " " + b[1]
        : "M" + a[0] + " " + a[1] + " C" + (a[0] + 36) + " " + a[1] + "," + (b[0] - 36) + " " + b[1] + "," + b[0] + " " + b[1];
      s += '<path class="edge' + (on ? " hi" : msel ? " dim" : "") + '" d="' + d + '"/>';
    }));
    M.forEach((o) => {
      const st = S[o.id], k = st === "w" ? "nw" : st === "s" ? "ns" : isSoon(o) ? "nu" : locked(o.id) ? "nl" : "na", p = pos[o.id];
      const label = o.title + ", phase " + PH[o.pi].num.replace(/^0/, "") + ", " + statusWord(o);
      s += '<g class="nd ' + k + (msel === o.id ? " cur" : "") + (msel && !hi(o.id) ? " dim" : "") + '" data-a="mn" data-id="' + o.id + '" tabindex="0" role="button" aria-pressed="' + (msel === o.id) + '" aria-label="' + esc(label) + '"><title>' + esc(o.title) + "</title>" +
        '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (NR + 4) + '" fill="transparent" stroke="none"/><circle class="d" cx="' + p[0] + '" cy="' + p[1] + '" r="' + NR + '"/>' +
        '<text class="pn" x="' + p[0] + '" y="' + (p[1] + 0.5) + '">' + PH[o.pi].num.replace(/^0/, "") + "</text>" +
        (!vert && msel && hi(o.id) ? '<text class="lb" x="' + (p[0] + 14) + '" y="' + (p[1] + 4) + '">' + esc(o.title) + "</text>" : "") + "</g>";
    });
    const dot = (cls) => '<svg viewBox="0 0 24 24" aria-hidden="true"><g class="nd ' + cls + '"><circle class="d" cx="12" cy="12" r="8"/></g></svg>';
    s += '</svg></div><div class="leg"><span>' + dot("nw") + "Watched</span><span>" + dot("ns") + "Skipped</span><span>" + dot("na") + "Available</span><span>" + dot("nl") + "Locked</span><span>" + dot("nu") + "Coming soon</span><span>Numbers show the phase</span></div>";
    s += '<div class="cap">';
    if (msel) {
      const o = T[msel], up = o.buildsOn, dn = deps[msel] || [];
      const links = (ids) => ids.map((x) => '<button type="button" class="lnk ok" data-a="mn" data-id="' + x + '">' + esc(T[x].title) + "</button>").join("");
      s += "<b>" + esc(o.title) + "</b> · " + o.year + (o.rating ? " · ★ " + o.rating.toFixed(1) : "") + " · " + statusWord(o);
      if (up.length) s += '<span class="cl">Builds on</span><p style="margin:0">' + links(up) + "</p>";
      if (dn.length) s += '<span class="cl">Leads to</span><p style="margin:0">' + links(dn) + "</p>";
      s += '<div class="act"><button type="button" class="btn" data-a="go" data-id="' + msel + '">Open in list</button><button type="button" class="btn ghost" data-a="mcl">Clear</button></div>';
    } else s += '<span class="sm">Select a dot to see everything it builds on and everything that builds on it.</span>';
    $("mapv").innerHTML = s + "</div>";
  }
  const statusWord = (o) => (S[o.id] === "w" ? "watched" : S[o.id] === "s" ? "skipped" : isSoon(o) ? "coming " + fmtDate(o.released, true) : locked(o.id) ? "locked" : "available");

  /* ---------- Rendering: page ---------- */
  function feat(label, name, meta, btns, cls) {
    return '<div class="feature' + (cls ? " " + cls : "") + '"><span class="flabel">' + label + '</span><h2 class="fname">' + esc(name) + "</h2>" + (meta ? '<p class="fmeta">' + meta + "</p>" : "") + '<div class="fact">' + btns + "</div></div>";
  }
  function computeStats() {
    const st = { w: 0, s: 0, tot: 0, rem: 0, unknown: false, eT: 0, eW: 0, esT: 0, esD: 0, all: true, soon: [], cnt: { all: O.length, avail: 0, prog: 0, lock: 0, ess: 0, path: 0 } };
    const path = prefs.goal ? pathSet(prefs.goal) : null;
    O.forEach((o) => {
      const s = S[o.id], lk = locked(o.id), soon = isSoon(o);
      if (!s && !lk && !soon) st.cnt.avail++;
      if (lk) st.cnt.lock++;
      if (o.tier === "essential") st.cnt.ess++;
      if (inProgress(o)) st.cnt.prog++;
      if (path && path[o.id]) st.cnt.path++;
      if (!o.main) return;
      if (soon) { if (!s) st.soon.push(o); return; }
      st.tot++;
      if (o.episodes) { st.eT += nEp(o.id); st.eW += epCount(o.id); }
      if (o.tier === "essential") { st.esT++; if (s) st.esD++; }
      if (s === "w") st.w++;
      else if (s === "s") st.s++;
      else { st.all = false; st.rem += remaining(o); if (!o.runtime) st.unknown = true; }
    });
    st.soon.sort((a, b) => (a.released < b.released ? -1 : 1));
    st.path = path ? pathStats(prefs.goal) : null;
    st.next = nextUp(path);
    return st;
  }
  const timeLeft = (mins, unknown) => "≈ " + fmt(mins) + (unknown ? "+" : "");
  function renderSide(st, pct) {
    const done = st.w + st.s;
    let h = '<div class="big"><b>' + done + "</b><span>of " + st.tot + ' titles</span></div><div class="meter"><i style="width:' + pct + '%"></i></div><ul class="facts">' +
      "<li><span>Watched</span><b>" + st.w + "</b></li><li><span>Skipped</span><b>" + st.s + "</b></li>" +
      "<li><span>Episodes</span><b>" + st.eW + " / " + st.eT + "</b></li><li><span>Time left</span><b>" + timeLeft(st.rem, st.unknown) + "</b></li>";
    if (st.rem > 0) h += "<li><span>Finish around</span><b>" + fmtDate(addDays(Math.max(1, Math.ceil(st.rem / prefs.pace)) - 1)) + "</b></li>";
    h += "<li><span>Essentials</span><b>" + st.esD + " / " + st.esT + "</b></li></ul>";
    $("sprog").innerHTML = h;
    let soon = "";
    if (st.soon.length) {
      soon = '<span class="lab">Coming soon</span><div class="nl">' + st.soon.map((o) => '<button type="button" data-a="go" data-id="' + o.id + '"><span>' + esc(o.title) + '</span><span class="n">' + fmtDate(o.released) + "</span></button>").join("") + "</div>";
    }
    $("ssoon").innerHTML = soon;
    $("ssoon").classList.toggle("hide", !soon);
    $("pace").value = String(prefs.pace);
  }
  function renderNext(st) {
    let nb = "";
    if (!STO) nb += '<div class="notice">Saving is blocked in this browser, so your progress may reset when you close the tab, and notes are not kept. Use “Share or back up progress” to keep a copy, or open this page in a regular browser tab.</div>';
    if (!WD && !Object.keys(S).length) nb += feat("Welcome", "Where are you in the story?", "Tell me what you have already watched, or start from the beginning.", '<button type="button" class="btn pri" data-a="wu">I’ve watched some</button><button type="button" class="btn" data-a="wd">Start fresh</button>');
    if (prefs.goal) {
      const g = T[prefs.goal], ps = st.path;
      if (S[g.id]) nb += feat("Path complete", g.title, "You’ve finished everything on this path.", '<button type="button" class="btn" data-a="px">Stop planning</button>', "goal");
      else {
        let meta = ps.done + " of " + ps.tot + " titles done";
        if (ps.rem > 0) meta += " · " + timeLeft(ps.rem, ps.unknown) + " left · " + finishText(ps.rem);
        if (isSoon(g)) meta += " · " + esc(g.title) + " comes out " + fmtDate(g.released, true);
        nb += feat("Your path", g.title, meta,
          '<button type="button" class="btn" data-a="pf">' + (filter === "path" ? "Show everything" : "Show only this path") + '</button><button type="button" class="btn ghost" data-a="pp">Change</button><button type="button" class="btn ghost" data-a="px">Stop</button>', "goal");
      }
    } else {
      const sg = suggestTarget();
      if (sg && (WD || Object.keys(S).length)) {
        const ps = pathStats(sg.id), d = daysUntil(sg.released);
        const when = d > 0 ? "Out " + fmtDate(sg.released, true) + " (" + whenText(sg.released) + ")" : d === 0 ? "Out today" : "Out since " + fmtDate(sg.released, true);
        nb += feat("Get ready", sg.title, when + " · " + plural(ps.tot - 1, "title") + " lead up to it" + (ps.rem > 0 ? " · " + timeLeft(ps.rem, ps.unknown) + " left on that path" : ""),
          '<button type="button" class="btn pri" data-a="pp" data-id="' + sg.id + '">Plan my path</button><button type="button" class="btn ghost" data-a="sg" data-id="' + sg.id + '">Not now</button>', "goal");
      }
    }
    let pt = null;
    seq().forEach((o) => { if (!pt && inProgress(o) && !locked(o.id)) pt = o; });
    if (pt) {
      let ne = 0; const ea = E[pt.id] || [];
      while (ea[ne]) ne++;
      nb += feat("Continue watching", pt.title, "Episode " + (ne + 1) + ": " + esc(pt.episodes[ne]), '<button type="button" class="btn pri" data-a="ep" data-id="' + pt.id + '" data-n="' + ne + '">Mark episode watched</button><button type="button" class="btn" data-a="go" data-id="' + pt.id + '">Open</button>');
    }
    const nx = st.next;
    if (nx) {
      const sb = [String(nx.year)];
      if (nx.runtime) sb.push((nx.kind === "series" ? "≈ " : "") + fmt(nx.runtime));
      if (nx.rating) sb.push("IMDb " + nx.rating.toFixed(1));
      nb += feat(prefs.goal ? "Up next on your path" : "Up next", nx.title, sb.join(" · "),
        (nx.episodes ? "" : '<button type="button" class="btn pri" data-a="w" data-id="' + nx.id + '">Mark as watched</button>') + '<button type="button" class="btn' + (nx.episodes ? " pri" : "") + '" data-a="go" data-id="' + nx.id + '">' + (nx.episodes ? "Track episodes" : "Open") + "</button>");
    } else if (prefs.goal && !S[prefs.goal] && isSoon(T[prefs.goal])) {
      const g = T[prefs.goal];
      nb += feat("You’re ready", g.title, "Everything leading up to it is done. It comes out " + fmtDate(g.released, true) + " (" + whenText(g.released) + ").", "");
    } else if (st.all) {
      nb += feat("All caught up", "You finished the main list", st.soon.length ? "Next release: " + esc(st.soon[0].title) + ", " + fmtDate(st.soon[0].released, true) + " (" + whenText(st.soon[0].released) + ")." : "", "");
    } else {
      nb += feat("Nothing unlocked", "Everything left is locked", "Watch or skip the titles they build on, or turn story locks off in the menu.", "");
    }
    $("next").innerHTML = nb;
  }
  function renderNav(st) {
    const FL = [["all", "All"], ["avail", "Available"], ["prog", "In progress"]];
    if (!prefs.relax) FL.push(["lock", "Locked"]);
    FL.push(["ess", "Essentials"]);
    if (prefs.goal) FL.push(["path", "My path"]);
    const nb = FL.map((f) => '<button type="button" class="' + (filter === f[0] ? "on" : "") + '" data-f="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + '<span class="n">' + st.cnt[f[0]] + "</span></button>").join("");
    $("flt").innerHTML = nb; $("mflt").innerHTML = nb;
    const pb = PH.map((ph, i) => {
      const counted = phaseItems(i).filter((o) => !isSoon(o)), n = counted.filter((o) => S[o.id]).length, t = counted.length;
      return '<button type="button" data-a="pj" data-p="' + i + '" aria-label="' + esc(ph.name + ": " + ph.title + ", " + n + " of " + t + " done") + '"><span><span class="pnum">' + ph.num + '</span><span class="pname">' + esc(ph.title) + '</span></span><span class="n' + (n === t ? " done" : "") + '">' + n + "/" + t + "</span></button>";
    }).join("");
    $("phn").innerHTML = pb; $("mphn").innerHTML = pb;
    $("stools").innerHTML = toolButtons(false);
  }

  const SIG = ["data-a", "data-id", "data-n", "data-p", "data-f", "data-m", "data-t"];
  function focusSig(el) {
    if (!el || el === document.body || el.closest("dialog")) return null;
    const sig = {};
    let any = false;
    SIG.forEach((a) => { if (el.hasAttribute(a)) { sig[a] = el.getAttribute(a); any = true; } });
    return any ? sig : null;
  }
  const shown = (el) => !!(el && el.getClientRects().length);
  function firstShown(selector) { return Array.prototype.find.call(document.querySelectorAll(selector), shown) || null; }
  function restoreFocus(sig) {
    if (!sig) return;
    const ae = document.activeElement;
    if (ae && ae !== document.body && document.contains(ae)) return;
    let el = firstShown(Object.keys(sig).map((a) => "[" + a + '="' + CSS.escape(sig[a]) + '"]').join(""));
    if (!el && sig["data-id"]) {
      const id = CSS.escape(sig["data-id"]);
      el = firstShown('[data-a="t"][data-id="' + id + '"]') || firstShown('[data-a="mn"][data-id="' + id + '"]');
    }
    if (el) el.focus({ preventScroll: true });
  }

  function render() {
    const sig = focusSig(document.activeElement);
    const st = computeStats();
    NX = st.next;
    const cur = {};
    PH.forEach((ph, i) => { if (!ph.optional) cur[i] = phaseDone(i); });
    if (prevDone) {
      const newly = PH.filter((ph, i) => cur[i] && !prevDone[i]).map((ph) => ph.title);
      if (st.all && !prevAll) {
        const nxt = st.soon[0];
        openDlg("Main list complete", "<p>Every released title on the main list is watched or skipped.</p>" + (nxt ? "<p>Next release: <b>" + esc(nxt.title) + "</b>, " + fmtDate(nxt.released, true) + " (" + whenText(nxt.released) + ").</p>" : "<p>Enjoy what comes next.</p>"), [["Close", "primary"]]);
      } else if (newly.length) { CELEB = newly; setTimeout(flushCeleb, 0); }
    }
    prevDone = cur; prevAll = st.all;
    const done = st.w + st.s, pct = Math.round(st.tot ? done / st.tot * 100 : 0);
    renderSide(st, pct);
    $("msum").innerHTML = '<div class="meter"><i style="width:' + pct + '%"></i></div>' + done + " of " + st.tot + " titles · " + st.eW + "/" + st.eT + " episodes · " + timeLeft(st.rem, st.unknown) + " left" + (st.rem > 0 ? " · " + finishText(st.rem) : "");
    $("tp").textContent = pct + "%";
    renderNext(st);
    const lv = view === "list", grouped = sort === "order" && prefs.ord === "release";
    ["list", "next", "mtabs", "gflt", "fsearch", "sort"].forEach((i) => $(i).classList.toggle("hide", !lv));
    $("gphn").classList.toggle("hide", !lv || !grouped);
    $("mphn").classList.toggle("hide", !grouped);
    $("mapv").classList.toggle("hide", lv);
    $("tl").classList.toggle("on", lv); $("tl").setAttribute("aria-pressed", lv);
    $("tm").classList.toggle("on", !lv); $("tm").setAttribute("aria-pressed", !lv);
    document.querySelectorAll("#tabbar [data-t]").forEach((b) => {
      const t = b.getAttribute("data-t"), on = (t === "list" && lv) || (t === "map" && !lv);
      b.classList.toggle("on", on);
      if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    $("sort").value = sort === "order" ? prefs.ord : sort;
    renderNav(st);
    if (lv) renderList(); else renderMap();
    restoreFocus(sig);
  }

  /* ---------- Navigation ---------- */
  function goto(id) {
    const o = T[id];
    view = "list";
    if (!vis(o)) { filter = "all"; q = ""; $("q").value = ""; }
    X[id] = true;
    if (sort === "order" && prefs.ord === "release" && phaseCollapsed(o.pi)) PC[o.pi] = false;
    render();
    const el = $("c-" + id);
    if (el) {
      el.scrollIntoView({ behavior: SCROLL, block: "center" });
      const b = el.querySelector('[data-a="t"]');
      if (b) b.focus({ preventScroll: true });
    }
  }
  function jumpPhase(i) {
    filter = "all"; q = ""; sort = "order"; view = "list"; $("q").value = "";
    PC[i] = false; saveUI(); render();
    const el = $("ph-" + i);
    if (el) { el.scrollIntoView({ behavior: SCROLL, block: "start" }); const b = el.querySelector(".ghead"); if (b) b.focus({ preventScroll: true }); }
  }

  function act(a, id, el) {
    switch (a) {
      case "q": if (S[id]) unmark(id); else watch(id); break;
      case "t": X[id] = !X[id]; render(); break;
      case "g": case "go": goto(id); break;
      case "w": case "eca": watch(id); break;
      case "u": unmark(id); break;
      case "s": askSkip(id); break;
      case "rv": R[id] = !R[id]; render(); break;
      case "cl": sel = null; render(); break;
      case "sc": sel = sel === id ? null : id; render(); break;
      case "mn": msel = msel === id ? null : id; render(); break;
      case "mcl": msel = null; render(); break;
      case "md": mapDir = mapDir === "v" ? "h" : "v"; render(); break;
      case "wu": upToDialog(); break;
      case "wd": WD = true; saveUI(); render(); break;
      case "ut": askUpTo(id); break;
      case "ep": epTap(id, +el.getAttribute("data-n")); break;
      case "epu": epUpTo(id, +el.getAttribute("data-n")); break;
      case "ecl": epClear(id); break;
      case "ph": { const i = +el.getAttribute("data-p"); PC[i] = !phaseCollapsed(i); saveUI(); render(); break; }
      case "pj": jumpPhase(+el.getAttribute("data-p")); break;
      case "cf": filter = "all"; q = ""; $("q").value = ""; render(); break;
      case "pp": if (id) setGoal(id); else planDialog(null); break;
      case "px": clearGoal(); break;
      case "pf": filter = filter === "path" ? "all" : "path"; render(); break;
      case "sg": prefs.hide[id] = 1; saveUI(); render(); break;
    }
  }

  /* ---------- Events ---------- */
  document.addEventListener("click", (e) => {
    const x = e.target.closest("[data-x]");
    if (x) { exportAct(x.getAttribute("data-x")); return; }
    const m = e.target.closest("[data-m]");
    if (m) { if (DL.open) DL.close(); menuAct(m.getAttribute("data-m")); return; }
    const f = e.target.closest("[data-f]");
    if (f) { filter = f.getAttribute("data-f"); render(); return; }
    const b = e.target.closest("[data-a]");
    if (b && !b.disabled && !b.closest("dialog")) act(b.getAttribute("data-a"), b.getAttribute("data-id"), b);
  });
  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if ((e.key === "Enter" || e.key === " ") && t.matches && t.matches("g[data-a], .rcp")) { e.preventDefault(); act(t.getAttribute("data-a"), t.getAttribute("data-id"), t); return; }
    if (e.key === "/" && !DL.open && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) { e.preventDefault(); view = "list"; render(); $("q").focus(); }
    if (e.key === "Escape" && t.id === "q" && t.value) { e.preventDefault(); t.value = ""; q = ""; render(); }
  });
  $("list").addEventListener("input", (e) => {
    const t = e.target;
    if (!t.matches("textarea")) return;
    const id = t.getAttribute("data-id");
    if (t.value) N[id] = t.value; else delete N[id];
    saveUI(true);
  });
  $("q").addEventListener("input", function () { q = fold(this.value.trim()); render(); });
  $("sort").addEventListener("change", function () {
    const v = this.value;
    if (v === "release" || v === "timeline") { sort = "order"; prefs.ord = v; saveUI(); } else sort = v;
    render();
  });
  $("pace").addEventListener("change", function () { prefs.pace = +this.value; saveUI(); render(); });
  $("tl").addEventListener("click", () => { view = "list"; render(); });
  $("tm").addEventListener("click", () => { view = "map"; render(); });
  $("tabbar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-t]");
    if (!b) return;
    const t = b.getAttribute("data-t");
    if (t === "list" || t === "map") { view = t; render(); scrollTo({ top: 0, behavior: SCROLL }); }
    else if (t === "next") { if (NX) goto(NX.id); else toast("Nothing left to unlock right now"); }
    else if (t === "menu") openMenu();
  });

  /* ---------- Start ---------- */
  $("pace").innerHTML = PACES.map((p) => '<option value="' + p + '">' + paceText(p) + "</option>").join("");
  if (prefs.goal && !T[prefs.goal]) prefs.goal = null;
  normalize();
  computeAuto();
  applyTheme();
  render();
  hashImport();
  addEventListener("hashchange", hashImport);
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => { /* offline support is optional */ }));
  }
})();
