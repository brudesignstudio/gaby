/* ---------- Settings: which AI, backups, the daily reminder, restore ----------
   A backup is every saved thing as gzipped JSON, named like 122526-backup.gaby. Backups are never replaced or deleted. */
const setDlg = $("#set"), GZIP = "CompressionStream" in window;
const DATA = Object.keys(SHAPES).filter(k => !["backup", "sound", "look", "appView", "motion", "version"].includes(k));   // the reminder, voice, mic, how she looks, list or board, movement and version belong to this computer, not the backup
const bkName = (d = new Date()) => [d.getMonth() + 1, d.getDate(), d.getFullYear() % 100].map(n => String(n).padStart(2, "0")).join("") + "-backup.gaby";

async function backupBlob(at = Date.now()){
  const json = JSON.stringify({ app:"G.A.B.Y.", kind:"backup", v:1, saved:new Date(at).toISOString(), data:Object.fromEntries(DATA.map(k => [k, S[k]])) });
  if (!GZIP) return new Blob([json], { type:"application/json" });
  return new Blob([await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()], { type:"application/octet-stream" });   // called gzip, Safari may unpack or rename it
}
/* auto: the daily check saving on its own, with no click to ask the browser for the folder. */
async function saveBackup(auto){
  if (DEMO){ toast("This is the demo, so there's nothing to save. In the real G.A.B.Y., this makes your backup file."); return false; }
  const at = Date.now(), blob = await backupBlob(at), inFolder = await canWrite(!auto) && await putBackup(blob, bkName()), name = inFolder || bkName(); let how = "";
  if (!inFolder){ if (auto) return false; how = await saveFile(blob, name); if (!how) return false; }
  S.backup.lastAt = at; S.backup.file = name; save("backup"); renderSettings();
  toast(`${how ? savedWords(how, name) : `Saved “${name}” to your ${DIR.name} folder`} (${Math.max(1, Math.round(blob.size / 1024))} KB)`, how ? 8000 : 5000, how && offerFolder()); return true;
}
const fmtWhen = t => new Date(t).toLocaleString("en-US", { weekday:"short", month:"short", day:"numeric", hour:"numeric", minute:"2-digit" });
function renderSettings(){
  const b = S.backup;
  $("#set-llm").innerHTML = Object.entries(LLMS).map(([id, x]) => `<label><input type="radio" name="llm" value="${id}"${llm() === x ? " checked" : ""}><b>${x.name}</b><small>${x.by}</small></label>`).join("");
  $$("#set-version [data-version]").forEach(b => b.setAttribute("aria-pressed", (b.dataset.version === "normal") === plain()));
  $$("#set-motion [data-motion]").forEach(b => b.setAttribute("aria-pressed", (b.dataset.motion === "static") === still()));
  $("#bk-last").textContent = b.lastAt ? `Last saved ${fmtWhen(b.lastAt)}${b.changedAt > b.lastAt ? ". You've made changes since." : ". Everything is backed up."}` : "You haven't saved one yet.";
  $("#bk-dir").hidden = !BK_FOLDERS; $("#bk-dir").textContent = DIR ? "Change folder" : "Set up my folder";
  $("#bk-where").textContent = DIR ? `Everything goes in “${DIR.name}”. Your browser may ask you to allow it again after you reopen G.A.B.Y.`
    : BK_FOLDERS ? `Pick a place, like a new folder inside Documents. If it already has other files in it, G.A.B.Y. makes a “${FOLDER}” folder inside.`
    : IOS ? "When you save, tap Save to Files. The first time, make a new folder called G.A.B.Y. and save there. After that, pick the same folder each time. If Files says a file is already there, tap Keep Both."
    : "This browser can't save straight into a folder, so files go to your downloads. G.A.B.Y. can use a folder in Chrome or Edge.";
  $("#rm-on").checked = b.on; $("#rm-often").checked = b.often; $("#rm-time").value = b.time; $("#set-name").value = S.user; $("#set-demo-row").hidden = DEMO; paintSound();
  const N = window.Notification; $("#rm-notify").hidden = IOS || !N || N.permission !== "default";
}
function openSettings(){ $("#bk-found").innerHTML = ""; renderSettings(); openDialog(setDlg); }
// During the tour a dialog opens beside the tour card instead of locking the rest of the page
function openDialog(d){ if (d.open) return; TOUR.on ? d.show() : d.showModal(); }
$("#open-set").addEventListener("click", openSettings);
function setLook(look){ S.look = look; save("look"); MIND.kick(); }
$("#set-llm").addEventListener("change", e => { S.llm = e.target.value; save("llm"); applyLLM(); renderMatch(); toast(`Prompts now open in ${llm().name}`); });
function applyMotion(){ document.documentElement.classList.toggle("still", still()); WEB.start(); MIND.start(); }
$("#set-motion").addEventListener("click", e => { const b = e.target.closest("[data-motion]"); if (!b) return; S.motion = b.dataset.motion; save("motion", true); applyMotion(); renderSettings(); });
$("#bk-save").addEventListener("click", () => saveBackup(false));
$("#set-name").addEventListener("change", e => { const n = e.target.value.trim(); if (isDemoName(n) && !DEMO) return openDemo(); S.user = n; save("user"); renderHome(); });

