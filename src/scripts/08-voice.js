/* ---------- G.A.B.Y.'s voice (audio) and voice commands (mic). Both only work in Advanced, where Settings switches them on and off ----------
   Speech is the browser's own. The hard-won fixes for Chrome and Safari come from P.I.P.E.R. */
const synth = window.speechSynthesis, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const VOICE = { speaking:false, endedAt:0, pick:null, run:0, utter:null, wait:null, told:false, askedAt:0 };
const APPLE = /Apple/.test(navigator.vendor), VOICE_IOS = APPLE && navigator.maxTouchPoints > 1;
const US_WOMEN = ["Ava", "Allison", "Susan", "Zoe", "Samantha", "Nicky", "Google US English", "Microsoft Aria", "Microsoft Jenny", "Microsoft Michelle", "Microsoft Zira"];
const MEN = /\b(daniel|arthur|oliver|eddy|reed|rocko|grandpa|male|ryan|george|thomas|james|fred|albert|ralph|rishi|aaron|tom|guy|davis|tony|evan|nathan|alex)\b/i;
function pickVoice(){
  const us = (synth?.getVoices() || []).filter(v => /^en[-_]US/i.test(v.lang) && !MEN.test(v.name)), grade = v => /premium/i.test(v.name) ? 2 : /enhanced|natural|online/i.test(v.name) ? 1 : 0;
  for (const n of US_WOMEN){ const hit = us.filter(v => v.name.includes(n)).sort((a, b) => grade(b) - grade(a))[0]; if (hit) return hit; }
  return us[0] || null;
}
synth?.addEventListener?.("voiceschanged", () => { VOICE.pick = pickVoice(); });
const SAY_AS = [[/G\.A\.B\.Y\.(?=\s+[A-Z]|$)/g, "Gabby."], [/G\.A\.B\.Y\./g, "Gabby"], [/\bjuansi\b/gi, "Juan See"], [/\bresumes\b/gi, "résumés"], [/\bresume\b/gi, "résumé"], [/\bRIG\b/g, "rig"]];
const hush = () => { VOICE.run++; synth?.cancel(); VOICE.speaking = false; VOICE.endedAt = Date.now(); if (VOICE_IOS) setTimeout(listen, 500); };
/* Browsers keep a page silent until the first click or key press. A line that comes before that waits here and is said on that click.
   Safari also needs one line to start inside the click itself, or it blocks everything she says later, so a silent word goes first. */
