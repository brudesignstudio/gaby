/* ---------- The G.A.B.Y. folder: resumes, cover letters and backups, all in one place ----------
   Chrome and Edge on a computer can write straight into a folder once the person picks it. No other browser can, iPhone and iPad included:
   there, the share sheet's Save to Files does it. */
const BK_FOLDERS = "showDirectoryPicker" in window, FOLDER = "G.A.B.Y. Job Search";   // Windows and Chrome refuse a name that ends in a period
/* The chosen folder is kept in IndexedDB, the only place a browser can remember it */
async function folderKV(v){
  try {
    const db = await new Promise((ok, no) => { const r = indexedDB.open("gaby", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    return await new Promise((ok, no) => { const st = db.transaction("kv", v ? "readwrite" : "readonly").objectStore("kv"), r = v ? st.put(v, "dir") : st.get("dir"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  } catch(_){ return null; }
}
let DIR = null; if (BK_FOLDERS) folderKV().then(h => { DIR = h || null; renderSettings(); });
/* ask: the browser may only show its permission question right after a click. The demo never touches the real folder. */
async function canWrite(ask){
  if (!DIR || DEMO) return false;
  try { let p = await DIR.queryPermission({ mode:"readwrite" }); if (p !== "granted" && ask) p = await DIR.requestPermission({ mode:"readwrite" }); return p === "granted"; } catch(_){ return false; }
}
async function writeFile(name, blob){
  const h = await DIR.getFileHandle(name, { create:true }), w = await h.createWritable(); await w.write(blob); await w.close();
  if ((await h.getFile()).size !== blob.size) throw new Error("Not fully written");
}
/* A different file with the same name is never written over: the new one becomes "… (2).pdf". Returns the name it's under, or "" if it couldn't be saved. */
async function putPDF(blob, name){
  const plain = async b => (await b.text()).replace(/\/CreationDate \(D:\d+\)/, ""), text = await plain(blob);
  try {
    for (let n = 1; n < 100; n++){
      const as = n > 1 ? name.replace(/\.pdf$/, ` (${n}).pdf`) : name; let there = null;
      try { there = await (await DIR.getFileHandle(as)).getFile(); } catch(e){ if (e.name !== "NotFoundError") throw e; }
      if (there && await plain(there) === text) return as;
      if (!there){ await writeFile(as, blob); return as; }
    }
  } catch(_){} return "";
}
const offerFolder = () => BK_FOLDERS && !DIR && !DEMO ? { label:"Set up my folder", fn:chooseFolder } : null;
async function savePDF({ blob, name }){
  const as = await canWrite(true) && await putPDF(blob, name);
  if (as){ toast(`“${as}” is in your ${DIR.name} folder`, 5000); return; }
  const how = await saveFile(blob, name); if (how) toast(savedWords(how, name), offerFolder() ? 8000 : 5000, offerFolder());
}
/* Puts an application's resume and cover letter in the folder. Returns how many are there. */
async function fileDocs(a, ask){
  const docs = [parseTailored(a.resume).sections.length && resumePDF(a.resume, a.company, a.title), a.letter.trim() && letterPDF(a.letter, a.company, a.title, a.date)].filter(Boolean); let n = 0;
  if (docs.length && await canWrite(ask)) for (const d of docs) if (await putPDF(d.blob, d.name)) n++;
  return n;
}

/* Every backup is kept. A second one on the same day becomes "122626-backup (2).gaby". Only the person deletes them. Returns the name it's under, or "". */
async function putBackup(blob, name){
  try {
    for (let n = 1; n < 1000; n++){
      const as = n > 1 ? name.replace(/\.gaby$/, ` (${n}).gaby`) : name;
      try { await DIR.getFileHandle(as); } catch(e){ if (e.name !== "NotFoundError") throw e; await writeFile(as, blob); return as; }
    }
  } catch(_){} return "";
}
async function chooseFolder(){
  if (DEMO){ toast("Folders can only be chosen outside the demo."); return; }
  try {
    let d = await showDirectoryPicker({ id:"gaby-backups", mode:"readwrite", startIn:"documents" }), used = false, ours = /^g\.?a\.?b\.?y\b/i.test(d.name);
    for await (const n of d.keys()){ if (n.endsWith(".gaby")) ours = true; if (!n.startsWith(".")) used = true; }
    if (used && !ours) d = await d.getDirectoryHandle(FOLDER, { create:true });   // a folder with other things in it gets one of its own inside
    DIR = d; await folderKV(d); renderSettings();
    let n = 0; for (const a of S.apps) n += await fileDocs(a, true);
    toast(`Your resumes, cover letters and backups will go in “${d.name}”${n ? `. ${plural(n, "file")} from your applications ${n === 1 ? "is" : "are"} there now` : ""}`, 7000);
  } catch(e){ if (e?.name !== "AbortError") toast("The browser wouldn't open that folder. Try another one."); }
}
$("#bk-dir").addEventListener("click", chooseFolder);
