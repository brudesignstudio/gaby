/* ---------- Applications: every job applied to, separated by status, as a list or a board ----------
   The statuses, in the order they're shown. The short names on the left are what saved records and backups hold, so they stay as they are even if a label changes. */
const STAGES = { applied:"Applied", screen:"Initial Interview", interview:"Mid Stages", final:"Final Interview", rejected:"Rejected", offer:"Offered", filled:"Job Filled" };
const INTERVIEWING = ["screen", "interview", "final"];
let FILTER = "", FIND = "";
const sameJob = (a, b) => { const f = x => (x.company + "|" + x.title).toLowerCase().replace(/[^\p{L}\d|]+/gu, " ").trim(); return f(a) === f(b); };
function addApp(o){ const a = cleanApp({ ...o, id:newId(), date:o.date || today(), stage:"applied" }); S.apps.push(a); save("apps"); return a; }
function setStage(a, stage, inRecord){
  if (a.stage === stage) return; a.stage = stage;
  // Changing your mind on the same day fixes the last step instead of adding one
  const last = a.log.at(-1); if (a.log.length > 1 && last.date === today()) last.stage = stage; else a.log.push({ stage, date:today() });
  save("apps"); const more = !inRecord && INTERVIEWING.includes(stage);
  toast(`${a.company || a.title}: ${STAGES[stage]}`, more ? 7000 : 0, more ? { label:"Add the details", fn:() => openApp(a.id) } : null);
}
const heardBack = a => a.log.some(l => !["applied", "filled"].includes(l.stage));
const stageOptions = v => Object.entries(STAGES).map(([k, n]) => `<option value="${k}"${k === v ? " selected" : ""}>${n}</option>`).join("");
const weekStart = s => shift(s, -((fromISO(s).getDay() + 6) % 7));   // weeks start Monday

