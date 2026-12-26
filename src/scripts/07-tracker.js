/* ---------- Applications: every job applied to, by date, with its stage ---------- */
const STAGES = { applied:"Applied", screen:"Phone screen", interview:"Interviewing", offer:"Offer", rejected:"Rejected", withdrew:"Withdrew" };
let FILTER = "", FIND = "";
const sameJob = (a, b) => { const f = x => (x.company + "|" + x.title).toLowerCase().replace(/[^\p{L}\d|]+/gu, " ").trim(); return f(a) === f(b); };
function addApp(o){ const a = cleanApp({ ...o, id:newId(), date:o.date || today(), stage:"applied" }); S.apps.push(a); save("apps"); return a; }
function setStage(a, stage, inRecord){
  if (a.stage === stage) return; a.stage = stage;
  // Changing your mind on the same day fixes the last step instead of adding one
  const last = a.log.at(-1); if (a.log.length > 1 && last.date === today()) last.stage = stage; else a.log.push({ stage, date:today() });
  save("apps"); const more = !inRecord && ["screen", "interview"].includes(stage);
  toast(`${a.company || a.title}: ${STAGES[stage]}`, more ? 7000 : 0, more ? { label:"Add the details", fn:() => openApp(a.id) } : null);
}
const heardBack = a => a.log.some(l => !["applied", "withdrew"].includes(l.stage));
const stageOptions = v => Object.entries(STAGES).map(([k, n]) => `<option value="${k}"${k === v ? " selected" : ""}>${n}</option>`).join("");
const weekStart = s => shift(s, -((fromISO(s).getDay() + 6) % 7));   // weeks start Monday

function renderDashboard(){
  const A = S.apps, box = $("#dash"); box.hidden = !A.length; $(".finder").hidden = !A.length; if (!A.length) return;
  const wk = weekStart(today()), weeks = Array.from({ length:8 }, (_, i) => shift(wk, (i - 7) * 7)).map(w => ({ w, n:A.filter(a => weekStart(a.date) === w).length }));
  const now = weeks.at(-1).n, top = Math.max(1, ...weeks.map(x => x.n)), back = A.filter(heardBack).length;
  box.innerHTML = `<div class="dash-week"><p class="big">${now}</p><p>${now === 1 ? "application" : "applications"} this week. ${A.length} in all, and ${back ? `${back} heard back (${Math.round(back / A.length * 100)}%)` : "no replies yet"}.</p>
    <figure><figcaption>Applications per week</figcaption><ol class="bars">${weeks.map((x, i) => `<li tabindex="0" aria-label="Week of ${fmtDay(x.w)}: ${x.n}"><span class="bar" style="height:${x.n / top * 72}px"></span><em>${i === 7 ? "This week" : i % 2 ? fromISO(x.w).toLocaleDateString("en-US", { month:"short", day:"numeric" }) : ""}</em><span class="tip">Week of ${fromISO(x.w).toLocaleDateString("en-US", { month:"short", day:"numeric" })}<b>${x.n}</b></span></li>`).join("")}</ol></figure></div>
    <div class="dash-stages"><h2>By stage</h2>${Object.entries(STAGES).map(([k, n]) => { const c = A.filter(a => a.stage === k).length; return `<button type="button" data-stage="${k}" aria-pressed="${FILTER === k}"><span>${n}</span><i><u style="width:${c / A.length * 100}%"></u></i><b>${c}</b></button>`; }).join("")}</div>`;
}
function appRow(a){
  const m = nextMeet(a), quiet = a.stage === "applied" ? daysSince(a.date) : 0, due = a.next && a.next <= today();
  const soon = m && (!due || m.date <= today()), tag = soon ? `${MEETS[m.kind]} ${m.date === today() ? "today" : fmtDay(m.date)}, ${fmtTime(m)}` : due ? `Follow up ${a.next === today() ? "today" : "was due " + fmtDay(a.next)}` : a.next ? `Follow up ${fmtDay(a.next)}` : quiet >= 7 ? `${quiet} days, no word yet` : "";
  return `<li class="app" data-id="${a.id}"><button type="button" class="app-main" data-open><b>${esc(a.title || "Untitled job")}</b><span>${esc(a.company || "No company")}</span></button>
    <span class="app-tag${due || soon ? " due" : ""}">${esc(tag)}</span>
    <span class="app-score">${a.scores ? a.scores.avg !== null ? `<b>${pct(a.scores.avg)}</b> match` : `<b>${pct(a.scores.fit)}</b> fit` : ""}</span>
    <label class="stage s-${a.stage}"><span class="sr">Stage for ${esc(a.title || a.company)}</span><select data-set-stage>${stageOptions(a.stage)}</select></label></li>`;
}
function renderList(){
  const q = FIND.toLowerCase().trim(), list = S.apps.filter(a => (!FILTER || a.stage === FILTER) && (!q || (a.company + " " + a.title).toLowerCase().includes(q)));
  $("#app-all").hidden = !FILTER;
  if (!S.apps.length){ $("#app-list").innerHTML = `<div class="empty"><h2>Nothing here yet</h2><p>Score a job, apply, then press “I applied to this”. It lands here with its scores, description and resume.</p><a class="btn" href="#match">Score a job</a></div>`; return; }
  if (!list.length){ $("#app-list").innerHTML = `<div class="empty"><p>No applications match${FILTER ? ` in ${STAGES[FILTER]}` : ""}.</p></div>`; return; }
  const days = new Map(); [...list].reverse().sort((a, b) => b.date.localeCompare(a.date)).forEach(a => days.set(a.date, [...(days.get(a.date) || []), a]));
  $("#app-list").innerHTML = [...days].map(([d, xs]) => `<section class="day"><h2>${dayName(d)}<small>${daysSince(d) < 2 && daysSince(d) >= 0 ? fmtDay(d) + ", " : ""}${plural(xs.length, "application")}</small></h2><ul>${xs.map(appRow).join("")}</ul></section>`).join("");
}
function renderTracker(){ renderDashboard(); renderList(); }