/* ---------- Reminders: every 45 minutes, after each application, and once a day ---------- */
/* buttons: [label, what it does], the main one first. An open dialog covers everything outside it, so the card goes inside. */
function showCard(title, body, buttons){
  const box = $("#alerts"); $("#toast").classList.remove("show"); ($("dialog[open]") || document.body).append(box);
  box.innerHTML = `<div class="alert" role="alertdialog" aria-label="${esc(title)}"><b>${esc(title)}</b><p>${esc(body)}</p><div class="row">${buttons.map(([label], i) => `<button type="button" class="btn ${i === 0 ? "primary" : i === buttons.length - 1 ? "quiet" : ""}">${esc(label)}</button>`).join("")}</div></div>`;
  $$("button", box).forEach((b, i) => { b.onclick = () => { box.innerHTML = ""; buttons[i][1]?.(); }; });
}
const howSaved = () => DIR ? "One click saves a new backup to your folder." : IOS ? "Put it in your G.A.B.Y. folder." : "One click saves everything to one small file.";
/* A new application: its resume and cover letter go in the folder, then the reminder to back up */
async function afterApplying(a){
  const see = () => { location.hash = "tracker"; };
  if (DEMO || !S.backup.often){ toast("Added to your applications", 5000, { label:"See them all", fn:see }); if (!DEMO) await fileDocs(a, true); return; }
  const n = await fileDocs(a, true);
  S.backup.nagAt = Date.now(); save("backup");
  showCard("Added to your applications", `${n ? `${n > 1 ? "Your resume and cover letter are" : "The file you sent is"} in your ${DIR.name} folder. ` : ""}Now save your backup. ${howSaved()}`, [["Save backup", () => saveBackup(false)], ["See them all", see], ["Not now"]]);
}
$("#rm-often").addEventListener("change", e => { S.backup.often = e.target.checked; save("backup"); toast(S.backup.often ? "45-minute reminder on" : "45-minute reminder off"); });
$("#rm-on").addEventListener("change", e => { S.backup.on = e.target.checked; save("backup"); toast(S.backup.on ? "Daily reminder on" : "Daily reminder off"); });
$("#rm-time").addEventListener("change", e => { if (!/^\d\d:\d\d$/.test(e.target.value)) return; S.backup.time = e.target.value; S.backup.alerted = ""; save("backup"); toast("Reminder time changed"); });
$("#rm-notify").addEventListener("click", async () => { const r = await Notification.requestPermission(); renderSettings(); toast(r === "granted" ? "Desktop alerts are on" : "Your browser blocked desktop alerts. The reminder still shows on the page."); });
$("#rm-ics").addEventListener("click", () => {
  const t = S.backup.time.replace(":", "") + "00", d = today().replace(/-/g, ""), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  calendarFile(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//G.A.B.Y.//Backup reminder//EN", "BEGIN:VEVENT", `UID:${newId()}@gaby`, `DTSTAMP:${stamp}`, `DTSTART:${d}T${t}`, "DURATION:PT5M", "RRULE:FREQ=DAILY", "TRANSP:TRANSPARENT", "SUMMARY:Save my G.A.B.Y. backup", "DESCRIPTION:Open G.A.B.Y.\\, then Settings\\, then Save backup.", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Save my G.A.B.Y. backup", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n"), "G.A.B.Y. backup reminder.ics");
});
/* Due once a day at the set time if anything changed since the last backup, or on opening if an earlier day was never saved */
function reminderDue(b, now){
  if (!b.on || !b.changedAt || b.changedAt <= b.lastAt) return "";
  const day = iso(now), clock = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  if (clock >= b.time) return b.alerted === day + " day" ? "" : day + " day";
  return b.changedAt < fromISO(day).getTime() && !b.alerted.startsWith(day) ? day + " missed" : "";
}
/* Counts from the first unsaved change or the last reminder, and stays quiet when there's nothing new to save */
const NAG = 45 * 6e4, nagDue = (b, now) => b.often && b.changedAt > b.lastAt && now - Math.max(b.dirtyAt, b.nagAt) >= NAG;
async function checkReminder(){
  if (DEMO || !S.user || $("dialog[open]")) return;
  const due = reminderDue(S.backup, new Date()); if (!due && !nagDue(S.backup, Date.now())) return;
  if (due) S.backup.alerted = due; S.backup.nagAt = Date.now(); save("backup");
  if (due && await saveBackup(true)) return;
  const title = "Time to save your work", body = (due.endsWith("missed") ? "Your last changes were never saved to a backup. " : "You have changes that aren't in a backup yet. ") + howSaved();
  showCard(title, body, [["Save backup", () => saveBackup(false)], ["Not now"]]);
  say(title + ".");
  try { if (document.hidden && window.Notification?.permission === "granted"){ const n = new Notification(title, { body, icon:"icons/icon-192.png", tag:"gaby-backup" }); n.onclick = () => { focus(); n.close(); }; } } catch(_){}
}

/* ---------- Restore: read the file, say what's in it, replace only after a second click ---------- */
async function readBackup(file){
  const buf = new Uint8Array(await file.arrayBuffer()); let text;
  if (buf[0] === 0x1f && buf[1] === 0x8b){
    if (!GZIP) throw new Error("This browser can't open compressed backups. Update it, or try Chrome, Edge or Safari.");
    try { text = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text(); } catch(_){ throw new Error("That backup file is damaged and can't be opened. Try an older one."); }
  } else text = new TextDecoder().decode(buf);
  let b; try { b = JSON.parse(text); } catch(_){}
  if (!b || b.app !== "G.A.B.Y." || !b.data || typeof b.data !== "object") throw new Error("That isn't a G.A.B.Y. backup. Look for a file ending in .gaby.");
  return { saved:b.saved, data:Object.fromEntries(DATA.map(k => [k, normalize(k, b.data[k])])) };
}
async function takeBackup(file){
  const box = $("#bk-found");
  try {
    const b = await readBackup(file), d = b.data, has = [plural(d.apps.length, "application"), d.cv.text && "your resume", d.rig.bool && "a saved search"].filter(Boolean);
    box.innerHTML = `<div class="note"><p><b>${esc(file.name)}</b>${isNaN(new Date(b.saved)) ? "" : `, saved ${esc(fmtWhen(b.saved))}`}. It has ${esc(has.join(", "))}.</p><p>Restoring replaces everything that's in G.A.B.Y. now.</p><div class="row"><button type="button" class="btn primary" data-go>Replace and restore</button><button type="button" class="btn quiet" data-no>Cancel</button></div></div>`;
    $("[data-no]", box).onclick = () => { box.innerHTML = ""; };
    $("[data-go]", box).onclick = () => {
      if (DEMO){ toast("This is sample data. Restore from the real G.A.B.Y."); return; }
      const was = Object.fromEntries(DATA.map(k => [k, S[k]])), put = v => { DATA.forEach(k => { S[k] = v[k]; save(k); }); renderAll(); };
      put(d); S.backup.lastAt = Date.now(); S.backup.file = file.name; save("backup"); setDlg.close();
      toast("Everything is back.", 9000, { label:"Undo", fn:() => put(was) });
    };
    $("[data-go]", box).scrollIntoView({ block:"nearest" });
  } catch(e){ box.innerHTML = `<p class="note">${esc(e.message)}</p>`; }
}
dropZone($("#bk-drop"), $("#bk-file"), takeBackup);
/* A click outside a window closes it, but only if the press also started outside. Highlighting text often ends out there, and that must not close anything. */
$$("dialog").forEach(d => {
  const outside = e => { const b = d.getBoundingClientRect(); return e.target === d && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom); };
  let began = false; d.addEventListener("pointerdown", e => { began = outside(e); });
  d.addEventListener("click", e => { if (e.target.closest("[data-close]") || began && outside(e)) d.close(); began = false; });
});
/* Dragging to highlight ends in a click too. That one never presses a button or follows a link. */
{ let from = null;
  addEventListener("pointerdown", e => { from = { x:e.clientX, y:e.clientY, had:String(getSelection()) }; }, true);
  addEventListener("click", e => {
    const f = from, now = String(getSelection()); from = null;
    if (f && e.detail && Math.hypot(e.clientX - f.x, e.clientY - f.y) > 6 && now && now !== f.had){ e.preventDefault(); e.stopPropagation(); }
  }, true); }