function renderDashboard(){
  const A = S.apps, box = $("#dash"), tiles = $("#tiles"); box.hidden = tiles.hidden = !A.length; $(".finder").hidden = !A.length; if (!A.length) return;
  tiles.innerHTML = Object.entries(STAGES).map(([k, n]) => `<button type="button" class="tile s-${k}" data-stage="${k}" aria-pressed="${FILTER === k}"><b>${A.filter(a => a.stage === k).length}</b><span>${n}</span></button>`).join("");
  const wk = weekStart(today()), weeks = Array.from({ length:8 }, (_, i) => shift(wk, (i - 7) * 7)).map(w => ({ w, n:A.filter(a => weekStart(a.date) === w).length }));
  const now = weeks.at(-1).n, top = Math.max(1, ...weeks.map(x => x.n)), back = A.filter(heardBack).length;
  box.innerHTML = `<div class="dash-week"><p class="big">${now}</p><p>${now === 1 ? "application" : "applications"} this week. ${A.length} in all, and ${back ? `${back} heard back (${Math.round(back / A.length * 100)}%)` : "no replies yet"}.</p>
    <figure><figcaption>Applications per week</figcaption><ol class="bars">${weeks.map((x, i) => `<li tabindex="0" aria-label="Week of ${fmtDay(x.w)}: ${x.n}"><span class="bar" style="height:${x.n / top * 72}px"></span><em>${i === 7 ? "This week" : i % 2 ? fromISO(x.w).toLocaleDateString("en-US", { month:"short", day:"numeric" }) : ""}</em><span class="tip">Week of ${fromISO(x.w).toLocaleDateString("en-US", { month:"short", day:"numeric" })}<b>${x.n}</b></span></li>`).join("")}</ol></figure></div>`;
}
/* The job post opens straight from the preview. Without a link saved, the button goes to the box for it. */
const postBtn = a => { const u = safeUrl(a.url), name = esc([a.title, a.company].filter(Boolean).join(" at ") || "this job"); return u ? `<a class="btn post" href="${esc(u)}" target="_blank" rel="noopener" draggable="false" aria-label="Open the job post for ${name}">Open job post</a>` : `<button type="button" class="btn quiet post" data-addlink aria-label="Add a link for ${name}">Add job link</button>`; };
/* Days since the status last changed. For a job still in Applied, that's the day it was sent. */
const stageDays = a => Math.max(0, daysSince(a.log.at(-1).date));
const daysWords = a => stageDays(a) ? `${plural(stageDays(a), "day")} since the last status change` : "Status changed today";
const daysBadge = a => { const n = stageDays(a), full = daysWords(a); return `<span class="days" title="${full}"><span aria-hidden="true">${n ? plural(n, "day") : "Today"}</span><span class="sr">${full}</span></span>`; };
/* One job, the same in the list and on the board: company, title, the job post. Clicking anywhere but the button opens the record. */
function appCard(a){
  const m = nextMeet(a), quiet = a.stage === "applied" ? daysSince(a.date) : 0, due = a.next && a.next <= today() && !["rejected", "filled"].includes(a.stage);
  const soon = m && (!due || m.date <= today()), tag = soon ? `${MEETS[m.kind]} ${m.date === today() ? "today" : fmtDay(m.date)}, ${fmtTime(m)}` : due ? `Follow up ${a.next === today() ? "today" : "was due " + fmtDay(a.next)}` : quiet >= 7 ? `${quiet} days, no word yet` : `Applied ${{ 0:"today", 1:"yesterday" }[daysSince(a.date)] || fmtDay(a.date)}`;
  return `<li class="app" data-id="${a.id}"${S.appView === "board" ? ' draggable="true"' : ""}>${daysBadge(a)}<div class="app-main" role="button" tabindex="0" data-open><b>${esc(a.company || "No company")}</b><span>${esc(a.title || "Untitled job")}</span></div><span class="app-tag${due || soon ? " due" : ""}">${esc(tag)}</span>${postBtn(a)}</li>`;
}
function renderList(){
  const q = FIND.toLowerCase().trim(), list = S.apps.filter(a => (!FILTER || a.stage === FILTER) && (!q || (a.company + " " + a.title).toLowerCase().includes(q))), box = $("#app-list"), board = S.appView === "board";
  $("#app-all").hidden = !FILTER; $$("#app-view button").forEach(b => b.setAttribute("aria-pressed", (b.dataset.view === "board") === board));
  const left = $(".board", box)?.scrollLeft || 0; $("#view-tracker").classList.toggle("wide", board && !FILTER);
  if (!S.apps.length){ box.innerHTML = `<div class="empty"><h2>Nothing here yet</h2><p>Score a job, apply, then press “I applied to this”. It lands here with its scores, description and resume.</p><a class="btn" href="#match">Score a job</a></div>`; return; }
  if (!list.length && (q || FILTER)){ box.innerHTML = `<div class="empty"><p>No applications match${FILTER ? ` in ${STAGES[FILTER]}` : ""}.</p></div>`; return; }
  // Newest first inside each status
  const newest = [...list].reverse().sort((a, b) => b.date.localeCompare(a.date)), groups = Object.keys(STAGES).filter(k => !FILTER || k === FILTER).map(k => [k, newest.filter(a => a.stage === k)]);
  const head = (k, n) => `<h2>${STAGES[k]}<small>${n}<span class="sr"> ${n === 1 ? "application" : "applications"}</span></small></h2>`;
  if (!board){ box.innerHTML = groups.filter(([, xs]) => xs.length).map(([k, xs]) => `<section class="day s-${k}">${head(k, xs.length)}<ul>${xs.map(appCard).join("")}</ul></section>`).join(""); return; }
  box.innerHTML = `${FILTER ? "" : '<p class="hint">Drag a job to another column to change its status. You can also change it inside the record.</p>'}<div class="board${FILTER ? " solo" : ""}" tabindex="0" role="group" aria-label="Applications by status">${groups.map(([k, xs]) => `<section class="col s-${k}" data-col="${k}">${head(k, xs.length)}<ul>${xs.map(appCard).join("")}</ul></section>`).join("")}</div>`;
  $(".board", box).scrollLeft = left;
}
function setAppView(v){ S.appView = v; save("appView", true); renderList(); }

