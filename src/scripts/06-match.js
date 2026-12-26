/* ---------- Job Match ----------
   The AI does all the matching, scoring, averaging and deciding, and checks its own resume. The rules are in src/prompts/score.txt and resume-rules.txt.
   This only builds the prompt, then reads the answer and shows it as written. */
const SCORES = [["fit", "Fit"], ["niche", "Niche"], ["hard", "Hard requirements"]];
const pct = n => `${Math.round(n * 10) / 10}%`;
const JOB_IN = { company:"#j-company", title:"#j-title", url:"#j-url", about:"#j-about", jd:"#j-jd" };
const jobKey = () => { let h = 5381; for (const c of S.job.jd.replace(/\s+/g, " ").trim()) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
const jobVars = () => { const j = S.job, none = "(not given)"; return { COMPANY:j.company.trim() || "(see the description)", TITLE:j.title.trim() || "(see the description)", ABOUT:j.about.trim().slice(0, 6000) || none, JD:j.jd.trim().slice(0, 18000), RESUME:scrub(S.cv.text).trim().slice(0, 24000), EXTRA:scrub(S.cv.extra).trim().slice(0, 24000) || none, AUTH:S.cv.auth.trim() || none }; };
const promptFor = which => () => { const v = jobVars(); return fill(PROMPTS[which], { RESUME_RULES:PROMPTS["resume-rules"].trim(), CONTEXT:fill(PROMPTS.context, v) }); };
const scorePrompt = promptFor("score"), tailorPrompt = promptFor("resume");
function jobReady(){
  if (!S.job.jd.trim()){ toast("Paste the job description first"); $("#j-jd").focus(); return false; }
  if (!S.cv.text.trim()){ toast("Add your resume first, so there's something to score", 6000, { label:"Go to My Resume", fn:() => { location.hash = "resume"; } }); return false; }
  return true;
}

function grabResume(t){
  const m = /RESUME START\s*\n([\s\S]*?)(?:\n\s*RESUME END|\n```|$)/i.exec(t) || /(^\s*HEADLINE\s*:[\s\S]*?)(?:\n\s*RESUME END|\n```|$)/im.exec(t);
  return m && parseTailored(m[1]).sections.length ? m[1].trim() : "";
}
/* The AI's own list of what to double-check in the resume it wrote. "" means it didn't give one. */
function grabChecks(t){
  const m = /(?:^|\n)[^\p{L}\n]*CHECK THESE\s*:?([\s\S]*)$/iu.exec(t); if (!m) return "";
  const list = m[1].split("\n").map(x => x.trim().replace(/^([-•*–]|\d+[.)])\s*/, "")).filter(x => x && !x.startsWith("```")).slice(0, 15);
  return !list.length || /^(none|nothing)\b/i.test(list[0]) ? "None" : list.join("\n");
}
function parseReply(text){
  const t = answerText(text), head = t.split(/RESUME START/i)[0];
  const score = label => {
    const m = new RegExp(`(?:^|\\n)[^\\p{L}\\n]*${label}\\s*[:|\\-–—\\s]*?(\\d{1,3}(?:\\.\\d+)?)\\s*(?:%|/\\s*100|percent)([^\\n]*)`, "iu").exec(head);
    return m && Number(m[1]) <= 100 ? { n:Number(m[1]), why:m[2].replace(/^[\s|:.\-–—]+|[\s|]+$/g, "") } : null;
  };
  const avg = score("average(?: score)?"), said = (/(?:^|\n)[^\p{L}\n]*verdict[ \t]*[:|\-–—][ \t]*([^\n]+)/iu.exec(head)?.[1] || "").trim();
  const worth = /\bnot worth|^no\b/i.test(said) ? false : /\bworth\b|^yes\b/i.test(said) ? true : null;
  const fit = score("fit(?: score)?"), niche = score("niche(?: fit)?(?: score)?"), hard = score("hard[ -]requirements?(?: fit)?(?: score)?");
  const field = l => { const v = (new RegExp(`(?:^|\\n)[^\\p{L}\\n]*${l}\\s*:[ \\t]*([^\\n]+)`, "iu").exec(head)?.[1] || "").trim(); return /^(\(|not |n\/a|unknown|x$)/i.test(v) ? "" : v.slice(0, 120); };
  const list = l => { const m = new RegExp(`(?:^|\\n)[^\\p{L}\\n]*${l}\\s*:?[ \\t]*\\n([\\s\\S]*?)(?=\\n[^\\p{L}\\n]*(?:Strengths|Gaps|Average|Verdict|Overall|Tailored)\\b|\\n\`\`\`|$)`, "iu").exec(head); return m ? m[1].split("\n").map(x => x.trim()).filter(x => x && !/^(-{3,}|the average)/i.test(x)).map(x => x.replace(/^([-•*–]|\d+[.)])\s*/, "")).filter(x => x.length > 2).slice(0, 6) : []; };
  return { fit, niche, hard, avg, worth, verdict:said.replace(/^.*?(?:applying|yes|no)\b[\s|:.,\-–—]*/i, "").replace(/[\s|]+$/, ""), company:field("Company"), title:field("Job title"), strengths:list("Strengths"), gaps:list("Gaps"), resume:grabResume(t), checks:grabChecks(t) };
}
function useReply(how){
  const t = $("#j-reply").value, st = $("#j-status"), j = S.job, before = j.reply; st.textContent = "";
  if (before !== t){ j.reply = t; save("job"); } else if (how === "done" && j.result) return;
  if (!t.trim()) return;
  const tell = words => { if (how !== "type") st.textContent = words; };
  if (isOwnPrompt(t)) return tell(`That's the prompt, not the answer. Send it in ${llm().name} first, then copy what comes back.`);
  const r = parseReply(t), miss = SCORES.filter(([k]) => !r[k]).map(([, n]) => n.toLowerCase()), fresh = how === "paste" || !j.result;
  // Changes made in "Edit the text" stay, unless the resume in this box is what changed
  const same = !fresh && j.resume && grabResume(answerText(before)) === r.resume, app = S.apps.find(a => a.id === j.appId);
  const putResume = () => { if (same) return; j.resume = r.resume; j.checks = r.checks; if (app && !fresh && app.resume !== j.resume){ app.resume = j.resume; save("apps"); } };
  if (miss.length === 3 && r.resume && j.result?.worth){ putResume(); save("job"); renderMatch(); if (how === "paste") toast("Resume added"); return; }
  if (miss.length) return tell(miss.length === 3 ? "G.A.B.Y. couldn't find the three scores in that. Copy the whole answer and paste it again." : `The ${miss.join(" and ")} score is missing. Copy the whole answer, from the first line down.`);
  // Editing an old answer doesn't make it an answer about a changed job description
  j.result = { fit:r.fit.n, niche:r.niche.n, hard:r.hard.n, avg:r.avg?.n ?? null, worth:r.worth ?? !!r.resume, verdict:r.verdict, why:{ fit:r.fit.why, niche:r.niche.why, hard:r.hard.why }, strengths:r.strengths, gaps:r.gaps, key:fresh ? jobKey() : j.result.key };
  if (!j.company.trim()) j.company = r.company; if (!j.title.trim()) j.title = r.title;
  putResume(); if (fresh) j.appId = ""; else if (app){ app.scores = cleanScores(j.result); save("apps"); }
  save("job"); renderJobIn(); renderMatch(fresh); if (!fresh) return; if (!TOUR.on) say(scoreWords(j.result));
  $("#j-result").scrollIntoView({ block:"nearest", behavior:REDUCED ? "auto" : "smooth" });
}

