/* Smidgeon Desk: shared header and footer, cards, and every page (Home, To do, Feedback, Resources, Updates, Numbers, Archive).
   data-page="sub" on <body> is header-only mode for the older sub-pages (header and breadcrumb, nothing else).
   Wrapped in an IIFE so it never clashes with a sub-page's own scripts. Needs reply.js loaded first. */
(() => {
const PAGE = document.body.dataset.page;
const ROOT = document.body.dataset.root || "";   // "../" on promo/index.html
const DATA_URL = ROOT + "data/desk.json";
const TALLY_URL = "https://smidgeonscholars.com/api/subscribers";
const KIND = { write: "Write", refine: "Refine", review: "Review", decide: "Decide", record: "Record", approve: "Approve", do: "To do", later: "Later" };
const KIND_RANK = ["decide", "record", "approve", "write", "review", "do", "refine", "later"];
const NAV = [["index.html", "Home", "home"], ["todo.html", "To do", "todo"], ["feedback.html", "Feedback", "feedback"],
             ["resources.html", "Resources", "resources"], ["updates.html", "Updates", "updates"], ["numbers.html", "Numbers", "numbers"]];

const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
                set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
// ?as=Jennie|Seth|all picks the person (handy for links and screenshots).
(() => { const a = new URLSearchParams(location.search).get("as");
  const m = { jennie: "Jennie", seth: "Seth", all: "all", everyone: "all" }[String(a || "").toLowerCase()];
  if (m) { store.set("deskTab", m); if (m !== "all") store.set("deskMe", m); } })();
let who = store.get("deskTab", "Jennie");
let me = store.get("deskMe", who === "Seth" ? "Seth" : "Jennie");
let desk = null;
let ticks = store.get("deskTicks", {});

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = d => { try { const x = new Date(String(d).slice(0, 10) + "T12:00:00"); return isNaN(x) ? (d || "") : x.toLocaleDateString(undefined, { month: "short", day: "numeric" }); } catch (e) { return d || ""; } };
const when = iso => { try { const d = new Date(iso); return isNaN(d) ? fmt(iso) : d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); } catch (e) { return iso || ""; } };
const monthName = ym => { try { const x = new Date(ym + "-15T12:00:00"); return isNaN(x) ? ym : x.toLocaleDateString(undefined, { month: "long", year: "numeric" }); } catch (e) { return ym; } };
const safeUrl = u => /^https:\/\//.test(u || "") || /^[a-z0-9-]+(\/[a-z0-9._-]+)*\.html$/i.test(u || "") ? u : "";
// The Desk's own pages are linked by their live address in the data; link them relatively so they work anywhere.
const local = u => { const i = String(u).indexOf("/smidgeon-desk/"); return i >= 0 ? String(u).slice(i + 15) : u; };
const href = u => /^https:\/\//.test(u) ? u : ROOT + u;
const isExt = u => /^https:\/\//.test(u) && !u.includes("/smidgeon-desk/");
const clip = (s, n) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s; };
const $ = id => document.getElementById(id);

/* Feedback = tester notes. Everything else is an ask, whatever its kind. */
const isFeedback = t => String(t.id || "").startsWith("fb-") || (t.quotes || []).length > 0 || String(t.area || "").startsWith("Feedback");
const areaOf = t => String(t.area || "Other").replace(/^Feedback\s*·\s*/, "") || "Other";

function withTicks(t) {
  const k = ticks[t.id];
  if (!k) return t;
  if ((k.status === "done") === (t.status === "done")) { delete ticks[t.id]; store.set("deskTicks", ticks); return t; }
  return k.status === "done" ? { ...t, status: "done", doneBy: k.by, doneAt: k.at, closed: "" } : { ...t, status: "open", doneBy: "", doneAt: "", closed: "" };
}

/* ---------- link boxes ---------- */
const PAGE_INFO = {
  "recording-voice-lines.html": { icon: "🎙️", title: "Voice-line scripts", does: "Record the lines in short batches and tick each one off.", cta: "Open the scripts",
    status: () => { let n = 0; try { for (let i = 1; i <= 90; i++) if (localStorage.getItem("voicelines-V" + String(i).padStart(3, "0")) === "1") n++; } catch (e) {} return n + " of 90 batches recorded (counted on this phone)"; } },
  "recording-letter-sounds.html": { icon: "🔤", title: "Letter-sound scripts", does: "Record the letter and phonics sounds, batch by batch.", cta: "Record the letter sounds" },
  "recording-your-voice.html": { icon: "🗣️", title: "Your voice sample", does: "Record a clean sample of your voice.", cta: "Open the voice sample" },
  "letters-words.html": { icon: "✉️", title: "Letters home words", does: "Read the draft words and tell us what to change.", cta: "Read the words", isNew: true },
  "stories.html": { icon: "📖", title: "Story Path stories", does: "Read the stories and tell us what to change.", cta: "Read the stories" },
  "app-icon.html": { icon: "🎨", title: "App icon options", does: "Look at options A to F and tell us your pick.", cta: "Pick the icon" },
  "smidgeon-voice.html": { icon: "🐦", title: "Smidgeon's new voice", does: "Listen to the voice options.", cta: "Open the voice page" },
  "promo/index.html": { icon: "📣", title: "Promo kit", does: "Ready-made images for Instagram, Facebook groups and email.", cta: "Open the promo kit", isNew: true },
};
function linkBox(url, o = {}) {
  const u0 = safeUrl(url); if (!u0) return "";
  const u = local(u0);
  const p = PAGE_INFO[u] || { icon: "🔗", title: o.label || o.title || "Open it", does: o.label ? "" : "A page made for this task.", cta: "Open the page" };
  const st = p.status ? p.status() : "";
  const ext = isExt(u);
  return `<div class="lk"><div class="ic" aria-hidden="true">${p.icon}</div>
    <div class="lt">${esc(o.label && !PAGE_INFO[u] ? o.label : p.title)}${p.isNew ? ' <span class="new">New</span>' : ""}</div>
    ${p.does ? `<p class="ld">${esc(p.does)}</p>` : ""}${st ? `<div class="ls">${esc(st)}</div>` : ""}
    <a class="cta" href="${esc(href(u))}"${ext ? ' target="_blank" rel="noopener"' : ""}>${esc(p.cta)}</a></div>`;
}