let touched = false;
const voiceOn = () => !plain() && S.sound.voice, micWanted = () => !plain() && S.sound.mic && !!SR;
const mayTalk = () => touched || !!navigator.userActivation?.hasBeenActive;
function firstTouch(e){
  if (!e.isTrusted || ["Tab", "Shift", "Control", "Alt", "Meta", "Escape"].includes(e.key)) return;
  removeEventListener("click", firstTouch, true); removeEventListener("keydown", firstTouch, true); touched = true; paintSound();
  if (APPLE && synth && voiceOn()){ const u = VOICE.utter = new SpeechSynthesisUtterance("ok"); u.volume = 0; synth.speak(u); }
  const w = VOICE.wait; VOICE.wait = null;
  if (w) setTimeout(() => { if (w.run === VOICE.run && Date.now() < w.until) say(w.text, w.said); }, 80);   // unless the click made her say something else
  listen();
}
addEventListener("click", firstTouch, true); addEventListener("keydown", firstTouch, true);
/* Her hello to someone coming back, once a visit */
function greet(){
  let met = true; try { met = !!sessionStorage.getItem(KEY + "met"); } catch(_){}
  if (DEMO || !S.user || !voiceOn() || met) return;
  VOICE.wait = { text:`${$("#hi").textContent} ${$("#hi-sub").textContent}`, run:VOICE.run, until:Infinity, said:() => { try { sessionStorage.setItem(KEY + "met", 1); } catch(_){} } };
}
const noSound = () => VOICE_IOS ? "No sound came out. Turn off the iPhone's silent switch and turn the volume up." : "No sound came out. Check your volume and that this tab isn't muted. If both are fine, quit the browser fully and open it again.";
/* Says a line. done runs once, whether she finished, was stopped, or the browser wouldn't speak. */
function say(text, done){
  let t = String(text).replace(/\s+/g, " ").trim(); SAY_AS.forEach(([a, b]) => { t = t.replace(a, b); });
  if (!voiceOn() || !synth || !t){ done?.(false); return; }
  if (!mayTalk()){ VOICE.wait = { text, run:VOICE.run, until:Date.now() + 60000 }; paintSound(); done?.(false); return; }
  const busy = synth.speaking || synth.pending; if (busy) synth.cancel();
  VOICE.pick = VOICE.pick || pickVoice();
  const run = ++VOICE.run, parts = []; let i = 0, retried = false, over = false, guard;
  for (const s of t.split(/(?<=[.!?])\s+/)){ if (parts.length && parts.at(-1).length + s.length < 220) parts[parts.length - 1] += " " + s; else parts.push(s); }   // some browsers cut off one long line
  const end = ok => { if (over) return; over = true; clearTimeout(guard); if (run === VOICE.run){ VOICE.speaking = false; VOICE.endedAt = Date.now(); if (VOICE_IOS) setTimeout(listen, 500);
    if (!ok && !VOICE.told){ VOICE.told = true; setTimeout(() => toast(noSound(), 9000), 3500); } } done?.(ok); };   // said once a visit, after her words have had time to be read
  const next = () => {
    if (run !== VOICE.run) return end(false);
    const u = VOICE.utter = new SpeechSynthesisUtterance(parts[i]); let began = false;   // held on to, or Chrome can drop it mid-line
    if (VOICE.pick && !retried) u.voice = VOICE.pick; u.lang = "en-US";
    const again = () => { retried = true; u.onend = u.onerror = null; clearTimeout(guard); synth.cancel(); setTimeout(next, 150); };
    guard = setTimeout(() => { if (run !== VOICE.run) return end(false); if (!retried) again(); else { synth.cancel(); end(false); } }, 2500);
    u.onstart = () => { began = true; clearTimeout(guard); guard = setTimeout(() => end(true), 3000 + parts[i].length * 110); };
    u.onend = () => { clearTimeout(guard); if (!began && run === VOICE.run) return retried ? end(false) : again();   // it "ended" without a sound, so try once more with the browser's own voice
      if (run === VOICE.run && ++i < parts.length) next(); else end(run === VOICE.run); };
    u.onerror = e => { clearTimeout(guard); if (run === VOICE.run && /cancel|interrupt/.test(e.error) && !began && !retried) again(); else end(false); };
    synth.speak(u);
  };
  VOICE.speaking = true; if (VOICE_IOS && rec){ const r = rec; rec = null; try { r.abort(); } catch(_){} }   // an iPhone plays her too quietly while the mic is open
  busy ? setTimeout(next, 120) : next();
}
const reply = (text, ms, act) => {
  // With the chat open, she answers there
  if (CHAT.on && !$("dialog[open]")){ let b; if (act){ b = document.createElement("button"); b.type = "button"; b.className = "link"; b.textContent = act.label; b.onclick = () => { b.remove(); act.fn(); }; } bubble(text, false, b); say(text); return; }
  toast(text, ms || Math.max(3500, 1500 + text.length * 55), act); say(text); };

