#!/usr/bin/env node
/* Checks the title data and the site's file references. Run: node scripts/check-data.js
   Exits with code 1 when something would break the tracker. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

/* ---------- Load data.js the way the browser does ---------- */
const sandbox = { window: {} };
vm.runInNewContext(read("assets/js/data.js"), sandbox, { filename: "data.js" });
vm.runInNewContext(read("assets/js/media.js"), sandbox, { filename: "media.js" });
const DATA = sandbox.window.MCU;
if (!DATA || !Array.isArray(DATA.titles) || !Array.isArray(DATA.phases)) {
  console.error("data.js must define window.MCU with phases and titles");
  process.exit(1);
}

const KINDS = ["movie", "series", "special"];
const TIERS = ["essential", "standard", "optional"];
const phaseIx = {};
DATA.phases.forEach((p, i) => {
  if (phaseIx[p.key] !== undefined) err(`Duplicate phase key ${p.key}`);
  phaseIx[p.key] = i;
});

const T = {};
let lastPhase = -1;
const lastDate = {};
DATA.titles.forEach((t, i) => {
  const where = `${t.id || "title #" + i}`;
  if (!t.id || !/^[a-z0-9]+$/.test(t.id)) err(`${where}: id must be lowercase letters and digits`);
  if (T[t.id]) err(`${where}: duplicate id`);
  T[t.id] = Object.assign({ ix: i }, t);
  if (!t.title) err(`${where}: missing title`);
  if (phaseIx[t.phase] === undefined) err(`${where}: unknown phase "${t.phase}"`);
  else {
    if (phaseIx[t.phase] < lastPhase) err(`${where}: titles must be grouped by phase in phase order`);
    lastPhase = Math.max(lastPhase, phaseIx[t.phase]);
  }
  if (!KINDS.includes(t.kind)) err(`${where}: kind must be one of ${KINDS.join(", ")}`);
  if (!TIERS.includes(t.tier)) err(`${where}: tier must be one of ${TIERS.join(", ")}`);
  if (!Array.isArray(t.buildsOn)) err(`${where}: buildsOn must be an array`);
  if (t.helpful !== undefined && !Array.isArray(t.helpful)) err(`${where}: helpful must be an array`);
  if (t.rating !== null && t.rating !== undefined && !(typeof t.rating === "number" && t.rating > 0 && t.rating <= 10)) err(`${where}: rating must be a number from 0 to 10, or null`);
  if (t.runtime !== null && t.runtime !== undefined && !(Number.isInteger(t.runtime) && t.runtime > 0)) err(`${where}: runtime must be whole minutes, or null`);
  if (!t.recap || t.recap.length < 40) err(`${where}: recap is missing or too short`);
  if (/(^|\s)(I|I’m|I'm|I’ve|I've|my best guess)(?=[\s,.])/.test(t.recap || "")) err(`${where}: recap is written in the first person`);
  if (t.episodes !== undefined) {
    if (t.kind !== "series") err(`${where}: only series have episodes`);
    if (!Array.isArray(t.episodes) || !t.episodes.length || t.episodes.some((e) => typeof e !== "string" || !e)) err(`${where}: episodes must be a list of titles`);
  }
  if (t.tier !== "optional") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.released || "")) err(`${where}: released must be yyyy-mm-dd`);
    else {
      if (String(t.year) !== t.released.slice(0, 4)) err(`${where}: year ${t.year} doesn't match released ${t.released}`);
      if (lastDate[t.phase] && t.released < lastDate[t.phase]) warn(`${where}: listed after a later release in ${t.phase}`);
      lastDate[t.phase] = t.released;
    }
    if (typeof t.timeline !== "number") err(`${where}: main-list titles need a timeline position`);
    if (t.kind === "series" && !t.episodes) warn(`${where}: series has no episode list`);
  } else if (t.buildsOn && t.buildsOn.length) {
    err(`${where}: optional titles can't build on other titles`);
  }
});