/* ---------- Salary: a range, one fixed amount, or "up to". The $ is drawn in the box, so only the number is saved ---------- */
const PAY = { range:"Range", fixed:"Fixed", upto:"Up to" };
/* Tidies a typed or pasted amount: "$85,000/yr" and "85k" both become 85,000 */
function money(v){
  const m = /(\d+)(\.\d{0,2})?\d*(k(?![a-z]))?/i.exec(String(v).replace(/[$,\s]/g, "")); if (!m) return "";
  let [, n, cents = "", k] = m; if (k){ n = String(Math.round(parseFloat(n + cents) * 1000)); cents = ""; }
  return n.replace(/^0+(?=\d)/, "").slice(0, 9).replace(/\B(?=(\d{3})+$)/g, ",") + cents;
}
function salaryHTML(p){
  const box = (k, l) => `<div class="field"><label for="pay-${k}">${l}</label><span class="money"><input id="pay-${k}" data-pay="${k}" type="text" inputmode="decimal" autocomplete="off" value="${esc(p[k])}"></span></div>`;
  return `<fieldset class="pay" id="pay"><legend>Salary</legend><div class="row">${Object.entries(PAY).map(([k, n]) => `<label class="check"><input type="checkbox" data-paykind="${k}"${p.kind === k ? " checked" : ""}> ${n}</label>`).join("")}</div>
    <div class="pay-in" id="pay-range"${p.kind === "range" ? "" : " hidden"}>${box("low", "From")}<b aria-hidden="true">–</b>${box("high", "To")}</div>
    <div class="pay-in" id="pay-one"${["fixed", "upto"].includes(p.kind) ? "" : " hidden"}>${box("amount", p.kind === "upto" ? "Up to" : "Amount")}</div></fieldset>`;
}
/* One kind at a time. Ticking another switches to it, unticking hides the boxes, and typed amounts are kept either way. */
function wireSalary(a){
  const p = a.salary;
  $("#pay").addEventListener("change", e => {
    const k = e.target.dataset.paykind; if (!k) return; p.kind = e.target.checked ? k : ""; save("apps");
    $$("[data-paykind]").forEach(x => { x.checked = x.dataset.paykind === p.kind; });
    $("#pay-range").hidden = p.kind !== "range"; $("#pay-one").hidden = !["fixed", "upto"].includes(p.kind); $('label[for="pay-amount"]').textContent = p.kind === "upto" ? "Up to" : "Amount";
    if (p.kind) $(p.kind === "range" ? "#pay-low" : "#pay-amount").focus();
  });
  $("#pay").addEventListener("input", e => {
    const el = e.target, k = el.dataset.pay; if (!k) return;
    // Commas appear while typing, so the cursor is put back the same number of digits from the end
    const after = el.value.slice(el.selectionEnd).replace(/[^\d.]/g, "").length, v = money(el.value); el.value = v;
    let i = v.length; for (let n = 0; n < after && i > 0;) if (/[\d.]/.test(v[--i])) n++; if (document.activeElement === el) el.setSelectionRange(i, i);
    p[k] = v; save("apps");
  });
}
function renderTracker(){ renderDashboard(); renderList(); }