/* ---------- cards ---------- */
function statusTag(t) {
  if (t.status === "done") return '<span class="tag done">Done</span>';
  if (t.status === "later") return '<span class="tag">Later</span>';
  // Tester notes are Seth's triage pool: a neutral tag, so magenta "Needs you" stays for real asks.
  if (isFeedback(t)) return '<span class="tag">To triage</span>';
  if (who === "all") return `<span class="tag">Waiting on ${esc(t.for === "Both" ? "both" : t.for)}</span>`;
  if (t.for === who || t.for === "Both") return '<span class="tag needs">Needs you</span>';
  return `<span class="tag">Waiting on ${esc(t.for)}</span>`;
}
function card(t) {
  const el = document.createElement("article");
  const isDone = t.status === "done";
  el.className = "card task" + (isDone ? " done" : "");
  const link = safeUrl(t.link);
  const quotes = (t.quotes || []).map(q => `<blockquote class="quote"><span class="qt"></span><small>${esc(q.who)} · ${esc(q.build)} · ${esc(q.date)}</small></blockquote>`).join("");
  const facts = t.relevant || t.fix ? `<div class="facts">
      ${t.relevant ? `<div><b>Still relevant?</b> <span class="f-rel"></span></div>` : ""}
      ${t.fix ? `<div><b>Recommended fix:</b> <span class="f-fix"></span></div>` : ""}</div>` : "";
  const mark = isDone ? (t.closed ? t.closed
    : t.doneBy ? `Marked done by ${t.doneBy}${t.doneAt ? " · " + when(t.doneAt) : ""}` : (t.doneAt ? "Done " + fmt(t.doneAt) : "")) : "";
  el.innerHTML = `
    <div class="tags">${statusTag(t)}${t.priority === "high" && !isDone ? '<span class="tag">High</span>' : ""}
      <span class="meta">${esc(KIND[t.kind] || t.kind || "")} · added ${esc(fmt(t.added))}</span></div>
    <div class="title"></div>
    ${quotes}
    <div class="detail"></div>
    ${facts}
    ${t.action && !isDone && t.status !== "later" ? `<div class="call">${t.for === "Seth" ? "Seth" : "Your call"}: <span class="f-act"></span></div>` : ""}
    ${link ? linkBox(link, { title: t.title }) : ""}
    ${t.answer ? `<div class="detail"><b>Answer:</b> <span class="ans"></span></div>` : ""}
    ${mark ? `<div class="donemark">✓ <span class="f-mark"></span></div>` : ""}
    ${!isDone ? `<details class="reply"><summary>Reply or mark done</summary>
      <form><label class="chk"><input type="checkbox" name="done"> This is done</label>
      <textarea name="note" placeholder="Your answer, note or link…" aria-label="Your reply"></textarea>
      <div class="tags"><button class="btn" type="submit">Send</button><span class="saved" role="status"></span></div></form></details>`
      : `<div class="tags"><button class="btn ghost reopen" type="button">Reopen</button><span class="saved" role="status"></span></div>`}`;
  el.querySelector(".title").textContent = t.title || "";
  el.querySelector(".detail").textContent = t.detail || "";
  el.querySelectorAll(".quote .qt").forEach((n, i) => { n.textContent = "“" + ((t.quotes || [])[i] || {}).text + "”"; });
  const set = (sel, v) => { const n = el.querySelector(sel); if (n) n.textContent = v || ""; };
  set(".f-rel", t.relevant); set(".f-fix", t.fix); set(".f-act", t.action); set(".f-mark", mark);
  if (t.answer) el.querySelector(".ans").textContent = t.answer;
  if (!t.detail) el.querySelector(".detail").remove();
  const f = el.querySelector("form");
  if (f) f.addEventListener("submit", e => send(e, t, f));
  const re = el.querySelector(".reopen");
  if (re) re.addEventListener("click", () => reopen(t, re));
  return el;
}
async function reopen(t, btn) {
  const out = btn.nextElementSibling;
  out.textContent = "Sending…";
  try {
    await sendDeskReply({ task: t.id, title: t.title, from: me, done: "reopen", note: "" });
    ticks[t.id] = { status: "open", by: me, at: new Date().toISOString() }; store.set("deskTicks", ticks);
    renderPage();
  } catch (err) { out.classList.add("err"); out.textContent = "Couldn't send from here. Tell your Claude instead."; }
}
async function send(e, t, f) {
  e.preventDefault();
  const out = f.querySelector(".saved");
  const note = f.note.value.trim(), done = f.done.checked;
  out.classList.remove("err");
  if (!note && !done) { out.classList.add("err"); out.textContent = "Add a note or tick done first."; return; }
  out.textContent = "Sending…";
  try {
    await sendDeskReply({ task: t.id, title: t.title, from: me, done: done ? "yes" : "no", note });
    if (done) { ticks[t.id] = { status: "done", by: me, at: new Date().toISOString() }; store.set("deskTicks", ticks); renderPage(); return; }
    out.textContent = "Sent."; f.reset();
  } catch (err) { out.classList.add("err"); out.textContent = "Couldn't send from here. Tell your Claude instead."; }
}

