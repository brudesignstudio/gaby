/* ---------- Interviews: the people, the appointments, calendars, and a prompt that writes the practice questions ---------- */
const MEETS = { screen:"Phone screen", video:"Video interview", onsite:"In-person interview", other:"Meeting" }, LENGTHS = [15, 30, 45, 60, 90, 120, 180, 240];
const PERSON = [["name", "Name", "text"], ["title", "Title", "text"], ["email", "Email", "email"], ["phone", "Phone number", "tel"]];
// Contacts from before there was a Save button count as saved
const cleanPerson = p => { const x = shaped({ name:"", title:"", email:"", phone:"", saved:false }, p); if (typeof p?.saved !== "boolean") x.saved = !!(x.name.trim() || x.email.trim() || x.phone.trim()); return x; };
function cleanMeet(m){
  const x = shaped({ id:"", kind:"video", date:"", time:"", mins:60, where:"", seq:0, sent:"" }, m);
  if (!/^[\w-]+$/.test(x.id)) x.id = newId(); if (!Object.hasOwn(MEETS, x.kind)) x.kind = "other";
  if (!isDate(x.date)) x.date = ""; if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time)) x.time = ""; if (!LENGTHS.includes(x.mins)) x.mins = 60; if (!Number.isInteger(x.seq)) x.seq = 0;
  return x;
}
const talking = a => ["screen", "interview", "offer"].includes(a.stage) || a.contacts.length > 0 || a.meets.length > 0 || !!a.prep;
const meetStart = m => { const d = fromISO(m.date), [h, n] = m.time.split(":").map(Number); d.setHours(h, n); return d; };
const fmtTime = m => meetStart(m).toLocaleTimeString("en-US", { hour:"numeric", minute:"2-digit" });
/* The next one that isn't over yet */
const nextMeet = a => a.meets.filter(m => m.date && m.time && +meetStart(m) + m.mins * 6e4 > Date.now()).sort((x, y) => meetStart(x) - meetStart(y))[0];

/* Calendars. G.A.B.Y. has no server or sign-in, so it hands the event over ready to save. Contacts' emails and phones stay out of web addresses.
   On an iPhone, the Google link opens the Google Calendar app if it's installed. Outlook's app doesn't take these links, so that one opens the website. */
function calEvent(a, m){
  const start = meetStart(m), end = new Date(+start + m.mins * 6e4), at = a.company || a.title || "the company";
  return { title:`${MEETS[m.kind]} with ${at}`, start, end, where:m.where.trim(), notes:[a.title && `Job: ${a.title}`, safeUrl(a.url) && `Posting: ${safeUrl(a.url)}`].filter(Boolean).join("\n") };
}
const utc = d => d.toISOString().replace(/[-:]|\.\d+/g, "");
const googleUrl = e => "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action:"TEMPLATE", text:e.title, dates:`${utc(e.start)}/${utc(e.end)}`, location:e.where, details:e.notes });
const outlookUrl = (e, host) => `https://${host}/calendar/0/deeplink/compose?` + new URLSearchParams({ path:"/calendar/action/compose", rru:"addevent", subject:e.title, startdt:e.start.toISOString(), enddt:e.end.toISOString(), location:e.where, body:e.notes });
/* Same ID with a higher number each time, so opening the file again updates the event in calendars that support it */
function icsText(a, m){
  const e = calEvent(a, m), t = s => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n"), enc = new TextEncoder();
  const people = a.contacts.filter(p => p.name || p.email).map(p => [p.name, p.title, p.email, p.phone].filter(Boolean).join(", ")).join("\n");
  const fold = l => { let out = "", n = 0; for (const c of l){ const b = enc.encode(c).length; if (n + b > 73){ out += "\r\n "; n = 1; } out += c; n += b; } return out; };
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//G.A.B.Y.//Interviews//EN", "METHOD:PUBLISH", "BEGIN:VEVENT", `UID:${m.id}@gaby`, `SEQUENCE:${m.seq}`, `DTSTAMP:${utc(new Date())}`, `DTSTART:${utc(e.start)}`, `DTEND:${utc(e.end)}`, `SUMMARY:${t(e.title)}`, `LOCATION:${t(e.where)}`, `DESCRIPTION:${t([e.notes, people && "Meeting:\n" + people].filter(Boolean).join("\n"))}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${t(e.title)}`, "TRIGGER:-PT1H", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n");
}
const meetKey = (a, m) => [m.kind, m.date, m.time, m.mins, m.where.trim(), a.company].join("|");

const interviewPrompt = a => {
  const none = "(not given)", v = (s, n) => String(s).trim().slice(0, n) || none;
  return fill(PROMPTS.interview, { COMPANY:v(a.company, 200), TITLE:v(a.title, 200), ABOUT:v(a.about, 6000), JD:v(a.jd, 18000), RESUME:v(scrub(a.resume.trim() || S.cv.text), 24000), EXTRA:v(scrub(S.cv.extra), 24000), AUTH:v(S.cv.auth, 60), NOTES:v(scrub(a.notes), 4000),
    MEETS:a.meets.filter(m => m.date).map(m => `- ${MEETS[m.kind]}, ${fmtDay(m.date)}${m.time ? ` at ${fmtTime(m)}, ${m.mins} minutes` : ""}`).join("\n") || none,
    PEOPLE:a.contacts.filter(p => p.name.trim() || p.title.trim()).map(p => `- ${[p.name, p.title].map(x => x.trim()).filter(Boolean).join(", ")}`).join("\n") || none });
};

