/* ---------- The demo desk and the tour ----------
   Signing in as "Demo" opens the sample desk and nothing more: no tour, no narration. The guided tour of the same desk only starts from Settings or by asking for it.
   DEMO switches saving over to memory, so the real data in this browser isn't read or touched. Leaving reloads the page. */
const TOUR = { on:false, run:0, i:0, paused:false };
const isDemoName = n => /^demo$/i.test(String(n).trim());
function enterDemo(){
  const sound = { ...S.sound }, ai = S.llm, look = S.look, motion = S.motion, version = S.version; hush();
  DEMO = true; MEM.clear(); loadAll(); S.sound = sound; S.llm = ai; S.look = look; S.motion = motion; S.version = version; FILTER = FIND = ""; $("#app-find").value = "";
  $("#alerts").innerHTML = ""; $("#toast").classList.remove("show"); $$("dialog[open]").forEach(d => d.close()); $("#demo-exit").hidden = false;
}
function openDemo(){
  enterDemo(); seedDemo(); HIST.reset(); history.replaceState(null, "", "#home"); renderAll(true); MIND.kick();
  toast("This is Maya's sample desk. Try anything. None of it is saved.", 6000);
}
function startTour(){ enterDemo(); TOUR.on = true; TOUR.paused = false; document.body.classList.add("touring"); $("#tour").hidden = false; playStep(0); }
function exitDemo(){ TOUR.run++; hush(); location.replace(location.pathname); }

