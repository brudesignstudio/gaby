/* ---------- Reading a resume file, all in the browser ---------- */
const PDFJS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/";   // Mozilla's PDF reader, fetched only when a PDF is chosen
let pdfLib;
async function readPDF(buf){
  try { pdfLib = pdfLib || await import(PDFJS + "pdf.min.mjs"); }
  catch(_){ throw new Error("Reading a PDF needs an internet connection the first time. Connect and try again, or paste the text in below."); }
  pdfLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs";
  let doc;
  try { doc = await pdfLib.getDocument({ data:buf, isEvalSupported:false }).promise; }
  catch(e){ throw new Error(e?.name === "PasswordException" ? "That PDF has a password on it. Save a copy without one, or paste the text in below." : "That PDF couldn't be opened. Try a Word file, or paste the text in below."); }
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++){
    const pg = await doc.getPage(i), items = (await pg.getTextContent()).items;
    let out = "", y = null;
    for (const it of items){
      if (it.str && y !== null && Math.abs(it.transform[5] - y) > 3 && !out.endsWith("\n")) out += "\n";
      if (it.str) y = it.transform[5];
      out += it.str; if (it.hasEOL) out += "\n";
    }
    // What someone typed into a fillable PDF is kept apart from the page's own text
    const typed = (await pg.getAnnotations().catch(() => [])).map(a => a.fieldValue).filter(v => typeof v === "string" && v.trim() && v !== "Off");
    pages.push([out, ...typed].join("\n"));
  }
  doc.destroy();
  return pages.join("\n");
}
/* A .docx is a zip. This finds the parts that hold text and unpacks just those. */
async function readDocx(buf){
  const d = new DataView(buf), u = new Uint8Array(buf), bad = () => new Error("That Word file couldn't be opened. Try saving it again, or paste the text in below.");
  let e = u.length - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw bad();
  const parts = {}; let p = d.getUint32(e + 16, true);
  for (let n = d.getUint16(e + 10, true); n-- && d.getUint32(p, true) === 0x02014b50;){
    const nl = d.getUint16(p + 28, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
    if (/^word\/(document|header\d*|footer\d*|footnotes|endnotes)\.xml$/.test(name)) parts[name] = { method:d.getUint16(p + 10, true), size:d.getUint32(p + 20, true), at:d.getUint32(p + 42, true) };
    p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  if (!parts["word/document.xml"]) throw bad();
  const read = async x => {
    const s = x.at + 30 + d.getUint16(x.at + 26, true) + d.getUint16(x.at + 28, true), data = u.subarray(s, s + x.size);
    const xml = x.method === 0 ? new TextDecoder().decode(data) : await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
    const W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main", doc = new DOMParser().parseFromString(xml, "application/xml");
    return [...doc.getElementsByTagNameNS(W, "p")].map(par => {
      // Text boxes hold paragraphs inside a paragraph, and Word stores them twice. Each run belongs to its closest paragraph, once.
      let t = "";
      for (const el of par.getElementsByTagNameNS(W, "*")){
        if (el.closest("Fallback") || el.closest("moveFrom") || (el.parentElement?.closest("p") !== par)) continue;
        if (el.localName === "t") t += el.textContent; else if (el.localName === "tab" && el.parentElement.localName === "r") t += "\t"; else if (el.localName === "br" || el.localName === "cr") t += "\n"; else if (el.localName === "noBreakHyphen") t += "-";
      }
      return (t.trim() && [...par.getElementsByTagNameNS(W, "numPr")].some(n => n.closest("p") === par) ? "- " : "") + t;
    }).join("\n");
  };
  const named = s => Object.keys(parts).filter(n => n.includes(s)).sort(), texts = [];
  for (const n of [...named("header"), "word/document.xml", ...named("notes"), ...named("footer")]){ const t = (await read(parts[n])).trim(); if (t && !texts.includes(t)) texts.push(t); }
  return texts.join("\n");
}
async function readResume(file){
  if (file.size > 15e6) throw new Error("That file is over 15 MB. Try a smaller copy, or paste the text in below.");
  const buf = await file.arrayBuffer(), ext = (file.name.match(/\.(\w+)$/) || [])[1]?.toLowerCase();
  let t;
  if (ext === "pdf") t = await readPDF(buf);
  else if (ext === "docx") t = await readDocx(buf);
  else if (ext === "txt" || ext === "md") t = new TextDecoder().decode(buf);
  else throw new Error(ext === "doc" ? "That's the older Word format. Open it in Word, save it as .docx, and choose it again." : "G.A.B.Y. reads PDF, Word (.docx) and text files.");
  t = t.replace(/\r\n?/g, "\n").replace(/[ \u00a0]+/g, " ").replace(/ *\n */g, "\n").replace(/^[ \t]*[•●▪◦‣\uf0b7][ \t]*/gm, "- ").replace(/\n{3,}/g, "\n\n").trim();
  if (t.length < 40) throw new Error("There's no text in that file. It may be a scan or a picture. Paste the text in below instead.");
  return t;
}

/* Best guesses for the contact details, to be checked by the person */
function guessContact(text){
  const top = text.split("\n").map(l => l.trim()).filter(Boolean).slice(0, 8);
  const name = top.slice(0, 4).map(l => l.split(/\s*[|•·,]\s*/)[0]).find(l => /^[\p{L}][\p{L}.'’-]*(\s+[\p{L}][\p{L}.'’-]*){1,3}$/u.test(l) && !/\b(resume|résumé|curriculum|vitae|summary|profile|experience|education|skills|manager|engineer|director|specialist|analyst|page)\b/i.test(l)) || "";
  return {
    name: name && name === name.toUpperCase() ? name.toLowerCase().replace(/(^|[\s'’-])\p{L}/gu, c => c.toUpperCase()) : name,
    email: (text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/) || [""])[0],
    phone: (top.join("\n").match(/(\+?\d{1,3}[ .-]?)?\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}\b/) || [""])[0],
    city: (top.join("\n").match(/\b[A-Z][\p{L}.'-]+(?: [A-Z][\p{L}.'-]+){0,2}, [A-Z]{2}\b/u) || [""])[0],
    link: (text.match(/(?:www\.)?linkedin\.com\/in\/[\w%-]+/i) || [""])[0]
  };
}
/* Work authorization, only from the top of the resume or a line that's about it, so an HR resume that mentions H-1B isn't misread */
function guessAuth(text){
  const lines = text.split("\n").filter(l => l.trim()), t = lines.filter((l, i) => i < 8 || /work auth|authori[sz]ed to work|visa status|citizenship|immigration status/i.test(l)).join("\n");
  return (/\bgreen card\b|\bpermanent resident\b/i.test(t) && "Green Card") || (/\bSTEM OPT\b/i.test(t) && "F-1 STEM OPT") || (/\bOPT\b/.test(t) && "F-1 OPT") || (/\bH-?1B\b/i.test(t) && "H-1B") || (/\bTN (visa|status)\b/i.test(t) && "TN Visa") || (/\bEAD\b/.test(t) && "EAD") || (/\bU\.?S\.? citizen\b/i.test(t) && "US Citizen") || "";
}
/* What leaves this browser: the resume without the details that say who it is */
function scrub(text){
  const c = S.cv, q = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  let t = String(text)
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/\b(https?:\/\/|www\.)\S+|\b(linkedin\.com|github\.com)\/\S+/gi, "[link]")
    .replace(/\+?\(?\d[\d().\t -]{8,}\d/g, m => m.replace(/\D/g, "").length >= 10 && m.replace(/\D/g, "").length <= 13 && !/^(19|20)\d\d\D+(19|20)\d\d/.test(m) ? "[phone]" : m);
  if (c.phone.trim()) t = t.split(c.phone.trim()).join("[phone]");
  t = t.split("\n").map((l, i) => i < 10 ? l.replace(/\b\d+ (?:[NSEW]\.? )?(?:[A-Z][\w.]* ){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Drive|Dr|Lane|Ln|Court|Ct|Way|Place|Pl|Circle|Cir)\b\.?(?:,? (?:Apt|Unit|Suite|Ste|#)\.? ?[\w-]+)?/g, "[address]") : l).join("\n");
  const parts = c.name.trim().split(/\s+/).filter(Boolean);
  if (parts.length > 1) t = t.replace(new RegExp("(?<![\\p{L}])" + parts.map(q).join("\\s+") + "(?![\\p{L}])", "giu"), "[Candidate]");
  return t;
}
