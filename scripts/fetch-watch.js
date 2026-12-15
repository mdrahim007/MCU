#!/usr/bin/env node
/* Fetches where each title can be streamed, rented or bought, country by country, and writes
   assets/watch/<COUNTRY>.json plus assets/watch/index.json for the title panel's "Where to watch".
   Run: node scripts/fetch-watch.js   (Node 18 or later; needs an internet connection)

   The data comes from TMDB's watch-provider endpoint, which is powered by JustWatch; the site
   credits JustWatch wherever it shows it. It needs a TMDB "API Read Access Token" (free, from
   themoviedb.org > Settings > API), read from the TMDB_TOKEN environment variable or, locally,
   from a .tmdb-token file in the project root (Git ignores it). The token is never written out.

   Files are only rewritten when their data changed, and index.json's "updated" date only moves
   when something did, so a run with nothing new leaves the working tree clean. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "assets", "watch");
const API = "https://api.themoviedb.org/3/";

function token() {
  if (process.env.TMDB_TOKEN) return process.env.TMDB_TOKEN.trim();
  const f = path.join(ROOT, ".tmdb-token");
  if (fs.existsSync(f)) return fs.readFileSync(f, "utf8").trim();
  console.error("No TMDB token. Set TMDB_TOKEN or put your API Read Access Token in .tmdb-token.");
  process.exit(2);
}
const AUTH = { Authorization: "Bearer " + token(), Accept: "application/json", "User-Agent": "mcu-story-tracker-watch/1.0" };

const sandbox = { window: {} };
for (const f of ["assets/js/data.js", "assets/js/media.js"]) {
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, f), "utf8"), sandbox, { filename: f });
}
const DATA = sandbox.window.MCU;
const MEDIA = DATA.media || {};

/* Movies, shows and single seasons have provider data; film collections don't. */
const jobs = DATA.titles
  .map((t) => ({ id: t.id, tmdb: (MEDIA[t.id] || {}).tmdb }))
  .filter((j) => j.tmdb && /^(movie|tv)\//.test(j.tmdb));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, tries = 4) {
  for (let i = 1; ; i++) {
    let res;
    try { res = await fetch(url, { headers: AUTH }); } catch (e) { if (i >= tries) throw e; await sleep(800 * i); continue; }
    if (res.ok) return res.json();
    if (res.status === 401) { console.error("TMDB refused the token (401). Check that it's the API Read Access Token."); process.exit(2); }
    if ((res.status === 429 || res.status >= 500) && i < tries) { await sleep(1500 * i); continue; }
    throw new Error("HTTP " + res.status + " for " + url.replace(API, ""));
  }
}

/* Short keys keep each country file small: s stream, f free, a free with ads, r rent, b buy. */
const KINDS = [["flatrate", "s"], ["free", "f"], ["ads", "a"], ["rent", "r"], ["buy", "b"]];

async function main() {
  const byCountry = {};   // country -> { titles: { id: { s: [ids] ... } }, providers: { id: [name, logo] } }
  const links = {};       // title -> TMDB watch page, without the locale
  const failed = [];
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const j = jobs[next++];
      try {
        const r = await get(API + j.tmdb + "/watch/providers");
        for (const [cc, d] of Object.entries(r.results || {})) {
          const entry = {};
          for (const [k, short] of KINDS) {
            const list = (d[k] || []).slice().sort((a, b) => (a.display_priority || 0) - (b.display_priority || 0));
            if (!list.length) continue;
            const c = (byCountry[cc] = byCountry[cc] || { titles: {}, providers: {} });
            entry[short] = list.map((p) => { c.providers[p.provider_id] = [p.provider_name, p.logo_path]; return p.provider_id; });
          }
          if (Object.keys(entry).length) byCountry[cc].titles[j.id] = entry;
          if (d.link && !links[j.id]) links[j.id] = d.link.replace(/\?.*$/, "");
        }
      } catch (e) {
        failed.push(j.id + ": " + e.message);
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  if (failed.length) {
    console.error(failed.length + " lookups failed, so nothing was written:\n  " + failed.join("\n  "));
    process.exit(1);
  }

  fs.mkdirSync(OUT, { recursive: true });
  const sortKeys = (o) => Object.keys(o).sort().reduce((m, k) => ((m[k] = o[k]), m), {});
  let changed = 0;
  const write = (name, obj) => {
    const f = path.join(OUT, name), text = JSON.stringify(obj) + "\n";
    if (fs.existsSync(f) && fs.readFileSync(f, "utf8") === text) return false;
    fs.writeFileSync(f, text);
    changed++;
    return true;
  };
  const countries = Object.keys(byCountry).sort();
  for (const cc of countries) {
    const c = byCountry[cc];
    write(cc + ".json", { titles: sortKeys(c.titles), providers: sortKeys(c.providers) });
  }
  /* Countries that dropped out entirely lose their file. */
  for (const f of fs.readdirSync(OUT)) {
    if (/^[A-Z]{2}\.json$/.test(f) && !byCountry[f.slice(0, 2)]) { fs.unlinkSync(path.join(OUT, f)); changed++; }
  }
  const idxFile = path.join(OUT, "index.json");
  const old = fs.existsSync(idxFile) ? JSON.parse(fs.readFileSync(idxFile, "utf8")) : null;
  const today = new Date().toISOString().slice(0, 10);
  const idx = { updated: today, source: "JustWatch via TMDB", countries: countries, links: sortKeys(links) };
  if (old && !changed && JSON.stringify(old.countries) === JSON.stringify(idx.countries) && JSON.stringify(old.links) === JSON.stringify(idx.links)) {
    console.log("No changes (" + countries.length + " countries, " + jobs.length + " titles; last updated " + old.updated + ").");
    return;
  }
  write("index.json", idx);
  const titles = new Set();
  countries.forEach((cc) => Object.keys(byCountry[cc].titles).forEach((id) => titles.add(id)));
  console.log("Wrote " + countries.length + " countries; " + titles.size + " of " + jobs.length + " titles have providers somewhere. " + changed + " files changed.");
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
