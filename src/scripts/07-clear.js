/* ---------- Clear: an X in every text box that has something in it, and one at the bottom of each page that resets all of it. Both can be undone ---------- */
const PAGE_DATA = { rig:"rig", resume:"cv", match:"job", tracker:"apps" };
const TOUCH = matchMedia("(pointer:coarse)").matches;
const poke = el => el.dispatchEvent(new Event("input", { bubbles:true }));
/* Tab goes from box to box, so Clear is left out of the Tab order (selecting and deleting does the same job from the keyboard).
   Adds the X to each text box in a part of the page. The placeholder lets the styles tell an empty box, which shows no X, from a full one. */
function addClears(root){
  $$(".field input:is([type=text],[type=email],[type=tel],[type=url]),.field textarea", root).forEach(el => {
    if (el.nextElementSibling?.matches(".clear")) return;
    if (!el.placeholder) el.placeholder = " ";
    const name = (el.labels?.[0]?.textContent || el.getAttribute("aria-label") || "this box").trim();
    const wrap = document.createElement("span"); wrap.className = "box"; el.before(wrap); wrap.append(el);
    el.insertAdjacentHTML("afterend", `<button type="button" class="clear" tabindex="-1" aria-label="Clear ${esc(name)}" title="Clear"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>`);
  });
}
document.addEventListener("click", e => {
  const b = e.target.closest?.(".clear"); if (!b) return;
  const el = b.previousElementSibling, was = el.value, file = S.cv.file; if (!was) return; if (!TOUCH) el.focus();   // on a phone, that would bring the keyboard up
  const cv = el.id === "cv-text";
  el.value = ""; if (cv) S.cv.file = ""; poke(el); if (cv || el.id === "r-answer" || el.id === "j-reply" || el.id === "j-letter") $({ "cv-text":"#cv-status", "r-answer":"#r-status", "j-reply":"#j-status", "j-letter":"#cl-status" }[el.id]).textContent = "";
  toast("Cleared.", 7000, { label:"Undo", fn:() => { if (!el.isConnected) return; el.value = was; if (cv) S.cv.file = file; poke(el); } });
});

/* Clear everything asks once, says what goes, then still offers Undo */
const WHAT = {
  rig:() => "This clears the role, industry, location and your saved search.",
  resume:() => "This clears your resume, your other experience and your contact details.",
  match:() => "This clears the job, its scores, the tailored resume and the cover letter on this page. Jobs already in your applications stay there.",
  tracker:() => `This deletes all ${plural(S.apps.length, "application")}, with their notes, contacts, appointments and resumes.`
};
for (const v in PAGE_DATA){
  const box = document.createElement("div"); box.className = "wipe"; $("#view-" + v).append(box);
  const idle = () => { box.innerHTML = '<button type="button" class="btn" data-ask>Clear everything on this page</button>'; }; idle();
  box.addEventListener("click", e => {
    if (e.target.closest("[data-ask]")){
      if (v === "tracker" && !S.apps.length) return toast("There's nothing here to clear");
      box.innerHTML = `<p>${WHAT[v]()}</p><div class="row"><button type="button" class="btn primary" data-yes>Yes, clear it</button><button type="button" class="btn" data-no>Keep it</button></div>`; $("[data-no]", box).focus({ preventScroll:true }); box.scrollIntoView({ block:"nearest" });
    }
    if (e.target.closest("[data-no]")){ idle(); $("button", box).focus({ preventScroll:true }); }
    if (e.target.closest("[data-yes]")){ idle(); clearPage(v); }
  });
}
function clearPage(v){
  const k = PAGE_DATA[v], was = structuredClone(S[k]), box = $("#app-find"), typed = v === "tracker" ? box.value : "";
  const put = (data, text) => { S[k] = data; save(k); if (v === "tracker"){ box.value = text; FILTER = ""; FIND = text; } $$(`#view-${v} .status`).forEach(x => { x.textContent = ""; }); VIEWS[v](); };
  put(structuredClone(SHAPES[k]), ""); toSection(v);
  toast(v === "tracker" ? `${plural(was.length, "application")} deleted.` : "Everything on this page is cleared.", 12000, { label:"Undo", fn:() => put(was, typed) });
}
$$(".view:not(.home)").forEach(addClears);
