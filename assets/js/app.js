/* MCU Story Tracker: app logic. Title data and poster palettes live in data.js (window.MCU);
   real posters, backdrops and trailers live in media.js (window.MCU.media). */
(function () {
  "use strict";

  const DATA = window.MCU;
  const ART = DATA.art || {};
  const MEDIA = DATA.media || {};
  const IMG = "https://image.tmdb.org/t/p/";
  const $ = (id) => document.getElementById(id);
  const mq = (q) => !!(window.matchMedia && matchMedia(q).matches);
  const reduceMotion = mq("(prefers-reduced-motion: reduce)");
  const SCROLL = reduceMotion ? "auto" : "smooth";
  const MOD = /Mac|iPhone|iPad/.test(navigator.platform || "") ? "⌘" : "Ctrl";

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
  const WORDS = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const phaseLong = (pi) => (PH[pi].optional ? "Extras" : "Phase " + (WORDS[pi] || pi + 1));
  const phaseShort = (pi) => (PH[pi].optional ? "Extra" : "Phase " + (pi + 1));
  const kindName = (o) => (o.kind === "series" ? "Series" : o.kind === "special" ? "Special" : "Movie");

  /* ---------- Saved state (keys and formats are kept compatible with earlier versions) ---------- */
  const KEY = "mcu-rel-v1", UK = "mcu-ui-v1", EK = "mcu-ep-v1", XK = "mcu-x-v1";
  let S = {}, E = {}, N = {}, PC = {}, WD = false, RT = {}, LG = {};
  const SAVE_DATA = !!(navigator.connection && navigator.connection.saveData);
  /* art: null follows the browser (designed posters when Data Saver is on), or "real" / "type" once picked in the menu. */
  const prefs = { ord: "release", pace: 120, relax: false, goal: null, th: "", hide: {}, tn: 120, art: null, lay: "list", cc: null };
  const PACES = [30, 60, 90, 120, 180, 240];
  const TONIGHT = [45, 60, 90, 120, 180, 240, 360];

  let STO = false;
  try { localStorage.setItem("mcu-t", "1"); localStorage.removeItem("mcu-t"); STO = true; } catch (e) { /* blocked */ }
  function readPrefs(u) {
    if (!u) return;
    if (u.th === "light" || u.th === "dark") prefs.th = u.th;
    if (u.ord === "timeline") prefs.ord = "timeline";
    if (PACES.indexOf(+u.pace) >= 0) prefs.pace = +u.pace;
    if (TONIGHT.indexOf(+u.tn) >= 0) prefs.tn = +u.tn;
    prefs.relax = !!u.relax;
    if (u.goal && T[u.goal]) prefs.goal = u.goal;
    if (u.hide && typeof u.hide === "object") prefs.hide = u.hide;
    if (u.art === "real" || u.art === "type") prefs.art = u.art;
    if (u.lay === "list" || u.lay === "grid") prefs.lay = u.lay;
    if (typeof u.cc === "string" && /^[A-Z]{2}$/.test(u.cc)) prefs.cc = u.cc;
  }
  function readExtra(x) { if (x && typeof x === "object") { RT = x.r || {}; LG = x.d || {}; } }
  try {
    const raw = STO ? localStorage.getItem(KEY) : (String(window.name).indexOf("mcu1:") === 0 ? String(window.name).slice(5) : null);
    if (raw !== null) {
      const pd = JSON.parse(raw) || {};
      if (STO) S = pd;
      else { S = pd.s || {}; E = pd.e || {}; WD = !!pd.wd; readPrefs(pd.p); readExtra(pd.x); }
    }
  } catch (e) { /* corrupt or missing */ }
  if (STO) {
    try { E = JSON.parse(localStorage.getItem(EK) || "{}") || {}; } catch (e) { E = {}; }
    try { readExtra(JSON.parse(localStorage.getItem(XK) || "{}")); } catch (e) { /* ignore */ }
    try {
      const u = JSON.parse(localStorage.getItem(UK) || "{}") || {};
      N = u.n || {}; PC = u.pc || {}; WD = !!u.wd;
      readPrefs(u);
    } catch (e) { /* ignore */ }
  }

  const prefsForStore = () => ({ th: prefs.th, ord: prefs.ord, pace: prefs.pace, relax: prefs.relax, goal: prefs.goal, hide: prefs.hide, tn: prefs.tn, art: prefs.art, lay: prefs.lay, cc: prefs.cc });
  function save() {
    if (STO) {
      try {
        localStorage.setItem(KEY, JSON.stringify(S));
        localStorage.setItem(EK, JSON.stringify(E));
        localStorage.setItem(XK, JSON.stringify({ r: RT, d: LG }));
      } catch (e) { /* quota */ }
    } else {
      try { window.name = "mcu1:" + JSON.stringify({ s: S, wd: WD, e: E, p: prefsForStore(), x: { r: RT, d: LG } }); } catch (e) { /* ignore */ }
    }
  }
  let uiTimer = 0;
  function writeUI() {
    clearTimeout(uiTimer); uiTimer = 0;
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
  function nextEp(o) { const a = E[o.id] || []; let i = 0; while (i < nEp(o.id) - 1 && a[i]) i++; return i; }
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
    Object.keys(RT).forEach((k) => { const v = +RT[k]; if (!T[k] || !(v >= 1 && v <= 5)) delete RT[k]; else RT[k] = Math.round(v); });
    Object.keys(LG).forEach((k) => { if (!T[k] || S[k] !== "w" || !/^\d{4}-\d{2}-\d{2}$/.test(String(LG[k]))) delete LG[k]; });
  }
  function finishSeries(id) {
    if (epCount(id) === nEp(id)) { S[id] = "w"; return true; }
    if (S[id] === "w") { if (blockers(id).length) return false; delete S[id]; }
    return true;
  }
  function logSeries(id) { if (S[id] === "w") { if (!LG[id]) { LG[id] = TODAY; POP = id; } } else delete LG[id]; }

  /* ---------- Dialog, sheet and toast ---------- */
  const DL = $("dlg"), SH = $("sheet");
  let CELEB = [];
  const celebText = () => (CELEB.length > 2 ? CELEB.length + " phases" : CELEB.join(" and ")) + " complete";
  function toast(msg, label, fn) {
    if (CELEB.length) { msg += " · " + celebText(); CELEB = []; }
    const t = $("toast"), host = SH.open && !DL.open ? SH : document.body;
    if (t.parentNode !== host) host.appendChild(t);
    t.textContent = msg;
    if (label) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "tb"; b.textContent = label;
      b.onclick = () => { t.classList.remove("show"); fn(); };
      t.appendChild(b);
    }
    t.classList.add("show");
    clearTimeout(toast.h);
    toast.h = setTimeout(() => t.classList.remove("show"), label ? 6000 : 3200);
  }
  function flushCeleb() { if (CELEB.length) { const m = celebText(); CELEB = []; toast(m); } }
  function buzz() { if (navigator.vibrate && mq("(pointer: coarse)")) { try { navigator.vibrate(12); } catch (e) { /* ignore */ } } }

  /* ---------- Undo ---------- */
  let UNDO = null;
  const snap = () => { UNDO = JSON.stringify({ s: S, e: E, d: LG }); };
  function undo() { if (!UNDO) return; const d = JSON.parse(UNDO); S = d.s; E = d.e; LG = d.d || {}; UNDO = null; save(); prevDone = null; render(); }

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
  const selWrap = (html) => '<span class="sel">' + html + "</span>";

  /* ---------- Actions on titles ---------- */
  function showRecap(id) {
    const d = deps[id] || [];
    openDlg("Recap: " + T[id].title, "<p>" + esc(T[id].recap) + "</p>" + (d.length ? "<p class=sm>Later stories that build on this: " + bold(d, 6) + ".</p>" : "") + "<p class=sm>Contains spoilers.</p>", [["Close", "primary"]]);
  }
  function doSkip(id, offer) {
    snap(); S[id] = "s"; delete LG[id]; if (T[id].episodes) E[id] = []; save(); render();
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
  function clearMarks(ids) { ids.forEach((x) => { delete S[x]; delete LG[x]; if (T[x].episodes) E[x] = []; }); }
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
    snap();
    if (o.episodes) setEps(id, 1);
    S[id] = "w"; LG[id] = TODAY; POP = id;
    save(); buzz(); render();
    toast(o.episodes ? "Marked all " + nEp(id) + " episodes of “" + o.title + "” watched" : "Watched “" + o.title + "”", "Undo", undo);
  }
  function epGuard(id) {
    if (isSoon(T[id])) { soonToast(id); return false; }
    if (locked(id)) { lockToast(id); return false; }
    if (S[id] === "s") { toast("Undo the skip first"); return false; }
    return true;
  }
  function epTap(id, i) {
    if (!epGuard(id)) return;
    const old = (E[id] || []).slice(), a = old.slice();
    a[i] = a[i] ? 0 : 1; E[id] = a;
    if (!finishSeries(id)) { E[id] = old; toast("Titles after this one are marked. Unmark “" + T[id].title + "” to change its episodes."); return; }
    logSeries(id); save(); render();
  }
  function epNext(id) {
    if (!epGuard(id)) return;
    const o = T[id], i = nextEp(o);
    snap();
    const a = (E[id] || []).slice(); a[i] = 1; E[id] = a;
    finishSeries(id); logSeries(id); save(); buzz(); render();
    toast(S[id] === "w" ? "Finished “" + o.title + "”" : "Watched episode " + (i + 1) + " of " + o.title, "Undo", undo);
  }
  function epUpTo(id, i) {
    if (!epGuard(id)) return;
    snap(); const a = (E[id] || []).slice(); for (let k = 0; k <= i; k++) a[k] = 1; E[id] = a; finishSeries(id); logSeries(id); save(); render();
    toast("Marked episodes 1 to " + (i + 1), "Undo", undo);
  }
  function epClear(id) {
    if (S[id] === "w") { unmark(id); return; }
    snap(); E[id] = []; save(); render(); toast("Cleared episodes", "Undo", undo);
  }
  function rate(id, n) {
    if (n >= 1 && n <= 5 && RT[id] !== n) RT[id] = n; else delete RT[id];
    save(); render();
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
      h += "<optgroup label='" + esc(phaseLong(i) + ": " + ph.title) + "'>";
      items.forEach((o) => { h += "<option value='" + o.id + "'" + (o.id === selected ? " selected" : "") + ">" + esc(o.title) + "</option>"; });
      h += "</optgroup>";
    });
    return h;
  }
  function upToDialog() {
    const nx = nextUp(null), prev = nx ? seq()[Math.max(0, seq().indexOf(nx) - 1)] : null;
    openDlg("Mark what you’ve watched", "<p>Pick the last title you’ve watched. Everything before it in " + orderName() + " is marked as watched.</p>" + selWrap("<select id=us aria-label='Last watched title'>" + titleOptions((o) => !isSoon(o), prev && prev.id) + "</select>"),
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
    openDlg("Plan a path", "<p>Pick a title. The tracker works out the shortest set of stories that lead to it, how long they take, and keeps “Up next” on that path.</p>" + selWrap("<select id=pps aria-label='Title to prepare for'>" + titleOptions((o) => o.buildsOn.length > 0, def) + "</select>"),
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
  const finishDate = (mins) => addDays(Math.max(1, Math.ceil(mins / prefs.pace)) - 1);
  function finishText(mins) { return mins > 0 ? "done around " + fmtDate(finishDate(mins)) + " at " + paceText(prefs.pace) : ""; }
  const timeLeft = (mins, unknown) => "≈ " + fmt(mins) + (unknown ? "+" : "");

  /* ---------- Tonight: what fits in the time you have ---------- */
  function tonightPlan(mins) {
    const SS = Object.assign({}, S), EE = {}, path = prefs.goal ? pathSet(prefs.goal) : null, out = [];
    let left = mins;
    for (let guard = 0; guard < 12 && left > 0; guard++) {
      const o = seq().find((x) => !SS[x.id] && !isSoon(x) && (prefs.relax || x.buildsOn.every((p) => SS[p])) && (!path || path[x.id]));
      if (!o) break;
      if (o.episodes) {
        const per = o.runtime ? o.runtime / nEp(o.id) : 45, start = EE[o.id] !== undefined ? EE[o.id] : nextEp(o);
        let k = start;
        while (k < nEp(o.id) && left >= per * 0.85) { left -= per; k++; }
        if (k === start) { if (!out.length) out.push({ o: o, from: start, to: start, mins: per, over: true }); break; }
        out.push({ o: o, from: start, to: k - 1, mins: (k - start) * per });
        if (k < nEp(o.id)) break;
        SS[o.id] = "w"; EE[o.id] = k;
      } else {
        const rt = o.runtime || 120;
        if (rt > left + 10) { if (!out.length) out.push({ o: o, mins: rt, over: true }); break; }
        left -= rt; out.push({ o: o, mins: rt }); SS[o.id] = "w";
      }
    }
    return out;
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
    let nn = null, nr = null, nd = null;
    if (d.n && typeof d.n === "object") { nn = {}; Object.keys(d.n).forEach((k) => { if (T[k] && typeof d.n[k] === "string") nn[k] = d.n[k].slice(0, 2000); }); }
    if (d.r && typeof d.r === "object") { nr = {}; Object.keys(d.r).forEach((k) => { const v = +d.r[k]; if (T[k] && v >= 1 && v <= 5) nr[k] = Math.round(v); }); }
    if (d.d && typeof d.d === "object") { nd = {}; Object.keys(d.d).forEach((k) => { if (T[k] && /^\d{4}-\d{2}-\d{2}$/.test(String(d.d[k]))) nd[k] = d.d[k]; }); }
    return { s: ns, e: ne, n: nn, r: nr, d: nd };
  }
  function applyImport(c, msg) {
    S = c.s; E = c.e; if (c.n) N = c.n; if (c.r) RT = c.r; if (c.d) LG = c.d;
    normalize(); WD = true; save(); saveUI(); computeAuto(); prevDone = null; render(); toast(msg || "Progress imported");
  }
  async function parseAny(text) {
    text = text.trim();
    const m = text.match(/#p=([A-Za-z0-9_-]+)/);
    if (m) return cleanImport(await decodeProgress(m[1]));
    if (/^[zj][A-Za-z0-9_-]+$/.test(text)) return cleanImport(await decodeProgress(text));
    return cleanImport(JSON.parse(text));
  }
  const backupJSON = () => JSON.stringify({ v: 2, app: "mcu-story-tracker", saved: TODAY, s: S, n: N, e: E, r: RT, d: LG });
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
    openDlg("Share or back up", "<p>Copy a link to open your progress on another device, or save a backup file. Notes, ratings and watch dates are only included in the file and the code.</p><div class=acts><button type=button class='btn pri' data-x=link>Copy link</button><button type=button class=btn data-x=file>Download backup</button><button type=button class='btn ghost' data-x=code>Show code</button></div><div id=xout></div>", [["Close"]]);
  }
  function downloadBlob(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function exportAct(kind) {
    if (kind === "link") {
      const url = location.origin + location.pathname + "#p=" + (await encodeProgress());
      copyText(url, "Link copied. Open it on any device to load your progress.");
    } else if (kind === "file") {
      downloadBlob(new Blob([backupJSON()], { type: "application/json" }), "mcu-progress-" + TODAY + ".json");
      toast("Backup saved");
    } else if (kind === "code") {
      $("xout").innerHTML = "<p class=sm>Your progress code:</p><textarea id=xc readonly rows=4 aria-label='Progress code'>" + esc(backupJSON()) + "</textarea><div class=acts><button type=button class='btn sm' data-x=copycode>Copy code</button></div>";
      $("xc").select();
    } else if (kind === "copycode") {
      copyText(backupJSON(), "Progress code copied");
    } else if (kind === "pick") {
      $("ifile").click();
    }
  }
  function importDialog() {
    openDlg("Import progress", "<p>Paste a progress link or code, or choose a backup file. It replaces your current progress.</p><textarea id=ic rows=4 aria-label='Progress link or code'></textarea><div class=acts><button type=button class='btn sm' data-x=pick>Choose a backup file</button><input type=file id=ifile accept='.json,application/json,text/plain' hidden></div>",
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
    openDlg("Reset progress?", "<p>This clears everything you have marked. Your notes and ratings are kept.</p>", [["Cancel"], ["Clear everything", "danger", () => {
      snap(); S = {}; E = {}; LG = {}; normalize(); save(); msel = null; computeAuto(); prevDone = null; render(); toast("All progress cleared", "Undo", undo);
    }]]);
  }
  function paceDialog() {
    openDlg("Viewing pace", "<p>How much do you usually watch a day? It’s used to estimate when you’ll finish.</p>" + selWrap("<select id=pd aria-label='Viewing pace'>" + PACES.map((p) => "<option value=" + p + (p === prefs.pace ? " selected" : "") + ">" + paceText(p) + "</option>").join("") + "</select>"),
      [["Cancel"], ["Save", "primary", () => { prefs.pace = +$("pd").value; saveUI(); render(); }]]);
  }
  function keysDialog() {
    const k = [["/", "Search titles"], ["N", "Open what’s up next"], ["T", "Play the trailer for the open title, or what’s up next"], ["G", "Switch between the list and the poster wall"], ["1", "Watchlist"], ["2", "Story map"], ["3", "Your stats"], [MOD + " Z", "Undo the last change"], ["Esc", "Close a panel or clear the search"], ["?", "Show these shortcuts"]];
    openDlg("Keyboard shortcuts", '<dl class="keys">' + k.map((x) => "<dt><kbd>" + x[0] + "</kbd></dt><dd>" + x[1] + "</dd>").join("") + "</dl>", [["Close", "primary"]]);
  }

  /* ---------- Theme ---------- */
  const THEME_BG = { light: "#f6f5f1", dark: "#0f0e0d" };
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
    toast("Theme: " + (prefs.th === "" ? "match system" : prefs.th));
  }
  function toggleArt() {
    prefs.art = realArt() ? "type" : "real";
    saveUI(); render();
    toast(realArt() ? "Showing real posters" : "Showing designed posters. They need no downloads.");
  }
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
    ["pc", () => "Viewing pace", () => paceText(prefs.pace)],
    ["lk", () => "Story locks", () => (prefs.relax ? "Off" : "On")],
    ["th", () => "Theme", () => (prefs.th === "" ? "Auto" : prefs.th === "light" ? "Light" : "Dark")],
    ["ar", () => "Posters", () => (realArt() ? "Real" : "Designed")],
    ["cl", () => (upcoming().length ? "Add upcoming releases to calendar" : ""), () => plural(upcoming().length, "title")],
    ["ks", () => "Keyboard shortcuts", null, true],
    ["rs", () => "Reset progress"],
  ];
  function openMenu() {
    const touch = mq("(hover: none)");
    openDlg("Menu", '<div class="menu">' + TOOLS.filter((t) => !(t[3] && touch) && t[1]()).map((t) => "<button type=button data-m=" + t[0] + "><span>" + t[1]() + "</span>" + (t[2] ? "<span class=v>" + t[2]() + "</span>" : "") + "</button>").join("") + "</div>", [["Close"]]);
  }
  function menuAct(m) {
    ({ menu: openMenu, wu: upToDialog, pp: () => planDialog(null), ex: exportDialog, im: importDialog, lk: toggleLocks, th: cycleTheme, ar: toggleArt, cl: calAll, pc: paceDialog, ks: keysDialog, rs: resetDialog })[m]();
  }

  /* ---------- Icons ---------- */
  const IC = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    skip: '<path d="M5 6l8 6-8 6V6z"/><path d="M18 6v12"/>',
    star: '<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9-4.3-4.1 5.9-.8L12 3.6z"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5v5l3 2"/>',
    ext: '<path d="M14 5h5v5M19 5l-8 8M17 13.5V18a1 1 0 01-1 1H6a1 1 0 01-1-1V8a1 1 0 011-1h4.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    down: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
    share: '<path d="M12 15V4M8 7.5L12 3.5l4 4M6 11v7.5a1.5 1.5 0 001.5 1.5h9a1.5 1.5 0 001.5-1.5V11"/>',
    map: '<circle cx="6" cy="7" r="2.2"/><circle cx="18" cy="6" r="2.2"/><circle cx="12" cy="17" r="2.2"/><path d="M8 8.3l3 6.6M16.3 7.9L13.2 15"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    play: '<path d="M8 5.8v12.4a.8.8 0 001.2.7l10-6.2a.8.8 0 000-1.4l-10-6.2a.8.8 0 00-1.2.7z" fill="currentColor"/>',
  };
  const ic = (n, c) => '<svg class="ic' + (c ? " " + c : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + "</svg>";
  function btn(a, label, cls, id, extra) {
    return '<button type="button" class="btn' + (cls ? " " + cls : "") + '" data-a="' + a + '"' + (id ? ' data-id="' + id + '"' : "") + (extra || "") + ">" + label + "</button>";
  }

  /* ---------- Poster art ---------- */
  const artOf = (o) => ART[o.id] || ["#2a2a2e", "#f2f2f2", "#8a8a96", "dot"];
  const artStyle = (o) => { const a = artOf(o); return "--b:" + a[0] + ";--f:" + a[1] + ";--a:" + a[2]; };
  /* Real posters and backdrops come from TMDB's image CDN. The typographic poster sits underneath as the
     placeholder while an image loads, and stays when it can't (offline, blocked, or "Designed" posters). */
  const BAD = {}, LOADED = {};
  const realArt = () => (prefs.art ? prefs.art === "real" : !SAVE_DATA);
  const fileOf = (src) => String(src || "").replace(/^.*\/t\/p\/[^/]+/, "");
  function media(o, key) { const m = MEDIA[o.id]; return realArt() && m && m[key] && !BAD[m[key]] ? m[key] : null; }
  /* Images fade in the first time they load; after that, re-renders show them at once instead of flashing. */
  const imgCls = (f, cls) => (cls || LOADED[f] ? ' class="' + [cls, LOADED[f] ? "in" : ""].filter(Boolean).join(" ") + '"' : "");
  const POSTER_W = [92, 154, 185, 342, 500, 780];
  function posterImg(o, sizes, eager) {
    const f = media(o, "poster");
    if (!f) return "";
    return "<img" + imgCls(f) + ' src="' + IMG + "w342" + f + '" srcset="' + POSTER_W.map((w) => IMG + "w" + w + f + " " + w + "w").join(", ") + '" sizes="' + sizes + '" alt="" crossorigin="anonymous" decoding="async"' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ">";
  }
  function backdropImg(o, sizes) {
    const f = media(o, "backdrop");
    if (!f) return "";
    return "<img" + imgCls(f, "bdi") + ' src="' + IMG + "w1280" + f + '" srcset="' + IMG + "w780" + f + " 780w, " + IMG + "w1280" + f + ' 1280w" sizes="' + sizes + '" alt="" crossorigin="anonymous" decoding="async" aria-hidden="true">';
  }
  /* Over a backdrop photo the banner switches to light text on a darkened version of the title's palette. */
  function mixHex(a, b, t) {
    const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    return "#" + [16, 8, 0].map((s) => pad2(Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t).toString(16))).join("");
  }
  const pad2 = (s) => (s.length < 2 ? "0" + s : s);
  const photoStyle = (o) => { const a = artOf(o); return "--b:" + mixHex(a[0], "#0b0a09", 0.66) + ";--f:#f6f3ee;--a:" + a[2]; };
  const trailerOf = (o) => (MEDIA[o.id] && MEDIA[o.id].trailer) || null;
  const tmdbImg = (t) => !!(t && t.tagName === "IMG" && t.src.indexOf(IMG) === 0);
  document.addEventListener("load", (e) => { if (tmdbImg(e.target)) { LOADED[fileOf(e.target.src)] = 1; e.target.classList.add("in"); } }, true);
  document.addEventListener("error", (e) => { if (tmdbImg(e.target)) { BAD[fileOf(e.target.src)] = 1; e.target.remove(); } }, true);
  addEventListener("online", () => { if (Object.keys(BAD).length) { Object.keys(BAD).forEach((k) => delete BAD[k]); render(); } });
  const KC = {};
  /* Largest title size (in % of the poster width) that fits the type block without breaking a word. */
  function posterK(title) {
    if (KC[title]) return KC[title];
    const words = title.toUpperCase().split(/\s+/), CW = 0.47;
    for (let k = 24; k > 6; k -= 0.5) {
      const maxC = 85 / (k * CW);
      let lines = 1, cur = 0, ok = true;
      for (const w of words) {
        if (w.length > maxC) { ok = false; break; }
        if (!cur) cur = w.length;
        else if (cur + 1 + w.length <= maxC) cur += 1 + w.length;
        else { lines++; cur = w.length; }
      }
      if (ok && lines * k * 0.94 <= 50) return (KC[title] = k);
    }
    return (KC[title] = 6);
  }
  /* sizes: the poster's rendered width, so the browser fetches the smallest image that stays sharp. */
  function poster(o, cls, big, sizes, eager) {
    let h = '<span class="pst m-' + artOf(o)[3] + (cls ? " " + cls : "") + '" style="' + artStyle(o) + (big ? ";--k:" + posterK(o.title) : "") + '" aria-hidden="true">';
    if (big) h += '<span class="py">' + esc(phaseShort(o.pi) + " · " + o.year) + '</span><span class="pt">' + esc(o.title) + "</span>";
    return h + posterImg(o, sizes || "48px", eager) + "</span>";
  }
  const backdrop = (o) => '<span class="bd m-' + artOf(o)[3] + '" aria-hidden="true"></span>';

  /* ---------- View state ---------- */
  let filter = "all", sort = "order", q = "", view = "list", msel = null, NX = null, POP = null, SHEET = null, lastSheet = null, lastHero = null;
  let mapDir = mq("(max-width: 759px)") ? "v" : "h";
  const R = {};
  let prevDone = null, prevAll = false, AUTO = {};
  const CAN_SHARE = (() => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] })); } catch (e) { return false; } })();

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
  const statusWord = (o) => (S[o.id] === "w" ? "watched" : S[o.id] === "s" ? "skipped" : isSoon(o) ? "out " + fmtDate(o.released, true) : locked(o.id) ? "locked" : "not watched yet");
  const stateCls = (o) => (S[o.id] === "w" ? "w" : S[o.id] === "s" ? "s" : isSoon(o) ? "u" : "");
  function metaBits(o) {
    const m = [String(o.year)];
    if (o.runtime) m.push((o.kind === "series" ? "≈ " : "") + fmt(o.runtime));
    if (o.rating) m.push("★ " + o.rating.toFixed(1));
    return m;
  }

  /* ---------- Rendering: catalogue ---------- */
  /* State shared by list rows and poster-wall cards, including the round status button. */
  function itemState(o) {
    const id = o.id, st = S[id], lk = locked(id), soon = isSoon(o), part = inProgress(o);
    const lbl = st ? "Unmark " + o.title : soon ? o.title + " comes out " + fmtDate(o.released, true) : lk ? o.title + " is locked" : part ? "Watch the next episode of " + o.title : "Mark " + o.title + " watched";
    const inner = st === "w" ? ic("check") : st === "s" ? ic("skip") : soon ? fmtDate(o.released) : lk ? ic("lock") : part ? epCount(id) + "/" + nEp(id) : ic("check");
    return {
      st: st, lk: lk, soon: soon, part: part,
      cls: st === "w" ? "w" : st === "s" ? "s" : soon ? "u" : lk ? "l" : part ? "p" : "a",
      btn: '<button type="button" class="st' + (POP === id ? " pop" : "") + '" data-a="' + (part ? "epn" : "q") + '" data-id="' + id + '" aria-label="' + esc(lbl) + '">' + inner + "</button>",
    };
  }
  const WALL_SIZES = "(max-width: 759px) 31vw, 170px";
  function card(o) {
    const id = o.id, r = itemState(o);
    const m = [String(o.year)];
    if (o.rating) m.push("★ " + o.rating.toFixed(1));
    if (o.episodes) m.push(plural(nEp(id), "ep"));
    let tag = "";
    if (NX && NX.id === id) tag = "Up next";
    else if (prefs.goal === id) tag = "Your goal";
    else if (r.soon) tag = whenText(o.released).replace(/^./, (c) => c.toUpperCase());
    return '<article class="card ' + r.cls + '" id="c-' + id + '"><button type="button" class="open" data-a="t" data-id="' + id + '" aria-haspopup="dialog"><span class="cp">' + poster(o, "big", true, WALL_SIZES) +
      (tag ? '<span class="tag">' + tag + "</span>" : "") +
      (r.part ? '<span class="cb"><i style="width:' + Math.round(epCount(id) / nEp(id) * 100) + '%"></i></span>' : "") +
      '</span><span class="rt"><span class="rn">' + esc(o.title) + '</span><span class="rm">' + m.join(" · ") + "</span></span></button>" + r.btn + "</article>";
  }
  const itemsHTML = (items) => (prefs.lay === "grid" ? '<div class="wall">' + items.map(card).join("") + "</div>" : '<div class="rows">' + items.map(row).join("") + "</div>");
  function row(o) {
    const id = o.id, r = itemState(o), st = r.st, lk = r.lk, soon = r.soon, part = r.part;
    const m = metaBits(o);
    if (o.tier === "essential") m.push('<span class="es">Essential</span>');
    else if (o.kind === "special") m.push("Special");
    else if (o.tier === "optional") m.push("Optional");
    if (o.episodes && !part && !st) m.push(plural(nEp(id), "episode"));
    const notes = [];
    if (NX && NX.id === id) notes.push('<span class="hot">Up next</span>');
    if (prefs.goal === id) notes.push('<span class="hot">Your goal</span>');
    if (soon) notes.push('<span class="hot">Out ' + fmtDate(o.released, true) + ", " + whenText(o.released) + "</span>");
    else if (lk) notes.push("<span>" + ic("lock") + "Needs " + esc(titleNames(unres(id), 2)) + "</span>");
    else if (st === "s") notes.push("<span>Skipped</span>");
    if (part) notes.push('<span class="eb"><i style="width:' + Math.round(epCount(id) / nEp(id) * 100) + '%"></i></span><span>' + epCount(id) + " of " + nEp(id) + " episodes</span>");
    return '<article class="row ' + r.cls + '" id="c-' + id + '">' +
      '<button type="button" class="open" data-a="t" data-id="' + id + '" aria-haspopup="dialog">' + poster(o) +
      '<span class="rt"><span class="rn">' + esc(o.title) + '</span><span class="rm">' + m.join(" · ") + "</span>" + (notes.length ? '<span class="rx">' + notes.join("") + "</span>" : "") + "</span></button>" + r.btn + "</article>";
  }
  function phaseSection(i, items) {
    const ph = PH[i], counted = phaseItems(i).filter((o) => !isSoon(o));
    const dn = counted.filter((o) => S[o.id]).length, col = phaseCollapsed(i), pct = counted.length ? Math.round(dn / counted.length * 100) : 0;
    return '<section class="phase" id="ph-' + i + '"><h2 class="ph"><button type="button" data-a="ph" data-p="' + i + '" aria-expanded="' + !col + '" style="--pc:' + (ph.optional ? 0 : pct) + '%">' +
      '<span class="pn">' + esc(phaseLong(i)) + '</span><span class="ps">' + esc(ph.title) + '</span><span class="pc">' + (ph.optional ? "Optional background" : dn + " of " + counted.length + " done") + "</span>" + ic("chev") + "</button></h2>" +
      (col ? "" : itemsHTML(items)) + "</section>";
  }
  function flatSection(title, sub, items) {
    return '<section class="phase"><h2 class="ph static"><span class="pn">' + title + "</span>" + (sub ? '<span class="ps">' + sub + "</span>" : "") + "</h2>" + itemsHTML(items) + "</section>";
  }
  function renderList() {
    let h = "", any = false;
    if (sort === "order" && prefs.ord === "release") {
      PH.forEach((ph, i) => {
        const items = phaseItems(i).filter(vis);
        if (!items.length) return;
        any = true; h += phaseSection(i, items);
      });
    } else if (sort === "order") {
      const items = TL.filter(vis);
      if (items.length) { any = true; h += flatSection("In-universe timeline", "Marvel’s official order where one exists; the newest placements are approximate", items); }
      PH.forEach((ph, i) => {
        if (!ph.optional) return;
        const extra = phaseItems(i).filter(vis);
        if (extra.length) { any = true; h += phaseSection(i, extra); }
      });
    } else {
      const arr = O.filter(vis);
      any = arr.length > 0;
      arr.sort((a, b) => (sort === "rating" ? (b.rating || 0) - (a.rating || 0) : (a.runtime || 9999) - (b.runtime || 9999)) || a.ix - b.ix);
      if (any) h += flatSection(sort === "rating" ? "Highest rated" : "Shortest first", sort === "rating" ? "By IMDb user rating" : "By runtime", arr);
    }
    if (!any) h += '<div class="empty"><p>No titles match ' + (q ? "“" + esc($("q").value.trim()) + "”" : "this filter") + '.</p><button type="button" class="btn" data-a="cf">Show everything</button></div>';
    $("list").innerHTML = h;
  }
  function renderNav(st) {
    const FL = [["all", "All"], ["avail", "Available"], ["prog", "In progress"]];
    if (!prefs.relax) FL.push(["lock", "Locked"]);
    FL.push(["ess", "Essentials"]);
    if (prefs.goal) FL.push(["path", "My path"]);
    $("flt").innerHTML = FL.map((f) => '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + '<span class="n">' + st.cnt[f[0]] + "</span></button>").join("");
    document.querySelectorAll("[data-l]").forEach((b) => b.setAttribute("aria-pressed", String(b.getAttribute("data-l") === prefs.lay)));
  }
  function setLayout(l) {
    if (l === prefs.lay) return;
    prefs.lay = l; saveUI(); render();
  }

  /* ---------- Rendering: hero, film strip and tickets ---------- */
  const trBtn = (o, cls) => (trailerOf(o) ? btn("tr", ic("play") + "Trailer", cls || "", o.id, ' aria-label="Watch the ' + esc(o.title) + ' trailer"') : "");
  function heroState(st) {
    const nx = st.next;
    if (!WD && !Object.keys(S).length) {
      const o = seq()[0];
      return { o: o, kicker: "Start here", sub: "Where are you in the saga? Mark what you’ve already seen, or start from the very first story.", btns: btn("wu", "I’ve watched some", "pri") + btn("wd", "Start with " + esc(o.title)) + trBtn(o, "ghost") + btn("t", "Details", "ghost", o.id), mark: true };
    }
    if (nx) {
      const part = inProgress(nx);
      const kicker = (part ? "Continue watching" : prefs.goal ? "Up next on your path to " + esc(T[prefs.goal].title) : "Up next") + " · " + phaseShort(nx.pi);
      const m = metaBits(nx);
      if (nx.tier === "essential") m.push("Essential");
      if (nx.episodes) m.push(plural(nEp(nx.id), "episode"));
      let sub = m.join(" · ");
      if (part) { const ne = nextEp(nx); sub = "Episode " + (ne + 1) + " of " + nEp(nx.id) + ": " + esc(nx.episodes[ne]); }
      const d = deps[nx.id] || [];
      let links = "";
      if (nx.buildsOn.length) links += "Builds on " + esc(titleNames(nx.buildsOn, 3));
      if (d.length) links += (links ? " · " : "") + "Leads to " + esc(titleNames(d, 2));
      const btns = nx.episodes
        ? btn("epn", "Mark episode " + (nextEp(nx) + 1) + " watched", "pri", nx.id) + trBtn(nx) + btn("t", "All episodes", "", nx.id) + btn("s", "Skip", "ghost", nx.id)
        : btn("w", "Mark as watched", "pri", nx.id) + trBtn(nx) + btn("t", "Details", "", nx.id) + btn("s", "Skip", "ghost", nx.id);
      return { o: nx, kicker: kicker, sub: sub, links: links, btns: btns, mark: true };
    }
    if (prefs.goal && !S[prefs.goal] && isSoon(T[prefs.goal])) {
      const g = T[prefs.goal];
      return { o: g, kicker: "You’re ready", sub: "Everything leading up to it is done. Out " + fmtDate(g.released, true) + " (" + whenText(g.released) + ").", btns: btn("t", "What we know", "pri", g.id) + trBtn(g) + btn("px", "Stop planning", "ghost") };
    }
    if (st.all) {
      const s0 = st.soon[0];
      if (s0) return { o: s0, kicker: "All caught up", sub: "You’ve finished every released story. This one is out " + fmtDate(s0.released, true) + " (" + whenText(s0.released) + ").", btns: btn("t", "What we know", "pri", s0.id) + trBtn(s0) + '<button type="button" class="btn" data-v="stats">See your stats</button>' };
      return { o: MAIN[MAIN.length - 1], kicker: "All caught up", sub: "You’ve finished every story on the main list.", btns: '<button type="button" class="btn pri" data-v="stats">See your stats</button>' };
    }
    const lk = seq().find((o) => !S[o.id] && locked(o.id)) || MAIN[0];
    return { o: lk, kicker: "Everything left is locked", sub: "Watch or skip the stories they build on, or turn story locks off.", btns: '<button type="button" class="btn pri" data-m="lk">Turn story locks off</button>' + btn("t", "Details", "", lk.id) };
  }
  function reel(st, markId) {
    const list = seq(), grouped = prefs.ord === "release";
    /* Watched and skipped frames show the title's poster (skipped ones faded), and so does the next one up. */
    const frame = (o) => {
      const c = stateCls(o), nx = o.id === markId, f = c === "w" || c === "s" || nx ? media(o, "poster") : null;
      return '<i class="fr ' + c + (nx ? " nx" : "") + '" style="' + artStyle(o) + '" data-a="t" data-id="' + o.id + '" title="' + esc(o.title + ": " + statusWord(o)) + '">' +
        (f ? "<img" + imgCls(f) + ' src="' + IMG + "w92" + f + '" alt="" crossorigin="anonymous" decoding="async">' : "") + "</i>";
    };
    let frames = "", labels = "";
    if (grouped) {
      PH.forEach((ph, i) => {
        if (ph.optional) return;
        const items = list.filter((o) => o.pi === i);
        if (!items.length) return;
        const counted = items.filter((o) => !isSoon(o)), dn = counted.filter((o) => S[o.id]).length;
        frames += '<span class="fg" style="--n:' + items.length + '">' + items.map(frame).join("") + "</span>";
        labels += '<button type="button" data-a="pj" data-p="' + i + '" style="--n:' + items.length + '"' + (dn === counted.length ? ' class="done"' : "") + ' aria-label="Go to ' + esc(phaseLong(i)) + ", " + dn + " of " + counted.length + ' done"><span class="lg">Phase ' + (i + 1) + ' </span><span class="sh">' + (i + 1) + '</span><span class="c">' + dn + "/" + counted.length + "</span></button>";
      });
    } else frames = '<span class="fg" style="--n:1">' + list.map(frame).join("") + "</span>";
    const done = st.w + st.s;
    let sub = st.rem > 0 ? timeLeft(st.rem, st.unknown) + " left · " + finishText(st.rem) : "Nothing left on the main list";
    if (st.eT) sub += " · " + st.eW + " of " + st.eT + " episodes";
    return '<div class="reel"><div class="reel-top"><p class="reel-big"><b>' + done + "</b>of " + st.tot + ' stories done</p><p class="reel-sub">' + sub + '</p></div><div class="film" aria-hidden="true">' + frames + "</div>" + (labels ? '<div class="fph">' + labels + "</div>" : "") + "</div>";
  }
  function renderHero(st) {
    const hd = heroState(st), o = hd.o, hero = $("hero");
    const enter = lastHero !== null && lastHero !== o.id && !reduceMotion;
    lastHero = o.id;
    const bdi = backdropImg(o, "100vw");
    hero.setAttribute("style", bdi ? photoStyle(o) : artStyle(o));
    hero.classList.toggle("photo", !!bdi);
    hero.innerHTML = (bdi || backdrop(o)) + '<div class="hero-in' + (enter ? " enter" : "") + '"><div class="hp">' + poster(o, "big", true, "(max-width: 759px) 104px, (max-width: 1286px) 21vw, 270px", true) + '</div><div class="ht"><p class="hk">' + hd.kicker + "</p><h2>" + esc(o.title) + "</h2>" +
      (hd.sub ? '<p class="hm">' + hd.sub + "</p>" : "") + (hd.links ? '<p class="hl">' + hd.links + "</p>" : "") + '</div><div class="hb">' + hd.btns + "</div>" + reel(st, hd.mark ? o.id : null) + "</div>";
    return o.id;
  }
  function ticket(stub, label, title, body, btns, cls) {
    return '<div class="tk' + (cls ? " " + cls : "") + '"><div class="tk-s">' + stub + '</div><div class="tk-b"><p class="tk-l">' + label + '</p><p class="tk-t">' + title + "</p>" + (body || "") + (btns ? '<div class="tk-a">' + btns + "</div>" : "") + "</div></div>";
  }
  function tonightTicket() {
    const plan = tonightPlan(prefs.tn);
    let body = '<label class="tn">If you have ' + selWrap('<select id="tn" aria-label="Time you have">' + TONIGHT.map((m) => '<option value="' + m + '"' + (m === prefs.tn ? " selected" : "") + ">" + fmt(m) + "</option>").join("") + "</select>") + "</label>";
    if (!plan.length) body += '<p class="tk-m">Nothing left to watch.</p>';
    else if (plan[0].over) body += '<p class="tk-m">' + esc(plan[0].o.title) + (plan[0].o.episodes ? ", episode " + (plan[0].from + 1) + "," : "") + " runs " + fmt(plan[0].mins) + ". Pick a little more time.</p>";
    else body += '<ul class="lineup">' + plan.map((p) => "<li><span>" + esc(p.o.title) + (p.o.episodes ? (p.from === p.to ? ", ep " + (p.from + 1) : ", eps " + (p.from + 1) + "–" + (p.to + 1)) : "") + "</span><span>" + (p.o.episodes ? "≈ " : "") + fmt(p.mins) + "</span></li>").join("") + "</ul>";
    return ticket(ic("clock"), "Free tonight?", "Tonight’s lineup", body, "", "tonight");
  }
  function renderTickets(st, heroId) {
    let h = "";
    if (WD || Object.keys(S).length) {
      let pt = null;
      seq().forEach((o) => { if (!pt && inProgress(o) && !locked(o.id)) pt = o; });
      if (pt && pt.id !== heroId) {
        const ne = nextEp(pt);
        h += ticket(poster(pt, "", false, "56px"), "Continue watching", esc(pt.title), '<p class="tk-m">Episode ' + (ne + 1) + ": " + esc(pt.episodes[ne]) + "</p>", btn("epn", "Mark episode watched", "sm pri", pt.id) + btn("t", "Episodes", "sm", pt.id));
      }
      if (prefs.goal) {
        const g = T[prefs.goal], ps = st.path;
        if (S[g.id]) h += ticket(poster(g, "", false, "56px"), "Path complete", esc(g.title), '<p class="tk-m">You’ve finished everything on this path.</p>', btn("px", "Stop planning", "sm"));
        else {
          let m = ps.done + " of " + ps.tot + " done";
          if (ps.rem > 0) m += " · " + timeLeft(ps.rem, ps.unknown) + " left · " + finishText(ps.rem);
          if (isSoon(g)) m += " · out " + fmtDate(g.released, true);
          h += ticket(poster(g, "", false, "56px"), "Your path to", esc(g.title), '<p class="tk-m">' + m + '</p><span class="bar"><i style="width:' + Math.round(ps.done / ps.tot * 100) + '%"></i></span>',
            btn("pf", filter === "path" ? "Show everything" : "Show only this path", "sm") + btn("pp", "Change", "sm ghost") + btn("px", "Stop", "sm ghost"));
        }
      } else {
        const sg = suggestTarget();
        if (sg) {
          const ps = pathStats(sg.id), d = daysUntil(sg.released);
          const when = d > 0 ? "Out " + fmtDate(sg.released, true) + " (" + whenText(sg.released) + ")" : d === 0 ? "Out today" : "Out since " + fmtDate(sg.released, true);
          h += ticket(poster(sg, "", false, "56px"), "Get ready for", esc(sg.title), '<p class="tk-m">' + when + " · " + plural(ps.tot - 1, "story", "stories") + " lead up to it" + (ps.rem > 0 ? ", " + timeLeft(ps.rem, ps.unknown) + " left" : "") + "</p>",
            btn("pp", "Plan my path", "sm pri", sg.id) + trBtn(sg, "sm") + (d > 0 ? btn("cal", ic("cal") + "Remind me", "sm", sg.id, ' aria-label="Add ' + esc(sg.title) + ' to your calendar"') : "") + btn("sg", "Not now", "sm ghost", sg.id));
        }
      }
      if (st.next) h += tonightTicket();
    }
    $("tickets").innerHTML = h;
    return h;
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
    const avail = Math.max(260, ($("mapv").clientWidth || window.innerWidth - 36) - 2 * 16 - 22);
    const STEP = vert ? 80 : 96, LANE = vert ? Math.max(22, Math.min(34, Math.floor((avail - 20) / mx))) : 36, NR = LANE < 26 ? 9 : 11;
    const across = cols.length * STEP + (vert ? 10 : 220), side = mx * LANE + (vert ? 20 : 30);
    const W = vert ? side : across, H = vert ? across : side;
    const pos = {};
    cols.forEach((c, i) => c.forEach((id, j) => {
      const a = 28 + i * STEP, b = (side - c.length * LANE) / 2 + j * LANE + LANE / 2;
      pos[id] = vert ? [b, a] : [a, b];
    }));
    const up = msel ? ups(msel) : {}, dn = msel ? allDeps(msel) : {}, hi = (id) => !msel || id === msel || up[id] || dn[id];
    let s = '<header class="sv-h"><p class="hk">Story map</p><h2>How the stories connect</h2><p class="lede">Each dot is a title on the main list, numbered by phase. Lines run from a story to the ones that build on it. Pick a dot to trace everything it leads to.</p></header>';
    s += '<div class="mapbar"><span>' + (vert ? "Top to bottom" : "Left to right") + ": earlier stories lead to later ones.</span>" + btn("md", vert ? "Show left to right" : "Show top to bottom", "sm ghost") + "</div>";
    s += '<div class="mapwrap"><svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="group" aria-label="Story connection map">';
    M.forEach((o) => o.buildsOn.forEach((p) => {
      if (!pos[p]) return;
      const a = pos[p], b = pos[o.id], on = msel && hi(p) && hi(o.id);
      const d = vert
        ? "M" + a[0] + " " + a[1] + " C" + a[0] + " " + (a[1] + 36) + "," + b[0] + " " + (b[1] - 36) + "," + b[0] + " " + b[1]
        : "M" + a[0] + " " + a[1] + " C" + (a[0] + 40) + " " + a[1] + "," + (b[0] - 40) + " " + b[1] + "," + b[0] + " " + b[1];
      s += '<path class="edge' + (on ? " hi" : msel ? " dim" : "") + '" d="' + d + '"/>';
    }));
    M.forEach((o) => {
      const st = S[o.id], k = st === "w" ? "nw" : st === "s" ? "ns" : isSoon(o) ? "nu" : locked(o.id) ? "nl" : "na", p = pos[o.id], a = artOf(o);
      const lit = msel && !vert && (o.id === msel || T[msel].buildsOn.indexOf(o.id) >= 0 || (deps[msel] || []).indexOf(o.id) >= 0);
      s += '<g class="nd ' + k + (msel === o.id ? " cur" : "") + (msel && !hi(o.id) ? " dim" : "") + (lit ? " lit" : "") + '" style="--nb:' + a[0] + ";--nf:" + a[1] + '" data-a="mn" data-id="' + o.id + '" tabindex="0" role="button" aria-pressed="' + (msel === o.id) + '" aria-label="' + esc(o.title + ", phase " + (o.pi + 1) + ", " + statusWord(o)) + '"><title>' + esc(o.title) + "</title>" +
        '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (NR + 5) + '" fill="transparent" stroke="none"/><circle class="d" cx="' + p[0] + '" cy="' + p[1] + '" r="' + NR + '"/>' +
        '<text class="pn" x="' + p[0] + '" y="' + (p[1] + 0.5) + '">' + (o.pi + 1) + "</text>" +
        (!vert ? '<text class="lb" x="' + (p[0] + NR + 6) + '" y="' + (p[1] + 4) + '">' + esc(o.title) + "</text>" : "") + "</g>";
    });
    const dot = (cls) => '<svg viewBox="0 0 24 24" aria-hidden="true"><g class="nd ' + cls + '"><circle class="d" cx="12" cy="12" r="8"/></g></svg>';
    s += '</svg></div><div class="leg"><span>' + dot("nw") + "Watched (in its poster colour)</span><span>" + dot("ns") + "Skipped</span><span>" + dot("na") + "Ready to watch</span><span>" + dot("nl") + "Locked</span><span>" + dot("nu") + "Coming soon</span></div>";
    if (msel) {
      const o = T[msel], upl = o.buildsOn, dnl = deps[msel] || [];
      const links = (ids) => '<div class="cx">' + ids.map((x) => '<button type="button" data-a="mn" data-id="' + x + '">' + poster(T[x], "", false, "24px") + "<span>" + esc(T[x].title) + "</span></button>").join("") + "</div>";
      s += '<div class="cap">' + poster(o, "", false, "64px") + '<div><h3>' + esc(o.title) + '</h3><span class="rm">' + metaBits(o).join(" · ") + " · " + statusWord(o) + "</span>" +
        (upl.length ? '<p class="cl">Builds on</p>' + links(upl) : "") + (dnl.length ? '<p class="cl">Leads to</p>' + links(dnl) : "") +
        '<div class="acts">' + btn("t", "Open details", "pri", msel) + btn("mcl", "Clear", "ghost") + "</div></div></div>";
    } else s += '<p class="cap none">Pick a dot to see what it builds on and what builds on it.</p>';
    $("mapv").innerHTML = s;
  }

  /* ---------- Rendering: stats and the share card ---------- */
  function watchedMinutes() {
    let m = 0;
    O.forEach((o) => {
      if (S[o.id] === "w") m += o.runtime || 0;
      else if (inProgress(o) && o.runtime) m += o.runtime * epCount(o.id) / nEp(o.id);
    });
    return m;
  }
  const kpi = (big, label) => '<div class="kpi"><b>' + big + "</b><span>" + label + "</span></div>";
  function plistItem(o, right) {
    return '<li><button type="button" data-a="t" data-id="' + o.id + '">' + poster(o, "", false, "32px") + '<span class="rt"><span class="rn">' + esc(o.title) + '</span><span class="rm">' + metaBits(o).join(" · ") + "</span></span>" + (right ? '<span class="r">' + right + "</span>" : "") + "</button></li>";
  }
  function renderStats(st) {
    const done = st.w + st.s, pct = st.tot ? Math.round(done / st.tot * 100) : 0, wm = watchedMinutes();
    const head = !done ? "Your saga starts here" : st.all ? "Every story, done" : "You’re " + pct + "% through the saga";
    let lede = done ? plural(st.w, "story", "stories") + " watched" + (st.s ? ", " + st.s + " skipped" : "") + ". " : "Nothing marked yet. ";
    if (st.rem > 0) lede += "About " + fmt(st.rem) + " to go, " + finishText(st.rem) + ".";
    let h = '<header class="sv-h"><p class="hk">Your stats</p><h2>' + head + '</h2><p class="lede">' + lede + "</p></header>";
    h += '<div class="kpis">' + kpi(Math.round(wm / 60) + "<small>h</small>", "watched so far") + kpi(done + "<small>/ " + st.tot + "</small>", "stories done") + kpi(st.eW + "<small>/ " + st.eT + "</small>", "series episodes") + kpi(st.esD + "<small>/ " + st.esT + "</small>", "essential stories") + "</div>";
    let pbs = "";
    PH.forEach((ph, i) => {
      const items = phaseItems(i), counted = items.filter((o) => !isSoon(o)), dn = counted.filter((o) => S[o.id]).length;
      pbs += '<div class="pb"><span class="pbn"><b>' + esc(phaseLong(i)) + "</b><small>" + esc(ph.title) + '</small></span><span class="segs">' + items.map((o) => '<i class="' + stateCls(o) + '" style="' + artStyle(o) + '" title="' + esc(o.title + ": " + statusWord(o)) + '" data-a="t" data-id="' + o.id + '"></i>').join("") + '</span><span class="pbc">' + dn + "/" + counted.length + "</span></div>";
    });
    let side = '<div class="sblock"><h3>Finish line</h3>';
    if (st.rem > 0) side += '<p class="finish">' + fmtDate(finishDate(st.rem), true) + '</p><p class="mu" style="margin:0">' + timeLeft(st.rem, st.unknown) + " of watching left on the main list.</p>";
    else side += '<p class="finish">Done</p>';
    side += '<label class="pace">At ' + selWrap('<select id="pace" aria-label="Viewing pace">' + PACES.map((p) => '<option value="' + p + '"' + (p === prefs.pace ? " selected" : "") + ">" + paceText(p) + "</option>").join("") + "</select>") + "</label></div>";
    const KINDS = [["movie", "Movies"], ["series", "Series"], ["special", "Specials"]];
    side += '<div class="sblock"><h3>By format</h3>' + KINDS.map((k) => {
      const items = MAIN.filter((o) => o.kind === k[0] && !isSoon(o)), dn = items.filter((o) => S[o.id]).length;
      return '<div class="kv"><span>' + k[1] + '</span><span class="eb"><i style="width:' + (items.length ? Math.round(dn / items.length * 100) : 0) + '%"></i></span><b>' + dn + "/" + items.length + "</b></div>";
    }).join("") + "</div>";
    h += '<div class="sgrid"><div><h3>Phase by phase</h3><div class="pbs">' + pbs + "</div></div><div>" + side + "</div></div>";
    const rated = Object.keys(RT).map((k) => T[k]).sort((a, b) => RT[b.id] - RT[a.id] || (b.rating || 0) - (a.rating || 0)).slice(0, 5);
    const recent = Object.keys(LG).map((k) => T[k]).sort((a, b) => (LG[a.id] < LG[b.id] ? 1 : LG[a.id] > LG[b.id] ? -1 : b.ix - a.ix)).slice(0, 5);
    if (rated.length || recent.length) {
      h += '<div class="tl2">';
      if (recent.length) h += '<div><h3 class="sblock-h">Recently watched</h3><ul class="plist">' + recent.map((o) => plistItem(o, fmtDate(LG[o.id]))).join("") + "</ul></div>";
      if (rated.length) h += '<div><h3 class="sblock-h">Your favourites</h3><ul class="plist">' + rated.map((o) => plistItem(o, "★".repeat(RT[o.id]))).join("") + "</ul></div>";
      h += "</div>";
    }
    h += '<section class="share" aria-labelledby="sh-h"><canvas id="card" width="1080" height="1350" role="img" aria-label="Your progress card: ' + done + " of " + st.tot + ' stories done"></canvas><div><h3 id="sh-h">Show off your progress</h3><p>A card with your top-rated or latest posters, your film strip and every phase. Post it, send it to the friend you’re watching with, or keep it as a record of the run.</p><div class="acts">' +
      (CAN_SHARE ? btn("csh", ic("share") + "Share card", "pri") + btn("cdl", ic("down") + "Download") : btn("cdl", ic("down") + "Download card", "pri")) + "</div></div></section>";
    $("statv").innerHTML = h;
    drawCard($("card"), st);
  }
  let LOGO = null;
  function logoImg() {
    if (!LOGO) LOGO = new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = "assets/img/logo-dark.webp"; });
    return LOGO;
  }
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  /* Posters for the card load with CORS (TMDB allows it), so the canvas can still be exported. */
  const CARD_IMG = {};
  function cardImg(f, w) {
    const u = IMG + "w" + w + f;
    if (!CARD_IMG[u]) CARD_IMG[u] = new Promise((res) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = () => res(null); i.src = u; });
    return CARD_IMG[u];
  }
  /* The card's poster fan: your top-rated titles once you've rated three, else your latest watched, else what's next. */
  function cardPicks() {
    const rated = Object.keys(RT).filter((k) => T[k]).map((k) => T[k]).sort((a, b) => RT[b.id] - RT[a.id] || b.ix - a.ix);
    if (rated.length >= 3) return { label: "MY TOP RATED", list: rated.slice(0, 3) };
    const seen = seq().filter((o) => S[o.id] === "w").sort((a, b) => (LG[a.id] || "") < (LG[b.id] || "") ? 1 : (LG[a.id] || "") > (LG[b.id] || "") ? -1 : b.ix - a.ix);
    if (seen.length) return { label: "LATEST WATCHED", list: seen.slice(0, 3) };
    return { label: "UP NEXT", list: seq().filter((o) => !S[o.id] && !isSoon(o)).slice(0, 3) };
  }
  function drawPoster(c, img, o, cx, top, w, deg) {
    const h = w * 1.5;
    c.save(); c.translate(cx, top + h / 2); c.rotate(deg * Math.PI / 180);
    c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = 36; c.shadowOffsetY = 16;
    rr(c, -w / 2, -h / 2, w, h, 12); c.fillStyle = "#1b1a18"; c.fill();
    c.shadowColor = "transparent"; c.clip();
    if (img) c.drawImage(img, -w / 2, -h / 2, w, h);
    else {
      const a = artOf(o), g = c.createLinearGradient(0, -h / 2, 0, h / 2);
      g.addColorStop(0, a[2]); g.addColorStop(1, a[0]); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
      c.fillStyle = a[1]; c.font = "400 " + Math.round(w / 6.5) + "px Anton, Impact, sans-serif"; c.textAlign = "center";
      const lines = wrapLines(c, o.title.toUpperCase(), w - 28).slice(0, 4);
      lines.forEach((ln, i) => c.fillText(ln, 0, h / 2 - 30 - (lines.length - 1 - i) * w / 6));
      c.textAlign = "left";
    }
    c.restore();
  }
  function wrapLines(c, text, max) {
    const out = [];
    text.split(" ").forEach((wd) => { const last = out.length ? out[out.length - 1] + " " + wd : wd; if (out.length && c.measureText(last).width <= max) out[out.length - 1] = last; else out.push(wd); });
    return out;
  }
  async function drawCard(cv, st, plain) {
    if (!cv || !cv.getContext) return;
    try { await Promise.all([document.fonts.load("120px Anton"), document.fonts.load("600 32px 'Instrument Sans'"), document.fonts.load("500 32px 'Instrument Sans'")]); } catch (e) { /* fallback fonts */ }
    const logo = await logoImg();
    const photos = !plain && realArt(), picks = cardPicks(), file = (o) => (photos && MEDIA[o.id] && MEDIA[o.id].poster) || null;
    const big = await Promise.all(picks.list.map((o) => (file(o) ? cardImg(file(o), 342) : null)));
    const thumbs = {};
    if (photos) await Promise.all(seq().filter((o) => S[o.id] && file(o)).map((o) => cardImg(file(o), 92).then((i) => { thumbs[o.id] = i; })));
    if (!cv.isConnected) return;
    const c = cv.getContext("2d"), W = cv.width, H = cv.height, P = 84;
    const D = "Anton, Impact, sans-serif", TX = "'Instrument Sans', system-ui, sans-serif";
    const done = st.w + st.s, pct = st.tot ? Math.round(done / st.tot * 100) : 0, lead = artOf(st.next || st.soon[0] || MAIN[0]);
    c.fillStyle = "#0f0e0d"; c.fillRect(0, 0, W, H);
    let g = c.createRadialGradient(W * 0.9, 80, 0, W * 0.9, 80, W);
    g.addColorStop(0, hexA(lead[2], 0.42)); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (logo) c.drawImage(logo, P, P - 8, 74, 75);
    c.fillStyle = "#f2efe9"; c.textBaseline = "middle"; c.font = "400 44px " + D;
    c.fillText("MCU TRACKER", P + 94, P + 30);
    c.textBaseline = "alphabetic";
    c.font = "400 66px " + D; c.fillStyle = "#a19d94"; c.fillText("MY MCU SAGA", P, 300);
    c.font = "400 290px " + D; c.fillStyle = "#ff5263"; c.fillText(String(done), P - 6, 580);
    const nw = c.measureText(String(done)).width;
    c.font = "400 96px " + D; c.fillStyle = "#f2efe9"; c.fillText("/ " + st.tot, P + nw + 18, 580);
    c.font = "500 34px " + TX; c.fillStyle = "#d3cec5"; c.fillText("stories watched or skipped · " + pct + "% of the saga", P, 640);
    const FAN = [[[780, 190, 230, 0]], [[722, 200, 212, -5], [852, 200, 212, 5]], [[780, 190, 230, 0], [662, 222, 186, -8], [898, 222, 186, 8]]][picks.list.length - 1];
    if (FAN) {
      for (let i = FAN.length - 1; i >= 0; i--) drawPoster(c, big[i], picks.list[i], FAN[i][0], FAN[i][1], FAN[i][2], FAN[i][3]);
      c.font = "600 24px " + TX; c.fillStyle = "#a19d94"; c.textAlign = "center"; c.fillText(picks.label, 780, 584); c.textAlign = "left";
    }
    const y0 = 690, fh = 124, x0 = P, x1 = W - P, list = seq();
    c.fillStyle = "#000"; rr(c, x0, y0, x1 - x0, fh, 10); c.fill();
    c.fillStyle = "rgba(255,255,255,.26)";
    for (let x = x0 + 12; x < x1 - 20; x += 25) { c.fillRect(x, y0 + 8, 13, 9); c.fillRect(x, y0 + fh - 17, 13, 9); }
    const gap = 3, fw = (x1 - x0 - 24 - gap * (list.length - 1)) / list.length;
    list.forEach((o, i) => {
      const x = x0 + 12 + i * (fw + gap), y = y0 + 27, h = fh - 54, s = S[o.id], a = artOf(o);
      if (s === "w") { const lg = c.createLinearGradient(0, y, 0, y + h); lg.addColorStop(0, a[2]); lg.addColorStop(1, a[0]); c.fillStyle = lg; }
      else c.fillStyle = s === "s" ? "rgba(255,255,255,.24)" : "rgba(255,255,255,.08)";
      c.fillRect(x, y, fw, h);
      const im = thumbs[o.id];
      if (im) {
        const sw = Math.min(im.width, im.height * fw / h);
        c.globalAlpha = s === "s" ? 0.35 : 1;
        c.drawImage(im, (im.width - sw) / 2, 0, sw, im.height, x, y, fw, h);
        c.globalAlpha = 1;
      }
    });
    let y = 880;
    PH.forEach((ph, i) => {
      if (ph.optional) return;
      const items = phaseItems(i).filter((o) => !isSoon(o)), dn = items.filter((o) => S[o.id]).length, bx = P + 190, bw = W - P - 120 - bx;
      c.font = "400 36px " + D; c.fillStyle = "#f2efe9"; c.fillText("PHASE " + (i + 1), P, y + 13);
      c.fillStyle = "rgba(255,255,255,.1)"; rr(c, bx, y - 9, bw, 18, 9); c.fill();
      if (dn) { c.fillStyle = dn === items.length ? "#ff5263" : "#f2efe9"; rr(c, bx, y - 9, Math.max(18, bw * dn / items.length), 18, 9); c.fill(); }
      c.font = "600 30px " + TX; c.fillStyle = "#d3cec5"; c.textAlign = "right"; c.fillText(dn + "/" + items.length, W - P, y + 11); c.textAlign = "left";
      y += 54;
    });
    c.fillStyle = "rgba(255,255,255,.14)"; c.fillRect(P, H - 132, W - 2 * P, 2);
    c.font = "500 31px " + TX; c.fillStyle = "#d3cec5";
    c.fillText(Math.round(watchedMinutes() / 60) + " hours watched · " + st.eW + " of " + st.eT + " episodes", P, H - 72);
    c.textAlign = "right"; c.font = "600 31px " + TX; c.fillStyle = "#f2efe9"; c.fillText("mcu.mdrahim.com", W - P, H - 72); c.textAlign = "left";
  }
  async function cardAct(kind) {
    const cv = $("card");
    if (!cv) return;
    const png = () => new Promise((res) => { try { cv.toBlob(res, "image/png"); } catch (e) { res(null); } });
    let blob = await png();
    /* If a poster ever blocks export (a non-CORS copy), redraw without posters rather than failing. */
    if (!blob) { await drawCard(cv, computeStats(), true); blob = await png(); }
    if (!blob) return;
    const name = "my-mcu-saga-" + TODAY + ".png";
    if (kind === "share" && CAN_SHARE) {
      try { await navigator.share({ files: [new File([blob], name, { type: "image/png" })], title: "My MCU saga" }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    downloadBlob(blob, name);
    toast("Card saved");
  }

  /* ---------- Calendar: release dates as .ics files or a Google Calendar link ---------- */
  const SITE = "https://mcu.mdrahim.com/";
  const icsEsc = (t) => String(t).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  /* iCalendar lines stay under 75 bytes: fold long ones (60 characters leaves room for multi-byte ones). */
  const icsFold = (ln) => { let out = ""; while (ln.length > 60) { out += ln.slice(0, 60) + "\r\n "; ln = ln.slice(60); } return out + ln; };
  function dayAfter(d) { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); }
  const calWhat = (o) => o.title + (o.kind === "series" ? " premieres" : o.kind === "movie" ? " (in theaters)" : " is out");
  const calNote = (o) => phaseLong(o.pi) + " · " + kindName(o) + ". Follow the MCU in order at " + SITE;
  const upcoming = () => O.filter(isSoon).sort((a, b) => (a.released < b.released ? -1 : 1));
  function icsFile(list) {
    const now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MCU Story Tracker//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
    list.forEach((o) => L.push("BEGIN:VEVENT", "UID:" + o.id + "-" + o.released + "@mcu.mdrahim.com", "DTSTAMP:" + now,
      "DTSTART;VALUE=DATE:" + o.released.replace(/-/g, ""), "DTEND;VALUE=DATE:" + dayAfter(o.released).replace(/-/g, ""),
      "SUMMARY:" + icsEsc(calWhat(o)), "DESCRIPTION:" + icsEsc(calNote(o)), "URL:" + SITE, "TRANSP:TRANSPARENT",
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc(calWhat(o) + " tomorrow"), "TRIGGER:-PT15H", "END:VALARM", "END:VEVENT"));
    L.push("END:VCALENDAR");
    return new Blob([L.map(icsFold).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" });
  }
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  function calAdd(id) {
    const o = T[id];
    if (!o || !isSoon(o)) return;
    downloadBlob(icsFile([o]), slug(o.title) + ".ics");
    toast("Calendar file saved. Open it to add " + o.title + " to your calendar.");
  }
  function calAll() {
    const list = upcoming();
    if (!list.length) { toast("Nothing upcoming right now"); return; }
    downloadBlob(icsFile(list), "mcu-upcoming-releases.ics");
    toast("Calendar file saved with " + plural(list.length, "release") + ".");
  }
  const gcalUrl = (o) => "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(calWhat(o)) +
    "&dates=" + o.released.replace(/-/g, "") + "/" + dayAfter(o.released).replace(/-/g, "") + "&details=" + encodeURIComponent(calNote(o));

  /* ---------- Where to watch: JustWatch data via TMDB, one small file per country (scripts/fetch-watch.js) ---------- */
  const WW = { idx: undefined, cc: {}, busy: {}, fail: {} };
  const watchFailed = (k) => !!WW.fail[k] && Date.now() - WW.fail[k] < 30000;
  const hasWatch = (o) => !!(MEDIA[o.id] && /^(movie|tv)\//.test(MEDIA[o.id].tmdb || ""));
  const getJSON = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));
  /* Loads what the open panel needs, then redraws only its "Where to watch" box. A failed file is retried after 30 seconds. */
  function loadWatch(key, url, slot) {
    if (WW.busy[key] || watchFailed(key)) return;
    WW.busy[key] = getJSON(url).then(slot, () => { WW.fail[key] = Date.now(); }).then(() => {
      delete WW.busy[key];
      redrawWatch();
    });
  }
  /* Redraws the open panel's box; after a country change, focus goes back to the country list. */
  function redrawWatch() {
    const box = $("ww"), o = box && SH.open && T[box.getAttribute("data-id")];
    if (!o) return;
    box.innerHTML = watchBody(o);
    if (WW.refocus) { WW.refocus = false; const sel = $("wcc"); if (sel) sel.focus(); }
  }
  let REGION = null;
  function regionName(cc) {
    try { REGION = REGION || new Intl.DisplayNames([navigator.language || "en"], { type: "region" }); return REGION.of(cc) || cc; } catch (e) { return cc; }
  }
  /* Your pick, else the region in your browser's language settings, else the US. */
  function watchCountry(list) {
    if (prefs.cc && list.indexOf(prefs.cc) >= 0) return prefs.cc;
    const langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    for (const l of langs) { const m = /-([A-Za-z]{2})(-|$)/.exec(l); if (m && list.indexOf(m[1].toUpperCase()) >= 0) return m[1].toUpperCase(); }
    return list.indexOf("US") >= 0 ? "US" : list[0];
  }
  function provList(ids, d, logoOnly) {
    return ids.slice(0, logoOnly ? 6 : 8).map((pid) => {
      const p = d.providers[pid];
      if (!p) return "";
      const logo = p[1] ? '<img src="' + IMG + "w92" + p[1] + '" alt="" width="32" height="32" loading="lazy" crossorigin="anonymous">' : "";
      return '<span class="pv' + (logoOnly ? " lo" : "") + '" title="' + esc(p[0]) + '">' + logo + '<span class="' + (logoOnly ? "vh" : "pn2") + '">' + esc(p[0]) + "</span></span>";
    }).join("");
  }
  function watchBody(o) {
    const head = "<h3>Where to watch</h3>", wait = head + '<p class="mu" style="margin:0">Checking streaming services…</p>';
    const off = head + '<p class="mu" style="margin:0">Streaming info couldn’t load. Check your connection and open this again.</p>';
    if (!WW.idx) { if (watchFailed("idx")) return off; loadWatch("idx", "assets/watch/index.json", (d) => { WW.idx = d; }); return wait; }
    const idx = WW.idx, cc = watchCountry(idx.countries), d = WW.cc[cc];
    if (!d) { if (watchFailed(cc)) return off; loadWatch(cc, "assets/watch/" + cc + ".json", (x) => { WW.cc[cc] = x; }); return wait; }
    const e = d.titles[o.id] || {}, name = regionName(cc);
    const union = (a, b) => (a || []).concat((b || []).filter((x) => (a || []).indexOf(x) < 0));
    const rows = [["Stream", e.s, false], ["Free", union(e.f, e.a), false], ["Rent or buy", union(e.r, e.b), true]].filter((r) => r[1] && r[1].length);
    let h = head;
    if (rows.length) h += rows.map((r) => '<div class="wrow"><span class="wk">' + r[0] + '</span><span class="wl">' + provList(r[1], d, r[2]) + "</span></div>").join("");
    else h += '<p class="mu" style="margin:0 0 4px">' + (isSoon(o) ? "Not out yet. Check back after " + fmtDate(o.released, true) + "." : "JustWatch doesn’t list it in " + esc(name) + " right now.") + "</p>";
    const link = idx.links && idx.links[o.id];
    h += '<p class="wf"><label><span class="vh">Country</span>' + selWrap('<select id="wcc">' + idx.countries.map((c) => [c, regionName(c)]).sort((a, b) => a[1].localeCompare(b[1])).map((x) => x[0]).map((c) => '<option value="' + c + '"' + (c === cc ? " selected" : "") + ">" + esc(regionName(c)) + "</option>").join("") + "</select>") + "</label>" +
      (link ? '<a href="' + esc(link) + "?locale=" + cc + '" target="_blank" rel="noopener noreferrer">All options' + ic("ext") + "</a>" : "") + "</p>" +
      '<p class="wsrc">Data from <a href="https://www.justwatch.com/" target="_blank" rel="noopener noreferrer">JustWatch</a>, checked ' + fmtDate(idx.updated, true) + ".</p>";
    return h;
  }
  function setWatchCountry(cc) {
    if (!/^[A-Z]{2}$/.test(cc)) return;
    prefs.cc = cc; saveUI();
    WW.refocus = true;
    /* Keep showing the old country until the new one's file has loaded. */
    if (WW.cc[cc]) redrawWatch();
    else loadWatch(cc, "assets/watch/" + cc + ".json", (x) => { WW.cc[cc] = x; });
  }

  /* ---------- Rendering: the title sheet ---------- */
  const sec = (title, body) => '<div class="sec"><h3>' + title + "</h3>" + body + "</div>";
  function chip(x) {
    const o = T[x], s = S[x];
    return '<button type="button" data-a="t" data-id="' + x + '">' + poster(o, "", false, "24px") + "<span>" + esc(o.title) + "</span>" + (s === "w" ? '<span class="ck" title="Watched">' + ic("check") + "</span>" : s === "s" ? '<span class="sk">skipped</span>' : "") + "</button>";
  }
  function connections(o) {
    const d = deps[o.id] || [], hp = o.helpful || [];
    if (!o.buildsOn.length && !d.length && !hp.length) return "";
    let h = "";
    if (o.buildsOn.length) h += '<p class="cl">Builds on</p><div class="cx">' + o.buildsOn.map(chip).join("") + "</div>";
    if (d.length) h += '<p class="cl">Leads to</p><div class="cx">' + d.map(chip).join("") + "</div>";
    if (hp.length) h += '<p class="cl">Helpful background</p><div class="cx">' + hp.map(chip).join("") + "</div>";
    return sec("Story connections", h);
  }
  function episodesHTML(o, dis) {
    const id = o.id, ec = epCount(id), en = nEp(id), a = E[id] || [];
    let h = '<div class="sec"><div class="sec-h"><h3>Episodes · ' + ec + " of " + en + "</h3><span>" +
      (ec < en && !dis ? '<button type="button" class="lnk" data-a="eca" data-id="' + id + '">Mark all</button>' : "") +
      (ec > 0 ? '<button type="button" class="lnk mu" data-a="ecl" data-id="' + id + '">Clear</button>' : "") + '</span></div><ol class="eps">';
    o.episodes.forEach((t, i) => {
      const on = S[id] === "w" || !!a[i];
      h += '<li class="ep' + (on ? " on" : "") + '"><button type="button" class="box" role="checkbox" aria-checked="' + on + '" data-a="ep" data-id="' + id + '" data-n="' + i + '"' + (dis ? " disabled" : "") + "><i>" + (on ? ic("check") : "") + '</i><span class="n">' + (i + 1) + '</span><span class="t">' + esc(t) + "</span></button>" +
        (!on && !dis && i > 0 && !a[i - 1] ? '<button type="button" class="lnk mu" data-a="epu" data-id="' + id + '" data-n="' + i + '">Up to here</button>' : "") + "</li>";
    });
    return h + "</ol></div>";
  }
  function stars(id) {
    const r = RT[id] || 0;
    let h = '<div class="stars" role="group" aria-label="Your rating">';
    for (let i = 1; i <= 5; i++) h += '<button type="button" data-a="rt" data-id="' + id + '" data-n="' + i + '" aria-pressed="' + (i === r) + '" aria-label="' + plural(i, "star") + '"' + (i <= r ? ' class="on"' : "") + ">" + ic("star") + "</button>";
    return sec("Your rating", h + (r ? '<button type="button" class="lnk mu" data-a="rt" data-id="' + id + '" data-n="0">Clear</button>' : "") + "</div>");
  }
  function renderSheet() {
    if (!SHEET) return;
    const o = T[SHEET], id = o.id, st = S[id], lk = locked(id), soon = isSoon(o);
    const ae = document.activeElement, sig = SH.contains(ae) ? focusSig(ae, true) : null;
    const fresh = lastSheet !== id, top = fresh ? 0 : SH.scrollTop;
    lastSheet = id;
    const m = metaBits(o).slice(1);
    if (o.rating) m[m.length - 1] = "IMDb " + m[m.length - 1];
    if (o.episodes) m.push(plural(nEp(id), "episode"));
    if (o.tier === "essential") m.push("Essential");
    else if (o.tier === "optional") m.push("Optional background");
    const bdi = backdropImg(o, "(max-width: 759px) 100vw, 520px");
    let h = '<div class="sh-art' + (bdi ? " photo" : "") + '" style="' + (bdi ? photoStyle(o) : artStyle(o)) + '">' + (bdi || backdrop(o)) + poster(o, "big", true, "(max-width: 759px) 96px, 124px", true) + '<div><p class="sh-k">' + esc(phaseLong(o.pi)) + " · " + kindName(o) + " · " + esc(String(o.year)) + '</p><h2 id="sh-t" tabindex="-1">' + esc(o.title) + '</h2><p class="sh-m">' + (m.join(" · ") || "&nbsp;") + "</p>" +
      (trailerOf(o) ? '<button type="button" class="tbtn" data-a="tr" data-id="' + id + '">' + ic("play") + "Watch the trailer</button>" : "") + "</div>" +
      '<button type="button" class="sh-x" data-a="shx" aria-label="Close">' + ic("x") + '</button></div><div class="sh-b"><div class="sec">';
    if (st === "w") h += '<p class="sline ok">' + ic("check") + "Watched" + (LG[id] ? " on " + fmtDate(LG[id], true) : "") + '</p><div class="acts">' + btn("u", "Unmark", "", id) + "</div>";
    else if (st === "s") h += '<p class="sline mu">' + ic("skip") + 'Skipped</p><div class="acts">' + btn("u", "Undo skip", "", id) + "</div>";
    else if (soon) h += '<p class="sline red">' + ic("clock") + "Out " + fmtDate(o.released, true) + " (" + whenText(o.released) + ')</p><div class="acts">' +
      btn("cal", ic("cal") + "Add to calendar", "", id) + '<a class="btn ghost" href="' + esc(gcalUrl(o)) + '" target="_blank" rel="noopener noreferrer">Google Calendar' + ic("ext") + "</a></div>";
    else {
      if (lk) h += '<p class="sline mu">' + ic("lock") + "Locked until you watch or skip " + esc(titleNames(unres(id), 4)) + "</p>";
      else if (inProgress(o)) h += '<p class="sline red">' + ic("clock") + epCount(id) + " of " + nEp(id) + " episodes watched</p>";
      h += '<div class="acts">' + (inProgress(o) ? btn("epn", "Mark episode " + (nextEp(o) + 1) + " watched", "pri", id) : btn("w", o.episodes ? "Mark all episodes watched" : "Mark as watched", "pri", id, lk ? " disabled" : "")) + btn("s", "Skip", "", id) + btn("ut", "Mark everything up to here", "ghost", id) + "</div>";
    }
    h += "</div>";
    if (st === "w") h += stars(id);
    if (o.episodes) h += episodesHTML(o, lk || st === "s" || soon);
    h += connections(o);
    if (soon) h += sec("What we know", '<p class="about">' + esc(o.recap) + "</p>");
    else h += sec("Recap", R[id]
      ? '<p class="recap">' + esc(o.recap) + '</p><button type="button" class="lnk mu" data-a="rv" data-id="' + id + '">Hide the recap</button>'
      : '<button type="button" class="rcp" data-a="rv" data-id="' + id + '" aria-expanded="false"><span class="rct" aria-hidden="true">' + esc(o.recap) + '</span><span class="rcl">Show the recap (spoilers)</span></button>');
    h += '<div class="sec acts">' + btn("smap", ic("map") + "Show on the story map", "sm", id) + (o.main && o.buildsOn.length ? (prefs.goal === id ? btn("px", "Stop planning", "sm ghost") : btn("pp", "Plan my path here", "sm ghost", id)) : "") + "</div>";
    h += sec("Your notes", '<textarea id="note" data-id="' + id + '" rows="3" placeholder="A favourite scene, who you watched it with, anything" aria-label="Notes for ' + esc(o.title) + '">' + esc(N[id] || "") + "</textarea>");
    const qy = encodeURIComponent(o.title + " " + String(o.year).slice(0, 4)), md = MEDIA[id] || {}, ww = hasWatch(o);
    if (ww) h += '<div class="sec ww" id="ww" data-id="' + id + '">' + watchBody(o) + "</div>";
    const ext = (href, label) => '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + label + ic("ext") + "</a>";
    h += sec("Find it", '<p class="links" style="margin:0">' +
      ext(md.imdb ? "https://www.imdb.com/title/" + md.imdb + "/" : "https://www.imdb.com/find/?q=" + qy, "IMDb") +
      (md.tmdb ? ext("https://www.themoviedb.org/" + md.tmdb, "TMDB") : "") +
      (ww ? "" : ext("https://www.google.com/search?q=" + encodeURIComponent("where to watch " + o.title), "Where to watch")) +
      (md.trailer ? "" : ext("https://www.youtube.com/results?search_query=" + encodeURIComponent(o.title + " official trailer"), "Trailers on YouTube")) + "</p>");
    SH.innerHTML = h + "</div>";
    SH.scrollTop = top;
    if (sig) {
      let el = findSig(SH, sig);
      if (!el) el = SH.querySelector(".sh-b .btn, .sh-b button");
      if (el) el.focus({ preventScroll: true });
    }
  }
  let sheetOpener = null;
  function openSheet(id) {
    const wasOpen = SH.open;
    if (!wasOpen) sheetOpener = focusSig(document.activeElement);
    SHEET = id;
    renderSheet();
    if (!wasOpen) SH.showModal();
    else { const h = $("sh-t"); if (h) h.focus({ preventScroll: true }); }
  }
  SH.addEventListener("close", () => {
    SHEET = null; lastSheet = null;
    const t = $("toast");
    if (t.parentNode !== document.body) document.body.appendChild(t);
    if (sheetOpener) restoreFocus(sheetOpener);
  });
  SH.addEventListener("click", (e) => { if (e.target === SH) SH.close(); });
  SH.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id !== "note") return;
    const id = t.getAttribute("data-id");
    if (t.value) N[id] = t.value; else delete N[id];
    saveUI(true);
  });

  /* ---------- Trailer player ----------
     Nothing loads from YouTube until a trailer is played. It plays in YouTube's privacy-enhanced
     mode (youtube-nocookie.com), and the player is removed when the window closes, which stops it. */
  const TV = $("tv");
  let tvOpener = null;
  function openTrailer(id) {
    const o = T[id], key = trailerOf(o);
    if (!key) return;
    if (navigator.onLine === false) { toast("Trailers need an internet connection."); return; }
    tvOpener = document.activeElement;
    TV.innerHTML = '<div class="tv-h"><div><h2 id="tv-t">' + esc(o.title) + '</h2><p>Official trailer</p></div><button type="button" class="tv-x" data-a="tvx" aria-label="Close the trailer">' + ic("x") + "</button></div>" +
      '<div class="tv-f"><iframe src="https://www.youtube-nocookie.com/embed/' + key + '?autoplay=1&amp;rel=0&amp;playsinline=1" title="' + esc(o.title + " trailer") + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>' +
      '<p class="tv-n">Plays from YouTube. <a href="https://www.youtube.com/watch?v=' + key + '" target="_blank" rel="noopener noreferrer">Open on YouTube' + ic("ext") + "</a></p>";
    TV.showModal();
  }
  TV.addEventListener("close", () => {
    TV.innerHTML = "";
    if (tvOpener && document.contains(tvOpener)) tvOpener.focus({ preventScroll: true });
    tvOpener = null;
  });
  TV.addEventListener("click", (e) => { if (e.target === TV) TV.close(); });

  /* ---------- Rendering: page ---------- */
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

  const SIG = ["data-a", "data-id", "data-n", "data-p", "data-f", "data-m", "data-v", "id"];
  function focusSig(el, inDialog) {
    if (!el || el === document.body || !el.closest) return null;
    if (!inDialog && el.closest("dialog")) return null;
    const a = {};
    let any = false;
    SIG.forEach((k) => { if (el.hasAttribute(k)) { a[k] = el.getAttribute(k); any = true; } });
    if (!any) return null;
    const z = el.closest("#hero, #tickets");
    return { a: a, z: z ? z.id : "" };
  }
  const shown = (el) => !!(el && el.getClientRects().length);
  function findSig(root, sig) {
    const sel = Object.keys(sig.a).map((k) => "[" + k + '="' + CSS.escape(sig.a[k]) + '"]').join("");
    return Array.prototype.find.call(root.querySelectorAll(sel), shown) || null;
  }
  function restoreFocus(sig) {
    if (!sig) return;
    const ae = document.activeElement;
    if (ae && ae !== document.body && document.contains(ae)) return;
    let el = findSig(document, sig);
    if (!el && sig.z) el = Array.prototype.find.call($(sig.z).querySelectorAll("button, select"), shown) || null;
    if (!el && sig.a["data-id"]) {
      const id = CSS.escape(sig.a["data-id"]);
      el = Array.prototype.find.call(document.querySelectorAll("#c-" + id + " .open, [data-a='mn'][data-id='" + id + "']"), shown) || null;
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
      const newly = PH.filter((ph, i) => cur[i] && !prevDone[i]).map((ph, i) => phaseLong(PH.indexOf(ph)));
      if (st.all && !prevAll) {
        const nxt = st.soon[0];
        openDlg("Main list complete", "<p>Every released title on the main list is watched or skipped.</p>" + (nxt ? "<p>Next release: <b>" + esc(nxt.title) + "</b>, " + fmtDate(nxt.released, true) + " (" + whenText(nxt.released) + ").</p>" : "<p>Enjoy what comes next.</p>"), [["Close", "primary"]]);
      } else if (newly.length) { CELEB = newly; setTimeout(flushCeleb, 0); }
    }
    prevDone = cur; prevAll = st.all;
    const pct = Math.round(st.tot ? (st.w + st.s) / st.tot * 100 : 0);
    $("tp").textContent = pct + "%";
    $("tp").setAttribute("aria-label", pct + "% of the saga done");
    const nt = $("notice");
    nt.hidden = STO;
    if (!STO) nt.innerHTML = "<p>Saving is blocked in this browser, so your progress may reset when you close the tab, and notes are not kept. Use “Share or back up progress” in the menu to keep a copy, or open this page in a regular browser tab.</p>";
    const lv = view === "list";
    $("hero").hidden = !lv; $("tools").hidden = !lv; $("list").hidden = !lv;
    $("mapv").hidden = view !== "map"; $("statv").hidden = view !== "stats";
    document.querySelectorAll("[data-v]").forEach((b) => {
      if (!b.closest(".views, #tabbar")) return;
      if (b.getAttribute("data-v") === view) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    if (lv) {
      const heroId = renderHero(st);
      $("tickets").hidden = !renderTickets(st, heroId);
      $("sort").value = sort === "order" ? prefs.ord : sort;
      renderNav(st);
      renderList();
    } else {
      $("tickets").hidden = true;
      if (view === "map") renderMap(); else renderStats(st);
    }
    renderSheet();
    POP = null;
    restoreFocus(sig);
  }

  /* ---------- Navigation ---------- */
  const viewFromHash = () => (location.hash === "#map" ? "map" : location.hash === "#stats" ? "stats" : "list");
  function setView(v) {
    if (v === view) { scrollTo({ top: 0, behavior: SCROLL }); return; }
    view = v;
    try { history.pushState(null, "", location.pathname + location.search + (v === "list" ? "" : "#" + v)); } catch (e) { /* ignore */ }
    render();
    scrollTo({ top: 0 });
  }
  function jumpPhase(i) {
    filter = "all"; q = ""; sort = "order"; $("q").value = "";
    if (view !== "list") setView("list");
    PC[i] = false; saveUI(); render();
    const el = $("ph-" + i);
    if (el) { el.scrollIntoView({ behavior: SCROLL, block: "start" }); const b = el.querySelector(".ph button"); if (b) b.focus({ preventScroll: true }); }
  }
  function toList() { const l = $("list"); if (l && l.getBoundingClientRect().top > innerHeight * 0.6) l.scrollIntoView({ behavior: SCROLL, block: "start" }); }

  function act(a, id, el) {
    switch (a) {
      case "q": if (S[id]) unmark(id); else watch(id); break;
      case "t": openSheet(id); break;
      case "shx": SH.close(); break;
      case "w": case "eca": watch(id); break;
      case "u": unmark(id); break;
      case "s": askSkip(id); break;
      case "rv": R[id] = !R[id]; render(); break;
      case "rt": rate(id, +el.getAttribute("data-n")); break;
      case "smap": msel = id; if (SH.open) SH.close(); setView("map"); break;
      case "mn": msel = msel === id ? null : id; render(); break;
      case "mcl": msel = null; render(); break;
      case "md": mapDir = mapDir === "v" ? "h" : "v"; render(); break;
      case "wu": upToDialog(); break;
      case "wd": WD = true; saveUI(); render(); break;
      case "ut": askUpTo(id); break;
      case "ep": epTap(id, +el.getAttribute("data-n")); break;
      case "epn": epNext(id); break;
      case "epu": epUpTo(id, +el.getAttribute("data-n")); break;
      case "ecl": epClear(id); break;
      case "ph": { const i = +el.getAttribute("data-p"); PC[i] = !phaseCollapsed(i); saveUI(); render(); break; }
      case "pj": jumpPhase(+el.getAttribute("data-p")); break;
      case "cf": filter = "all"; q = ""; $("q").value = ""; render(); break;
      case "pp": if (id) setGoal(id); else planDialog(null); break;
      case "px": clearGoal(); break;
      case "pf": filter = filter === "path" ? "all" : "path"; render(); toList(); break;
      case "sg": prefs.hide[id] = 1; saveUI(); render(); break;
      case "cdl": cardAct("file"); break;
      case "csh": cardAct("share"); break;
      case "tr": openTrailer(id); break;
      case "cal": calAdd(id); break;
      case "tvx": TV.close(); break;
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
    const v = e.target.closest("[data-v]");
    if (v) { setView(v.getAttribute("data-v")); return; }
    const l = e.target.closest("[data-l]");
    if (l) { setLayout(l.getAttribute("data-l")); return; }
    const b = e.target.closest("[data-a]");
    if (b && !b.disabled && !b.closest("#dlg")) act(b.getAttribute("data-a"), b.getAttribute("data-id"), b);
  });
  document.addEventListener("keydown", (e) => {
    const t = e.target, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
    if ((e.key === "Enter" || e.key === " ") && t.matches && t.matches("g[data-a]")) { e.preventDefault(); act(t.getAttribute("data-a"), t.getAttribute("data-id"), t); return; }
    if (e.key === "Escape" && t.id === "q" && t.value) { e.preventDefault(); t.value = ""; q = ""; render(); return; }
    if (typing || e.altKey || DL.open || TV.open) return;
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z") { if (UNDO) { e.preventDefault(); undo(); toast("Undone"); } return; }
    if (e.metaKey || e.ctrlKey) return;
    if (e.key === "t" || e.key === "T") { const o = SH.open ? T[SHEET] : view === "list" && lastHero ? T[lastHero] : null; if (o && trailerOf(o)) openTrailer(o.id); return; }
    if (SH.open) return;
    if (e.key === "g" || e.key === "G") { if (view === "list") setLayout(prefs.lay === "grid" ? "list" : "grid"); return; }
    if (e.key === "/") { e.preventDefault(); if (view !== "list") setView("list"); $("q").focus(); }
    else if (e.key === "n" || e.key === "N") { if (NX) openSheet(NX.id); }
    else if (e.key === "1") setView("list");
    else if (e.key === "2") setView("map");
    else if (e.key === "3") setView("stats");
    else if (e.key === "?") keysDialog();
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "sort") {
      const v = t.value;
      if (v === "release" || v === "timeline") { sort = "order"; prefs.ord = v; saveUI(); } else sort = v;
      render();
    } else if (t.id === "tn") { prefs.tn = +t.value; saveUI(); render(); }
    else if (t.id === "pace") { prefs.pace = +t.value; saveUI(); render(); }
    else if (t.id === "wcc") setWatchCountry(t.value);
  });
  $("q").addEventListener("input", function () { q = fold(this.value.trim()); render(); });
  addEventListener("popstate", () => { const v = viewFromHash(); if (v !== view) { view = v; render(); } });

  /* ---------- Start ---------- */
  if (prefs.goal && !T[prefs.goal]) prefs.goal = null;
  if (!/^#p=/.test(location.hash)) view = viewFromHash();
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