/* One application's full record. Saves as you type. */
function openApp(id){
  const a = S.apps.find(x => x.id === id), d = $("#rec"); if (!a) return;
  const f = (k, l, type = "text") => `<div class="field"><label for="a-${k}">${l}</label><input id="a-${k}" data-k="${k}" type="${type}" value="${esc(a[k])}"></div>`;
  const link = () => safeUrl(a.url);
  d.dataset.id = id; document.body.append($("#toast"));   // it may still be in here from last time, and would be wiped
  d.innerHTML = `<div class="panel-h"><h2 id="rec-h">${esc(a.title || a.company || "New application")}</h2><button type="button" class="btn quiet" data-close>Close</button></div>
    <div class="two">${f("title", "Job title")}${f("company", "Company")}${f("date", "Date applied", "date")}<div class="field"><label for="a-stage">Stage</label><select id="a-stage">${stageOptions(a.stage)}</select></div>${f("next", "Follow up on", "date")}${f("url", "Link to the posting", "url")}</div>
    ${a.scores ? `<p class="rec-scores">${SCORES.map(([k, n]) => `${n} <b>${pct(a.scores[k])}</b>`).join("<i></i>")}</p>` : ""}
    <div class="field"><label for="a-notes">Notes</label><textarea id="a-notes" data-k="notes" rows="5" placeholder="Who you spoke to, what they asked, what's next">${esc(a.notes)}</textarea></div>
    <div class="row"><a class="btn" id="rec-link" target="_blank" rel="noopener"${link() ? ` href="${esc(link())}"` : " hidden"}>Open posting</a><button type="button" class="btn" id="rec-pdf" hidden>Download the resume I sent</button><button type="button" class="btn" id="rec-cl" hidden>Download the cover letter I sent</button></div>
    <div id="kit"></div>
    <details${talking(a) && a.about ? " open" : ""}><summary>About the company</summary><div class="field"><textarea id="a-about" data-k="about" rows="5" aria-label="About the company" placeholder="Paste the About section from LinkedIn or their website">${esc(a.about)}</textarea></div></details>
    <details><summary>History</summary><ol class="log" id="rec-log"></ol></details>
    <details><summary>Job description</summary><div class="field"><textarea id="a-jd" data-k="jd" rows="12" aria-label="Job description" placeholder="Paste it here. Postings often disappear before the interview.">${esc(a.jd)}</textarea></div></details>
    <details><summary>Tailored resume I sent</summary><div class="row"><label class="btn file"><input type="file" class="sr" id="rec-file" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain">Upload a PDF or Word file</label></div><div class="field"><textarea id="a-resume" data-k="resume" rows="12" aria-label="Tailored resume I sent" placeholder="The file's text shows up here">${esc(a.resume)}</textarea></div></details>
    ${a.letter ? `<details><summary>Cover letter I sent</summary><div class="field"><textarea id="a-letter" data-k="letter" rows="12" aria-label="Cover letter I sent">${esc(a.letter)}</textarea></div></details>` : ""}
    <div class="row end"><button type="button" class="btn quiet danger" id="rec-del">Delete this application</button></div>`;
  const log = () => { $("#rec-log").innerHTML = a.log.map(l => `<li>${esc(STAGES[l.stage])}<span>${fmtDay(l.date)}</span></li>`).join(""); }; log();
  d.oninput = e => {
    const k = e.target.dataset.k; if (!k) return;
    if (k === "date"){ if (!isDate(e.target.value)) return; if (a.log[0].stage === "applied") a.log[0].date = e.target.value; }
    a[k] = k === "next" && !isDate(e.target.value) ? "" : e.target.value; save("apps"); log();
    if (k === "title" || k === "company") $("#rec-h").textContent = a.title || a.company || "New application";
    if (k === "resume" || k === "letter") pdfBtn();
    if (k === "company") a.meets.forEach((_, i) => $(`[data-m="${i}"]`) && paintCal(a, i));
    if (k === "url"){ const u = link(); $("#rec-link").hidden = !u; if (u) $("#rec-link").href = u; }
  };
  $("#a-stage").onchange = e => { setStage(a, e.target.value, true); log(); renderKit(a); };
  // Only a resume in G.A.B.Y.'s layout can be turned back into a PDF
  const pdfBtn = () => { $("#rec-pdf").hidden = !parseTailored(a.resume).sections.length; $("#rec-cl").hidden = !a.letter.trim(); }; pdfBtn();
  $("#rec-file").onchange = async e => { const file = e.target.files[0]; e.target.value = ""; if (!file) return; try { const t = await readResume(file); $("#a-resume").value = t; poke($("#a-resume")); toast(`Read ${file.name}`); } catch(err){ toast(err.message, 6000); } };
  renderKit(a); wireKit(a, d); addClears(d);
  $("#rec-pdf").onclick = () => resumeFile(a.resume, a.company, a.title);
  $("#rec-cl").onclick = () => letterFile(a.letter, a.company, a.title, a.date);
  $("#rec-del").onclick = () => {
    const i = S.apps.indexOf(a); S.apps.splice(i, 1); save("apps"); d.close();
    toast("Application deleted.", 8000, { label:"Undo", fn:() => { S.apps.splice(i, 0, a); save("apps"); renderTracker(); renderMatch(); } });
  };
  d.onclose = () => {
    // An empty one opened by accident doesn't stay
    if (S.apps.includes(a) && !a.title.trim() && !a.company.trim() && !a.notes.trim() && !a.url.trim() && !a.jd.trim() && !a.contacts.length && !a.meets.length){ S.apps.splice(S.apps.indexOf(a), 1); save("apps"); HIST.forget(); }
    renderTracker(); renderMatch();
    if (NEW_APP === a.id){ NEW_APP = ""; if (S.apps.includes(a)) afterApplying(a); }
  };
  openDialog(d);
}
let NEW_APP = "";   // added by hand, still being filled in
$("#app-add").addEventListener("click", () => { openApp(NEW_APP = addApp({}).id); $("#a-title").focus(); });
$("#app-find").addEventListener("input", e => { FIND = e.target.value; renderList(); });
$("#app-all").addEventListener("click", () => { FILTER = ""; renderTracker(); });
$("#dash").addEventListener("click", e => { const b = e.target.closest("[data-stage]"); if (!b) return; FILTER = FILTER === b.dataset.stage ? "" : b.dataset.stage; renderTracker(); $(`[data-stage="${b.dataset.stage}"]`).focus(); });
$("#app-list").addEventListener("click", e => { if (e.target.closest("[data-open]")) openApp(e.target.closest(".app").dataset.id); });
$("#app-list").addEventListener("change", e => { if (!e.target.matches("[data-set-stage]")) return; setStage(S.apps.find(a => a.id === e.target.closest(".app").dataset.id), e.target.value); renderTracker(); });