/* ---------- asks: filter and sort ---------- */
const forWho = t => who === "all" || t.for === who || t.for === "Both";
const rank = k => { const i = KIND_RANK.indexOf(k); return i < 0 ? 99 : i; };
const sortAsks = (a, b) => (b.priority === "high") - (a.priority === "high") || rank(a.kind) - rank(b.kind) ||
  (a.order ?? 99) - (b.order ?? 99) || String(a.added || "").localeCompare(String(b.added || ""));
const allTasks = () => (desk.tasks || []).map(withTicks);
const openAsks = () => allTasks().filter(t => !isFeedback(t) && t.status === "open" && forWho(t)).sort(sortAsks);
const openFeedback = () => allTasks().filter(t => isFeedback(t) && t.status === "open");

/* ---------- header and footer ---------- */
function buildHeader() {
  const cur = PAGE === "sub" ? "resources" : PAGE;
  const crumb = PAGE === "sub" ? `<div class="dk-crumb"><div class="dk-crumb-in"><a href="${ROOT}resources.html">← Resources</a><span aria-hidden="true">›</span><span class="dk-here" aria-current="page"></span></div></div>` : "";
  const top = $("dk-top");
  top.innerHTML = `<div class="dk-bar"><a class="dk-mark" href="${ROOT}index.html">Smidgeon Desk</a>
    <div class="dk-seg" role="group" aria-label="Show the Desk for">
      ${[["Jennie", "Jennie"], ["Seth", "Seth"], ["all", "Everyone"]].map(([v, l]) => `<button type="button" data-who="${v}" aria-pressed="${who === v}">${l}</button>`).join("")}
    </div>
    <button class="dk-btn dk-ghost" type="button" id="dk-noteBtn">Send a note</button></div>
    <nav aria-label="Desk pages"><div class="dk-nav-in">${NAV.map(([h, l, k]) => `<a href="${ROOT}${h}"${k === cur ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</div></nav>${crumb}
    <dialog class="dk-dlg" id="dk-noteDlg" aria-labelledby="dk-noteH"><form id="dk-gf" method="dialog">
      <h2 id="dk-noteH">Send a note</h2>
      <textarea id="dk-gfNote" name="note" placeholder="Write your note…" aria-label="Your note" required></textarea>
      <div class="dk-acts"><button class="dk-btn" type="submit" id="dk-gfSend">Send</button><button class="dk-btn dk-ghost" type="button" id="dk-gfClose">Close</button><span class="dk-saved" id="dk-gfSaved" role="status" aria-live="polite"></span></div>
    </form></dialog>`;
  const here = top.querySelector(".dk-here"); if (here) here.textContent = document.body.dataset.crumb || document.title.split("·")[0].trim();
  top.querySelectorAll(".dk-seg button").forEach(b => b.addEventListener("click", () => {
    who = b.dataset.who; store.set("deskTab", who);
    if (who !== "all") { me = who; store.set("deskMe", me); }
    top.querySelectorAll(".dk-seg button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    if (desk) renderPage();
  }));
  const dlg = $("dk-noteDlg"), note = $("dk-gfNote"), sendB = $("dk-gfSend"), saved = $("dk-gfSaved");
  try { note.value = localStorage.getItem("deskFeedbackDraft") || ""; } catch (e) {}
  note.addEventListener("input", () => { try { localStorage.setItem("deskFeedbackDraft", note.value); } catch (e) {} });
  $("dk-noteBtn").addEventListener("click", () => { saved.textContent = ""; dlg.showModal(); note.focus(); });
  $("dk-gfClose").addEventListener("click", () => dlg.close());
  $("dk-gf").addEventListener("submit", async ev => {
    ev.preventDefault();
    const text = note.value.trim();
    if (!text) { note.focus(); return; }
    sendB.disabled = true; saved.classList.remove("dk-err"); saved.textContent = "Sending…";
    try {
      await sendDeskReply({ task: "general-feedback", title: "General feedback", from: me, done: "", note: text });
      note.value = ""; try { localStorage.removeItem("deskFeedbackDraft"); } catch (e) {}
      saved.textContent = "Sent to Seth. Thank you!";
    } catch (e) { saved.classList.add("dk-err"); saved.textContent = "Couldn't send. Your words are kept here."; }
    finally { sendB.disabled = false; }
  });
}
const RULES = ["Each Claude reads this Desk at the start of a Smidgeon session and says what's new from the other side.",
  "Decisions are only marked made when the person has said so. Drafts say they're drafts.",
  "New asks become tasks, with who they're for. Finished work gets a log line, newest first.",
  "Longer material (copy rewrites, specs, stories) lives in its own doc, linked from the task or log.",
  'Say "check the Desk" or "log this to the Desk" and your Claude does the rest.'];
function summaryText() {
  const open = allTasks().filter(t => !isFeedback(t) && t.status === "open");
  return `Smidgeon Desk (updated ${desk.updated})\n\nWhere the app is now:\n${(desk.app && desk.app.summary) || ""}\n\nOpen asks:\n` +
    open.map(t => `- [${t.for} · ${KIND[t.kind] || t.kind}] ${t.title}: ${t.detail || ""}`).join("\n") +
    `\n\nRecent log:\n` + (desk.log || []).slice(0, 6).map(r => `- ${r.date} ${r.from}: ${r.text}`).join("\n");
}
function buildFooter() {
  if (PAGE === "sub") return;
  const wasOpen = !!document.querySelector("#dk-how[open]");
  const owners = (desk && desk.owners || []).map(o => `<div class="card"><b>${esc(o.who)}</b><p>Decides: ${esc(o.decides)}</p><p>Sends: ${esc(o.sends)}</p></div>`).join("");
  $("foot").innerHTML = `<div class="in"><details class="fold" id="dk-how"${wasOpen ? " open" : ""}><summary>How we work</summary>
    <div class="owners">${owners}</div><ol style="margin:0 0 12px;padding-left:20px">${RULES.map(r => `<li>${esc(r)}</li>`).join("")}</ol></details>
    <div class="copy-row"><button class="btn ghost" type="button" id="copyBtn">Copy a summary for your Claude</button><span class="saved" id="copied" role="status"></span></div>
    <div class="links"><a class="more" href="archive.html">Archive</a></div>
    <p>${desk ? `Last updated ${esc(fmt(desk.updated))} by ${esc(desk.updatedBy || "a Claude")}.` : ""}</p></div>`;
  $("copyBtn").addEventListener("click", async () => {
    const out = $("copied");
    if (!desk) { out.textContent = "Still loading."; return; }
    try { await navigator.clipboard.writeText(summaryText()); out.classList.remove("err"); out.textContent = "Copied. Paste it into a chat with your Claude."; }
    catch (e) { out.classList.add("err"); out.textContent = "Copy didn't work here."; }
  });
}

/* ---------- feedback roll-up ---------- */
const TOPICS = [  // checked in order against the note's title, then its quote text
  ["Rooftop Hop", /rooftop|roof top|dice|rest stop|last (building|stop)/i],
  ["Smidgeon's voice and letter sounds", /voice|pronounc|letter sounds?|consonant|sounds? (model|not)|say.{0,12}(out loud|aloud)|read his|inflection|'t' and 'p'|‘t’ and ‘p’/i],
  ["Smidgeon's look and movement", /wing|mouth|fly|land|art |graphic|visual|hip|pigeon|animation/i],
  ["Coins and rewards", /coin|achievement|celebrat|reward/i],
  ["Calls and texts", /call|phone|ring|facetime|opening text|text for|calm/i],
  ["Subscription", /subscription|paywall|bottom sheet|promos/i],
  ["Journal and calendar", /journal|calendar|progress/i],
  ["Songs and mantras", /mantra|song|music|rhythm|calming sounds?/i],
  ["Parent guides and prompts", /parents?|print ?outs?|master list|scripts and prompts|guide|rose, bud/i],
  ["Stories", /story|stories|rain|leaves|repeated/i],
  ["Games and activities", /game|match the pix|repeat|goal|activity|counting|breadcrumbs|1:1|journey/i],
  ["Buttons and navigation", /banner|cta|map|transition|stop object|screen/i],
];
function topicOf(t) {
  if (t.cluster) return t.cluster;
  const title = t.title || "", body = (t.quotes || []).map(q => q.text).join(" ");
  for (const txt of [title, body]) for (const [name, re] of TOPICS) if (re.test(txt)) return name;
  return areaOf(t);
}
function feedbackClusters() {
  const map = new Map();
  for (const t of openFeedback().filter(t => (t.quotes || []).length)) {
    const k = topicOf(t); if (!map.has(k)) map.set(k, []);
    map.get(k).push(t);
  }
  const rows = [...map].map(([name, tasks]) => {
    const quotes = tasks.flatMap(t => t.quotes.map(q => ({ ...q, date: q.date || t.added || "" })));
    const latest = quotes.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    const own = ["Seth", "Jennie"].filter(n => quotes.some(q => q.who === n));
    return { name, count: quotes.length, latest, own, quotes };
  });
  return rows.sort((a, b) => (b.own.length > 0) - (a.own.length > 0) || b.count - a.count || String(b.latest.date).localeCompare(String(a.latest.date)));
}
const clusterTags = c => `<span class="tag">${c.count} ${c.count === 1 ? "note" : "notes"}</span>${c.own.map(n => `<span class="tag">From ${esc(n)}</span>`).join("")}`;

/* ---------- Home ---------- */
function greeting() {
  if (who === "all") return "Hello";
  const h = new Date().getHours();
  return `Good ${h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"}, ${who}`;
}
function renderHome() {
  const asks = openAsks(), top = asks.slice(0, 5);
  const main = $("main");
  main.innerHTML = `<div class="page"><div class="hero" role="img" aria-label="Smidgeon perched on the mailbox beside the big tree"><div class="hb"><img class="hp" alt=""><img class="ht" alt=""><div class="hbird"><canvas width="538" height="432"></canvas></div></div></div><h1>${esc(greeting())}</h1>
    <section class="stack" aria-labelledby="h-subs"><h2 id="h-subs">Subscribers</h2><div class="card" id="tally"><p class="tally-off">Loading…</p></div></section>
    <div class="cols">
    <section class="stack" aria-labelledby="h-needs"><h2 class="needs" id="h-needs">${who === "all" ? "Open asks" : "Needs you"}</h2><div class="stack" id="needs"></div></section>
    <div class="stack">
      <section class="stack" aria-labelledby="h-fb"><h2 id="h-fb">Top feedback</h2><div class="card" id="fb"></div></section>
      <section class="stack" aria-labelledby="h-up"><h2 id="h-up">Latest updates</h2><div class="card" id="upd"></div></section>
    </div></div></div>`;
  initHero();
  const needs = $("needs");
  if (!top.length) needs.innerHTML = '<div class="card"><p class="empty">Nothing waiting for you.</p></div>';
  top.forEach(t => needs.append(card(t)));
  if (asks.length) { const a = document.createElement("a"); a.className = "more"; a.href = "todo.html"; a.textContent = `See all ${asks.length} on To do →`; needs.append(a); }
  const cl = feedbackClusters().slice(0, 5);
  $("fb").innerHTML = (cl.length ? `<div class="rows">${cl.map(c => `<div class="row"><div class="rt"><span>${esc(c.name)}</span>${clusterTags(c)}</div>
      <p>“${esc(clip(c.latest.text, 120))}”</p><span class="meta">${esc(c.latest.who)} · ${esc(c.latest.date)}</span></div>`).join("")}</div>`
    : '<p class="empty">No feedback waiting.</p>') + '<a class="more" href="feedback.html">All feedback →</a>';
  const log = (desk.log || []).slice().sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 3);
  $("upd").innerHTML = (log.length ? log.map(r => `<div class="log-row"><span class="meta">${esc(fmt(r.date))} · ${esc(r.from)}</span><p>${esc(clip(r.text, 220))}</p></div>`).join("") : '<p class="empty">Nothing logged yet.</p>') +
    '<a class="more" href="updates.html">See all →</a>';
  loadTally($("tally"), false);
}
/* ---------- Home hero: calm banner, Smidgeon idle on the mailbox (ported from the marketing site, idle only) ---------- */
const HERO_M = { tilt: { n: 26, fw: 194, fh: 227, cols: 21, fps: 12, ox: 172, oy: 181 }, fluff: { n: 48, fw: 494, fh: 385, cols: 8, fps: 12, ox: 43, oy: 31 }, look: { n: 23, fw: 227, fh: 235, cols: 18, fps: 12, ox: 160, oy: 173 } };
const HERO_BOX = [538, 432], HERO_FX = .554, HERO_FY = .9347, HERO_BH = .19;
const HERO_TREE = { autumn: [43.35, 14.97, 24.06], winter: [44.69, 15.69, 23.00], spring: [43.53, 14.91, 24.02], summer: [43.35, 14.78, 24.27], night: [43.71, 14.97, 23.91] };
const HERO_PERCH = { d: [.41, .328], winter: [.40, .33] };
const heroSheets = {};
let heroRun = 0;
function heroSeason() {
  if (matchMedia("(prefers-color-scheme: dark)").matches) return "night";
  const m = new Date().getMonth();
  return m === 11 || m < 2 ? "winter" : m < 5 ? "spring" : m < 8 ? "summer" : "autumn";
}
function heroSheet(k) { return heroSheets[k] || (heroSheets[k] = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = "assets/hero/smi-" + k + ".webp"; })); }
function initHero() {
  const run = ++heroRun, hero = document.querySelector(".hero");
  if (!hero) return;
  const hb = hero.querySelector(".hb"), plate = hero.querySelector(".hp"), tree = hero.querySelector(".ht"), bird = hero.querySelector(".hbird"), cv = bird.querySelector("canvas"), ctx = cv.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function place() {
    const s = hero.dataset.s, w = hb.clientWidth, p = HERO_PERCH[s] || HERO_PERCH.d;
    const h = HERO_BH * w, cw = h * HERO_BOX[0] / HERO_BOX[1];
    cv.style.width = cw + "px"; cv.style.height = h + "px"; cv.style.left = (-HERO_FX * cw) + "px"; cv.style.top = (-HERO_FY * h) + "px";
    bird.style.left = (p[0] * w) + "px"; bird.style.top = (p[1] * w) + "px";
  }
  function season() {
    const s = heroSeason(), t = HERO_TREE[s];
    hero.dataset.s = s;
    plate.src = "assets/hero/d-" + s + "-1280.jpg"; tree.src = "assets/hero/d-tree-" + s + ".webp";
    tree.style.cssText = `left:${t[0]}%;top:${t[1]}%;width:${t[2]}%`;
    place();
  }
  season();
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (run === heroRun) season(); });
  window.addEventListener("resize", () => { if (run === heroRun) place(); });
  const draw = (k, i) => { const m = HERO_M[k], img = heroSheets[k].img; if (!img) return; ctx.clearRect(0, 0, HERO_BOX[0], HERO_BOX[1]); ctx.drawImage(img, (i % m.cols) * m.fw, Math.floor(i / m.cols) * m.fh, m.fw, m.fh, m.ox, m.oy, m.fw, m.fh); };
  const ready = k => heroSheet(k).then(i => { heroSheets[k].img = i; return i; });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const play = k => new Promise(r => { const m = HERO_M[k], fd = 1000 / m.fps; let t0 = 0;
    const f = now => { if (run !== heroRun) return r(); if (!t0) t0 = now; const i = Math.floor((now - t0) / fd); if (i >= m.n) { draw(k, 0); return r(); } draw(k, i); requestAnimationFrame(f); }; requestAnimationFrame(f); });
  Promise.all([ready("look"), ready("tilt"), ready("fluff")]).then(async () => {
    if (run !== heroRun) return;
    draw("look", 0);
    if (reduce) return;
    while (run === heroRun) {
      await sleep(1800); if (document.hidden) continue; await play("tilt");
      await sleep(2600); if (document.hidden) continue; await play("fluff");
      await sleep(2200); if (document.hidden) continue; await play("look");
    }
  });
}

