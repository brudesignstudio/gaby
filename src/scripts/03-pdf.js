/* ---------- The tailored resume: read its text, lay it out, draw it, write the PDF ----------
   One layout feeds both the preview and the file, so what's on screen is what downloads.
   The PDF holds real text in Helvetica, one column, top to bottom, so applicant tracking systems can read it. */
function parseTailored(text){
  const out = { headline:"", summary:"", sections:[] }; let sec = null, last = null;
  for (let l of String(text).replace(/\r\n?/g, "\n").split("\n")){
    l = l.trim(); if (!l || /^(RESUME (START|END)|```\w*)$/i.test(l)) continue;
    const m = /^(HEADLINE|SUMMARY|SECTION|ROLE)\s*:\s*(.*)$/i.exec(l), tag = m?.[1].toUpperCase();
    if (tag === "HEADLINE"){ out.headline = m[2]; last = null; continue; }
    if (tag === "SUMMARY"){ out.summary = m[2]; last = "summary"; continue; }
    if (tag === "SECTION"){ out.sections.push(sec = { name:m[2], items:[] }); last = null; continue; }
    if (!sec){ if (last === "summary"){ out.summary += (out.summary ? " " : "") + l; } continue; }
    if (tag === "ROLE"){ const [a = "", b = "", c = "", d = ""] = m[2].split("|").map(s => s.trim()); sec.items.push({ t:"role", a, b, c, d }); }
    else if (/^[-•*–]\s+/.test(l)) sec.items.push({ t:"li", s:l.replace(/^[-•*–]\s+/, "") });
    else sec.items.push({ t:"p", s:l });
  }
  out.sections = out.sections.filter(s => s.items.length);
  return out;
}

// Character widths of Helvetica and Helvetica Bold (thousandths of the font size), characters 32 to 126
const W_REG = "278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584".split(" ").map(Number);
const W_BOLD = "278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584".split(" ").map(Number);
const W_MORE = { "–":[556, 556], "—":[1000, 1000], "•":[350, 350], "’":[222, 278], "‘":[222, 278], "“":[333, 500], "”":[333, 500], "…":[1000, 1000], "™":[1000, 1000], "®":[737, 737], "©":[737, 737], "°":[400, 400], "·":[278, 278], "€":[556, 556], "£":[556, 556], "±":[584, 584], "×":[584, 584], "ß":[611, 611], "Æ":[1000, 1000], "æ":[889, 889], "Ø":[778, 778], "ø":[611, 611] };
const CP1252 = { "€":128, "‚":130, "ƒ":131, "„":132, "…":133, "†":134, "‡":135, "ˆ":136, "‰":137, "Š":138, "‹":139, "Œ":140, "Ž":142, "‘":145, "’":146, "“":147, "”":148, "•":149, "–":150, "—":151, "˜":152, "™":153, "š":154, "›":155, "œ":156, "ž":158, "Ÿ":159 };
const code = ch => { const c = ch.codePointAt(0); return c >= 32 && c < 127 || c >= 160 && c < 256 ? c : CP1252[ch] || 0; };
const SWAPS = { "≥":">=", "≤":"<=", "→":"to", "‑":"-", "‐":"-", "−":"-", "\u2009":" ", "\u202f":" ", "\u00a0":" ", "\u200b":"", "\ufeff":"", "ﬁ":"fi", "ﬂ":"fl", "ł":"l", "Ł":"L", "đ":"d", "Đ":"D", "ı":"i", "●":"•", "▪":"•", "\t":" " };
// Only the letters the PDF's font has. Accents it lacks come off; anything else is counted as missing.
function pdfSafe(s, missing){
  return [...String(s).normalize("NFC")].map(ch => {
    if (code(ch)) return ch; if (ch in SWAPS) return SWAPS[ch];
    const b = ch.normalize("NFD").replace(/\p{M}/gu, ""); if (b && [...b].every(code)) return b;
    if (/\p{L}|\p{N}/u.test(ch)){ missing?.add(ch); return "?"; } return "";
  }).join("");
}
function textWidth(s, size, bold){
  let w = 0;
  for (const ch of s){ const base = ch.normalize("NFD")[0], c = base.charCodeAt(0); w += W_MORE[ch]?.[bold ? 1 : 0] ?? (c >= 32 && c < 127 ? (bold ? W_BOLD : W_REG)[c - 32] : 556); }
  return w * size / 1000;
}
function wrapText(s, size, bold, width, first = width){
  const lines = []; let cur = "", room = first;
  for (let w of s.split(/\s+/).filter(Boolean)){
    if (cur && textWidth(cur + " " + w, size, bold) > room){ lines.push(cur); cur = ""; room = width; }
    while (textWidth(w, size, bold) > room){ let n = w.length - 1; while (n > 1 && textWidth(w.slice(0, n), size, bold) > room) n--; lines.push(w.slice(0, n)); w = w.slice(n); room = width; }   // a link longer than the line
    cur = cur ? cur + " " + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
}
const PAGE = { w:612, h:792, x:54, top:50, bottom:50 };
function contactRows(contact, size, width, safe){
  const bits = [contact.city, contact.phone, contact.email, contact.link.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), contact.showAuth === false ? "" : contact.auth || ""].map(s => s.trim()).filter(Boolean), rows = [];
  for (const b of bits){ const last = rows.at(-1); if (last && textWidth(safe(last + " | " + b), size) <= width) rows[rows.length - 1] = last + " | " + b; else rows.push(b); }
  return rows;
}
function layoutAt(data, contact, k, missing){
  const pages = [[]], width = PAGE.w - PAGE.x * 2, safe = s => pdfSafe(s, missing).trim(), INK = "1a1a1a", SOFT = "4a4d55", TONE = "1b2f5b";
  let y = PAGE.top;
  const need = h => { if (y + h > PAGE.h - PAGE.bottom){ pages.push([]); y = PAGE.top; } };
  const put = (s, x, size, bold, color = INK) => { if (s) pages.at(-1).push({ s, x, y:y + size * .78, size, bold:!!bold, color }); };
  const para = (s, size, { bold, color, x = PAGE.x, lead = 1.34 } = {}) => { for (const l of wrapText(safe(s), size, bold, PAGE.x + width - x)){ need(size * lead); put(l, x, size, bold, color); y += size * lead; } };
  const B = 10 * k;
  if (contact.name) para(contact.name, 21 * k, { bold:true, lead:1.2 });
  if (data.headline) para(data.headline, 11.5 * k, { color:TONE, bold:true, lead:1.4 });
  // A long contact line breaks between items, never in the middle of one
  const rows = contactRows(contact, 9.3 * k, width, safe);
  if (rows.length) y += 1;
  rows.forEach(r => para(r, 9.3 * k, { color:SOFT }));
  if (data.summary){ y += 7 * k; para(data.summary, B); }
  for (const sec of data.sections){
    // A heading never sits alone at the bottom of a page
    y += 10 * k; need(52 * k);
    put(safe(sec.name).toUpperCase(), PAGE.x, 9.8 * k, true, TONE); y += 13.5 * k;
    pages.at(-1).push({ line:true, x:PAGE.x, y, w:width, color:"b9c0cd" }); y += 5.5 * k;
    sec.items.forEach((it, i) => {
      if (it.t === "li"){
        const ls = wrapText(safe(it.s), B, false, width - 12);
        ls.forEach((l, n) => { need(B * 1.34 * (n === 0 && ls.length > 1 ? 2 : 1)); if (!n) put("•", PAGE.x + 2, B, false, SOFT); put(l, PAGE.x + 12, B); y += B * 1.34; });
        y += 1.6 * k;
      } else if (it.t === "p"){
        const m = /^([^:]{2,34}):\s+(.+)$/.exec(safe(it.s));
        if (m){
          const lw = textWidth(m[1] + ": ", B, true), ls = wrapText(m[2], B, false, width, width - lw);
          ls.forEach((l, n) => { need(B * 1.34); if (!n) put(m[1] + ":", PAGE.x, B, true); put(l, PAGE.x + (n ? 0 : lw), B); y += B * 1.34; });
        } else para(it.s, B);
        y += 1.6 * k;
      } else {
        if (i) y += 5 * k;
        need(B * 1.34 * 3.2);
        const d = safe(it.d), dw = d ? textWidth(d, B, false) : 0;
        const ls = wrapText(safe(it.a), B * 1.04, true, width - dw - 14);
        ls.forEach((l, n) => { put(l, PAGE.x, B * 1.04, true); if (!n && d) put(d, PAGE.x + width - dw, B, false, SOFT); y += B * 1.4; });
        const at = [it.b, it.c].filter(Boolean).join(", "); if (at) para(at, B, { color:SOFT });
        y += 1.5 * k;
      }
    });
  }
  return pages;
}
/* If a slightly smaller size saves a whole page, use it */
function layoutResume(text, contact){
  const data = parseTailored(text), missing = new Set(); let best = layoutAt(data, contact, 1, missing);
  const full = best.length; if (full > 1) for (const k of [.97, .94, .91]){ const p = layoutAt(data, contact, k); if (p.length < full){ best = p; break; } }
  return { pages:best, missing:[...missing], empty:!data.sections.length };
}
function drawPages(pages, what = "Resume"){
  return pages.map((items, i) => `<svg class="sheet" viewBox="0 0 ${PAGE.w} ${PAGE.h}" role="img" aria-label="${what} page ${i + 1} of ${pages.length}">${items.map(t => t.line
    ? `<rect x="${t.x}" y="${t.y}" width="${t.w}" height=".7" fill="#${t.color}"/>`
    : `<text x="${t.x.toFixed(2)}" y="${t.y.toFixed(2)}" font-size="${t.size.toFixed(2)}" fill="#${t.color}"${t.bold ? ' font-weight="700"' : ""} textLength="${textWidth(t.s, t.size, t.bold).toFixed(2)}">${esc(t.s)}</text>`).join("")}</svg>`).join("");
}
/* "Maya de la Cruz Jr., PMP" is "de la Cruz" */
function lastName(full){
  const w = full.split(",")[0].trim().split(/\s+/); while (w.length > 1 && /^(jr|sr|ii|iii|iv|phd|md|mba|pmp|cpa|esq)$/i.test(w.at(-1).replace(/\./g, ""))) w.pop();
  let i = w.length - 1; while (i > 1 && /^(de|del|della|di|da|do|dos|das|du|la|las|los|le|van|von|der|den|ter|bin|ibn|al|el|st\.?)$/i.test(w[i - 1])) i--;
  return w.slice(Math.max(i, 0)).join(" ");
}
/* CV:Last name-Company - Job title.pdf, or CL: for a cover letter, leaving out whatever isn't filled in.
   No computer allows a real colon in a file name (browsers turn it into _), so this is "꞉", a letter that looks the same. */
const fileName = (kind, name, company, title) => [kind, [[lastName(name), company].map(fileSafe).filter(Boolean).join("-"), fileSafe(title)].filter(Boolean).join(" - ").slice(0, 140).trim()].filter(Boolean).join("\ua789") + ".pdf";
function writePDF(pages, info){
  const rgb = h => [0, 2, 4].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(" ");
  const str = s => "(" + [...s].map(ch => { const c = code(ch); return c === 40 || c === 41 || c === 92 ? "\\" + ch : c > 126 ? "\\" + c.toString(8).padStart(3, "0") : String.fromCharCode(c); }).join("") + ")";
  const uni = s => "<FEFF" + Array.from({ length:s.length }, (_, i) => s.charCodeAt(i).toString(16).padStart(4, "0")).join("") + ">";
  const n = pages.length, obj = [], two = v => String(v).padStart(2, "0"), d = new Date();
  obj[1] = "<< /Type /Catalog /Pages 2 0 R /Lang (en-US) >>";
  obj[2] = `<< /Type /Pages /Count ${n} /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(" ")}] >>`;
  obj[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  obj[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  obj[5] = `<< /Title ${uni(info.title)} /Author ${uni(info.author)} /CreationDate (D:${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}) >>`;
  pages.forEach((items, i) => {
    const body = items.map(t => t.line ? `${rgb(t.color)} rg ${t.x} ${(PAGE.h - t.y - .7).toFixed(2)} ${t.w} .7 re f`
      : `BT /F${t.bold ? 2 : 1} ${t.size.toFixed(2)} Tf ${rgb(t.color)} rg 1 0 0 1 ${t.x.toFixed(2)} ${(PAGE.h - t.y).toFixed(2)} Tm ${str(t.s)} Tj ET`).join("\n");
    obj[6 + i * 2] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.w} ${PAGE.h}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`;
    obj[7 + i * 2] = `<< /Length ${body.length} >>\nstream\n${body}\nendstream`;
  });
  let out = "%PDF-1.4\n"; const at = [];
  for (let i = 1; i < obj.length; i++){ at[i] = out.length; out += `${i} 0 obj\n${obj[i]}\nendobj\n`; }
  const x = out.length;
  out += `xref\n0 ${obj.length}\n0000000000 65535 f \n${at.slice(1).map(a => String(a).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${obj.length} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new Blob([out], { type:"application/pdf" });   // plain ASCII throughout, so text length is byte length
}
function resumePDF(text, company, title){
  const c = S.cv, { pages } = layoutResume(text, c);
  return { name:fileName("CV", c.name, company, title), blob:writePDF(pages, { title:[c.name, title].filter(Boolean).join(", ") || "Resume", author:c.name }) };
}
const resumeFile = (...job) => savePDF(resumePDF(...job));