/* One application's full record. Saves as you type. */
function openApp(id){
  const a = S.apps.find(x => x.id === id), d = $("#rec"); if (!a) return;
  const f = (k, l, type = "text") => `<div class="field"><label for="a-${k}">${l}</label><input id="a-${k}" data-k="${k}" type="${type}" value="${esc(a[k])}"></div>`;
  const link = () => safeUrl(a.url);
  d.dataset.id = id; document.body.append($("#toast"));   // it may still be in here from last time, and would be wiped
  d.innerHTML = `<div class="panel-h"><h2 id="rec-h">${esc(a.title || a.company || "New application")}</h2><div class="rec-end"><span id="rec-days"></span><button type="button" class="btn quiet" data-close>Close</button></div></div>
    <div class="two">${f("title", "Job title")}${f("company", "Company")}${f("date", "Date applied", "date")}<div class="field"><label for="a-stage">Status</label><select id="a-stage">${stageOptions(a.stage)}</select></div>${f("next", "Follow up on", "date")}${f("url", "Link to the job post", "url")}</div>
    ${salaryHTML(a.salary)}
    ${a.scores ? `<p class="rec-scores">${SCORES.map(([k, n]) => `${n} <b>${pct(a.scores[k])}</b>`).join("<i></i>")}</p>` : ""}
    <div class="field"><label for="a-notes">Notes</label><textarea id="a-notes" data-k="notes" rows="5" placeholder="Who you spoke to, what they asked, what's next">${esc(a.notes)}</textarea></div>
    <div class="row"><a class="btn" id="rec-link" target="_blank" rel="noopener"${link() ? ` href="${esc(link())}"` : " hidden"}>Open job post</a><button type="button" class="btn" id="rec-pdf" hidden>Open preview to CV</button><button type="button" class="btn" id="rec-cl" hidden>Open preview to Cover Letter</button></div>
    <div id="kit"></div>
    <details${talking(a) && a.about ? " open" : ""}><summary>About the company</summary><div class="field"><textarea id="a-about" data-k="about" rows="5" aria-label="About the company" placeholder="Paste the About section from LinkedIn or their website">${esc(a.about)}</textarea></div></details>
    <details><summary>History</summary><ol class="log" id="rec-log"></ol></details>
    <details><summary>Job description</summary><div class="field"><textarea id="a-jd" data-k="jd" rows="12" aria-label="Job description" placeholder="Paste it here. Postings often disappear before the interview.">${esc(a.jd)}</textarea></div></details>
    <details><summary>Tailored resume I sent</summary><div class="row"><label class="btn file"><input type="file" class="sr" id="rec-file" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain">Upload a PDF or Word file</label></div><div class="field"><textarea id="a-resume" data-k="resume" rows="12" aria-label="Tailored resume I sent" placeholder="The file's text shows up here">${esc(a.resume)}</textarea></div></details>
    ${a.letter ? `<details><summary>Cover letter I sent</summary><div class="field"><textarea id="a-letter" data-k="letter" rows="12" aria-label="Cover letter I sent">${esc(a.letter)}</textarea></div></details>` : ""}
    <div class="row end"><button type="button" class="btn quiet danger" id="rec-del">Delete this application</button></div>`;
  const log = () => { $("#rec-days").innerHTML = `<span class="days">${daysWords(a)}</span>`; $("#rec-log").innerHTML = a.log.map(l => `<li>${esc(STAGES[l.stage])}<span>${fmtDay(l.date)}</span></li>`).join(""); }; log();
  d.oninput = e => {
    const k = e.target.dataset.k; if (!k) return;
    if (k === "date"){ if (!isDate(e.target.value)) return; if (a.log[0].stage === "applied") a.log[0].date = e.target.value; }
    a[k] = k === "next" && !isDate(e.target.value) ? "" : e.target.value; save("apps"); log();
    if (k === "title" || k === "company") $("#rec-h").textContent = a.title || a.company || "New application";
    if (k === "resume" || k === "letter") pdfBtn();
    if (k === "company") a.meets.forEach((_, i) => $(`[data-m="${i}"]`) && paintCal(a, i));
    if (k === "url"){ const u = link(); $("#rec-link").hidden = !u; if (u) $("#rec-link").href = u; }
  };
  wireSalary(a);
  $("#a-stage").onchange = e => { setStage(a, e.target.value, true); log(); renderKit(a); };
  // Only a resume in G.A.B.Y.'s layout can be turned back into a PDF
  const pdfBtn = () => { $("#rec-pdf").hidden = !parseTailored(a.resume).sections.length; $("#rec-cl").hidden = !a.letter.trim(); }; pdfBtn();
  $("#rec-file").onchange = async e => { const file = e.target.files[0]; e.target.value = ""; if (!file) return; try { const t = await readResume(file); $("#a-resume").value = t; poke($("#a-resume")); toast(`Read ${file.name}`); } catch(err){ toast(err.message, 6000); } };
  renderKit(a); wireKit(a, d); addClears(d);
  $("#rec-pdf").onclick = () => previewDoc("CV", a);
  $("#rec-cl").onclick = () => previewDoc("Cover Letter", a);
  $("#rec-del").onclick = () => {
    const i = S.apps.indexOf(a); S.apps.splice(i, 1); save("apps"); d.close();
    toast("Application deleted.", 8000, { label:"Undo", fn:() => { S.apps.splice(i, 0, a); save("apps"); renderTracker(); renderMatch(); } });
  };
  d.onclose = () => {
    $("#doc").close();
    // An empty one opened by accident doesn't stay
    if (S.apps.includes(a) && !a.title.trim() && !a.company.trim() && !a.notes.trim() && !a.url.trim() && !a.jd.trim() && !a.contacts.length && !a.meets.length && !a.salary.kind){ S.apps.splice(S.apps.indexOf(a), 1); save("apps"); HIST.forget(); }
    renderTracker(); renderMatch();
    if (NEW_APP === a.id){ NEW_APP = ""; if (S.apps.includes(a)) afterApplying(a); }
  };
  openDialog(d);
}
/* The CV or cover letter that was sent, page by page as it looks in the PDF. It opens over the record, and the download is in here. */
function previewDoc(kind, a){
  const d = $("#doc"), cv = kind === "CV", { pages, missing } = cv ? layoutResume(a.resume, S.cv) : layoutLetter(a.letter, S.cv, a);
  $("#doc-h").textContent = kind; $("#doc-job").textContent = [a.title, a.company].filter(s => s.trim()).join(", ");
  $("#doc-pages").innerHTML = (missing.length ? `<p class="note">The PDF can't show these characters, so they come out as question marks: ${esc(missing.join(" "))}</p>` : "") + drawPages(pages, kind);
  $("#doc-pdf").onclick = () => cv ? resumeFile(a.resume, a.company, a.title) : letterFile(a.letter, a.company, a.title, a.date);
  // Messages move inside an open window, so they move back out when it closes
  d.onclose = () => ($("#rec").open ? $("#rec") : document.body).append($("#toast"), $("#alerts"));
  openDialog(d); d.scrollTop = 0;
}
let NEW_APP = "";   // added by hand, still being filled in
$("#app-add").addEventListener("click", () => { openApp(NEW_APP = addApp({}).id); $("#a-title").focus(); });
$("#app-find").addEventListener("input", e => { FIND = e.target.value; renderList(); });
$("#app-all").addEventListener("click", () => { FILTER = ""; renderTracker(); });
$("#tiles").addEventListener("click", e => { const b = e.target.closest("[data-stage]"); if (!b) return; FILTER = FILTER === b.dataset.stage ? "" : b.dataset.stage; renderTracker(); $(`[data-stage="${b.dataset.stage}"]`).focus(); });
$("#app-view").addEventListener("click", e => { const b = e.target.closest("[data-view]"); if (b) setAppView(b.dataset.view); });
$("#app-list").addEventListener("click", e => {
  const id = e.target.closest(".app")?.dataset.id; if (!id || e.target.closest("a")) return;
  openApp(id); if (e.target.closest("[data-addlink]")) $("#a-url").focus();
});
$("#app-list").addEventListener("keydown", e => { if (!e.target.matches("[data-open]") || !["Enter", " "].includes(e.key)) return; e.preventDefault(); openApp(e.target.closest(".app").dataset.id); });
/* Dragging a job to another column on the board */
let DRAG = "";
const overCol = c => $$(".col.over").forEach(x => { if (x !== c) x.classList.remove("over"); });
$("#app-list").addEventListener("dragstart", e => { const c = e.target.closest?.(".board .app"); if (!c) return; DRAG = c.dataset.id; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", $(".app-main", c).textContent); requestAnimationFrame(() => c.classList.add("drag")); });
$("#app-list").addEventListener("dragover", e => { const c = e.target.closest?.("[data-col]"); overCol(c); if (!DRAG || !c) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; c.classList.add("over"); });
$("#app-list").addEventListener("drop", e => {
  const c = e.target.closest?.("[data-col]"), a = S.apps.find(x => x.id === DRAG); if (!c || !a) return; e.preventDefault(); DRAG = "";
  setStage(a, c.dataset.col); renderTracker(); $(`.app[data-id="${a.id}"] [data-open]`)?.focus({ preventScroll:true });
});
$("#app-list").addEventListener("dragend", () => { DRAG = ""; overCol(); $$(".app.drag").forEach(x => x.classList.remove("drag")); });