/* ---------- subscriber figures ---------- */
async function fetchTally() {
  const r = await fetch(TALLY_URL, { cache: "no-store" });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
const num = v => (Number.isFinite(v) ? v : 0);
async function loadTally(box, full) {
  try {
    const d = await fetchTally(), a = d.active || {};
    const upd = d.lastUpdated ? new Date(d.lastUpdated).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "";
    const since = d.countingSince ? "Counting since " + fmt(String(d.countingSince).slice(0, 10)) + "." : "Counting starts with the first subscription.";
    const cell = (v, l) => `<div><b>${num(v)}</b><span>${l}</span></div>`;
    box.innerHTML = `<div class="tally">${cell(a.monthly, "Monthly")}${cell(a.annual, "Annual")}${cell(d.newThisWeek, "New in 7 days")}${cell(d.autoRenewOff, "Cancellations")}${cell(d.expires, "Expired")}${cell(d.refunds, "Refunds")}${cell(d.renewals, "Renewals")}</div>
      <p class="meta">${esc(since)}${upd ? " Updated " + esc(upd) + "." : ""}</p><a class="more" href="numbers.html">More on Numbers →</a>`;
  } catch (e) { box.innerHTML = '<p class="tally-off">Not connected yet.</p><a class="more" href="numbers.html">More on Numbers →</a>'; }
}

/* ---------- To do ---------- */
const todoFilter = { area: "All", kind: "All" };
const FILTER_KINDS = ["decide", "record", "approve", "write", "review", "do", "refine"];
const chip = (f, grp, v, l) => `<button type="button" class="chip" data-g="${grp}" data-v="${esc(v)}" aria-pressed="${f[grp] === v}">${esc(l)}</button>`;
function renderTodo() {
  const base = allTasks().filter(t => !isFeedback(t) && forWho(t) && (t.status === "open" || t.status === "later"));
  const areas = [...new Set(base.map(t => t.area || "Other"))];
  if (todoFilter.area !== "All" && !areas.includes(todoFilter.area)) todoFilter.area = "All";
  const pass = t => (todoFilter.area === "All" || (t.area || "Other") === todoFilter.area) && (todoFilter.kind === "All" || t.kind === todoFilter.kind);
  const open = base.filter(t => t.status === "open" && pass(t)).sort(sortAsks), later = base.filter(t => t.status === "later" && pass(t));
  $("main").innerHTML = `<div class="page"><h1>To do</h1>
    <div class="filters"><div class="chips" role="group" aria-label="Area">${chip(todoFilter, "area", "All", "All areas")}${areas.map(a => chip(todoFilter, "area", a, a)).join("")}</div>
    <div class="chips" role="group" aria-label="Kind of ask">${chip(todoFilter, "kind", "All", "All kinds")}${FILTER_KINDS.map(k => chip(todoFilter, "kind", k, KIND[k] || k)).join("")}</div></div>
    <div class="stack" id="groups"></div><div id="laterBox"></div>
    <a class="more" href="archive.html">Finished asks are in the Archive →</a></div>`;
  $("main").querySelectorAll(".chip").forEach(b => b.addEventListener("click", () => { todoFilter[b.dataset.g] = b.dataset.v; renderTodo(); }));
  const g = $("groups");
  if (!open.length) g.innerHTML = '<div class="card"><p class="empty">Nothing here right now.</p></div>';
  for (const area of [...new Set(open.map(t => t.area || "Other"))]) {
    const sec = document.createElement("section"); sec.className = "group";
    sec.innerHTML = `<h2>${esc(area)}</h2>`;
    open.filter(t => (t.area || "Other") === area).forEach(t => sec.append(card(t)));
    g.append(sec);
  }
  if (later.length) {
    const d = document.createElement("details"); d.className = "fold";
    d.innerHTML = `<summary>Later (${later.length})</summary>`;
    const s = document.createElement("div"); s.className = "stack"; s.style.marginTop = "8px";
    later.forEach(t => s.append(card(t))); d.append(s); $("laterBox").append(d);
  }
}

/* ---------- Feedback ---------- */
const fbFilter = { area: "All" };
function renderFeedback() {
  const cards = openFeedback();
  const cl = feedbackClusters();
  const areaCount = new Map();
  cards.forEach(t => areaCount.set(areaOf(t), (areaCount.get(areaOf(t)) || 0) + 1));
  const areas = [...areaCount].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(x => x[0]);
  if (fbFilter.area !== "All" && !areas.includes(fbFilter.area)) fbFilter.area = "All";
  $("main").innerHTML = `<div class="page"><h1>Feedback</h1>
    <section class="stack" aria-labelledby="h-fb"><h2 id="h-fb">Top feedback</h2><div class="card" id="fb"></div></section>
    <section class="stack" aria-labelledby="h-all"><h2 id="h-all">Every open note</h2>
      <div class="filters"><div class="chips" role="group" aria-label="Area">${chip(fbFilter, "area", "All", "All areas")}${areas.map(a => chip(fbFilter, "area", a, a)).join("")}</div></div>
      <div class="stack" id="groups"></div></section>
    <a class="more" href="archive.html">Finished feedback is in the Archive →</a></div>`;
  $("fb").innerHTML = cl.length ? `<div class="rows">${cl.map(c => `<details class="fold crow"><summary><span class="sum"><span class="rt"><span>${esc(c.name)}</span>${clusterTags(c)}</span>
      <span class="meta">Latest: ${esc(c.latest.who)} · ${esc(c.latest.date)}</span></span></summary>
      <div class="cq">${c.quotes.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).map(q => `<blockquote class="quote"><span class="qt">“${esc(q.text)}”</span><small>${esc(q.who)} · ${esc(q.build)} · ${esc(q.date)}</small></blockquote>`).join("")}</div></details>`).join("")}</div>`
    : '<p class="empty">No feedback waiting.</p>';
  $("main").querySelectorAll(".chip").forEach(b => b.addEventListener("click", () => { fbFilter[b.dataset.g] = b.dataset.v; renderFeedback(); }));
  const g = $("groups");
  const shown = cards.filter(t => fbFilter.area === "All" || areaOf(t) === fbFilter.area);
  if (!shown.length) g.innerHTML = '<div class="card"><p class="empty">No open feedback.</p></div>';
  for (const area of areas.filter(a => fbFilter.area === "All" || a === fbFilter.area)) {
    const sec = document.createElement("section"); sec.className = "group";
    sec.innerHTML = `<h3>${esc(area)}</h3>`;
    shown.filter(t => areaOf(t) === area).sort((a, b) => String(b.added || "").localeCompare(String(a.added || "")) || (a.order ?? 99) - (b.order ?? 99)).forEach(t => sec.append(card(t)));
    g.append(sec);
  }
}

