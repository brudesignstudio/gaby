/* ---------- Undo and redo: ⌘Z and ⇧⌘Z (Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y on Windows) ----------
   The browser's own undo only knows about typing in one box, and forgets that once a page redraws. This one remembers every change to the person's work:
   typing, clearing, uploads, pasted answers, stages, contacts, deleting. save() marks what changed, and everything from one action becomes one step.
   Steps last until the page is closed. */
const HIST = (() => {
  const KEEP = ["user", "llm", "cv", "rig", "job", "apps"], HOME_OF = { cv:"resume", rig:"rig", job:"match", apps:"tracker" }, NATIVE = "#chat-in,#app-find,#name-in,#set-name";   // boxes that hold no work use the browser's undo
  const MOST = 400, ROOM = 4e7, now = {};
  let past = [], future = [], dirty = new Set(), timer = 0, how = null, sealed = true;
  const read = k => JSON.stringify(S[k]);
  function reset(){ clearTimeout(timer); timer = 0; past = []; future = []; dirty.clear(); how = null; sealed = true; KEEP.forEach(k => { now[k] = read(k); }); }
  function mark(k){ if (!KEEP.includes(k)) return; dirty.add(k); if (!timer) timer = setTimeout(flush, 0); }
  const nameOf = el => el.id ? "#" + el.id : el.closest?.("[data-p]") ? `[data-p="${el.closest("[data-p]").dataset.p}"] [data-f="${el.dataset.f}"]` : "";
  function flush(){
    if (!timer) return; clearTimeout(timer); timer = 0;
    const was = {}, is = {};
    for (const k of dirty){ const v = read(k); if (v !== now[k]){ was[k] = now[k]; is[k] = v; now[k] = v; } }
    dirty.clear(); const h = how, keys = Object.keys(is); how = null; if (!keys.length) return;
    if (keys.join() === "user" && was.user === '""') return;   // signing in isn't something to undo
    // Typing is undone a word at a time, the way it is everywhere else
    const top = past.at(-1), typing = h && /^(insertText|insertCompositionText|deleteContent(Back|For)ward)$/.test(h.type);
    if (!sealed && top?.typing && typing && top.el === h.el && top.type === h.type && Date.now() - top.at < 1000 && !(/\s$/.test(top.data) && /^\S/.test(h.data)) && Object.keys(top.is).join() === keys.join()) Object.assign(top, { is, at:Date.now(), data:h.data });
    else past.push({ was, is, el:h?.el || "", type:h?.type, data:h?.data || "", typing, rec:$("#rec").open ? $("#rec").dataset.id : "", at:Date.now() });
    sealed = false; future = [];
    let size = 0; for (let i = past.length; i--;){ size += Object.values(past[i].was).reduce((n, v) => n + v.length, 0); if (size > ROOM || past.length - i > MOST){ past.splice(0, i + 1); break; } }
  }
  function apply(step, to){
    const keys = Object.keys(to), el0 = step.el && $(step.el), seen = el0?.value;
    for (const k of keys){ S[k] = normalize(k, JSON.parse(to[k])); save(k, true); now[k] = read(k); }
    sealed = true; $("#toast").classList.remove("show"); $$(".view .status").forEach(x => { x.textContent = ""; });
    $("#doc").close();   // it shows how things were before
    const d = $("#rec"), pages = keys.map(k => HOME_OF[k]).filter(Boolean);
    applyLLM(); if ($("#set").open) renderSettings();
    if (d.open && "apps" in to){
      if (S.apps.some(a => a.id === d.dataset.id)){ const y = d.scrollTop, open = $$("details", d).map(x => x.open); openApp(d.dataset.id); $$("details", d).forEach((x, i) => { x.open = open[i]; }); d.scrollTop = y; } else d.close();
    } else if (pages.length && pages.length < 3 && !pages.includes(pageNow())) go(pages[0]);   // show them what changed
    renderHome(); VIEWS[pageNow()]();
    const el = step.el && $(step.el); if (!el || !el.matches("input,textarea,select")) return false;
    const shut = el.closest("details"); if (shut) shut.open = true; if (!el.getClientRects().length) return false;
    el.focus({ preventScroll:true }); el.scrollIntoView({ block:"nearest" });
    // The cursor goes right after what changed
    if (seen !== undefined && el.setSelectionRange){ const v = el.value; let n = 0; while (n < Math.min(v.length, seen.length) && v.at(-1 - n) === seen.at(-1 - n)) n++; try { el.setSelectionRange(v.length - n, v.length - n); } catch(_){} }
    return el.value !== seen;
  }
  function move(back){
    flush(); const from = back ? past : future, step = from.pop();
    if (!step) return toast(back ? "Nothing left to undo" : "Nothing left to redo", 1800);
    (back ? future : past).push(step); const shown = apply(step, back ? step.was : step.is);
    if (!shown || !step.typing) toast(back ? "Undone." : "Redone.", 4000, back ? { label:"Redo", fn:() => move(false) } : { label:"Undo", fn:() => move(true) });
  }
  /* An application opened by accident and closed empty leaves no steps behind */
  function forget(){ flush(); for (let i = past.length; i--;){ if (Object.keys(past[i].is).join() !== "apps") return; if (past[i].was.apps === now.apps){ past.length = i; return; } } }
  document.addEventListener("input", e => {
    flush(); how = { el:nameOf(e.target), type:e.inputType || e.type, data:e.data || "" };
  }, true);
  ["change", "click"].forEach(t => document.addEventListener(t, e => { flush(); how = { el:t === "change" ? nameOf(e.target) : "", type:t, data:"" }; }, true));
  document.addEventListener("keydown", e => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return; const k = e.key.toLowerCase(), redo = k === "z" && e.shiftKey || k === "y" && e.ctrlKey && !e.metaKey;
    if (k !== "z" && !redo || e.target.matches?.(NATIVE)) return;
    e.preventDefault(); move(!redo);
  });
  // The Edit menu, and shaking an iPhone
  document.addEventListener("beforeinput", e => { if (!/^history(Undo|Redo)$/.test(e.inputType) || !e.cancelable || e.target.matches?.(NATIVE)) return; e.preventDefault(); move(e.inputType === "historyUndo"); }, true);
  return { reset, mark, forget, undo:() => move(true), redo:() => move(false) };
})();
