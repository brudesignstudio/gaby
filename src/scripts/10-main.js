/* ---------- Home, moving between pages, start-up ---------- */
const VIEWS = { home:renderHome, rig:renderRig, resume:renderCV, match:() => { renderJobIn(); renderMatch(); }, tracker:renderTracker };
/* G.A.B.Y. is the top of every page and the open section sits below her. Opening one glides down to it, and scrolling to the top brings her back */
function toSection(v, glide){
  const el = $("#view-" + v), smooth = glide && !still() && !TOUR.on;
  if (v === "home") scrollTo({ top:0, behavior:smooth ? "smooth" : "auto" }); else el.scrollIntoView({ block:"start", behavior:smooth ? "smooth" : "auto" });
}
const pageNow = () => { const v = location.hash.slice(1); return Object.hasOwn(VIEWS, v) ? v : "home"; };
function show(move = true){
  const v = pageNow(), glide = $("#view-home").offsetHeight && scrollY < $("#view-home").offsetHeight * .6;
  $$("dialog[open]").forEach(d => d.close());
  for (const k in VIEWS) $("#view-" + k).hidden = k !== v && (k !== "home" || plain());
  $$(".tabs a,.floats a").forEach(a => a.getAttribute("href") === "#" + v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  $(".tabs [aria-current]")?.scrollIntoView({ block:"nearest", inline:"center" });
  document.title = { home:"G.A.B.Y.", rig:"RIG | G.A.B.Y.", resume:"My Resume | G.A.B.Y.", match:"Job Match | G.A.B.Y.", tracker:"Applications | G.A.B.Y." }[v];
  if (v !== "home") renderHome(); VIEWS[v](); if (move) toSection(v, glide); if (v === "home") MIND.kick();
}
/* The one thing worth doing next, worked out from what's saved */
function nextStep(){
  const due = S.apps.filter(a => a.next && a.next <= today()), live = S.apps.filter(a => INTERVIEWING.includes(a.stage)), wk = S.apps.filter(a => weekStart(a.date) === weekStart(today())).length;
  if (!S.cv.text.trim()) return ["Let's start with your resume. Everything else builds on it.", "Add my resume", "resume"];
  const [soon] = S.apps.map(a => ({ a, m:nextMeet(a) })).filter(x => x.m && x.m.date <= shift(today(), 2)).sort((x, y) => meetStart(x.m) - meetStart(y.m));
  if (soon) return [`${MEETS[soon.m.kind]} with ${soon.a.company || soon.a.title} ${{ 0:"today", 1:"tomorrow" }[-daysSince(soon.m.date)] || "on " + fmtDay(soon.m.date)} at ${fmtTime(soon.m)}. Let's get you ready.`, "See my applications", "tracker"];
  if (due.length) return [`You have ${plural(due.length, "follow-up")} due${due.length === 1 ? `, with ${due[0].company || due[0].title}` : ""}.`, "See my applications", "tracker"];
  if (S.job.result?.worth && !S.apps.some(a => a.id === S.job.appId)) return [`${S.job.title || "That last job"}${S.job.company ? ` at ${S.job.company}` : ""} looks worth it. Ready to apply?`, "Open the job", "match"];
  if (!S.rig.bool) return ["Your resume is in. Next, let's find jobs worth your time.", "Build a job search", "rig"];
  return [`${wk ? `${plural(wk, "application")} this week` : "No applications yet this week"}${live.length ? `, and ${live.length} in interviews` : ""}. Found a job you like?`, "Score a job", "match"];
}
function renderHome(){
  renderPlain(); if (still()) WEB.start();
  const h = new Date().getHours(), part = h >= 5 && h < 12 ? "morning" : h >= 12 && h < 17 ? "afternoon" : "evening";
  $("#name-form").hidden = !!S.user; $("#home-next").hidden = !S.user; $("#acro").hidden = !!S.user; document.body.classList.toggle("new", !S.user);
  if (!S.user){ $("#hi").textContent = "Hi, I'm G.A.B.Y."; $("#hi-sub").textContent = "I help you find the right jobs, tell you which ones are worth applying to, and keep track of it all."; return; }
  const [line, label, to] = nextStep();
  $("#hi").textContent = `Good ${part}, ${S.user}.`; $("#hi-sub").textContent = line;
  $("#home-next").innerHTML = `<div class="row"><a class="btn primary" href="#${to}">${esc(label)}</a>${plain() && to !== "match" ? `<a class="btn" href="#match">Score a job</a>` : ""}</div>`;
}
$("#name-form").addEventListener("submit", e => { e.preventDefault(); const n = $("#name-in").value.trim(); if (!n){ $("#name-in").focus(); return; } if (isDemoName(n)){ $("#name-in").value = ""; openDemo(); return; } S.user = n; save("user"); renderHome(); MIND.kick(); say(`${$("#hi").textContent} ${$("#hi-sub").textContent}`); navigator.storage?.persist?.().catch(() => {}); });
$("#home-restore").addEventListener("click", () => { openSettings(); $("#bk-drop").scrollIntoView({ block:"center" }); $("#bk-file").focus(); });
function renderAll(move){ if (CHAT.desk !== DEMO){ closeChat(); resetChat(); } applyVersion(); applyLLM(); show(move); applyMotion(); }

loadAll();
if (DEMO){ seedDemo(); $("#demo-exit").hidden = false; }
HIST.reset();
addEventListener("hashchange", () => show());
// The link to the page you're already on brings you back to it
document.addEventListener("click", e => { const a = e.target.closest?.('a[href^="#"]'); if (a && a.getAttribute("href") === "#" + pageNow()){ e.preventDefault(); toSection(pageNow(), true); } });
history.scrollRestoration = "manual";
new ResizeObserver(() => document.documentElement.style.setProperty("--top", $("#top").offsetHeight + "px")).observe($("#top"));
document.documentElement.style.setProperty("--top", $("#top").offsetHeight + "px");
// A change in another tab shows up here, so two open tabs don't overwrite each other
addEventListener("storage", e => { if (DEMO) return; if (!e.key || e.key.startsWith(KEY)){ loadAll(); HIST.reset(); if (!document.activeElement?.matches("input,textarea,select") && !$("dialog[open]")) renderAll(false); } });
renderAll(); paintSound(); listen(); greet();
// Fonts can change her height as they load, so line the section up again unless they've already scrolled
{ const at = scrollY; document.fonts?.ready.then(() => { if (scrollY === at && pageNow() !== "home") toSection(pageNow()); }); }
if (!DEMO){ setInterval(checkReminder, 30000); setTimeout(checkReminder, 1500); document.addEventListener("visibilitychange", () => { if (!document.hidden) checkReminder(); }); }
if (DEMO) window.GABY_TEST = { S, HIST, VOICE, CHAT, closeChat, say, searchDesk, ask, calEvent, googleUrl, outlookUrl, icsText, interviewPrompt, cleanMeet, clearPage, openApp, parseCommand, hear, STEPS, isDemoName, demoApps, openDemo, TOUR, cleanBoolean, splitLocation, parseReply, scrub, guessContact, guessAuth, readDocx, readResume, readBackup, backupBlob, layoutResume, writePDF, fileName, coverPrompt, readLetter, parseLetter, layoutLetter, textWidth, boardUrls, llmUrl, LLMS, cleanResult, scoreWords, reminderDue, nagDue, bkName, normalize, scorePrompt, tailorPrompt, rigPrompt, findPrompt, STAGES, money, setAppView, isOwnPrompt, safeUrl, DEMO_RESUME };