/* ---------- Resources ---------- */
const RES_GROUPS = ["Share", "Record", "Reference"];
function renderResources() {
  const items = desk.resources || [];
  const groups = [...RES_GROUPS, ...new Set(items.map(r => r.group).filter(g => g && !RES_GROUPS.includes(g)))];
  const html = groups.map(g => {
    const rows = items.filter(r => (r.group || "Reference") === g && safeUrl(r.url)).map(r => {
      const u = local(r.url), p = PAGE_INFO[u] || {}, st = p.status ? p.status() : "";
      return `<a class="rrow" href="${esc(href(u))}"${isExt(u) ? ' target="_blank" rel="noopener"' : ""}><span class="ic" aria-hidden="true">${r.icon || p.icon || "📄"}</span>
        <span class="rt2"><span class="rn">${esc(r.title || p.title)}${r.isNew ? ' <span class="new">New</span>' : ""}</span><span class="rb">${esc(r.blurb || p.does || "")}</span>${st ? `<span class="rst">${esc(st)}</span>` : ""}</span>
        <span class="open">Open</span></a>`;
    }).join("");
    return rows ? `<section class="rgroup"><h3>${esc(g)}</h3>${rows}</section>` : "";
  }).join("");
  $("main").innerHTML = `<div class="page"><h1>Resources</h1>${html || '<p class="empty">Nothing here yet.</p>'}</div>`;
}