/* ---------- Connections ---------- */
const main = Object.values(T).filter((t) => t.tier !== "optional");
const tlSeen = {};
main.forEach((t) => {
  if (tlSeen[t.timeline]) err(`${t.id}: timeline position ${t.timeline} is also used by ${tlSeen[t.timeline]}`);
  tlSeen[t.timeline] = t.id;
});
Object.values(T).forEach((t) => {
  (t.buildsOn || []).forEach((p) => {
    if (!T[p]) return err(`${t.id}: buildsOn "${p}" doesn't exist`);
    if (p === t.id) return err(`${t.id}: builds on itself`);
    if (T[p].tier === "optional") err(`${t.id}: builds on optional "${p}" (use helpful instead)`);
    if (T[p].ix > t.ix) err(`${t.id}: builds on "${p}", which comes later in release order`);
    if (T[p].timeline >= t.timeline) err(`${t.id}: builds on "${p}", which comes later in timeline order`);
  });
  (t.helpful || []).forEach((p) => {
    if (!T[p]) err(`${t.id}: helpful "${p}" doesn't exist`);
    if ((t.buildsOn || []).includes(p)) warn(`${t.id}: "${p}" is in both buildsOn and helpful`);
  });
});

/* ---------- Poster palettes ---------- */
const ART = DATA.art || {};
const cssText = read("assets/css/styles.css");
const MOTIFS = new Set([...cssText.matchAll(/\.m-([a-z]+)\s*\{/g)].map((m) => m[1]));
const hex = /^#[0-9a-f]{6}$/i;
const lum = (h) => {
  const c = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
Object.values(T).forEach((t) => {
  const a = ART[t.id];
  if (!a) return err(`${t.id}: no poster palette in MCU.art`);
  if (!Array.isArray(a) || a.length !== 4 || !a.slice(0, 3).every((c) => hex.test(c))) return err(`${t.id}: poster palette must be [background, text, accent, motif] with #rrggbb colours`);
  if (!MOTIFS.has(a[3])) err(`${t.id}: poster motif "${a[3]}" has no .m-${a[3]} rule in styles.css`);
  const cr = contrast(a[0], a[1]);
  if (cr < 4.5) err(`${t.id}: poster text contrast is ${cr.toFixed(2)}:1, needs at least 4.5:1`);
});
Object.keys(ART).forEach((k) => { if (!T[k]) warn(`MCU.art has a palette for unknown title "${k}"`); });

/* ---------- Real posters, backdrops and trailers (media.js) ---------- */
const MEDIA = DATA.media || {};
const MEDIA_FIELDS = {
  tmdb: /^(movie|tv|collection)\/\d+(\/season\/\d+)?$/,
  imdb: /^tt\d{7,}$/,
  poster: /^\/[A-Za-z0-9]+\.(jpg|png)$/,
  backdrop: /^\/[A-Za-z0-9]+\.(jpg|png)$/,
  trailer: /^[A-Za-z0-9_-]{11}$/,
};
Object.values(T).forEach((t) => {
  const m = MEDIA[t.id];
  if (!m) return warn(`${t.id}: no entry in MCU.media, so it shows the typographic poster and no trailer`);
  if (!m.tmdb) err(`${t.id}: MCU.media entry needs a tmdb page`);
  Object.keys(m).forEach((k) => {
    if (!MEDIA_FIELDS[k]) err(`${t.id}: unknown MCU.media field "${k}"`);
    else if (typeof m[k] !== "string" || !MEDIA_FIELDS[k].test(m[k])) err(`${t.id}: MCU.media ${k} "${m[k]}" is not in the expected format`);
  });
  if (t.tier !== "optional" && !m.trailer) warn(`${t.id}: no trailer in MCU.media`);
});
Object.keys(MEDIA).forEach((k) => { if (!T[k]) warn(`MCU.media has an entry for unknown title "${k}"`); });

/* ---------- Files the site references ---------- */
const exists = (p) => fs.existsSync(path.join(ROOT, p.replace(/^\.\//, "").replace(/[?#].*$/, "") || "index.html"));
const html = read("index.html");
for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const ref = m[1];
  if (/^(https?:|mailto:|#|data:)/.test(ref)) continue;
  if (!exists(ref)) err(`index.html references missing file ${ref}`);
}
const versions = new Set([...html.matchAll(/\?v=([\w.-]+)/g)].map((m) => m[1]));
if (versions.size > 1) warn(`index.html uses mixed cache-busting versions: ${[...versions].join(", ")}`);
const csp = (html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || "";
if (Object.values(MEDIA).some((m) => m.poster || m.backdrop) && !/img-src[^;]*https:\/\/image\.tmdb\.org/.test(csp)) err("index.html CSP img-src must allow https://image.tmdb.org for posters");
if (Object.values(MEDIA).some((m) => m.trailer) && !/frame-src[^;]*https:\/\/www\.youtube-nocookie\.com/.test(csp)) err("index.html CSP frame-src must allow https://www.youtube-nocookie.com for trailers");
const sw = read("sw.js");
const core = (sw.match(/const CORE = \[([\s\S]*?)\]/) || [])[1] || "";
for (const m of core.matchAll(/"([^"]+)"/g)) if (!exists(m[1])) err(`sw.js precaches missing file ${m[1]}`);
const manifest = JSON.parse(read("manifest.webmanifest"));
(manifest.icons || []).forEach((i) => { if (!exists(i.src)) err(`manifest icon missing: ${i.src}`); });
const css = read("assets/css/styles.css");
for (const m of css.matchAll(/url\(([^)]+)\)/g)) {
  const ref = path.posix.join("assets/css", m[1].replace(/["']/g, ""));
  if (!exists(ref)) err(`styles.css references missing file ${ref}`);
}

/* ---------- Where-to-watch data (written by scripts/fetch-watch.js) ---------- */
const WATCH_DIR = "assets/watch";
if (exists(WATCH_DIR + "/index.json")) {
  let idx = null;
  try { idx = JSON.parse(read(WATCH_DIR + "/index.json")); } catch (e) { err(`${WATCH_DIR}/index.json is not valid JSON`); }
  if (idx) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(idx.updated || "")) err(`${WATCH_DIR}/index.json: "updated" should be a YYYY-MM-DD date`);
    if (!Array.isArray(idx.countries) || !idx.countries.length) err(`${WATCH_DIR}/index.json: "countries" should be a non-empty list`);
    Object.keys(idx.links || {}).forEach((k) => {
      if (!T[k]) warn(`${WATCH_DIR}/index.json links unknown title "${k}"`);
      if (!/^https:\/\/www\.themoviedb\.org\//.test(idx.links[k])) err(`${WATCH_DIR}/index.json: link for "${k}" is not a TMDB page`);
    });
    (idx.countries || []).forEach((cc) => {
      const f = `${WATCH_DIR}/${cc}.json`;
      if (!/^[A-Z]{2}$/.test(cc)) return err(`${WATCH_DIR}/index.json: bad country code "${cc}"`);
      if (!exists(f)) return err(`${f} is listed in index.json but missing`);
      let d;
      try { d = JSON.parse(read(f)); } catch (e) { return err(`${f} is not valid JSON`); }
      Object.entries(d.titles || {}).forEach(([id, e]) => {
        if (!T[id]) warn(`${f}: unknown title "${id}"`);
        Object.entries(e).forEach(([k, ids]) => {
          if (!"sfarb".includes(k) || k.length !== 1) err(`${f}: "${id}" has unknown key "${k}"`);
          (ids || []).forEach((pid) => { if (!(d.providers || {})[pid]) err(`${f}: "${id}" uses provider ${pid}, which isn't listed`); });
        });
      });
    });
    const csp = (read("index.html").match(/Content-Security-Policy" content="([^"]+)"/) || [])[1] || "";
    if (!/connect-src [^;]*'self'/.test(csp)) err("index.html CSP must allow connect-src 'self' for the where-to-watch files");
  }
}

/* ---------- Report ---------- */
const series = main.filter((t) => t.kind === "series").length;
console.log(`${DATA.titles.length} titles (${main.length} on the main list, ${series} series), ${DATA.phases.length} phases`);
warnings.forEach((w) => console.log("warning: " + w));
errors.forEach((e) => console.error("error: " + e));
if (errors.length) {
  console.error(`\n${errors.length} problem(s) found.`);
  process.exit(1);
}
console.log("All checks passed.");
