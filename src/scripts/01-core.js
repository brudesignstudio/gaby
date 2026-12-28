/* ---------- Core: saved state, small helpers, toasts, the AI hand-off ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const REDUCED = matchMedia("(prefers-reduced-motion:reduce)").matches;
/* The Normal version: plain background, no map, nothing moving (09-plain.js). The default since 2026-12-27; typing Advanced or Normal in the chat switches, and the pick is kept. Her voice and voice commands only work in Advanced */
const plain = () => S.version === "normal";
/* Static in Settings: nothing moves. Until the person picks, their device's own reduce-motion setting decides. */
const still = () => plain() || (S.motion ? S.motion === "static" : REDUCED);
let DEMO = new URLSearchParams(location.search).has("demo");   // Sample data, held in memory only. Signing in as "Demo" also turns it on.
const KEY = "gaby.";
/* iPhone and iPad. An iPad calls itself a Mac, but no Mac has a touch screen. */
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const HOME_APP = navigator.standalone === true;   // opened from an icon on the iPhone's home screen
const IOS_SAFARI = IOS && !HOME_APP && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|GSA\//.test(navigator.userAgent);

/* Every saved thing and its empty shape. Loading always goes through these, so an old or damaged backup can't break a page. */
const SHAPES = {
  user: "", llm: "chatgpt", look: "brain", appView: "list", motion: "", version: "normal",
  cv: { file:"", text:"", extra:"", name:"", email:"", phone:"", city:"", link:"", auth:"US Citizen", showAuth:true },
  rig: { role:"", industry:"", location:"", bool:"", answer:"" },
  job: { company:"", title:"", url:"", about:"", jd:"", result:null, resume:"", checks:"", reply:"", appId:"", cover:false, letter:"", letterKey:"" },
  apps: [],
  sound: { voice:true, mic:false },
  backup: { on:true, time:"17:00", lastAt:0, changedAt:0, file:"", alerted:"", often:true, dirtyAt:0, nagAt:0 }   // dirtyAt: the first change since the last backup. nagAt: the last reminder
};
const APP_SHAPE = { id:"", company:"", title:"", url:"", date:"", stage:"applied", log:[], scores:null, about:"", jd:"", resume:"", letter:"", notes:"", next:"", salary:{ kind:"", low:"", high:"", amount:"" }, contacts:[], meets:[], prep:"" };
const shaped = (shape, v) => {
  const out = structuredClone(shape);
  if (v && typeof v === "object") for (const k in shape) if (v[k] != null && (shape[k] === null ? typeof v[k] === "object" : typeof v[k] === typeof shape[k])) out[k] = v[k];
  return out;
};
const cleanScores = s => s && ["fit", "niche", "hard"].every(k => Number.isFinite(s[k])) ? { fit:s.fit, niche:s.niche, hard:s.hard, avg:Number.isFinite(s.avg) ? s.avg : null } : null;
function cleanApp(a){
  const x = shaped(APP_SHAPE, a);
  x.id = /^[\w-]+$/.test(x.id) ? x.id : newId();
  if (!isDate(x.date)) x.date = today();
  if (!isDate(x.next)) x.next = "";
  // "Withdrew" was a status until 2026-12-27. Those jobs are closed, so they sit in Job Filled, with a note that says what really happened.
  const old = l => l?.stage === "withdrew" ? { ...l, stage:"filled" } : l;
  if (x.stage === "withdrew"){ x.stage = "filled"; x.notes = [x.notes.trim(), "I withdrew from this one."].filter(Boolean).join("\n"); }
  if (!STAGES[x.stage]) x.stage = "applied";
  x.salary = shaped(APP_SHAPE.salary, x.salary); if (!PAY[x.salary.kind]) x.salary.kind = "";
  for (const k of ["low", "high", "amount"]) x.salary[k] = money(x.salary[k]);
  x.log = Array.isArray(x.log) ? x.log.map(old).filter(l => l && STAGES[l.stage] && isDate(l.date)).map(l => ({ stage:l.stage, date:l.date })) : [];
  if (!x.log.length) x.log = [{ stage:x.stage, date:x.date }];
  x.scores = cleanScores(x.scores);
  x.contacts = Array.isArray(x.contacts) ? x.contacts.map(cleanPerson) : []; x.meets = Array.isArray(x.meets) ? x.meets.map(cleanMeet) : [];
  return x;
}
function cleanResult(r){
  const s = cleanScores(r); if (!s) return null;
  const words = v => typeof v === "string" ? v : "", list = v => Array.isArray(v) ? v.filter(x => typeof x === "string") : [];
  return { ...s, worth:typeof r.worth === "boolean" ? r.worth : null, verdict:words(r.verdict), why:{ fit:words(r.why?.fit), niche:words(r.why?.niche), hard:words(r.why?.hard) }, strengths:list(r.strengths), gaps:list(r.gaps), key:words(r.key) };
}
function normalize(name, v){
  if (name === "apps") return Array.isArray(v) ? v.map(cleanApp) : [];
  if (typeof SHAPES[name] === "string") return typeof v === "string" ? v : SHAPES[name];
  const out = shaped(SHAPES[name], v);
  if (name === "job"){
    out.result = cleanResult(out.result);
    if (out.result?.worth === null) out.result.worth = !!out.resume;   // saved before the AI gave its own verdict
  }
  return out;
}

