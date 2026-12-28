/* ---------- Chat: click G.A.B.Y., type a name, a company, any keyword or a command ----------
   Everything runs here in the browser. Nothing typed goes anywhere, and the conversation isn't kept. */
const CHAT = { on:false, desk:null, said:0, last:"" };
const NARROW = matchMedia("(max-width:900px)");

/* ---------- Search: every word has to turn up somewhere in the record ---------- */
const flat = s => String(s ?? "").split("").map(c => (c.normalize("NFD")[0] || c).toLowerCase()).join("");   // same length as the original, so matches can be highlighted
const FILLER = new Set("a about all am an and any anyone anything application applications are at can could contact contacts detail details did do does email find for from gaby get give have how i in info information is it job jobs know list look me much my need number of on open opportunity or out phone please pull record records role search see should show tell that the there this to up was what when where which who whose with you".split(" "));
function askWords(q){ const all = flat(q).replace(/['’]s\b/g, "").match(/[\p{L}\d]+/gu) || [], kept = all.filter(w => !FILLER.has(w)); return [...new Set(kept.length ? kept : all)]; }
const letter = c => !!c && /[\p{L}\d]/u.test(c);
/* Where a word sits in some text. Short words must stand alone ("HR"), longer ones can start a word, and 4+ letters can be inside one ("bridge" finds Gulfbridge). */
function wordAt(text, w){
  for (const v of w.length > 4 && w.endsWith("s") ? [w, w.slice(0, -1)] : [w]) for (let i = text.indexOf(v); i > -1; i = text.indexOf(v, i + 1)){
    const starts = !letter(text[i - 1]), ends = !letter(text[i + v.length]);
    if (v.length > 3 || starts && (ends || v.length === 3)) return [i, v.length];
  }
  return null;
}
function typos(a, b, max){   // how many letters apart two words are, as far as it matters
  if (Math.abs(a.length - b.length) > max) return 9; let row = Array.from({ length:b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++){ const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; }
  return row[b.length];
}
function nearAt(text, w){ if (w.length < 4) return null; const max = w.length > 7 ? 2 : 1; for (const m of text.matchAll(/[\p{L}\d]+/gu)) if (m[0][0] === w[0] && typos(m[0], w, max) <= max) return [m.index, m[0].length]; return null; }
const digits = s => String(s).replace(/\D/g, "");
/* Each part is [name, text, weight, contact number]. A weight of 6 or more means it names the record. */
function partsOf(a){
  return [["company", a.company, 10], ["title", a.title, 9], ...a.contacts.flatMap((p, i) => [["contact", p.name, 10, i], ["contact", p.title, 6, i], ["contact", p.email, 6, i], ["contact", p.phone, 6, i]]),
    ["stage", STAGES[a.stage], 4], ["meet", a.meets.map(m => `${MEETS[m.kind]} ${m.date ? fromISO(m.date).toLocaleDateString("en-US", { weekday:"long", month:"long", day:"numeric" }) : ""} ${m.where}`).join("\n"), 4], ["date", fromISO(a.date).toLocaleDateString("en-US", { weekday:"long", month:"long", day:"numeric", year:"numeric" }), 3],
    ["Notes", a.notes, 3], ["About the company", a.about, 2], ["Job description", a.jd, 2], ["Link", a.url, 2], ["Practice questions", a.prep, 1]];
}
function deskRecords(){
  const list = S.apps.map(a => ({ app:a, parts:partsOf(a), sent:[["Resume you sent", a.resume, 1], ["Cover letter you sent", a.letter, 1]] })), j = S.job;
  if ((j.jd || j.company || j.title) && !S.apps.some(a => a.id === j.appId)) list.push({ go:"match", name:j.title || "The job you're scoring", sub:[j.company, "on Job Match"].filter(Boolean).join(", "), parts:[["company", j.company, 10], ["title", j.title, 9], ["About the company", j.about, 2], ["Job description", j.jd, 2]] });
  list.push({ go:"resume", name:"My Resume", sub:"Your experience", parts:[["Your details", [S.cv.name, S.cv.email, S.cv.phone, S.cv.city, S.cv.link].filter(Boolean).join(", "), 3], ["Your resume", S.cv.text, 1], ["Other experience", S.cv.extra, 1]] });
  list.push({ go:"rig", name:"Your job search", sub:"RIG", parts:[["What you're looking for", [S.rig.role, S.rig.industry, S.rig.location].filter(Boolean).join(", "), 2], ["Your search", S.rig.bool, 1]] });
  return list;
}
function searchDesk(q){
  const words = askWords(q), num = digits(q), desk = deskRecords(); if (!words.length || words.every(w => w.length < 2)) return { words, hits:[], how:"short" };
  const run = (find, { deep, some } = {}) => desk.map(r => {
    const parts = [...r.parts, ...(deep && r.sent || [])].map(p => [p[0], p[1], p[2], p[3], flat(p[1])]), got = []; let n = 0, score = 0;
    for (const w of words){ let best = null; for (const p of parts){ if (some && p[2] < 6) continue; const at = find(p[4], w); if (at){ const s = p[2] + (!letter(p[4][at[0] - 1]) && !letter(p[4][at[0] + at[1]]) ? 1 : 0); got.push({ p, at }); if (!best || s > best) best = s; } } if (best){ n++; score += best; } }
    return n === words.length || some && n ? { ...r, got, score:score + n * 20 } : null;
  }).filter(Boolean).sort((x, y) => y.score - x.score || (y.app?.date || "").localeCompare(x.app?.date || ""));
  // A phone number, however it's typed
  if (num.length >= 7 && num.length >= q.replace(/\s/g, "").length * .6){ const hits = desk.filter(r => r.app?.contacts.some(p => digits(p.phone).includes(num.slice(-10)))).map(r => ({ ...r, got:r.app.contacts.flatMap((p, i) => digits(p.phone).includes(num.slice(-10)) ? [{ p:["contact", p.phone, 6, i], at:[0, 0] }] : []) })); if (hits.length) return { words, hits, how:"exact" }; }
  for (const [how, get] of [["exact", () => run(wordAt)], ["exact", () => run(wordAt, { deep:true })], ["close", () => run((t, w) => wordAt(t, w) || nearAt(t, w))], ["close", () => run((t, w) => wordAt(t, w) || nearAt(t, w), { some:true })]]){ const hits = get(); if (hits.length) return { words, hits, how }; }
  return { words, hits:[], how:"none" };
}

/* ---------- What a result looks like ---------- */
function clip({ p, at }){
  const t = p[1], from = Math.max(0, at[0] - 50), to = Math.min(t.length, at[0] + at[1] + 80);
  return `<p class="clip"><i>${esc(p[0])}:</i> ${from ? "…" : ""}${esc(t.slice(from, at[0]))}<mark>${esc(t.slice(at[0], at[0] + at[1]))}</mark>${esc(t.slice(at[0] + at[1], to))}${to < t.length ? "…" : ""}</p>`;
}
const personLine = p => `<p class="who"><b>${esc(p.name || "No name")}</b>${p.title ? `, ${esc(p.title)}` : ""}${/^\S+@\S+$/.test(p.email.trim()) ? `<a href="mailto:${esc(encodeURI(p.email.trim()))}">${esc(p.email)}</a>` : esc(p.email)}${digits(p.phone) ? `<a href="tel:${esc(p.phone.replace(/[^\d+]/g, ""))}">${esc(p.phone)}</a>` : ""}</p>`;
function hitCard(r, people){
  const got = r.got || [], a = r.app, long = got.find(g => /^[A-Z]/.test(g.p[0])), named = got.some(g => g.p[2] >= 4);
  if (!a) return `<li><button type="button" data-chat-go="${r.go}"><b>${esc(r.name)}</b><span>${esc(r.sub)}</span></button>${long ? clip(long) : ""}</li>`;
  const m = nextMeet(a), who = people ? a.contacts : a.contacts.filter((_, i) => got.some(g => g.p[0] === "contact" && g.p[3] === i));
  return `<li><button type="button" data-app="${a.id}"><b>${esc(a.title || "Untitled job")}</b><span>${esc([a.company, STAGES[a.stage]].filter(Boolean).join(", "))}</span></button>${who.map(personLine).join("")}${m ? `<p>${MEETS[m.kind]}, ${fmtDay(m.date)} at ${fmtTime(m)}</p>` : ""}${long && !named ? clip(long) : ""}</li>`;
}
function hitList(hits, people){
  const box = document.createElement("div"), draw = n => { box.innerHTML = `<ul class="hits">${hits.slice(0, n).map(h => hitCard(h, people)).join("")}</ul>${hits.length > n ? `<button type="button" class="link" data-more>Show ${hits.length - n} more</button>` : ""}`; const b = $("[data-more]", box); if (b) b.onclick = () => { draw(hits.length); $$(".hits button", box)[n]?.focus(); }; };
  draw(5); return box;
}
function findRecords(q, open){
  const { hits, how, words } = searchDesk(q), apps = hits.filter(h => h.app), shown = `“${words.join(" ")}”`, people = /\b(who|contacts?|phone|number|email)\b/i.test(q);
  if (how === "short") return answer("Give me a little more, like a person, a company or a job title.");
  if (!hits.length) return answer(`I can't find ${shown} in your records. Try a person, a company, a job title or a word from the posting.`);
  const [h] = hits, person = h.app && h.got.find(g => g.p[0] === "contact" && g.p[1] === h.app.contacts[g.p[3]].name), p = person && h.app.contacts[person.p[3]];
  if (open && how === "exact" && apps.length === 1){ answer(`Opening ${h.app?.title || apps[0].app.title || "it"}${apps[0].app.company ? ` at ${apps[0].app.company}` : ""}.`); return openApp(apps[0].app.id); }
  const lead = how === "close" ? `Nothing matches ${shown} exactly. Here's the closest:` : hits.length > 1 ? `${hits.length} matches for ${shown}.` : p ? `${p.name}${p.title ? ` is ${p.title}` : ""}${h.app.company ? ` at ${h.app.company}` : ""}.` : h.app ? `Found it. ${h.app.company || "This one"} is marked ${STAGES[h.app.stage]}.` : `That's in ${{ match:"the job on Job Match", resume:"your resume", rig:"your job search" }[h.go]}.`;
  answer(lead, hitList(hits, people));
}
function agenda(){
  const meets = S.apps.map(a => ({ a, m:nextMeet(a) })).filter(x => x.m).sort((x, y) => meetStart(x.m) - meetStart(y.m)), due = S.apps.filter(a => a.next && a.next <= today() && !meets.some(x => x.a === a));
  if (!meets.length && !due.length) return answer("Nothing is scheduled. Open an application to add an appointment or a follow-up date.");
  const f = meets[0]; answer([f && `Your next one is a ${MEETS[f.m.kind].toLowerCase()} with ${f.a.company || f.a.title}, ${fmtDay(f.m.date)} at ${fmtTime(f.m)}.`, due.length && `${plural(due.length, "follow-up")} due.`].filter(Boolean).join(" "), hitList([...meets.map(x => ({ app:x.a })), ...due.map(a => ({ app:a }))]));
}

/* ---------- The conversation ---------- */
const TRY = ["What's next?", "Next interview", "How am I doing?", "Help"];
function bubble(text, me, extra){
  const li = document.createElement("li"); li.className = me ? "me" : "her"; const p = document.createElement("p"); p.textContent = text; li.append(p); if (extra) li.append(extra);
  $("#chat-log").append(li); if (!me){ CHAT.said++; CHAT.last = text; } $("#chat-log").scrollTop = me || !extra ? 1e9 : li.offsetTop - 60; return li;
}
function answer(text, extra){ openChat(false); bubble(text, false, extra); say(text); MIND.kick(); }
const tryRow = list => { const d = document.createElement("div"); d.className = "tries"; d.innerHTML = list.map(t => `<button type="button" data-try="${esc(t)}">${esc(t)}</button>`).join(""); return d; };
function resetChat(){
  CHAT.desk = DEMO; $("#chat-log").innerHTML = ""; $("#chat-in").value = "";
  bubble(`Hi${S.user ? `, ${S.user}` : ""}. Type a person, a company, a job title or any keyword, and I'll find it. You can also tell me what to do.`, false, tryRow(TRY));
}
function openChat(focus = true){
  if (CHAT.desk !== DEMO) resetChat();
  if (!CHAT.on){ CHAT.on = true; if (TOUR.on && focus) pauseTour(); $("#chat").classList.toggle("side", scrollY > innerHeight * .5); $("#chat").hidden = false; document.body.classList.add("chatting"); MIND.kick(); }
  if (focus) $("#chat-in").focus({ preventScroll:true });
}
function closeChat(){ if (!CHAT.on) return; const inside = $("#chat").contains(document.activeElement); CHAT.on = false; $("#chat").hidden = true; document.body.classList.remove("chatting"); if (inside) $("#ask").focus({ preventScroll:true }); }
/* Easter egg: typing "show gaby" here swaps the brain for her portrait, and "brain" swaps it back. Nothing else in the app mentions it. */
function lookFor(text){
  if (/^show g\.?a\.?b\.?y[.!]*$/i.test(text)) return "visual";
  return S.look === "visual" && /^brain[.!]*$/i.test(text) ? "brain" : "";   // with the brain already showing, "brain" is an ordinary search
}
function showLook(look){
  setLook(look); go("home"); NARROW.matches ? closeChat() : $("#chat").classList.remove("side");   // on a phone the chat would cover her
  // She speaks once she's done changing (09-mind.js)
  MIND.settled(() => { const line = look === "visual" ? "You found me." : "Back to my brain."; CHAT.on ? bubble(line) : toast(line); say(line); });
}
/* Typing Advanced or Normal, in any capitals, switches the version. It's the only way to switch */
const versionFor = text => /^(?:(?:switch|change|go)(?: back)? to )?(?:the )?(advanced|normal)(?: version| mode)?[.!]*$/i.exec(text)?.[1].toLowerCase();
function showVersion(v){
  const name = v === "normal" ? "Normal" : "Advanced", line = setVersion(v) ? v === "normal" ? "You're in Normal. Type Advanced to go back." : "You're in Advanced. Type Normal to go back." : `You're already in ${name}.`;
  if (NARROW.matches){ closeChat(); toast(line, 5000); } else bubble(line);   // on a phone the chat would cover the change
  say(line);
}
function ask(text, spoken){
  text = text.trim(); if (!text) return; bubble(spoken || text, true); MIND.kick();
  const look = !spoken && lookFor(text); if (look) return showLook(look);
  const version = !spoken && versionFor(text); if (version) return showVersion(version);
  let c = parseCommand(text); if (!c || c.do === "unknown") c = parseCommand("gaby " + text);
  if (c.do === "tour" && !TOUR.on) c = { do:c.arg === "next" ? "next" : "unknown" };
  if (c.do === "unknown") return findRecords(text);
  if (c.do === "help"){ const d = document.createElement("div"); d.innerHTML = `<ul class="ways"><li><b>Find anything:</b> Dana, Tampa, “phone number for Luis”</li><li><b>Open a record:</b> open Ridgeway</li><li><b>Update a job:</b> move Ridgeway to final interview</li><li><b>See a status:</b> show rejected</li><li><b>Get around:</b> go to job match</li><li><b>Work the search:</b> set role to project manager, build my search</li><li><b>Job Match:</b> read my scores, read my gaps, download my resume</li><li><b>Save:</b> save a backup</li><li><b>Change how I look:</b> type Advanced or Normal${plain() ? ". I can talk and take voice commands in Advanced" : ""}</li></ul>`; return answer("Here's what I can do.", d); }
  const page = pageNow(), said = CHAT.said, spoke = VOICE.run, waiting = VOICE.wait; runCommand(c);
  if (CHAT.on && CHAT.said === said && !["copy", "hush", "find"].includes(c.do)) { const line = c.do === "go" ? "Here you go." : "Okay."; bubble(line); if (VOICE.run === spoke && VOICE.wait === waiting) say(line); }
  // The page they asked for shouldn't be hidden behind the chat
  if (CHAT.on && pageNow() !== page){ if (NARROW.matches){ closeChat(); toast(CHAT.last, 4500); } else $("#chat").classList.toggle("side", pageNow() !== "home"); }
}
$("#ask").addEventListener("click", () => CHAT.on ? closeChat() : openChat());
$("#chat-x").addEventListener("click", closeChat);
$("#chat").addEventListener("keydown", e => { if (e.key === "Escape"){ e.preventDefault(); closeChat(); } });
$("#chat-form").addEventListener("submit", e => { e.preventDefault(); const v = $("#chat-in").value; $("#chat-in").value = ""; ask(v); });
$("#chat-log").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.try) ask(b.dataset.try);
  if (b.dataset.app) S.apps.some(a => a.id === b.dataset.app) ? openApp(b.dataset.app) : bubble("That application was deleted.");
  if (b.dataset.chatGo){ go(b.dataset.chatGo); NARROW.matches ? closeChat() : $("#chat").classList.add("side"); }
});
// Phones shrink the visible area when the keyboard opens, so the chat shrinks with it
window.visualViewport?.addEventListener("resize", () => document.documentElement.style.setProperty("--seen", visualViewport.height + "px"));
