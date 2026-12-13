/* Minimaler PDF-Schreiber (Standardschriften, keine Abhängigkeiten) und Seitenlayout nach Heftvorlage. */
(function (root) {
  'use strict';
  const K = 72 / 25.4;            // mm -> pt
  const PW = 297, PH = 210;       // A4 quer in mm
  const A5W = PW / 2;
  const f = v => (Math.round(v * 100) / 100).toString();
  const X = x => f(x * K), Y = y => f((PH - y) * K);

  function esc(s) { return s.replace(/[\\()]/g, m => '\\' + m); }

  class Page {
    constructor() { this.ops = []; }
    raw(s) { this.ops.push(s); }
    gray(g) { this.ops.push(`${f(g)} G ${f(g)} g`); }
    stroke(g) { this.ops.push(`${f(g)} G`); }
    fill(g) { this.ops.push(`${f(g)} g`); }
    lw(mm) { this.ops.push(`${f(mm * K)} w`); }
    dash(on, off) { this.ops.push(on ? `[${f(on * K)} ${f(off * K)}] 0 d` : '[] 0 d'); }
    cap(c) { this.ops.push(`${c} J`); }
    line(x1, y1, x2, y2) { this.ops.push(`${X(x1)} ${Y(y1)} m ${X(x2)} ${Y(y2)} l S`); }
    rect(x, y, w, h, mode = 'S') { this.ops.push(`${X(x)} ${Y(y + h)} ${f(w * K)} ${f(h * K)} re ${mode}`); }
    poly(pts, mode) {
      this.ops.push(pts.map((p, i) => `${X(p[0])} ${Y(p[1])} ${i ? 'l' : 'm'}`).join(' ') + ` h ${mode}`);
    }
    circle(cx, cy, r, mode = 'S') {
      const c = 0.5523 * r;
      this.ops.push([
        `${X(cx + r)} ${Y(cy)} m`,
        `${X(cx + r)} ${Y(cy - c)} ${X(cx + c)} ${Y(cy - r)} ${X(cx)} ${Y(cy - r)} c`,
        `${X(cx - c)} ${Y(cy - r)} ${X(cx - r)} ${Y(cy - c)} ${X(cx - r)} ${Y(cy)} c`,
        `${X(cx - r)} ${Y(cy + c)} ${X(cx - c)} ${Y(cy + r)} ${X(cx)} ${Y(cy + r)} c`,
        `${X(cx + c)} ${Y(cy + r)} ${X(cx + r)} ${Y(cy + c)} ${X(cx + r)} ${Y(cy)} c`,
        mode].join(' '));
    }
    // font: F1 Helvetica, F2 Helvetica-Bold, F3 Times-Roman; Größe in pt; Basislinie y in mm
    text(font, size, x, y, s) { this.ops.push(`BT /${font} ${f(size)} Tf ${X(x)} ${Y(y)} Td (${esc(s)}) Tj ET`); }
  }

  // Ziffernbreiten (em): Helvetica/-Bold 0.556, Times 0.5
  const digitW = { F1: 0.556, F2: 0.556, F3: 0.5 };
  const textW = (font, size, s) => s.length * digitW[font] * size / K;   // nur für Ziffern

  function buildPdf(pages, title) {
    const objs = [];
    const add = s => { objs.push(s); return objs.length; };
    const catalog = add(null), pagesId = add(null);
    const fonts = {
      F1: add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),
      F2: add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'),
      F3: add('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>'),
    };
    const kids = [];
    for (const p of pages) {
      const content = p.ops.join('\n');
      const cid = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${f(PW * K)} ${f(PH * K)}] ` +
        `/Resources << /Font << /F1 ${fonts.F1} 0 R /F2 ${fonts.F2} 0 R /F3 ${fonts.F3} 0 R >> >> /Contents ${cid} 0 R >>`));
    }
    objs[catalog - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
    const info = add(`<< /Title (${esc(title)}) /Producer (Hashi-Generator) >>`);
    let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
    const offs = [];
    objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (const o of offs) out += String(o).padStart(10, '0') + ' 00000 n \n';
    out += `trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF`;
    const bytes = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0xff;
    return bytes;
  }

  // ------------------------------------------------------------ Layout
  const LAYOUTS = {
    klein: { perPage: 6, w: 8, h: 8, name: '6 kleine' },
    mittel: { perPage: 2, w: 12, h: 12, name: '2 mittlere' },
    gross: { perPage: 1, w: 16, h: 22, name: '1 großes' },
  };
  const M = { side: 9, top: 11, bottom: 22 };   // Seitenränder A5 in mm
  const LABEL = 7;                               // Platz für Raute + Nummer unter dem Rahmen
  const PAD = 0.72;                              // Rahmenabstand in Rasterweiten

  // Rahmen-Positionen (mm, relativ zur A5-Seite) je Layout
  function slots(layout, side, w, h) {
    const aw = A5W - 2 * M.side, ah = PH - M.top - M.bottom;
    const frame = (fw, fh) => {
      const cell = Math.min(fw / (w - 1 + 2 * PAD), fh / (h - 1 + 2 * PAD));
      return { cell, fw: cell * (w - 1 + 2 * PAD), fh: cell * (h - 1 + 2 * PAD) };
    };
    const res = [];
    if (layout === 'klein') {
      const gapX = 7, gapY = 4;
      const fh = (ah - 3 * LABEL - 2 * gapY) / 3, fw = (aw - gapX) / 2;
      const fr = frame(fw, fh);
      const colX = [M.side + (fw - fr.fw) / 2, M.side + fw + gapX + (fw - fr.fw) / 2];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++)
        res.push({ x: colX[c], y: M.top + r * (fh + LABEL + gapY) + (fh - fr.fh) / 2, ...fr });
    } else if (layout === 'mittel') {
      const gapY = 5;
      const fh = (ah - 2 * LABEL - gapY) / 2;
      const fr = frame(aw * 0.78, fh);
      const left = M.side, right = M.side + aw - fr.fw;
      // wie im Heft versetzt: linke Seite oben links/unten rechts, rechte Seite gespiegelt
      const xs = side === 0 ? [left, right] : [right, left];
      res.push({ x: xs[0], y: M.top, ...fr });
      res.push({ x: xs[1], y: M.top + fh + LABEL + gapY + (fh - fr.fh), ...fr });
    } else {
      const fr = frame(aw, ah - LABEL);
      res.push({ x: M.side + (aw - fr.fw) / 2, y: M.top + (ah - LABEL - fr.fh) / 2, ...fr });
    }
    return res;
  }

  function diamond(pg, x, y, s, level) {
    // x,y = linke Spitze, Mitte; s = Breite
    const r = s / 2, cx = x + r;
    const pts = [[cx, y - r], [cx + r, y], [cx, y + r], [x, y]];
    pg.lw(0.22); pg.stroke(0); pg.fill(0);
    if (level === 'schwer') pg.poly(pts, 'B');
    else {
      if (level === 'mittel') pg.poly([[x, y], [cx + r, y], [cx, y + r]], 'f');
      pg.poly(pts, 'S');
    }
  }

  function drawPuzzle(pg, ox, slot, p, nr, solution) {
    const { x, y, cell, fw, fh } = slot;
    const gx = ox + x + PAD * cell, gy = y + PAD * cell;
    const cx = i => gx + i * cell, cy = j => gy + j * cell;
    // Rahmen
    pg.stroke(0); pg.lw(0.3); pg.dash(0);
    pg.rect(ox + x, y, fw, fh);
    // gepunktetes Hilfsraster durch die Inselmitten
    pg.stroke(0.45); pg.lw(0.16); pg.cap(1); pg.dash(0.01, 0.62);
    for (let i = 0; i < p.w; i++) pg.line(cx(i), cy(0), cx(i), cy(p.h - 1));
    for (let j = 0; j < p.h; j++) pg.line(cx(0), cy(j), cx(p.w - 1), cy(j));
    pg.dash(0); pg.cap(0);
    const r = cell * 0.43;
    if (solution) {
      pg.stroke(0); pg.lw(Math.max(0.25, cell * 0.045));
      const off = cell * 0.13;
      for (const [a, b, v] of p.solution) {
        const [x1, y1] = p.islands[a], [x2, y2] = p.islands[b];
        const h = y1 === y2;
        const ax = cx(x1) + (h ? r : 0), ay = cy(y1) + (h ? 0 : r), bx = cx(x2) - (h ? r : 0), by = cy(y2) - (h ? 0 : r);
        if (v === 1) pg.line(ax, ay, bx, by);
        else if (h) { pg.line(ax, ay - off, bx, by - off); pg.line(ax, ay + off, bx, by + off); }
        else { pg.line(ax - off, ay, bx - off, by); pg.line(ax + off, ay, bx + off, by); }
      }
    }
    // Inseln
    const fs = cell * 0.72 * K;               // Schriftgröße in pt
    pg.lw(Math.max(0.18, cell * 0.038)); pg.stroke(0);
    for (const [ix, iy, n] of p.islands) {
      pg.fill(1); pg.circle(cx(ix), cy(iy), r, 'B');
      pg.fill(0);
      const s = String(n);
      pg.text('F1', fs, cx(ix) - textW('F1', fs, s) / 2, cy(iy) + 0.359 * fs / K, s);
    }
    // Raute + Nummer
    const ly = y + fh + 3.6;
    diamond(pg, ox + x + 0.6, ly - 0.55, 2.7, p.level);
    pg.fill(0);
    pg.text('F2', 8.5, ox + x + 4.6, ly + 0.55, solution ? `${nr}  Lösung` : String(nr));
  }

  function drawA5(pg, side, page) {
    const ox = side * A5W;
    const sl = slots(page.layout, side, page.puzzles[0].w, page.puzzles[0].h);
    page.puzzles.forEach((p, i) => drawPuzzle(pg, ox, sl[i], p, page.nrs[i], page.solution));
    // Seitenzahl außen unten
    const s = String(page.pageNo), fs = 24;
    const yb = PH - 10;
    if (side === 0) pg.text('F3', fs, ox + M.side, yb, s);
    else pg.text('F3', fs, ox + A5W - M.side - textW('F3', fs, s), yb, s);
  }

  // a5pages: [{layout, puzzles, nrs, pageNo, solution}]
  function render(a5pages, opts = {}) {
    const pages = [];
    for (let i = 0; i < a5pages.length; i += 2) {
      const pg = new Page();
      drawA5(pg, 0, a5pages[i]);
      if (a5pages[i + 1]) drawA5(pg, 1, a5pages[i + 1]);
      if (opts.cutLine !== false) {
        pg.stroke(0.75); pg.lw(0.15); pg.dash(2, 2);
        pg.line(A5W, 4, A5W, PH - 4); pg.dash(0);
      }
      pages.push(pg);
    }
    return buildPdf(pages, opts.title || 'Hashi');
  }

  const api = { render, LAYOUTS, slots };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HashiPDF = api;
})(typeof self !== 'undefined' ? self : this);