/* Maya's desk as it stands at each point of the tour, so Next, Back and Replay always land on the right picture */
function demoDesk(at){
  seedDemo(); S.appView = "list"; ["#r-status", "#j-status", "#cv-status"].forEach(x => { $(x).textContent = ""; });
  if (at < AT.search) S.rig = structuredClone(SHAPES.rig); else if (at <= AT.answer) S.rig.bool = S.rig.answer = "";
  if (at < AT.job) S.job = structuredClone(SHAPES.job); else if (at < AT.scores) Object.assign(S.job, { result:null, resume:"", reply:"" });
  if (at >= AT.dash) S.job.appId = addApp({ company:S.job.company, title:S.job.title, url:S.job.url, about:S.job.about, jd:S.job.jd, resume:S.job.resume, scores:cleanScores(S.job.result) }).id;
  HIST.reset();
}
const DEMO_REPLY = () => `Company: Harborlight Construction\nJob title: Healthcare Project Manager\nFit score: 92% - Same work, same size of project\nNiche score: 86% - Occupied clinic renovations with ICRA\nHard requirements score: 95% - Meets the years, degree and Procore\nAverage score: 91%\nVerdict: Worth applying - You've already done this exact work.\nStrengths:\n- Finished an occupied clinic renovation 3 weeks early\n- ICRA Class IV and Procore, both named in the posting\n- Already runs projects of this size in Tampa\nGaps:\n- Only one named healthcare project\n- No hospital inpatient work shown\n\nRESUME START\n${DEMO_RESUME}\nRESUME END\n\nCHECK THESE:\n${DEMO_CHECKS.replace(/^/gm, "- ")}`;
const pasteTo = (sel, v) => { $(sel).value = v; $(sel).dispatchEvent(new InputEvent("input", { bubbles:true, inputType:"insertFromPaste" })); };
const STEPS = [
  { view:"home", say:"Hi, I'm G.A.B.Y. This is Maya's desk. She's made up, and nothing you do here is saved. Let me show you how I help you land a job." },
  { view:"home", get say(){ return plain() ? "My four sections are the big boxes down this page, and they're always in the bar at the top. I'm in the corner whenever you need me." : "Each ring around me is a step in your search, and each point of light is a job. The closer to me, the closer to an offer. Click one to open it. My four sections sit around the outside."; } },
  { view:"resume", el:"#cv-drop", say:"It starts with your resume. Upload a PDF or Word file and I'll read all of it. You can add other documents too." },
  { view:"resume", el:"#contact", say:"These details go at the top of your resumes. I keep your name and contact details out of what goes to your AI." },
  { view:"rig", el:".unsure", say:"Not sure what to go after? Your AI can read your resume, ask you a few questions, and suggest your three strongest directions." },
  { id:"search", view:"rig", el:"#rig-form", say:"To find jobs, give me the role, the industry and the location. One button takes them to your AI.", act:async live => {
    const want = { ...S.rig }; S.rig = structuredClone(SHAPES.rig); renderRig();
    for (const [k, sel] of Object.entries(RIG_IN)) for (let n = 2; n <= want[k].length + 1; n += 2){ if (!live()) return; $(sel).value = S.rig[k] = want[k].slice(0, n); await rest(still() ? 0 : 35); }
  } },
  { id:"answer", view:"rig", el:"#r-out", say:"Paste the answer back. It stays there so you can edit it. I fix the quotes, the parentheses, and the capital ANDs and ORs. Then you can search LinkedIn, Indeed or ZipRecruiter.", act:async live => {
    const messy = "Sure! Here's your search:\n(Construction Project Manager or “Project Manager” or “Senior Project Manager”) and (“healthcare construction” or “ICRA” or “tenant improvement”) and (Tampa or “St. Petersburg” or Florida)";
    $("#r-answer").value = messy; await rest(1800); if (live()){ pasteTo("#r-answer", messy); spotlight($("#r-out")); }
  } },
  { id:"job", view:"match", el:"#job-form", say:"Found one you like? Paste the company's About section and the job description, and your AI scores it against your resume." },
  { id:"scores", view:"match", el:"#j-result", say:"Three scores come back: fit, niche and hard requirements. Your AI does all the scoring and tells you if it's worth applying. This one averages 91%, so it is.", act:async () => { Object.assign(S.job, { result:null, resume:"", reply:"" }); pasteTo("#j-reply", DEMO_REPLY()); spotlight($("#j-result")); } },
  { view:"match", el:"#tailor", say:"Because it's worth it, your AI also writes a resume for this exact job. It lists anything to double-check, and one click saves the PDF." },
  { view:"match", say:"Some jobs want a cover letter too. Tick the box, and your AI writes a short one from your tailored resume. It might ask you a question or two first. Paste it here and it becomes a matching PDF.", act:async () => { S.job.cover = true; paintCover(); pasteTo("#j-letter", DEMO_LETTER); spotlight($("#cover")); } },
  { id:"dash", view:"tracker", el:"#tiles", say:"Press I applied to this, and it lands on your dashboard. The boxes on top count the jobs in each status. Click one to see only those." },
  { view:"tracker", el:"#app-list .day", say:"Your applications are separated by status. Each one shows the company, the title, a button that goes straight to the job post, and in the corner, the days since its status last changed." },
  { view:"tracker", say:"Prefer to see it all at once? Switch to the board, and drag a job to its new status. This one just got an initial interview.", act:async live => { setAppView("board"); spotlight($(".board")); await rest(2600); if (!live()) return; const a = S.apps.find(x => x.company.startsWith("Ridgeway")); setStage(a, "screen"); renderTracker(); spotlight($(`[data-id="${a.id}"]`)); } },
  { view:"tracker", say:"Click anywhere else on a job to open its record. It has your notes, the salary, the follow-up date, the job description and the exact resume you sent.", act:async () => openApp(S.apps.find(x => x.company.startsWith("Alder")).id) },
  { view:"tracker", say:"Once you're interviewing, keep your contacts and appointments here. Add the date to your calendar, then have your AI prepare your screening questions.", act:async () => { openApp(S.apps.find(x => x.company.startsWith("Alder")).id); spotlight($("#kit")); } },
  { view:"home", say:"Can't remember where you saw a name? Click me and type it. I'll search every job, contact and note, and you can give me commands here too.", act:async live => { await rest(900); if (!live()) return; openChat(false); $("#tour").classList.add("right"); await rest(900); if (live()) ask("Dana"); } },
  { view:"home", say:"I come in two versions. Type Advanced in my chat for a live map of your job search, or Normal for the plain and simple one.", act:async live => { await rest(900); if (!live()) return; openChat(false); $("#tour").classList.add("right"); spotlight($("#chat-form")); } },
  { view:"home", get say(){ return plain() ? "I can also talk and take voice commands, but only in Advanced. Once you're there, turn either one on or off in Settings." : "In Advanced, you can turn my voice and voice commands on or off. With commands on, just say: G.A.B.Y., what's next?"; }, act:async () => { if (!plain()){ openSettings(); spotlight($("#set-sound")); } } },
  { view:"home", el:"#set-backup", say:"Save a backup here. It's one small file that brings everything back if this browser's memory gets wiped, and I'll remind you every 45 minutes and each time you apply. On a computer with Chrome or Edge, your resumes, cover letters and backups can all go in one folder.", act:async () => { openSettings(); spotlight($("#set-backup")); } },
  { view:"home", say:"That's the tour. Look around Maya's desk as long as you like, or exit the demo and sign in with your own name." }
];
const AT = Object.fromEntries(STEPS.map((s, i) => [s.id, i]).filter(([id]) => id));
const rest = ms => new Promise(r => setTimeout(r, ms));
/* Resolves when she's done talking. If the browser made no sound (or ended far too soon to have), it waits long enough to read. */
function narrate(line){
  $("#tour-say").textContent = line;
  const words = line.split(" ").length, read = 1400 + words * 310, t0 = Date.now();
  return new Promise(res => say(line, ok => { const took = Date.now() - t0; setTimeout(res, ok && took > words * 200 ? 0 : Math.max(0, read - took)); }));
}
async function playStep(i){
  const run = ++TOUR.run, s = STEPS[TOUR.i = i], live = () => run === TOUR.run; hush(); TOUR.paused = false; $("#toast").classList.remove("show");
  $$("dialog[open]").forEach(d => d.close()); closeChat(); demoDesk(i); history.replaceState(null, "", "#" + s.view); renderAll(); paintTour();
  spotlight(s.el && $(s.el)?.getClientRects().length ? $(s.el) : null);
  // The card sits on whichever side the highlighted part isn't
  const r = $(".spot")?.getBoundingClientRect(); $("#tour").classList.toggle("right", !!r && r.width < innerWidth * .6 && r.left + r.width / 2 < innerWidth / 2);
  await Promise.all([narrate(s.say), s.act?.(live)]);
  if (!live()) return; await rest(700);
  if (live() && i < STEPS.length - 1) playStep(i + 1);
}
function paintTour(){
  const last = TOUR.i === STEPS.length - 1;
  $("#tour-n").textContent = `${TOUR.i + 1} of ${STEPS.length}`; $("#tour-back").disabled = !TOUR.i;
  $("#tour-next").textContent = last ? "Replay" : "Next"; $("#tour-pause").hidden = last; $("#tour-pause").textContent = TOUR.paused ? "Play" : "Pause";
}
const stepTour = d => playStep(d > 0 && TOUR.i === STEPS.length - 1 ? 0 : Math.max(0, TOUR.i + d));
function pauseTour(){ if (!TOUR.on || TOUR.paused || TOUR.i === STEPS.length - 1) return; TOUR.paused = true; TOUR.run++; hush(); paintTour(); }
const resumeTour = () => { if (TOUR.paused) playStep(TOUR.i); };
$("#tour-next").addEventListener("click", () => stepTour(1));
$("#tour-back").addEventListener("click", () => stepTour(-1));
$("#tour-pause").addEventListener("click", () => TOUR.paused ? resumeTour() : pauseTour());
$$("#tour-exit,#demo-exit").forEach(b => b.addEventListener("click", exitDemo));
$("#set-demo").addEventListener("click", openDemo);
$("#set-tour").addEventListener("click", startTour);
// Clicking or typing on the page means they're exploring, so the tour waits
["pointerdown", "keydown"].forEach(t => document.addEventListener(t, e => { if (TOUR.on && e.isTrusted && !e.target.closest?.("#tour,#demo-exit,#mic-pill") && !["Tab", "Shift"].includes(e.key)){ pauseTour(); spotlight(null); } }, true));