/* ---------- Updates ---------- */
function renderUpdates() {
  const log = (desk.log || []).slice().sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const months = [...new Set(log.map(r => String(r.date || "").slice(0, 7)))];
  const app = desk.app || {};
  $("main").innerHTML = `<div class="page"><h1>Updates</h1>
    <section class="stack" aria-labelledby="h-app"><h2 id="h-app">Where the app is now</h2><div class="card stack">
      ${app.version ? `<div class="tags"><span class="tag">${esc(app.version)}</span></div>` : ""}<p class="pre" id="appSum"></p></div></section>
    <section class="stack" aria-labelledby="h-log"><h2 id="h-log">What changed</h2><div class="stack" id="months"></div></section></div>`;
  $("appSum").textContent = app.summary || "Not written yet.";
  const box = $("months");
  if (!log.length) box.innerHTML = '<div class="card"><p class="empty">Nothing logged yet.</p></div>';
  for (const m of months) {
    const sec = document.createElement("section"); sec.className = "month";
    sec.innerHTML = `<h3 class="mh" style="font:700 13px/18px var(--body);letter-spacing:.06em;text-transform:uppercase;color:var(--soft);margin:8px 0 0">${esc(m ? monthName(m) : "Undated")}</h3>`;
    const c = document.createElement("div"); c.className = "card";
    log.filter(r => String(r.date || "").slice(0, 7) === m).forEach(r => {
      const row = document.createElement("div"); row.className = "log-row";
      row.innerHTML = `<span class="meta"></span><p class="pre"></p>`;
      row.querySelector(".meta").textContent = `${fmt(r.date)} · ${r.from || ""}`;
      row.querySelector("p").textContent = r.text || "";
      c.append(row);
    });
    sec.append(c); box.append(sec);
  }
}