/* A contact is boxes to fill in until it's saved, then a card. What's typed is kept either way, so closing the record before pressing Save loses nothing */
const contactRow = (p, i, more) => {
  const who = esc(p.name.trim() || `contact ${i + 1}`), mail = p.email.trim(), tel = p.phone.trim(), drop = `<button type="button" class="btn quiet danger" data-drop="person" aria-label="Remove ${who}">Remove</button>`;
  if (p.saved) return `<div class="contact" data-p="${i}"><div class="contact-in"><b>${esc(p.name.trim() || "No name")}</b>${p.title.trim() ? `<span>${esc(p.title)}</span>` : ""}
    ${mail || tel ? `<p>${/^\S+@\S+$/.test(mail) ? `<a href="mailto:${esc(encodeURI(mail))}">${esc(mail)}</a>` : mail ? `<span>${esc(mail)}</span>` : ""}${digits(tel) ? `<a href="tel:${esc(tel.replace(/[^\d+]/g, ""))}">${esc(tel)}</a>` : tel ? `<span>${esc(tel)}</span>` : ""}</p>` : ""}</div>
    <div class="row"><button type="button" class="btn" data-edit aria-label="Edit ${who}">Edit</button>${drop}</div></div>`;
  return `${more ? "" : `<div class="people-h" aria-hidden="true">${PERSON.map(([, n]) => `<span>${n}</span>`).join("")}</div>`}<div class="person" data-p="${i}">${PERSON.map(([k, n, t]) => `<div class="field"><input type="${t}" data-f="${k}" value="${esc(p[k])}" aria-label="${n}, contact ${i + 1}" placeholder="${n}"></div>`).join("")}
    <div class="row"><button type="button" class="btn primary" data-keep>Save contact</button>${drop}</div></div>`;
};
function keepContact(a, i){
  const p = a.contacts[i];
  if (!PERSON.some(([k]) => p[k].trim())){ toast("Add a name, email or phone number first"); return $(`[data-p="${i}"] input`).focus(); }
  PERSON.forEach(([k]) => { p[k] = p[k].trim(); }); p.saved = true; save("apps"); renderKit(a); $('[data-add="person"]').focus({ preventScroll:true }); toast(`${p.name || "Contact"} saved in this record.`);
}