function dial(n, label, why, ok){
  const c = 2 * Math.PI * 42;
  return `<li><div class="dial ${ok ? "pass" : ""}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle class="arc" cx="50" cy="50" r="42" stroke-dasharray="${c.toFixed(1)}" style="--off:${(c * (1 - n / 100)).toFixed(1)};--all:${c.toFixed(1)}"/></svg><strong>${pct(n)}</strong></div><h3>${label}</h3><p>${esc(why)}</p></li>`;
}
function renderMatch(fresh){
  const j = S.job, r = j.result, box = $("#j-result"), tl = $("#tailor"); paintCover();
  box.hidden = !r; tl.hidden = !r || !(r.worth || j.resume); if (!r){ return; }
  const ok = r.worth, gap = l => l.length ? `<ul>${l.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p>None listed.</p>";
  box.className = fresh ? "fresh" : "";
  box.innerHTML = `${r.key !== jobKey() ? '<p class="note">The job description has changed since this score. Score it again to be sure.</p>' : ""}
    <ul class="dials">${SCORES.map(([k, n]) => dial(r[k], n, r.why[k], ok)).join("")}</ul>
    <div class="verdict ${ok ? "pass" : ""}"><b>${ok ? "Worth applying" : "Probably not worth it"}</b><span>${esc([r.avg !== null && `The average is ${pct(r.avg)}.`, r.verdict].filter(Boolean).join(" "))}</span></div>
    <div class="two lists"><div><h3>In your favor</h3>${gap(r.strengths)}</div><div><h3>Gaps they'll notice</h3>${gap(r.gaps)}</div></div>
    <div class="row">${appliedBtn()}</div>`;
  if (!tl.hidden) renderTailor();
}
const appliedBtn = () => S.apps.some(a => a.id === S.job.appId) ? `<button type="button" class="btn" data-act="open-app">In your applications. Open it</button>` : `<button type="button" class="btn" data-act="applied">I applied to this</button>`;
function renderTailor(){
  const j = S.job, tl = $("#tailor");
  if (!j.resume){
    tl.innerHTML = `<h2>Your tailored resume</h2><p>Your AI says this one is worth applying to, but the answer didn't include a resume. Ask for it, then paste the answer in the same box above.</p><div class="row"><a class="btn primary" id="tl-open" target="_blank" rel="noopener" href="#">Write it in ${esc(llm().name)}</a><button type="button" class="btn quiet" id="tl-copy">Copy prompt only</button></div>`;
    handOff($("#tl-open"), { ready:jobReady, prompt:tailorPrompt }); $("#tl-copy").onclick = () => copyPrompt(jobReady, tailorPrompt); return;
  }
  tl.innerHTML = `<div class="panel-h"><h2>Your tailored resume</h2><button type="button" class="btn primary" data-act="pdf">Download PDF</button></div>
    <div id="tl-check"></div><div class="sheets" id="tl-pages"></div>
    <details><summary>Edit the text</summary><div class="field"><textarea id="tl-text" rows="18" aria-label="Tailored resume text" spellcheck="true"></textarea></div><p class="hint">Keep the words at the start of each line, like ROLE: and SECTION:. They tell G.A.B.Y. how to lay it out.</p></details>`;
  $("#tl-text").value = j.resume; addClears(tl);
  $("#tl-text").addEventListener("input", e => { j.resume = e.target.value; save("job"); const a = S.apps.find(x => x.id === j.appId); if (a){ a.resume = j.resume; save("apps"); } paintTailor(); paintCover(); });
  paintTailor();
}
function paintTailor(){
  const { pages, missing } = layoutResume(S.job.resume, S.cv), odd = S.job.checks === "None" ? [] : S.job.checks.split("\n").filter(Boolean), notes = [];
  if (!S.cv.name.trim()) notes.push(`<p class="note">Your name and contact details are missing. <a href="#resume">Add them on My Resume</a> and they'll go at the top.</p>`);
  if (odd.length) notes.push(`<div class="note lists"><div><b>Your AI says to check these before you send it</b><ul>${odd.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></div>`);
  else notes.push(`<p class="hint">${S.job.checks ? "Your AI found nothing that differs from your original. Still, read it through before you send it." : "Your AI didn't say what it changed, so compare this with your original before you send it."}</p>`);
  if (missing.length) notes.push(`<p class="note">The PDF can't show these characters, so they come out as question marks: ${esc(missing.join(" "))}</p>`);
  $("#tl-check").innerHTML = notes.join(""); $("#tl-pages").innerHTML = drawPages(pages);
}