const MEM = new Map();
const raw = {
  get: k => DEMO ? MEM.get(k) ?? null : localStorage.getItem(KEY + k),
  set: (k, v) => DEMO ? MEM.set(k, v) : localStorage.setItem(KEY + k, v)
};
const S = {};
function loadAll(){
  for (const name in SHAPES){ let v = null; try { v = JSON.parse(raw.get(name)); } catch(_){} S[name] = normalize(name, v); }
}
let fullWarned = false;
/* quiet: not something to undo, like noting that an event was added to a calendar */
function save(name, quiet){
  if (!quiet) HIST.mark(name);
  try {
    raw.set(name, JSON.stringify(S[name]));
    if (DATA.includes(name)){ const b = S.backup, now = Date.now(); if (b.changedAt <= b.lastAt || !b.dirtyAt) b.dirtyAt = now; b.changedAt = now; raw.set("backup", JSON.stringify(S.backup)); }
    fullWarned = false;
  } catch(_){
    if (!fullWarned) toast("This browser is out of room, so that change wasn't saved. Save a backup, then delete some old applications.", 7000);
    fullWarned = true;
  }
}

/* ---------- Dates, kept as YYYY-MM-DD in local time ---------- */
const DAY = 864e5;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = () => iso(new Date());
const fromISO = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const isDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && iso(fromISO(s)) === s;
const shift = (s, n) => { const d = fromISO(s); d.setDate(d.getDate() + n); return iso(d); };
const daysSince = s => Math.round((fromISO(today()) - fromISO(s)) / DAY);
const fmtDay = s => fromISO(s).toLocaleDateString("en-US", { weekday:"short", month:"short", day:"numeric", ...(s.slice(0, 4) !== today().slice(0, 4) && { year:"numeric" }) });
const dayName = s => ({ 0:"Today", 1:"Yesterday" }[daysSince(s)] || fmtDay(s));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const safeUrl = u => { try { const x = new URL(/^[a-z]+:/i.test(u) ? u : "https://" + u); return /^https?:$/.test(x.protocol) && x.hostname.includes(".") ? x.href : ""; } catch(_){ return ""; } };

let toastTimer;
function toast(msg, ms, act){
  const t = $("#toast"); t.textContent = msg;
  if (act){ const b = document.createElement("button"); b.type = "button"; b.className = "link"; b.textContent = act.label; b.onclick = () => { t.classList.remove("show"); act.fn(); }; t.append(" ", b); }
  // An open dialog covers everything outside it, so messages move inside while one is up
  (($("dialog[open]")) || document.body).append(t);
  t.classList.add("show"); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), ms || Math.max(2600, 1300 + msg.length * 50));
}

/* Copies before returning. An open dialog blocks everything outside it, so the box goes inside. */
function copyNow(text){
  const ta = document.createElement("textarea"), was = document.activeElement; ta.value = text; ta.readOnly = true; ta.style.cssText = "position:fixed;top:0;opacity:0;font-size:16px";
  ($("dialog[open]") || document.body).append(ta); ta.focus({ preventScroll:true }); ta.select(); ta.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand("copy"); } catch(_){} ta.remove(); was?.focus?.({ preventScroll:true }); return ok;
}
async function copyText(text){
  // On an iPhone the tap may open another app right away, so the copy has to be finished first
  if (IOS && copyNow(text)) return true;
  try { await navigator.clipboard.writeText(text); return true; } catch(_){ return copyNow(text); }
}
async function pasteInto(el){
  try { const t = await navigator.clipboard.readText(); if (!t.trim()){ toast("Your clipboard is empty"); return; } el.value = t; el.dispatchEvent(new Event("input", { bubbles:true })); }
  catch(_){ el.focus(); toast("This browser won't let G.A.B.Y. read the clipboard. " + (IOS ? "Touch and hold the box, then tap Paste." : "Paste with ⌘V or Ctrl+V.")); }
}
/* The boxes that hold an AI's answer. The answer stays in the box, saved, so it can be read over and edited; what's shown from it follows along.
   take(how): "paste" for a new answer, "type" while editing, "done" on leaving the box. whole(text): is this a complete answer by itself? Then pasting it replaces the old one. */