/* The interview part of an application's record */
function renderKit(a){
  const box = $("#kit"); if (!box) return;
  if (!talking(a)){ box.innerHTML = '<p class="hint">When you hear back, change the stage to Phone screen or Interviewing. You\'ll get a place for contacts, appointments and practice questions.</p>'; return; }
  box.innerHTML = `<section><div class="panel-h"><h3>Appointments</h3><button type="button" class="btn" data-add="meet">Add an appointment</button></div>
      ${a.meets.map((m, i) => `<div class="meet" data-m="${i}">
        <div class="meet-in"><div class="field"><label for="m${i}k">What</label><select id="m${i}k" data-f="kind">${Object.entries(MEETS).map(([k, n]) => `<option value="${k}"${k === m.kind ? " selected" : ""}>${n}</option>`).join("")}</select></div>
        <div class="field"><label for="m${i}d">Date</label><input id="m${i}d" data-f="date" type="date" value="${m.date}"></div>
        <div class="field"><label for="m${i}t">Time</label><input id="m${i}t" data-f="time" type="time" value="${m.time}"></div>
        <div class="field"><label for="m${i}l">Length</label><select id="m${i}l" data-f="mins">${LENGTHS.map(n => `<option value="${n}"${n === m.mins ? " selected" : ""}>${n < 60 ? `${n} min` : `${n / 60} hr`}</option>`).join("")}</select></div></div>
        <div class="field"><label for="m${i}w">Address, phone number or video link</label><input id="m${i}w" data-f="where" type="text" value="${esc(m.where)}"></div>
        <div class="row" data-cal></div></div>`).join("") || '<p class="hint">No appointments yet.</p>'}
    </section>
    <section><div class="panel-h"><h3>Company contacts</h3><button type="button" class="btn" data-add="person">Add a contact</button></div>
      ${a.contacts.length ? `<div class="people">${a.contacts.map((p, i) => contactRow(p, i, i > 0 && !a.contacts[i - 1].saved)).join("")}</div>` : '<p class="hint">Add the recruiter, the hiring manager and anyone else you\'ll meet.</p>'}
    </section>
    <section><h3>Practice questions</h3><p class="hint">Your AI gets the job description, the About section, the resume you sent, your appointments, your notes, and your contacts' names and titles. Their emails and phone numbers stay here.</p>
      <div class="row"><a class="btn primary" id="kit-open" target="_blank" rel="noopener" href="#">Prepare my questions in ${esc(llm().name)}</a><button type="button" class="btn quiet" id="kit-copy">Copy prompt only</button></div>
      <div class="field"><label for="a-prep">Keep the questions here</label><textarea id="a-prep" data-k="prep" rows="${a.prep ? 12 : 3}" placeholder="Paste the answer so it's here when you need it">${esc(a.prep)}</textarea></div></section>`;
  const ready = () => { if (a.jd.trim()) return true; const j = $("#a-jd"); j.closest("details").open = true; j.focus(); toast("Paste the job description first"); return false; };
  handOff($("#kit-open"), { ready, prompt:() => interviewPrompt(a) }); $("#kit-copy").onclick = () => copyPrompt(ready, () => interviewPrompt(a));
  a.meets.forEach((_, i) => paintCal(a, i)); addClears(box);
}
function paintCal(a, i){
  const m = a.meets[i], box = $(`[data-m="${i}"] [data-cal]`), drop = '<button type="button" class="btn quiet danger" data-drop="meet">Remove</button>';
  if (!m.date || !m.time){ box.innerHTML = `<span class="hint">Pick a date and time to add it to your calendar.</span>${drop}`; return; }
  const e = calEvent(a, m), link = (u, n) => `<a class="btn" data-cal-add target="_blank" rel="noopener" href="${esc(u)}">${n}</a>`;
  const apple = `<button type="button" class="btn" data-ics>${IOS ? "Apple Calendar" : "Apple / iCal"}</button>`;
  box.innerHTML = `<span class="cal-l">Add to</span>${IOS ? apple : ""}${link(googleUrl(e), "Google")}${link(outlookUrl(e, "outlook.live.com"), "Outlook")}${link(outlookUrl(e, "outlook.office.com"), "Outlook for work")}${IOS ? "" : apple}${drop}
    ${m.sent && m.sent !== meetKey(a, m) ? '<p class="note">This changed after you added it to your calendar. ${IOS ? "Apple Calendar" : "Apple / iCal"} updates the old event. With Google or Outlook, add it again and delete the old one.</p>' : ""}`;
}
/* One set of listeners for the whole section, attached when a record opens */
function wireKit(a, d){
  const box = $("#kit"), at = el => Number(el.closest("[data-m],[data-p]")?.dataset[el.closest("[data-m]") ? "m" : "p"]);
  box.addEventListener("input", e => {
    const f = e.target.dataset.f; if (!f) return; const i = at(e.target);
    if (e.target.closest("[data-p]")) a.contacts[i][f] = e.target.value;
    else { a.meets[i][f] = f === "mins" ? Number(e.target.value) : e.target.value; a.meets[i] = cleanMeet(a.meets[i]); paintCal(a, i); }
    save("apps");
  });
  // Tab from the last box of one contact goes to the first box of the next. Shift+Tab still reaches Remove.
  box.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.isComposing && e.target.matches("[data-p] input")){ e.preventDefault(); return keepContact(a, at(e.target)); }
    if (e.key !== "Tab" || e.shiftKey || !e.target.matches('[data-p] [data-f="phone"]')) return;
    const next = $(`[data-p="${at(e.target) + 1}"] input`, box); if (next){ e.preventDefault(); next.focus(); next.select(); }
  });
  box.addEventListener("click", e => {
    const add = e.target.closest("[data-add]")?.dataset.add, drop = e.target.closest("[data-drop]")?.dataset.drop;
    if (add){ const list = add === "meet" ? a.meets : a.contacts; list.push(add === "meet" ? cleanMeet({ kind:a.stage === "screen" ? "screen" : "video", mins:a.stage === "screen" ? 30 : 60 }) : cleanPerson({})); save("apps"); renderKit(a); $(add === "meet" ? `#m${list.length - 1}d` : `[data-p="${list.length - 1}"] input`).focus(); }
    if (drop){
      const list = drop === "meet" ? a.meets : a.contacts, i = at(e.target), [gone] = list.splice(i, 1); save("apps"); renderKit(a);
      toast(drop === "meet" ? "Appointment removed here. If it's on your calendar, delete it there too." : "Contact removed.", 8000, { label:"Undo", fn:() => { list.splice(i, 0, gone); save("apps"); renderKit(a); } });
    }
    if (e.target.closest("[data-keep]")) return keepContact(a, at(e.target));
    if (e.target.closest("[data-edit]")){ const i = at(e.target); a.contacts[i].saved = false; save("apps", true); renderKit(a); return $(`[data-p="${i}"] input`).focus(); }
    const ics = e.target.closest("[data-ics]"), cal = e.target.closest("[data-cal-add]");
    if (ics || cal){
      const i = at(e.target), m = a.meets[i], was = m.sent; m.sent = meetKey(a, m);
      if (ics){ if (was) m.seq++; calendarFile(icsText(a, m), fileSafe(`${calEvent(a, m).title}.ics`)); } else toast("Press Save in the calendar to keep it", 5000);
      save("apps", true); if (was !== m.sent) setTimeout(() => { if (box.isConnected && a.meets[i] === m) paintCal(a, i); }, 0);
    }
  });
}