/* ---------- Numbers ---------- */
async function renderNumbers() {
  $("main").innerHTML = `<div class="page"><h1>Numbers</h1>
    <section class="stack" aria-labelledby="h-subs"><h2 id="h-subs">Subscribers</h2><div class="card" id="nums"><p class="tally-off">Loading…</p></div></section>
    <section class="stack" aria-labelledby="h-soon"><h2 id="h-soon">Coming</h2><div class="card"><p class="empty">Weekly App Store figures (downloads, sessions and so on) will land here once the App Store Connect report is switched on.</p></div></section></div>`;
  const box = $("nums");
  try {
    const d = await fetchTally(), a = d.active || {};
    const total = Number.isFinite(d.activeTotal) ? d.activeTotal : Number.isFinite(a.total) ? a.total : num(a.monthly) + num(a.annual);
    const upd = d.lastUpdated ? new Date(d.lastUpdated).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "";
    const rows = [
      [total, "Active subscribers", "Everyone with a paid subscription running right now, monthly and annual together."],
      [a.monthly, "Monthly", "Active on the monthly plan."],
      [a.annual, "Annual", "Active on the annual plan."],
      [d.newToday, "New today", "Started a subscription today."],
      [d.newThisWeek, "New in 7 days", "Started a subscription in the last seven days."],
      [d.newSinceStart, "New since we began counting", "Every subscription started since the counting date below."],
      [d.renewals, "Renewals", "Paid subscriptions that renewed for another month or year."],
      [d.autoRenewOff, "Cancellations (auto-renew off)", "Turned auto-renew off. They keep access until the paid period ends, so this is an early warning."],
      [d.expires, "Expired", "Subscriptions that ended and were not renewed."],
      [d.refunds, "Refunds", "Subscriptions Apple refunded."]];
    box.innerHTML = `<div class="stats">${rows.map(([v, l, e]) => `<div class="stat"><b>${num(v)}</b><span class="sl">${esc(l)}</span><p>${esc(e)}</p></div>`).join("")}</div>
      <p class="meta" style="margin-top:12px">${d.countingSince ? "Counting since " + esc(fmt(String(d.countingSince).slice(0, 10))) + ". Anything earlier isn't included." : "Counting starts with the first subscription."}${upd ? " Updated " + esc(upd) + "." : ""} Active numbers are estimates.</p>`;
  } catch (e) { box.innerHTML = '<p class="tally-off">Not connected yet.</p>'; }
}