/* ---------- Listening ---------- */
let rec = null, quickEnds = 0;
const micOn = () => micWanted() && !document.hidden && !(VOICE_IOS && VOICE.speaking);
function paintSound(){
  const on = micWanted(); $("#mic-pill").hidden = !on;
  $("#talk-pill").hidden = !(voiceOn() && synth && !mayTalk() && (on || VOICE.wait));
  $("#chat-voice").hidden = !synth || plain(); $("#chat-voice").setAttribute("aria-pressed", S.sound.voice); $("#chat-voice").textContent = S.sound.voice ? "Voice on" : "Voice off";
  $("#chat-mic").hidden = !SR || plain(); $("#chat-mic").setAttribute("aria-pressed", on); $("#chat-mic").title = on ? "Stop listening" : "Talk to G.A.B.Y."; $("#chat-in").placeholder = on ? "Listening. Talk or type" : "A name, a job or a command";
  $("#snd-voice").checked = S.sound.voice; $("#snd-voice").disabled = !synth; $("#snd-mic").checked = S.sound.mic && !!SR; $("#snd-mic").disabled = !SR;
  $("#snd-mic-note").textContent = SR ? "Your browser may send what it hears to its maker, like Google or Apple, to turn it into words. G.A.B.Y. keeps no recordings." : "This browser can't take voice commands. Try Chrome, Edge or Safari.";
}
function setVoice(on){ S.sound.voice = on; save("sound"); if (!on) hush(); paintSound(); }
function setMic(on){ S.sound.mic = on; save("sound"); quickEnds = 0; paintSound(); if (on) listen(); else { const r = rec; rec = null; try { r?.abort(); } catch(_){} } }
/* Going to Normal silences her and closes the mic. What was on comes back with Advanced */
function applySound(){
  if (plain()){ if (VOICE.speaking) hush(); VOICE.wait = null; const r = rec; rec = null; try { r?.abort(); } catch(_){} } else { quickEnds = 0; listen(); }
  paintSound();
}
function listen(){
  if (rec || !micOn()) return;
  const r = rec = new SR(), t0 = Date.now(); r.lang = "en-US"; r.continuous = true; r.interimResults = false;
  r.onresult = e => {
    if (rec !== r) return;
    for (let k = e.resultIndex; k < e.results.length; k++){
      if (!e.results[k].isFinal) continue; let heard = e.results[k][0].transcript.trim();
      // The mic can pick up her own "Yes?" in front of the command that follows it
      if (Date.now() - VOICE.askedAt < 10000){ heard = heard.replace(/^(?:yes|yeah|yep)\b[\s,.!?]*/i, ""); if (heard){ VOICE.askedAt = 0; hush(); hear(heard); } continue; }
      if (!heard) continue;
      // While she's talking the mic hears her too, so only "stop" and "Hey Gaby" count
      if (VOICE.speaking || Date.now() - VOICE.endedAt < 700){ if (parseCommand(heard)?.do === "hush") hush(); else if (WAKE.exec(heard)?.index === 0){ hush(); hear(heard); } continue; }
      hear(heard);
    }
  };
  r.onerror = e => {
    if (e.error === "not-allowed" && !mayTalk()){ if (rec === r) rec = null; return; }   // Safari wants a click first after a reload; firstTouch tries again
    const why = { "audio-capture":"No microphone was found", "not-allowed":"The browser blocked the microphone", "service-not-allowed":APPLE ? "Speech recognition is off on this device" : "This browser blocked speech recognition", network:"This browser couldn't reach its speech service" }[e.error];
    const fix = { "not-allowed":" Allow it in the site's settings, then turn them on again.", "service-not-allowed":APPLE ? " Turn on Siri or Dictation in the device's settings, then try again." : " Try Chrome, Edge or Safari.", network:" Check your connection, or try Chrome, Edge or Safari." }[e.error] || "";
    if (why){ setMic(false); toast(`${why}, so voice commands are off.${fix}`, 8000); }
  };
  // Browsers stop after a pause, so it starts again. If it keeps stopping at once, something's wrong and it gives up.
  r.onend = () => { if (rec !== r) return; rec = null; quickEnds = Date.now() - t0 < 1000 ? quickEnds + 1 : 0; if (quickEnds > 5){ setMic(false); toast("Voice commands aren't working in this browser right now, so they're off."); } else setTimeout(listen, 300); };
  try { r.start(); } catch(_){ rec = null; }
}
document.addEventListener("visibilitychange", () => { if (document.hidden){ const r = rec; rec = null; try { r?.abort(); } catch(_){} } else listen(); });