function renderJobIn(){ for (const k in JOB_IN) $(JOB_IN[k]).value = S.job[k]; const b = $("#j-reply"); if (b.value !== S.job.reply) b.value = S.job.reply; }
for (const k in JOB_IN) $(JOB_IN[k]).addEventListener("input", e => { S.job[k] = e.target.value; save("job"); if (k === "jd" && S.job.result) renderMatch(); else if (k !== "url") paintCover(); });
$("#job-form").addEventListener("submit", e => e.preventDefault());
handOff($("#job-open"), { ready:jobReady, prompt:scorePrompt });
$("#job-copy").addEventListener("click", () => copyPrompt(jobReady, scorePrompt));
$("#job-paste").addEventListener("click", () => pasteInto($("#j-reply")));
answerBox($("#j-reply"), useReply, t => { const r = parseReply(t); return !!(r.fit && r.niche && r.hard); });
$("#job-clear").addEventListener("click", () => {
  const was = S.job; S.job = structuredClone(SHAPES.job); save("job"); renderJobIn(); renderMatch(); $("#j-status").textContent = $("#cl-status").textContent = ""; $("#j-company").focus();
  if (was.jd || was.company || was.title) toast("Cleared for a new job.", 7000, { label:"Undo", fn:() => { S.job = was; save("job"); renderJobIn(); renderMatch(); } });
});
$("#view-match").addEventListener("click", e => {
  const act = e.target.closest("[data-act]")?.dataset.act, j = S.job;
  if (act === "pdf") resumeFile(j.resume, j.company, j.title);
  if (act === "open-app") openApp(j.appId);
  if (act === "applied"){
    if (!j.company.trim() && !j.title.trim()){ toast("Add the company or job title first"); $("#j-company").focus(); return; }
    const same = S.apps.find(a => sameJob(a, j));
    if (same){ j.appId = same.id; save("job"); if (!same.letter && letterToSend()){ same.letter = letterToSend(); save("apps"); } renderMatch(); toast(`You already have this one from ${fmtDay(same.date)}`, 6000, { label:"Open it", fn:() => openApp(same.id) }); return; }
    const a = addApp({ company:j.company.trim(), title:j.title.trim(), url:j.url.trim(), about:j.about, jd:j.jd, resume:j.resume, letter:letterToSend(), scores:cleanScores(j.result) });
    j.appId = a.id; save("job"); renderMatch(); toast("Added to your applications", 5000, { label:"See them all", fn:() => { location.hash = "tracker"; } });
  }
});
