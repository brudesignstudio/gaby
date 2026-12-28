/* ---------- My Resume ---------- */
const CV_IN = { text:"#cv-text", extra:"#cv-extra", name:"#c-name", email:"#c-email", phone:"#c-phone", city:"#c-city", link:"#c-link" };
/* Work authorization: US Citizen unless the person or their resume says otherwise */
const AUTHS = ["US Citizen", "Green Card", "H-1B", "TN Visa", "F-1 OPT", "F-1 STEM OPT", "EAD"];
$("#c-auth").innerHTML = AUTHS.map(a => `<option>${a}</option>`).join("") + '<option value="other">Something else</option><option value="">Prefer not to say</option>';
function renderAuth(){
  const a = S.cv.auth, own = !!a && !AUTHS.includes(a);
  $("#c-auth").value = own ? "other" : a; $("#c-auth-other").hidden = !own; $("#c-auth-other").value = own ? a : ""; renderShow();
}
/* Include or Exclude decides whether it's printed on resumes. The AI still gets it either way, because it's often a hard requirement. */
function renderShow(){
  const on = S.cv.showAuth, none = $("#c-auth").value === ""; $("#c-show").hidden = none;
  $$("#c-show button").forEach(b => b.setAttribute("aria-pressed", (b.dataset.show === "yes") === on));
  $("#c-show-note").textContent = none ? "Your resumes and your AI won't mention it." : on ? "Shows at the top of your resumes." : "Left off your resumes. Your AI still uses it to score jobs.";
}
$("#c-show").addEventListener("click", e => { const b = e.target.closest("[data-show]"); if (!b) return; S.cv.showAuth = b.dataset.show === "yes"; save("cv"); renderShow(); });
$("#c-auth").addEventListener("change", e => {
  const other = e.target.value === "other"; S.cv.auth = other ? "" : e.target.value; save("cv");
  $("#c-auth-other").hidden = !other; if (other){ $("#c-auth-other").value = ""; $("#c-auth-other").focus(); }
  renderShow();
});
$("#c-auth-other").addEventListener("input", e => { S.cv.auth = e.target.value; save("cv"); });
const wordCount = s => (s.match(/\S+/g) || []).length;
function renderCV(){ for (const k in CV_IN) $(CV_IN[k]).value = S.cv[k]; renderAuth(); cvCount(); }
function cvCount(){ const n = wordCount(S.cv.text); $("#cv-count").textContent = n ? "(" + plural(n, "word") + (S.cv.file ? ` from ${S.cv.file}` : "") + ")" : ""; }
for (const k in CV_IN) $(CV_IN[k]).addEventListener("input", e => { S.cv[k] = e.target.value; save("cv"); if (k === "text") cvCount(); });
function fillContact(){ const g = guessContact(S.cv.text); let n = 0;
  const a = guessAuth(S.cv.text); if (a && a !== S.cv.auth && S.cv.auth === SHAPES.cv.auth){ S.cv.auth = a; n++; }
  for (const k in g) if (g[k] && !S.cv[k].trim()){ S.cv[k] = g[k]; n++; } return n; }
$("#cv-text").addEventListener("change", () => { if (fillContact()){ save("cv"); renderCV(); } });
async function takeResume(file){
  const st = $("#cv-status"); st.textContent = `Reading ${file.name}…`;
  try {
    const text = await readResume(file), was = { ...S.cv };
    S.cv.text = text; S.cv.file = file.name; const n = fillContact(); save("cv"); renderCV();
    st.textContent = `Read ${plural(wordCount(text), "word")}. ${n ? "Check the text and your contact details." : "Give the text a quick look."}`;
    if (was.text.trim() && was.text !== text) toast("Your old resume was replaced.", 7000, { label:"Undo", fn:() => { S.cv = was; save("cv"); renderCV(); st.textContent = ""; } });
  } catch(e){ st.textContent = e.message; }
}
function dropZone(zone, input, take){
  input.addEventListener("change", () => { const f = [...input.files]; input.value = ""; if (f.length) take(input.multiple ? f : f[0]); });
  ["dragenter", "dragover"].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.add("over"); }));
  zone.addEventListener("dragleave", () => zone.classList.remove("over"));
  zone.addEventListener("drop", e => { e.preventDefault(); zone.classList.remove("over"); const f = [...e.dataTransfer.files]; if (f.length) take(input.multiple ? f : f[0]); });
}
dropZone($("#cv-drop"), $("#cv-file"), takeResume);
/* Other documents, like an older resume or a project list. Their text is added to what's already in the box. */
async function takeExtra(files){
  const st = $("#ex-status"), was = S.cv.extra, read = [], bad = []; st.textContent = `Reading ${files.length === 1 ? files[0].name : plural(files.length, "file")}…`;
  for (const f of files) try { read.push(`From ${f.name}:\n${await readResume(f)}`); } catch(e){ bad.push(`${f.name}: ${e.message}`); }
  if (read.length){
    S.cv.extra = [S.cv.extra.trim(), ...read].filter(Boolean).join("\n\n"); save("cv"); renderCV();
    toast(`Added ${plural(read.length, "file")}.`, 7000, { label:"Undo", fn:() => { S.cv.extra = was; save("cv"); renderCV(); st.textContent = ""; } });
  }
  st.textContent = [read.length && `Added ${plural(read.length, "file")}. The text is in the box below.`, ...bad].filter(Boolean).join(" ");
}
dropZone($("#ex-drop"), $("#ex-file"), takeExtra);
// iOS grays out file types it doesn't know, and .gaby is one of them. The file itself is checked when it's read.
if (IOS) $("#bk-file").removeAttribute("accept");
$("#contact").addEventListener("submit", e => e.preventDefault());