function answerBox(el, take, whole){
  el.addEventListener("input", e => take(/^(insertText|insertLineBreak|insertComposition|insertReplacement|delete|history)/.test(e.inputType || "") ? "type" : "paste"));
  el.addEventListener("change", () => take("done"));
  el.addEventListener("paste", e => { const t = e.clipboardData?.getData("text/plain") || ""; if (!el.value.trim() || !whole(t)) return; e.preventDefault(); el.value = t; el.dispatchEvent(new InputEvent("input", { bubbles:true, inputType:"insertFromPaste" })); });
}
function download(blob, name){
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e5);   // an iPhone asks before it downloads, so the file has to wait
}
/* Saves a file where the person can find it. On an iPhone or iPad that's the share sheet, where Save to Files can put it in any folder.
   Returns what happened: "saved", "asked" (an iPhone that can't share the file shows its Download question instead), "shared" or "" (cancelled) */
async function saveFile(blob, name){
  const file = new File([blob], name, { type:blob.type });
  if (IOS && navigator.canShare?.({ files:[file] })){
    try { await navigator.share({ files:[file] }); return "shared"; } catch(e){ if (e?.name === "AbortError") return ""; }
  }
  download(blob, name); return IOS ? "asked" : "saved";
}
const savedWords = (how, name) => ({ saved:`Saved “${name}” to your downloads`, asked:`Tap Download and “${name}” goes to Downloads in your Files app`, shared:`“${name}” is wherever you just sent it` })[how];
/* Hands an event to the calendar. Safari on an iPhone opens a calendar address as an event with an Add button; everywhere else it's a file to open. */
async function calendarFile(text, name){
  if (IOS_SAFARI){
    const a = document.createElement("a"); a.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(text); a.download = name; a.target = "_self"; document.body.append(a); a.click(); a.remove();
    toast("Tap Add to Calendar. If it downloads instead, open it from Downloads in your Files app.", 7000); return true;
  }
  const how = await saveFile(new Blob([text], { type:"text/calendar" }), name);
  if (how) toast(IOS ? "Open the file you saved to add it to your calendar" : "Open the downloaded file to add it to your calendar", 5000);
  return !!how;
}
const fileSafe = s => s.replace(/[\\/:*?"<>|\x00-\x1f]+/g, " ").replace(/\s+/g, " ").trim();

/* ---------- The AI hand-off ----------
   ask: the address that opens with a prompt already typed in. Only the short RIG prompt goes that way.
   Resumes never go in a web address; they go through the clipboard.
   app: on an iPhone or iPad, an address the installed app has registered, so iOS opens the app. Without the app it opens the website.
   ChatGPT's app doesn't answer to its plain home address. Copilot's app has no address for a new chat, so it opens the website. */
const LLMS = {
  chatgpt:{ name:"ChatGPT", by:"OpenAI", url:"https://chatgpt.com/", ask:"https://chatgpt.com/?q=", app:"https://chatgpt.com/#native" },
  claude:{ name:"Claude", by:"Anthropic", url:"https://claude.ai/new", ask:"https://claude.ai/new?q=" },
  copilot:{ name:"Copilot", by:"Microsoft", url:"https://copilot.microsoft.com/", ask:"https://copilot.microsoft.com/?q=" }
};
const llm = () => LLMS[S.llm] || LLMS.chatgpt;
const llmUrl = (L, prompt, ios = IOS) => prompt ? L.ask + encodeURIComponent(prompt) : ios && L.app || L.url;
function applyLLM(){ $$("[data-llm]").forEach(el => { el.textContent = llm().name; }); }
/* A link that opens the AI. The browser opens the tab itself, so popup blockers leave it alone; the copy happens in the same click. */
function handOff(link, { ready, prompt, inUrl }){
  const go = () => {
    const p = prompt(), L = llm();
    link.href = llmUrl(L, inUrl && p);
    copyText(p).then(ok => toast(!ok ? "Copying was blocked. Use Copy prompt only, then paste it in." : inUrl ? `Opening ${L.name} with your prompt. It's copied too, in case the box is empty.` : `Prompt copied. Paste it into ${L.name} and send.`, 5000));
    return link.href;
  };
  link.handOff = { ready, go };   // voice commands use this too
  link.addEventListener("click", e => ready() ? go() : e.preventDefault());
}
async function copyPrompt(ready, prompt){ if (ready()) toast(await copyText(prompt()) ? "Prompt copied" : "Copying was blocked by this browser."); }
const fill = (t, vars) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "").trim();
/* Pasting the prompt back instead of the answer is the easiest mistake to make, so it's caught by name */
const isOwnPrompt = t => /What I'm looking for\s+Role:|MY RESUME\s+"""|\{\{\w+\}\}/.test(t);
const answerText = t => String(t).replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ").replace(/\*\*|__/g, "");
