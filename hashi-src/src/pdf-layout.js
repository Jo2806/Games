/* Minimaler PDF-Schreiber (Standardschriften, keine Abhängigkeiten) und Seitenlayout nach Heftvorlage. */
(function (root) {
  'use strict';
  const K = 72 / 25.4;            // mm -> pt
  const PW = 297, PH = 210;       // A4 quer in mm
  const A5W = PW / 2;
  const f = v => (Math.round(v * 100) / 100).toString();
  const X = x => f(x * K), Y = y => f((PH - y) * K);

  function esc(s) { return s.replace(/[\\()]/g, m => '\\' + m); }
  // WinAnsi-Kodierung für Sonderzeichen außerhalb von Latin-1
  const WIN = { '–': '\x96', '—': '\x97', '„': '\x84', '“': '\x93', '”': '\x94', '‘': '\x91', '’': '\x92', '•': '\x95', '€': '\x80' };
  const enc = s => s.replace(/[–—„“”‘’•€]/g, c => WIN[c]);
  const FCH=" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~ÄÖÜäöüß–—·„“”’•é×";
  const FW={"F1":[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,667,778,722,556,556,556,611,556,1000,278,333,333,333,222,350,556,584],"F2":[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,722,778,722,556,611,611,611,556,1000,278,500,500,500,278,350,556,584],"F3":[250,333,408,500,500,833,778,180,333,333,500,564,250,333,250,278,500,500,500,500,500,500,500,500,500,500,278,278,564,564,564,444,921,722,667,667,722,611,556,722,722,333,389,722,611,889,722,722,556,722,667,556,611,722,722,944,722,722,611,333,278,333,469,500,333,444,500,444,500,444,333,500,500,278,278,500,278,778,500,500,500,500,333,389,278,500,500,722,500,500,444,480,200,480,541,722,722,722,444,500,500,500,500,1000,250,444,444,444,333,350,444,564],"F4":[250,333,555,500,500,1000,833,278,333,333,500,570,250,333,250,278,500,500,500,500,500,500,500,500,500,500,333,333,570,570,570,500,930,722,667,722,722,667,611,778,778,389,500,778,667,944,722,778,611,778,722,556,667,722,722,1000,722,722,667,333,278,333,581,500,333,500,556,444,556,444,333,500,556,278,333,556,278,833,556,500,556,556,444,389,333,556,500,722,500,500,444,394,220,394,520,722,778,722,500,500,556,556,500,1000,250,500,500,500,333,350,444,570]};
  const FIDX = new Map([...FCH].map((c, i) => [c, i]));
  // Textbreite in mm
  function textW(font, size, s, cs = 0) {
    let w = 0;
    for (const c of s) { const i = FIDX.get(c); w += i === undefined ? 556 : FW[font][i]; }
    return (w / 1000 * size + cs * s.length) / K;
  }
  function hexRgb(h) { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }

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
    text(font, size, x, y, s, cs = 0) {
      this.ops.push(`BT /${font} ${f(size)} Tf ${f(cs)} Tc ${X(x)} ${Y(y)} Td (${esc(enc(s))}) Tj ET`);
    }
    textR(font, size, x, y, s, cs = 0) { this.text(font, size, x - textW(font, size, s, cs), y, s, cs); }
    textC(font, size, x, y, s, cs = 0) { this.text(font, size, x - textW(font, size, s, cs) / 2, y, s, cs); }
    rgbF(h) { this.ops.push(hexRgb(h).map(f).join(' ') + ' rg'); }
    rgbS(h) { this.ops.push(hexRgb(h).map(f).join(' ') + ' RG'); }
    save() { this.ops.push('q'); }
    restore() { this.ops.push('Q'); }
    clip(x, y, w, h) { this.ops.push(`${X(x)} ${Y(y + h)} ${f(w * K)} ${f(h * K)} re W n`); }
    rotate(deg, cx, cy) {   // Drehung um (cx, cy) in mm, gegen den Uhrzeigersinn
      const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), px = cx * K, py = (PH - cy) * K;
      this.ops.push(`1 0 0 1 ${f(px)} ${f(py)} cm ${f(c)} ${f(s)} ${f(-s)} ${f(c)} 0 0 cm 1 0 0 1 ${f(-px)} ${f(-py)} cm`);
    }
  }


  function buildPdf(pages, title) {
    const objs = [];
    const add = s => { objs.push(s); return objs.length; };
    const catalog = add(null), pagesId = add(null);
    const fonts = {
      F1: add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),
      F2: add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'),
      F3: add('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>'),
      F4: add('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>'),
    };
    const kids = [];
    for (const p of pages) {
      const content = p.ops.join('\n');
      const cid = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${f(PW * K)} ${f(PH * K)}] ` +
        `/Resources << /Font << /F1 ${fonts.F1} 0 R /F2 ${fonts.F2} 0 R /F3 ${fonts.F3} 0 R /F4 ${fonts.F4} 0 R >> >> /Contents ${cid} 0 R >>`));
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
    duo: { perPage: 2, w: 9, h: 10, sizes: [[9, 10], [14, 14]], name: '1 klein + 1 groß' },
    gross: { perPage: 1, w: 16, h: 22, name: '1 großes' },
  };
  const M = { side: 9, top: 11, bottom: 22 };   // Seitenränder A5 in mm
  const LABEL = 7;                               // Platz für Raute + Nummer unter dem Rahmen
  const PAD = 0.72;                              // Rahmenabstand in Rasterweiten

  // Rahmen-Positionen (mm, relativ zur A5-Seite) je Layout
  function slots(layout, side, w, h, w2, h2) {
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
    } else if (layout === 'duo') {
      // wie Heftseiten 31/89: kleines Rätsel oben, großes darunter, diagonal versetzt
      const gapY = 5, avail = ah - 2 * LABEL - gapY;
      const sH = avail * 0.34;
      const s = frame(aw * 0.5, sH);
      const big = (() => {
        const fh = avail - s.fh, fw = aw * 0.8;
        const cell = Math.min(fw / (w2 - 1 + 2 * PAD), fh / (h2 - 1 + 2 * PAD));
        return { cell, fw: cell * (w2 - 1 + 2 * PAD), fh: cell * (h2 - 1 + 2 * PAD) };
      })();
      const top = side === 0 ? M.side : M.side + aw - s.fw;
      const bot = side === 0 ? M.side + aw - big.fw : M.side;
      res.push({ x: top, y: M.top, ...s });
      res.push({ x: bot, y: M.top + ah - LABEL - big.fh, ...big });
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

  function drawPuzzle(pg, ox, slot, p, nr, solution, o = {}) {
    const { x, y, cell, fw, fh } = slot;
    const gx = ox + x + PAD * cell, gy = y + PAD * cell;
    const cx = i => gx + i * cell, cy = j => gy + j * cell;
    // Rahmen
    pg.stroke(0); pg.lw(0.3); pg.dash(0);
    if (o.paper) { pg.fill(1); pg.rect(ox + x, y, fw, fh, 'B'); } else pg.rect(ox + x, y, fw, fh);
    // gepunktetes Hilfsraster durch die Inselmitten
    pg.stroke(0.45); pg.lw(0.16); pg.cap(1); pg.dash(0.01, 0.62);
    for (let i = 0; i < p.w; i++) pg.line(cx(i), cy(0), cx(i), cy(p.h - 1));
    for (let j = 0; j < p.h; j++) pg.line(cx(0), cy(j), cx(p.w - 1), cy(j));
    pg.dash(0); pg.cap(0);
    const r = cell * 0.43;
    if (solution) {
      if (o.ink) pg.rgbS(o.ink); else pg.stroke(0);
      pg.lw(Math.max(0.25, cell * (o.ink ? 0.07 : 0.045)));
      const off = cell * 0.13;
      for (const [a, b, v] of (o.bridges || p.solution)) {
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
    if (o.noLabel) return;
    // Raute + Nummer
    const ly = y + fh + 3.6;
    diamond(pg, ox + x + 0.6, ly - 0.55, 2.7, p.level);
    pg.fill(0);
    pg.text('F2', 8.5, ox + x + 4.6, ly + 0.55, solution ? `${nr}  Lösung` : String(nr));
  }

  function drawA5(pg, side, page) {
    const ox = side * A5W;
    const q = page.puzzles[page.puzzles.length - 1];
    const sl = slots(page.layout, side, page.puzzles[0].w, page.puzzles[0].h, q.w, q.h);
    page.puzzles.forEach((p, i) => drawPuzzle(pg, ox, sl[i], p, page.nrs[i], page.solution));
    // Seitenzahl außen unten
    if (page.pageNo == null) return;
    const s = String(page.pageNo), fs = 24;
    const yb = PH - 10;
    if (side === 0) pg.text('F3', fs, ox + M.side, yb, s);
    else pg.text('F3', fs, ox + A5W - M.side - textW('F3', fs, s), yb, s);
  }

  // ------------------------------------------------------------ Umschlag
  const NAVY = '#2b4566', NAVY_D = '#1c2c42', BG = '#dcdddf', DECO = '#c6c8cc';

  function background(pg, ox) {
    pg.rgbF(BG); pg.rect(ox, 0, A5W, PH, 'f');
    pg.rgbS(DECO); pg.lw(0.25); pg.cap(1); pg.dash(0.01, 1.1);
    for (let x = 4; x < A5W; x += 9) pg.line(ox + x, 0, ox + x, PH);
    for (let y = 3; y < PH; y += 9) pg.line(ox, y, ox + A5W, y);
    pg.dash(0); pg.cap(0);
  }
  function decoIsland(pg, x, y, r, n) {
    pg.rgbS(DECO); pg.rgbF(BG); pg.lw(0.9); pg.circle(x, y, r, 'B');
    pg.rgbF(DECO); pg.textC('F1', r * 2 * K * 0.8, x, y + r * 0.58, n);
  }
  function emblem(pg, cx, cy, r) {
    pg.rgbF(NAVY); pg.circle(cx, cy, r, 'f');
    const s = r * 0.42, ir = r * 0.17;
    pg.stroke(1); pg.lw(r * 0.05);
    pg.line(cx - s, cy - s, cx + s, cy - s); pg.line(cx - s, cy - s, cx - s, cy + s);
    pg.line(cx + s - r * 0.06, cy - s, cx + s - r * 0.06, cy + s); pg.line(cx + s + r * 0.06, cy - s, cx + s + r * 0.06, cy + s);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      pg.rgbF(NAVY); pg.stroke(1); pg.circle(cx + dx * s, cy + dy * s, ir, 'B');
    }
  }
  function starburst(pg, cx, cy, r, color) {
    const pts = [];
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * 2 * Math.PI, rr = i % 2 ? r * 0.86 : r;
      pts.push([cx + Math.cos(a) * rr * 1.25, cy + Math.sin(a) * rr]);
    }
    pg.rgbF(color); pg.rgbS(NAVY_D); pg.lw(0.2); pg.poly(pts, 'B');
  }
  function wrap(font, size, text, maxW) {
    const lines = []; let cur = '';
    for (const w of text.split(' ')) {
      const t = cur ? cur + ' ' + w : w;
      if (textW(font, size, t) > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawCover(pg, ox, c) {
    pg.save(); pg.clip(ox, 0, A5W, PH);
    background(pg, ox);
    decoIsland(pg, ox + 140, 92, 11, '3'); decoIsland(pg, ox + 143, 140, 9, '4');
    decoIsland(pg, ox + 14, 160, 9, '2'); decoIsland(pg, ox + 118, 20, 8, '1');
    pg.rgbF(NAVY); pg.rect(ox, 0, 6, PH, 'f');
    pg.rgbF(NAVY_D); pg.text('F4', 24, ox + 15, 24, 'Rätselheft');
    pg.rgbF(NAVY); pg.text('F2', 52, ox + 14, 46, 'HASHI', 3);
    pg.rgbF(NAVY_D); pg.text('F1', 10.5, ox + 15.5, 54.5, 'Brückenrätsel für Kopf und Bleistift');
    // Rätsel, halb gelöst, leicht gedreht
    if (c.puzzle) {
      const p = c.puzzle, cx = ox + 76, cy = 113;
      pg.save(); pg.rotate(3, cx, cy);
      const size = 98, cell = size / (p.w - 1 + 2 * PAD);
      const part = p.solution.filter((_, i) => (i * 7) % 10 < 6);
      drawPuzzle(pg, 0, { x: cx - size / 2, y: cy - size / 2, cell, fw: size, fh: size }, p, 0, true,
        { paper: true, ink: NAVY, bridges: part, noLabel: true });
      pg.restore();
    }
    // Stern
    pg.save(); pg.rotate(12, ox + 32, 70);
    starburst(pg, ox + 32, 70, 13, c.color);
    pg.rgbF(NAVY_D);
    const st = c.badge || ['Mit', 'Lösungen'];
    st.forEach((t, i) => pg.textC('F2', 9, ox + 32, 70 - (st.length - 1) * 1.9 + i * 3.8 + 1.1, t));
    pg.restore();
    // Farbband unten
    pg.rgbF(c.color); pg.rect(ox + 6, 176, A5W - 6, 22, 'f');
    emblem(pg, ox + 25, 182, 15);
    pg.rgbF(NAVY_D);
    const num = String(c.band || '');
    if (num) {
      const nw = textW('F2', 40, num);
      pg.textR('F2', 40, ox + A5W - 9, 194.5, num);
      pg.textR('F1', 8, ox + A5W - 12 - nw, 194, c.levels || '');
      pg.textR('F1', 8, ox + A5W - 12 - nw, 189.5, 'Band');
    } else pg.textR('F1', 9, ox + A5W - 9, 194, c.levels || '');
    pg.restore();
  }

  function drawBack(pg, ox, c) {
    pg.save(); pg.clip(ox, 0, A5W, PH);
    background(pg, ox);
    pg.rgbF(NAVY); pg.rect(ox + A5W - 6, 0, 6, PH, 'f');
    pg.rgbF(NAVY); pg.circle(ox + 30, 26, 104, 'f');
    pg.fill(1);
    pg.text('F2', 20, ox + 14, 30, 'HASHI', 1.5);
    const txt = [
      'Das Brückenrätsel ist schnell gelernt und lässt einen so bald nicht wieder los.',
      'Verbinde die Inseln mit waagerechten und senkrechten Brücken, bis alle zu einem einzigen Netz zusammenhängen. Die Zahl auf jeder Insel verrät, wie viele Brücken dort enden.',
      `Dieses Heft enthält ${c.count} Rätsel${c.levels ? ' (' + c.levels + ')' : ''}. Jedes hat genau eine Lösung, die sich allein durch Nachdenken finden lässt.`,
    ];
    let y = 40;
    for (const para of txt) {
      for (const l of wrap('F1', 10.5, para, 104)) { pg.text('F1', 10.5, ox + 14, y, l); y += 5.1; }
      y += 2.4;
    }
    // Spielregeln mit Beispiel
    const px = ox + 12, py = 134, pw = A5W - 30, ph = 38;
    pg.fill(1); pg.stroke(0); pg.lw(0.3); pg.rect(px, py, pw, ph, 'B');
    pg.rgbF(NAVY_D); pg.text('F2', 10, px + 5, py + 7.5, 'So wird gespielt');
    const rules = ['Brücken verlaufen nur waagerecht oder senkrecht.', 'Zwischen zwei Inseln liegen höchstens zwei Brücken.',
      'Brücken kreuzen sich nicht.', 'Am Ende hängen alle Inseln zusammen.'];
    rules.forEach((r, i) => { pg.text('F1', 7.6, px + 5, py + 14 + i * 5.4, '•  ' + r); });
    if (c.example) {
      const p = c.example, size = 31, cell = size / (p.w - 1 + 2 * PAD);
      drawPuzzle(pg, 0, { x: px + pw - size - 3.5, y: py + 3.5, cell, fw: size, fh: size }, p, 0, true, { noLabel: true });
    }
    pg.rgbF(c.color); pg.rect(ox, 182, A5W - 6, 16, 'f');
    pg.rgbF(NAVY_D);
    pg.text('F2', 10, ox + 12, 191.8, c.band ? `Band ${c.band}` : 'Hashi');
    pg.textR('F1', 8.5, ox + A5W - 12, 191.6, 'Rätsel für logisches Denken');
    pg.restore();
  }

  // a5pages: [{layout, puzzles, nrs, pageNo, solution}] oder {type: 'cover'|'back'|'blank', ...}
  function drawAny(pg, side, page) {
    if (!page || page.type === 'blank') return;
    if (page.type === 'cover') drawCover(pg, side * A5W, page);
    else if (page.type === 'back') drawBack(pg, side * A5W, page);
    else drawA5(pg, side, page);
  }
  // Ausschießen. mode: 'single' = Einzelblätter (Seiten der Reihe nach, mittig schneiden),
  // 'duplex' = Booklet für beidseitigen Druck (kurze Kante), 'manual' = Booklet ohne Duplex
  // (erst alle Vorderseiten, dann alle Rückseiten). a5pages muss bei Booklets ein Vielfaches von 4 sein.
  function impose(a5pages, mode) {
    if (mode === 'single') {
      const sheets = [];
      for (let i = 0; i < a5pages.length; i += 2) sheets.push([a5pages[i], a5pages[i + 1]]);
      return sheets;
    }
    const N = a5pages.length, fronts = [], backs = [];
    for (let i = 0; i < N / 4; i++) {
      fronts.push([a5pages[N - 1 - 2 * i], a5pages[2 * i]]);
      backs.push([a5pages[2 * i + 1], a5pages[N - 2 - 2 * i]]);
    }
    if (mode === 'manual') return fronts.concat(backs);
    const out = [];
    fronts.forEach((f, i) => out.push(f, backs[i]));
    return out;
  }

  function render(a5pages, opts = {}) {
    const mode = opts.mode || 'single';
    const pages = [];
    for (const [l, r] of impose(a5pages, mode)) {
      const pg = new Page();
      drawAny(pg, 0, l);
      drawAny(pg, 1, r);
      pg.stroke(0.75); pg.lw(0.15);
      if (mode === 'single') {
        if (opts.cutLine !== false) { pg.dash(2, 2); pg.line(A5W, 4, A5W, PH - 4); pg.dash(0); }
      } else if (opts.cutLine !== false) {
        // Falzmarken oben und unten
        pg.line(A5W, 0, A5W, 4); pg.line(A5W, PH - 4, A5W, PH);
      }
      pages.push(pg);
    }
    return buildPdf(pages, opts.title || 'Hashi');
  }

  const api = { render, impose, LAYOUTS, slots };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HashiPDF = api;
})(typeof self !== 'undefined' ? self : this);
