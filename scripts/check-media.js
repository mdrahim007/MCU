#!/usr/bin/env node
/* Checks online that every poster, backdrop and trailer in assets/js/media.js still loads.
   Run: node scripts/check-media.js   (Node 18 or later; needs an internet connection)
   Posters and backdrops are requested from TMDB's image CDN; trailers are looked up with
   YouTube's oEmbed endpoint, which fails for videos that were removed, made private or can't
   be embedded. Exits with code 1 if anything is broken. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const sandbox = { window: {} };
for (const f of ["assets/js/data.js", "assets/js/media.js"]) {
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, f), "utf8"), sandbox, { filename: f });
}
const DATA = sandbox.window.MCU;
const MEDIA = DATA.media || {};
const IMG = "https://image.tmdb.org/t/p/";
const UA = { "User-Agent": "mcu-story-tracker-media-check/1.0" };

const jobs = [];
const missing = [];
for (const t of DATA.titles) {
  const m = MEDIA[t.id];
  if (!m) { missing.push(t.id); continue; }
  if (m.poster) jobs.push({ id: t.id, what: "poster", run: () => image(m.poster, "w92") });
  if (m.backdrop) jobs.push({ id: t.id, what: "backdrop", run: () => image(m.backdrop, "w300") });
  if (m.trailer) jobs.push({ id: t.id, what: "trailer", run: () => trailer(m.trailer) });
}

async function image(file, size) {
  const res = await fetch(IMG + size + file, { method: "HEAD", headers: UA });
  const type = res.headers.get("content-type") || "";
  if (!res.ok || !type.startsWith("image/")) throw new Error("HTTP " + res.status + " " + type);
  return type;
}
async function trailer(key) {
  const url = "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + key);
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error("HTTP " + res.status + " (removed, private or not embeddable)");
  const o = await res.json();
  return o.author_name + ": " + o.title;
}

(async () => {
  const fails = [];
  let next = 0;
  const verbose = process.argv.includes("--verbose");
  async function worker() {
    while (next < jobs.length) {
      const j = jobs[next++];
      try {
        const info = await j.run();
        if (verbose) console.log("ok   " + j.id + " " + j.what + "  " + info);
      } catch (e) {
        fails.push(j.id + " " + j.what + ": " + e.message);
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  missing.forEach((id) => console.log("note: " + id + " has no media entry"));
  fails.forEach((f) => console.error("error: " + f));
  console.log(jobs.length + " links checked, " + fails.length + " broken");
  if (fails.length) process.exit(1);
})();