/* ---------- Archive ---------- */
const arch = { q: "", kind: "All" };
const doneKey = t => String(t.doneAt || t.updated || t.added || "");
function renderArchive() {
  $("main").innerHTML = `<div class="page"><h1>Archive</h1>
    <div class="filters"><input class="search" type="search" id="aq" placeholder="Search finished cards" aria-label="Search finished cards" value="${esc(arch.q)}">
    <div class="chips" role="group" aria-label="Show">${[["All", "All"], ["Asks", "Asks"], ["Feedback", "Feedback"]].map(([v, l]) => chip(arch, "kind", v, l)).join("")}</div></div>
    <div class="stack" id="alist"></div></div>`;
  $("main").querySelectorAll(".chip").forEach(b => b.addEventListener("click", () => { arch[b.dataset.g] = b.dataset.v; renderArchive(); }));
  $("aq").addEventListener("input", e => { arch.q = e.target.value; drawArchive(); });
  drawArchive();
}
function drawArchive() {
  const q = arch.q.trim().toLowerCase();
  const hay = t => [t.title, t.detail, t.answer, ...(t.quotes || []).map(x => x.text)].join(" ").toLowerCase();
  const list = allTasks().filter(t => t.status === "done" && forWho(t) &&
    (arch.kind === "All" || (arch.kind === "Feedback") === isFeedback(t)) && (!q || hay(t).includes(q)))
    .sort((a, b) => doneKey(b).localeCompare(doneKey(a)));
  const box = $("alist"); box.innerHTML = "";
  if (!list.length) { box.innerHTML = '<div class="card"><p class="empty">Nothing finished matches.</p></div>'; return; }
  const months = [...new Set(list.map(t => doneKey(t).slice(0, 7)))];
  for (const m of months) {
    const sec = document.createElement("section"); sec.className = "group";
    sec.innerHTML = `<h2>${esc(m ? monthName(m) : "Undated")}</h2>`;
    list.filter(t => doneKey(t).slice(0, 7) === m).forEach(t => sec.append(card(t)));
    box.append(sec);
  }
}

/* ---------- start ---------- */
const RENDER = { home: renderHome, todo: renderTodo, feedback: renderFeedback, resources: renderResources, updates: renderUpdates, numbers: renderNumbers, archive: renderArchive };
function renderPage() { if (RENDER[PAGE]) RENDER[PAGE](); buildFooter(); }
function oldHash() {
  const h = location.hash.replace(/^#/, "");
  const to = { "h-tasks": "todo.html", "h-log": "updates.html", "h-app": "updates.html", "h-res": "resources.html", "h-subs": "numbers.html" }[h];
  if (to) { location.replace(to); return true; }
  return false;
}
function afterHash() {
  const h = location.hash.replace(/^#/, "");
  if (h === "h-feedback") { history.replaceState(null, "", location.pathname + location.search); $("dk-noteBtn").click(); }
  else if (h === "h-how") { const d = $("dk-how"); if (d) { d.open = true; d.scrollIntoView(); } }
}
if (PAGE === "home" && oldHash()) return;
buildHeader();
if (PAGE === "sub") return;
buildFooter();
(async () => {
  try { const r = await fetch(DATA_URL, { cache: "no-store" }); if (r.ok) desk = await r.json(); } catch (e) {}
  if (!desk) { $("main").innerHTML = '<div class="page"><p class="empty">Couldn\'t load the Desk. Try reloading.</p></div>'; return; }
  renderPage();
  if (PAGE === "home") afterHash();
})();
})();