/* ---------- What the words mean. Only a whole matching sentence counts, so ordinary talk nearby does nothing ---------- */
const STAGE_WORDS = [[/^applied$/, "applied"], [/^(initial|first)( interviews?| round)?$|^phone screens?$/, "screen"], [/^mid(dle)?[ -]?stages?$|^interview(s|ing)?$/, "interview"], [/^final( interviews?| round| stages?)?$/, "final"], [/^offer(s|ed)?$/, "offer"], [/^reject(ed|ions?)$/, "rejected"], [/^(job )?filled$/, "filled"]];
const STAGE_SAID = "applied|(?:initial|first|final)(?: interviews?| round)?|final stages?|phone screens?|mid(?:dle)?[ -]?stages?|interviews?|interviewing|offers?|offered|rejected|rejections?|(?:job )?filled";
const MOVE_TO = new RegExp(`^(?:mark|move|set|change) (.+?) (?:as|to) (${STAGE_SAID})$`), SHOW_STAGE = new RegExp(`^show (?:me )?(?:my |the )?(all|everything|${STAGE_SAID})(?: (?:jobs|applications|stages))?$`);
const stageOf = w => STAGE_WORDS.find(([re]) => re.test(w))?.[1];
const PLACES = { home:"home", rig:"rig", "job search":"rig", resume:"resume", "job match":"match", application:"tracker", applications:"tracker", tracker:"tracker", dashboard:"tracker", settings:"settings" };
function parseCommand(heard){
  let o = String(heard).replace(/[’‘]/g, "'").replace(/é/g, "e").replace(/[.,!?]+(?=\s|$)/g, "").replace(/\s+/g, " ").trim();
  const n = /^(?:(?:hey|hi|ok|okay) )?(?:g\.a\.b\.y\b\.?|gaby\b|gabby\b|gabbie\b|gabi\b|gabbi\b) ?/i.exec(o), named = !!n; if (n) o = o.slice(n[0].length);
  o = o.replace(/^(?:please|can you|could you) /i, "").replace(/ please$/i, "").trim(); const t = o.toLowerCase(); let m;
  const is = re => (m = re.exec(t)), cmd = (d, arg) => ({ do:d, arg, named });
  if (is(/^(stop|quiet|be quiet|stop talking|shush)$/)) return cmd("hush");
  if (is(/^(stop listening|(mic|microphone) off|turn off (the |your )?(mic|microphone|voice commands)|turn (the |your )?(mic|microphone|voice commands) off)$/)) return cmd("mic-off");
  if (is(/^(mute|turn off (the |your )?(voice|audio|sound)|turn (the |your )?(voice|audio|sound) off)$/)) return cmd("voice", false);
  if (is(/^(unmute|turn on (the |your )?(voice|audio|sound)|turn (the |your )?(voice|audio|sound) on)$/)) return cmd("voice", true);
  if (is(/^(help|what can (i|you) (say|do))$/)) return cmd("help");
  if (is(/^(exit|end|stop|leave|close) (the )?(demo|tour)$/)) return cmd("demo-end");
  if (is(/^(start|play|run|show|open|take)( me)? (the |a )?(demo|tour)$/)) return cmd(m[4] === "tour" ? "tour-start" : "demo");
  if (is(/^(next|back|pause|play|continue)$/)) return cmd("tour", m[1]);
  if (is(/^(?:set|change|make) (?:the |my )?(role|job title|industry|location|city) (?:to|as) (.+)$/)) return cmd("field", { key:{ role:"role", "job title":"role", industry:"industry" }[m[1]] || "location", value:o.slice(-m[2].length) });
  if (is(/^(build|make|write|create) (my |the |a )?(job |boolean )?(search|boolean)$/)) return cmd("build");
  if (is(/^copy (my |the )?(job |boolean )?(search|boolean)$/)) return cmd("copy");
  if (is(/^search (?:on )?(linked ?in|indeed|zip ?recruiter)$/)) return cmd("board", m[1][0] === "z" ? "ziprecruiter" : m[1] === "indeed" ? "indeed" : "linkedin");
  if (is(/^(score|check|rate) (this|the|my|it)( job)?$/)) return cmd("score");
  if (is(/^(read( me)?|tell me|what are|what's|whats) (my |the )?(scores?|match)$/)) return cmd("scores");
  if (is(/^(read( me)?|tell me|what are) (my |the )?gaps$/)) return cmd("gaps");
  if (is(/^(download|save) (my |the )?(tailored )?(resume|pdf)$/)) return cmd("pdf");
  if (is(/^(download|save) (my |the )?(cover )?letter( pdf)?$/)) return cmd("letter");
  if (is(/^i( have|'ve)? applied( to (this|it)( job| one)?)?$/)) return cmd("applied");
  if (is(MOVE_TO)) return cmd("stage", { who:m[1], stage:stageOf(m[2]) });
  if (is(SHOW_STAGE)) return cmd("filter", stageOf(m[1]) || "");
  if (is(/^(how am i doing|how many (jobs|applications).*|give me an update)$/)) return cmd("status");
  if (is(/^(what's next|whats next|what is next|what should i do( next)?)$/)) return cmd("next");
  if (is(/^(save|make|create) (a |my )?back ?up$/)) return cmd("backup");
  if (is(/^close( (settings|this|it))?$/)) return cmd("close");
  if (is(/^(?:go|take me)(?: back)? home$/) && named) return cmd("go", "home");
  if (is(/^((?:go|take me|bring me)(?: back)? to|open(?: up)?|pull up|bring up|show(?: me)?)? ?(?:the |my |your )?(home|rig|job search|resume|job match|applications?|tracker|dashboard|settings)(?: page| tab)?$/) && (m[1] || named)) return cmd("go", PLACES[m[2]]);
  if (is(/^(?:when is |when's |what's |show (?:me )?)?(?:my )?(?:next|upcoming) (?:interviews?|appointments?|meetings?)$|^when is my (?:interview|appointment)$|^(?:show (?:me )?)?(?:my )?(?:follow.?ups|appointments|schedule)$/)) return cmd("agenda");
  if (named && is(/^(find|search(?: for)?|look up|look for|pull up|open up|open|show me|who is|who's) (.+)$/)) return cmd("find", { q:o.slice(-m[2].length), open:/^(open|open up|pull up)$/.test(m[1]) });
  return named ? cmd("unknown", t) : null;
}
const go = view => { if (location.hash.slice(1) !== view) history.pushState(null, "", "#" + view); show(); };
function spotlight(el){ $$(".spot").forEach(x => x.classList.remove("spot")); if (!el) return; el.classList.add("spot"); el.scrollIntoView({ block:TOUR.on ? "start" : "center", behavior:still() || TOUR.on ? "auto" : "smooth" }); }
/* Browsers usually want a real click before opening a tab. If this one does, the button gets lit up instead. */
function voiceOpen(link, view, what){
  go(view); const h = link.handOff; if (h && !h.ready()) return;
  const url = h ? h.go() : link.href, w = window.open(url, "_blank");
  if (w){ w.opener = null; reply(`Opening ${what}.`); } else { spotlight(link); setTimeout(() => link.classList.remove("spot"), 8000); reply("Your browser needs a click to open a new tab. I lit up the button."); }
}
/* With the chat open, whatever you say is treated like something you typed. Otherwise only a real command counts. */
/* "Hey Gaby" opens the chat. The command can follow in the same breath or come next. Browsers spell her name many ways, but it's always shown as Gaby. */
const WAKE = /\b(?:hey|hi|hello|ok|okay)[,.!]? (?:g\.? ?a\.? ?b\.? ?y\b\.?|gabb?(?:y|i|ie|ey|e)\b)[\s,.!?]*/i;
function hear(heard){
  heard = heard.replace(/^(?:gabb?(?:y|i|ie|ey|e))\b/i, "Gaby");   // only when she's being called, so a contact named Gabby can still be found
  const w = WAKE.exec(heard);
  if (w){
    if (!CHAT.on){ $$("dialog[open]").forEach(d => d.close()); openChat(false); }
    const rest = heard.slice(w.index + w[0].length).trim(), call = w[0].split(/[\s,.!?]/)[0].toLowerCase().replace(/^./, c => c.toUpperCase()) + " Gaby"; if (rest) return ask(rest, `${call}, ${rest}`);
    bubble(call, true); bubble("I'm listening."); VOICE.askedAt = Date.now(); say("Yes?"); return;
  }
  if (CHAT.on) return ask(heard, heard); const c = parseCommand(heard); if (c) runCommand(c); }
function runCommand(c){
  const a = c.arg, j = S.job, r = j.result;
  // Moving around by voice pauses the tour, so the two don't fight over the page
  if (TOUR.on && !["tour", "tour-start", "demo", "demo-end", "voice", "mic-off", "hush"].includes(c.do)) pauseTour();
  if (plain() && (c.do === "voice" || c.do === "mic-off")) return reply("My voice and voice commands only work in Advanced. Type Advanced here to switch.");
  const act = {
    hush, "mic-off":() => { setMic(false); reply("Voice commands are off. Turn them back on in Settings."); },
    voice:() => { setVoice(a); a ? reply("My voice is back on.") : toast("G.A.B.Y.'s voice is off"); },
    help:() => { openSettings(); $("#say-list").open = true; $("#say-list").scrollIntoView({ block:"center" }); say("Here's what you can say."); },
    demo:openDemo, "tour-start":startTour, "demo-end":() => { if (DEMO) exitDemo(); }, tour:() => { if (TOUR.on) ({ next:() => stepTour(1), back:() => stepTour(-1), pause:pauseTour, play:resumeTour, continue:resumeTour })[a](); },
    field:() => { S.rig[a.key] = a.value.charAt(0).toUpperCase() + a.value.slice(1); save("rig"); go("rig"); reply(`${{ role:"Role", industry:"Industry", location:"Location" }[a.key]} is ${S.rig[a.key]}.`); },
    build:() => voiceOpen($("#rig-open"), "rig", llm().name), score:() => voiceOpen($("#job-open"), "match", `${llm().name}. The prompt is copied, so paste it in`),
    board:() => S.rig.bool ? voiceOpen($("#go-" + a), "rig", BOARDS[a]) : reply("There's no search saved yet. Say, build my search."),
    copy:async () => { if (!S.rig.bool) return reply("There's no search saved yet. Say, build my search."); go("rig"); if (await copyText(S.rig.bool)) reply("Search copied."); else { spotlight($("#rig-copy-bool")); reply("Your browser needs a click to copy. I lit up the button."); } },
    scores:() => r ? reply(scoreWords(r)) : reply("There's no job scored yet."),
    gaps:() => reply(!r ? "There's no job scored yet." : r.gaps.length ? `The gaps they'll notice: ${r.gaps.join(". ")}.` : "No gaps were listed.", 9000),
    letter:() => { const t = letterToSend(); if (t){ go("match"); letterFile(t, j.company, j.title, today()); say("Saving your cover letter."); } else reply("There's no cover letter yet. Tick the cover letter box on Job Match first."); },
    pdf:() => { if (j.resume){ go("match"); resumeFile(j.resume, j.company, j.title); say("Saving your resume."); } else reply("There's no tailored resume yet. Your AI writes one when it says a job is worth applying to."); },
    applied:() => { go("match"); const b = $('#j-result [data-act="applied"]'); if (!r) reply("Score the job first, or add it on the Applications page."); else if (!b) reply("That one's already in your applications."); else { b.click(); if (S.job.appId) say("Added to your applications. Good luck."); } },
    stage:() => {
      const w = a.who.replace(/^(the|my) /, ""), hits = S.apps.filter(x => (x.company + " " + x.title).toLowerCase().includes(w));
      if (hits.length !== 1) return reply(hits.length ? `${hits.length} applications match ${w}. Say the company's name.` : `I can't find ${w} in your applications.`);
      const x = hits[0], was = [x.stage, structuredClone(x.log)]; setStage(x, a.stage); go("tracker");
      reply(`${x.company || x.title} moved to ${STAGES[x.stage]}.`, 7000, { label:"Undo", fn:() => { [x.stage, x.log] = was; save("apps"); renderTracker(); } });
    },
    filter:() => { FILTER = a; go("tracker"); const n = a ? S.apps.filter(x => x.stage === a).length : S.apps.length; reply(a ? `${plural(n, "application")} in ${STAGES[a]}.` : `All ${plural(n, "application")}.`); },
    status:() => { const n = S.apps.length, live = S.apps.filter(x => INTERVIEWING.includes(x.stage)).length, off = S.apps.filter(x => x.stage === "offer").length, wk = S.apps.filter(x => weekStart(x.date) === weekStart(today())).length; reply(n ? `${plural(wk, "application")} this week and ${n} in all. ${live} in interviews${off ? `, and ${plural(off, "offer")}` : ""}.` : "No applications yet. Let's find you one."); },
    next:() => { const [line, , to] = nextStep(); go(to); reply(line); },
    backup:() => saveBackup(false), close:() => $("dialog[open]") ? $("dialog[open]").close() : closeChat(), agenda, find:() => findRecords(a.q, a.open),
    go:() => { if (a === "settings") return $("#set").open || openSettings(); go(a); },
    unknown:() => reply("I didn't catch that. Say, G.A.B.Y., help, to hear what I can do.")
  }[c.do];
  act();
}
const scoreWords = r => `Fit ${pct(r.fit)}, niche ${pct(r.niche)}, hard requirements ${pct(r.hard)}. ${r.avg !== null ? `The average is ${pct(r.avg)}. ` : ""}Your AI says ${r.worth ? "it's worth applying" : "it's probably not worth it"}.`;
$("#snd-voice").addEventListener("change", e => { setVoice(e.target.checked); if (S.sound.voice) say("My voice is on."); });
$("#snd-mic").addEventListener("change", e => setMic(e.target.checked));
$("#snd-test").addEventListener("click", () => S.sound.voice ? say(`This is how I sound${S.user ? `, ${S.user}` : ""}.`, ok => { if (!ok) toast(noSound(), 9000); }) : toast("G.A.B.Y.'s voice is off. Turn it on first."));
$("#chat-voice").addEventListener("click", () => { setVoice(!S.sound.voice); if (S.sound.voice) say("My voice is on."); });
$("#talk-pill").addEventListener("click", () => { if (!VOICE.wait) setTimeout(() => { if (!VOICE.speaking) say("Now I can talk."); }, 200); });
$("#chat-mic").addEventListener("click", () => setMic(!S.sound.mic));
$("#mic-pill").addEventListener("click", () => { setMic(false); toast("Voice commands are off"); });
