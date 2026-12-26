/* ---------- The cover letter: only when a job asks for one ----------
   Ticking the box on Job Match opens its panel. The AI may ask questions first, in its own chat; the finished letter is pasted here.
   S.job.letter holds the whole pasted answer. The letter and the AI's list of things to check are read out of it each time. The rules for writing it are in src/prompts/cover.txt. */
const coverPrompt = () => fill(PROMPTS.cover, { TAILORED:scrub(S.job.resume).trim().slice(0, 24000) || "(none yet, so use MY RESUME below)", CONTEXT:fill(PROMPTS.context, jobVars()) });
const GREETING = /^(dear|hello|hi|good (morning|afternoon)|to whom|to the)\b.{0,80}$/im;
function readLetter(reply){
  const t = answerText(reply), cut = s => s.replace(/(?:^|\n)[^\p{L}\n]*CHECK THESE[\s\S]*$/iu, "").replace(/```\w*/g, "").trim(), at = t.toUpperCase().lastIndexOf("LETTER START");   // the last one, if there were rewrites
  if (at >= 0) return { text:cut(t.slice(at + 12).split(/\n[^\p{L}\n]*LETTER END/iu)[0]), checks:grabChecks(t.slice(at)), asks:false };
  const text = cut(t), asks = !GREETING.test(text) && /\?\s*$/m.test(text);
  return { text:asks ? "" : text, checks:grabChecks(t), asks };
}
/* Greeting, paragraphs, and the sign-off if there is one */
function parseLetter(text){
  const lines = text.replace(/\r\n?/g, "\n").split("\n").map(l => l.trim()), full = lines.filter(Boolean); let close = "Sincerely,", name = "";
  const end = full.findIndex((l, i) => i >= full.length - 3 && /^(sincerely|best|(best|kind|warm) regards|regards|respectfully|thank you|thanks|many thanks|yours( truly| sincerely)?),?$/i.test(l));
  if (end > 0){ close = full[end].replace(/,?$/, ","); name = /^[\[(]/.test(full[end + 1] || "[") ? "" : full[end + 1]; const at = lines.lastIndexOf(full[end]); lines.length = at; }
  const spaced = lines.join("\n").trim().includes("\n\n"), paras = []; let open = false;
  for (const l of lines){
    if (!l){ open = false; continue; }
    const li = /^[-•*–]\s+/.test(l);
    if (open && spaced && !li) paras[paras.length - 1] += " " + l; else paras.push(li ? l.replace(/^[-•*–]\s+/, "• ") : l);
    open = !(paras.length === 1 && GREETING.test(l)) && !li;
  }
  return { paras, close, name };
}
const longDate = d => new Date(d + "T12:00").toLocaleDateString("en-US", { month:"long", day:"numeric", year:"numeric" });
function layoutLetter(text, contact, { company, title, date }){
  const { paras, close, name } = parseLetter(text), missing = new Set(), safe = s => pdfSafe(s, missing).trim(), width = PAGE.w - PAGE.x * 2;
  const at = k => {
    const pages = [[]], B = 10.8 * k; let y = PAGE.top;
    const para = (s, size, { bold, color = "1a1a1a", lead = 1.45 } = {}) => { for (const l of wrapText(safe(s), size, bold, width)){ if (y + size * lead > PAGE.h - PAGE.bottom){ pages.push([]); y = PAGE.top; } pages.at(-1).push({ s:l, x:PAGE.x, y:y + size * .78, size, bold:!!bold, color }); y += size * lead; } };
    // The same top as the resume, so the two look like a set
    if (contact.name) para(contact.name, 21, { bold:true, lead:1.2 });
    contactRows({ ...contact, auth:"" }, 9.3, width, safe).forEach(r => para(r, 9.3, { color:"4a4d55", lead:1.34 }));
    if (y > PAGE.top){ y += 7; pages[0].push({ line:true, x:PAGE.x, y, w:width, color:"b9c0cd" }); y += 20 * k; }
    para(longDate(date), B); y += 10 * k;
    if (company.trim()) para(company, B); if (title.trim()) para("Re: " + title, B, { bold:true, color:"1b2f5b" }); if (company.trim() || title.trim()) y += 12 * k;
    paras.forEach(p => { para(p, B); y += 9 * k; });
    if (y + B * 1.45 * 2 + 6 * k > PAGE.h - PAGE.bottom){ pages.push([]); y = PAGE.top; }
    y += 3 * k; para(close, B); y += 3 * k; para(name || contact.name, B);
    return pages;
  };
  let pages = at(1); if (pages.length > 1) for (const k of [.96, .92, .88]){ const p = at(k); if (p.length === 1){ pages = p; break; } }
  return { pages, missing:[...missing] };
}
function letterFile(text, company, title, date){
  const name = fileName("CL", S.cv.name, company, title);
  saveFile(writePDF(layoutLetter(text, S.cv, { company, title, date }).pages, { title:[S.cv.name, "Cover letter"].filter(Boolean).join(", "), author:S.cv.name }), name).then(how => { if (how) toast(savedWords(how, name), 5000); });
}

/* The panel on Job Match */
function paintCover(){
  const j = S.job, out = $("#cl-out"), box = $("#j-letter"); $("#cover").hidden = $("#cover-go").hidden = !j.cover; $("#j-cover").checked = j.cover;
  if (box.value !== j.letter) box.value = j.letter;
  if (!j.cover) return;
  $("#cl-lead").textContent = j.resume ? "Written from your tailored resume, the job description and the About section." : "Score the job first, so the letter can be written from your tailored resume. If you go ahead now, it uses the resume on My Resume.";
  const { text, checks } = readLetter(j.letter), own = isOwnPrompt(j.letter); $("#cl-pdf").hidden = !text || own; if (!text || own){ out.innerHTML = ""; return; }
  const { pages, missing } = layoutLetter(text, S.cv, { company:j.company, title:j.title, date:today() }), odd = checks === "None" ? [] : checks.split("\n").filter(Boolean), notes = [];
  if (j.letterKey && j.letterKey !== jobKey()) notes.push('<p class="note">The job description has changed since this letter was written. Make sure it\'s for the right job.</p>');
  if (!S.cv.name.trim()) notes.push('<p class="note">Your name and contact details are missing. <a href="#resume">Add them on My Resume</a> and they\'ll go on the letter.</p>');
  if (pages.length > 1) notes.push('<p class="note">This runs past one page. Cut it down here, or ask your AI for a shorter one.</p>');
  if (odd.length) notes.push(`<div class="note lists"><div><b>Your AI says to check these before you send it</b><ul>${odd.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></div>`);
  if (missing.length) notes.push(`<p class="note">The PDF can't show these characters, so they come out as question marks: ${esc(missing.join(" "))}</p>`);
  out.innerHTML = `${notes.join("")}<div class="sheets">${drawPages(pages, "Cover letter")}</div>`;
}
function useLetter(how){
  const t = $("#j-letter").value, st = $("#cl-status"), j = S.job; st.textContent = "";
  if (t !== j.letter){
    j.letter = t; if (how === "paste") j.letterKey = jobKey(); save("job");
    const a = S.apps.find(x => x.id === j.appId), { text } = readLetter(t); if (a && text && !isOwnPrompt(t) && a.letter !== text){ a.letter = text; save("apps"); }
  }
  paintCover(); if (!t.trim() || how === "type") return;
  if (isOwnPrompt(t)) st.textContent = `That's the prompt, not the letter. Send it in ${llm().name} first, then copy what comes back.`;
  else if (readLetter(t).asks) st.textContent = `Those look like questions for you. Answer them in ${llm().name}, then paste the letter it writes.`;
}
/* What goes into an application's record */
const letterToSend = () => S.job.cover && !isOwnPrompt(S.job.letter) ? readLetter(S.job.letter).text : "";
$("#j-cover").addEventListener("change", e => { S.job.cover = e.target.checked; save("job"); paintCover(); });
$("#cover-go").addEventListener("click", () => { $("#cover").scrollIntoView({ block:"start", behavior:REDUCED ? "auto" : "smooth" }); $("#cl-open").focus({ preventScroll:true }); });
handOff($("#cl-open"), { ready:jobReady, prompt:coverPrompt });
$("#cl-copy").addEventListener("click", () => copyPrompt(jobReady, coverPrompt));
$("#cl-paste").addEventListener("click", () => pasteInto($("#j-letter")));
$("#cl-pdf").addEventListener("click", () => letterFile(readLetter(S.job.letter).text, S.job.company, S.job.title, today()));
answerBox($("#j-letter"), useLetter, t => /LETTER START/i.test(t) || GREETING.test(t));
