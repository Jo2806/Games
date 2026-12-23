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
    pill(x, y, w, h, r, mode = 'S') {   // Rechteck mit runden Ecken
      const c = 0.4477 * r, x2 = x + w, y2 = y + h, P = (a, b) => `${X(a)} ${Y(b)}`;
      this.ops.push([`${P(x + r, y)} m ${P(x2 - r, y)} l ${P(x2 - c, y)} ${P(x2, y + c)} ${P(x2, y + r)} c`,
        `${P(x2, y2 - r)} l ${P(x2, y2 - c)} ${P(x2 - c, y2)} ${P(x2 - r, y2)} c`,
        `${P(x + r, y2)} l ${P(x + c, y2)} ${P(x, y2 - c)} ${P(x, y2 - r)} c`,
        `${P(x, y + r)} l ${P(x, y + c)} ${P(x + c, y)} ${P(x + r, y)} c h`, mode].join(' '));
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
    textS(font, size, x, y, s, lw, cs = 0) {   // nur Umriss
      this.ops.push(`BT /${font} ${f(size)} Tf ${f(cs)} Tc ${f(lw * K)} w 1 Tr ${X(x)} ${Y(y)} Td (${esc(enc(s))}) Tj 0 Tr ET`);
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
    const info = add(`<< /Title (${esc(title)}) /Producer (Brücken Generator) >>`);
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
  // Rastergrößen wie in den Heftvorlagen (Rasterpunkte; Felder = Punkte - 1)
  const LAYOUTS = {
    klein: { perPage: 6, name: '6 klein', sizes: Array(6).fill([7, 7]) },
    mittel: { perPage: 2, name: '2 mittel', sizes: [[12, 12], [12, 12]] },
    duo: { perPage: 2, name: '2 gemischt', sizes: [[9, 9], [14, 14]] },
    gross: { perPage: 1, name: '1 groß', sizes: [[16, 22]] },
  };
  const M = { side: 8, top: 5, bottom: 12 };   // Seitenränder A5 in mm, aus ihnen folgt die Rasterweite
  const LABEL = 5.5;                             // Platz für Raute + Nummer unter dem Rahmen
  // Senkrechte Verteilung: Kopfzeile mit Titel und Seitenzahl, darunter Luft, die Rätsel rücken dafür etwas zusammen.
  // Rasterweite und Rahmengrößen hängen davon nicht ab.
  const HEAD = 9.2;                              // Grundlinie der Kopfzeile
  const FIRST = 16.5;                            // Oberkante des ersten Rätsels, wenn genug Platz ist
  const END = PH - 4.5 - 4.2;                    // tiefste Rahmenunterkante (Nummer darunter, dann Rand)
  const TIGHT = 6.5;                             // kleinster Abstand zweier Rahmen untereinander
  const GAP = 2;                                 // Mindestabstand zwischen Rätseln
  const PAD = 0.72;                              // Rahmenabstand in Rasterweiten
  // Perforationsstreifen am Bund: Breite in mm (0 = aus)
  let perfOn = 0;
  // Einzelblätter: jede Seite ist eine rechte Seite (nur Vorderseiten), Bund links
  let allRecto = false;
  const recto = side => allRecto || side === 1;

  const AH = PH - M.top - M.bottom;
  const awOf = perf => A5W - 2 * M.side - (+perf || 0);
  const span = n => n - 1 + 2 * PAD;                           // Rahmengröße in Rasterweiten

  // Einheitliche Rasterweite: so groß, dass jedes Layout mit seinen Rastergrößen noch luftig passt
  function cellFor(perf) {
    const aw = awOf(perf), z = k => LAYOUTS[k].sizes;
    const [kw, kh] = z('klein')[0], [mw, mh] = z('mittel')[0], [sw, sh] = z('duo')[0], [bw, bh] = z('duo')[1], [gw, gh] = z('gross')[0];
    return Math.min(
      (aw - 3 * GAP) / (2 * span(kw)), (AH - 3 * LABEL - 2 * GAP) / (3 * span(kh)),
      aw / span(mw) * 0.85, (AH - 2 * LABEL - GAP) / (2 * span(mh)),
      aw / span(bw) * 0.9, (AH - 2 * LABEL - GAP) / (span(sh) + span(bh)),
      aw / span(gw), (AH - LABEL) / span(gh));
  }
  const RING = 0.35;                             // Ringwelt: so weit ragen die Linien über den Rahmen (in Rasterweiten)
  let CELL = cellFor(0);
  const ext = n => CELL * span(n);

  function sizesFor(layout) { return LAYOUTS[layout].sizes; }

  // Rahmen-Positionen (mm, relativ zur A5-Seite) je Layout
  function slots(layout, side, sizes, perf) {
    const aw = awOf(perf);
    const x0 = M.side + (side === 1 ? (+perf || 0) : 0);       // Streifen liegt am Bund (rechte Seite: links)
    const fr = ([w, h]) => ({ cell: CELL, fw: ext(w), fh: ext(h) });
    const res = [];
    if (layout === 'klein') {
      const f = fr(sizes[0]);
      const gapX = (aw - 2 * f.fw) / 3, step = (END - f.fh - FIRST) / 2;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++)
        res.push({ x: x0 + gapX + c * (f.fw + gapX), y: FIRST + r * step, side: gapX / 2 - 0.6, ...f });
    } else if (layout === 'mittel' || layout === 'duo') {
      // wie im Heft versetzt: linke Seite oben links/unten rechts, rechte Seite gespiegelt
      const a = fr(sizes[0]), b = fr(sizes[1]);
      const inset = Math.min(6, (aw - Math.max(a.fw, b.fw)) / 2);
      const ta = side === 0 ? x0 + inset : x0 + aw - inset - a.fw, tb = side === 0 ? x0 + aw - inset - b.fw : x0 + inset;
      const yb = END - b.fh;
      res.push({ x: ta, y: Math.min(FIRST, yb - TIGHT - a.fh), ...a });
      res.push({ x: tb, y: yb, ...b });
    } else {
      const f = fr(sizes[0]);
      res.push({ x: x0 + (aw - f.fw) / 2, y: (FIRST + END - f.fh) / 2, ...f });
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

  // Dinge im Wasser: Felsen, Bojen, Mautstellen, Schiffe
  function drawItems(pg, p, cx, cy, cell) {
    const shape = (x, y, s, pts) => pg.poly(pts.map(([u, v]) => [cx(x) + u * s, cy(y) + v * s]), 'B');
    pg.stroke(0); pg.lw(Math.max(0.15, cell * 0.028));
    for (const [x, y] of p.rocks || []) { pg.fill(0.45); shape(x, y, cell * 0.34, [[-1, .5], [-.75, -.35], [-.1, -.82], [.62, -.55], [1, .2], [.6, .74], [-.45, .8]]); }
    for (const [x, y] of p.buoys || []) { pg.fill(0.6); pg.circle(cx(x), cy(y), cell * 0.3, 'B'); pg.fill(1); pg.circle(cx(x), cy(y), cell * 0.14, 'B'); }
    for (const [x, y, n] of p.toll || []) {
      pg.fill(0.86); shape(x, y, cell * 0.42, [[0, -1], [1, 0], [0, 1], [-1, 0]]);
      const fs = cell * 0.5 * K, s = String(n);
      pg.fill(0); pg.text('F2', fs, cx(x) - textW('F2', fs, s) / 2, cy(y) + 0.359 * fs / K, s);
    }
    for (const [x, y] of p.ships || []) {
      pg.fill(0.35); shape(x, y, cell, [[-.38, .1], [.4, .1], [.27, .33], [-.25, .33]]);
      pg.fill(0.8); shape(x, y, cell, [[.03, -.38], [.03, .04], [.32, .04]]); shape(x, y, cell, [[-.04, -.28], [-.04, .04], [-.26, .04]]);
    }
  }
  // Gelöste Brücken der Spielarten, auch schräg, dreifach, gekreuzt oder über den Rand (box(Spalte) = Bereich, in dem sie dann sichtbar sind)
  function drawLines(pg, p, cx, cy, cell, o, box) {
    const lw = Math.max(0.25, cell * (o.ink ? 0.07 : 0.045)), GAPS = { 1: [0], 2: [-.13, .13], 3: [-.2, 0, .2] };
    for (const { v, dx, dy, seg, wrap, over } of p.lines) {
      const len = Math.hypot(dx, dy), nx = -dy / len * cell, ny = dx / len * cell;
      if (wrap) { pg.save(); pg.clip(...box(dy ? seg[0][0] : p.w)); }
      for (const [x1, y1, x2, y2] of seg) {
        if (over) { pg.stroke(1); pg.lw(((v - 1) * 0.26 + 0.18) * cell); pg.line(cx(x1), cy(y1 + 0.45 * dy), cx(x2), cy(y2 - 0.45 * dy)); }
        if (o.ink) pg.rgbS(o.ink); else pg.stroke(0);
        pg.lw(lw);
        for (const g of GAPS[v]) pg.line(cx(x1) + nx * g, cy(y1) + ny * g, cx(x2) + nx * g, cy(y2) + ny * g);
      }
      if (wrap) pg.restore();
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
    // Ringwelt: Raster und Brücken laufen über den Rahmen hinaus. Unten links steht die Nummer, dort nur ein kurzes Stück.
    const ring = p.mode === 'ring', out = ring ? RING * cell : 0, ex = ring ? PAD * cell : 0;
    const outX = Math.min(out, slot.side == null ? out : slot.side);   // seitlich nicht in das Nachbarrätsel
    const label = o.noLabel ? 0 : 5.6 + textW('F2', 8.5, String(nr));
    const low = i => (ring && cx(i) < ox + x + label ? Math.min(out, 1.2) : out);
    for (let i = 0; i < p.w; i++) pg.line(cx(i), cy(0) - ex, cx(i), cy(p.h - 1) + ex);
    for (let j = 0; j < p.h; j++) pg.line(cx(0) - ex, cy(j), cx(p.w - 1) + ex, cy(j));
    if (ring) {   // außerhalb des Rahmens etwas kräftiger, damit die Fortsetzung auffällt
      pg.stroke(0.2); pg.lw(0.24);
      for (let i = 0; i < p.w; i++) { pg.line(cx(i), y - 0.5, cx(i), y - out); pg.line(cx(i), y + fh + 0.5, cx(i), y + fh + low(i)); }
      for (let j = 0; j < p.h; j++) { pg.line(ox + x - 0.5, cy(j), ox + x - outX, cy(j)); pg.line(ox + x + fw + 0.5, cy(j), ox + x + fw + outX, cy(j)); }
    }
    if (p.mode === 'diag') {
      pg.stroke(0.55); pg.lw(0.14); pg.dash(0.01, 0.9);
      const diag = (x1, y1, x2, y2) => { if (x2 > x1) pg.line(cx(x1), cy(y1), cx(x2), cy(y2)); };
      for (let k = 1 - p.h; k < p.w; k++) { const a = Math.max(0, k), b = Math.min(p.w - 1, p.h - 1 + k); diag(a, a - k, b, b - k); }
      for (let k = 0; k <= p.w + p.h - 2; k++) { const a = Math.max(0, k - p.h + 1), b = Math.min(p.w - 1, k); diag(a, k - a, b, k - b); }
    }
    pg.dash(0); pg.cap(0);
    const r = cell * 0.43;
    drawItems(pg, p, cx, cy, cell);
    if (solution && p.lines) drawLines(pg, p, cx, cy, cell, o, i => [ox + x - outX, y - out, fw + 2 * outX, fh + out + low(i)]);
    else if (solution) {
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
    p.islands.forEach(([ix, iy, n], i) => {
      const l = p.cells ? p.cells[i] : [[ix, iy]], [ex, ey] = l[l.length - 1];   // große Inseln: mehrere Felder
      pg.fill(p.col && p.col[i] ? 0.76 : 1);
      if (l.length > 1) pg.pill(cx(ix) - r, cy(iy) - r, cx(ex) - cx(ix) + 2 * r, cy(ey) - cy(iy) + 2 * r, r, 'B');
      else pg.circle(cx(ix), cy(iy), r, 'B');
      pg.fill(0);
      const s = p.hid && p.hid.includes(i) && (!solution || o.keepHidden) ? '?' : String(n);
      const ns = s.length > 1 && l.length < 2 ? fs * 0.8 : fs;                    // 10 und mehr: kleiner, damit es in den Kreis passt
      pg.text('F1', ns, (cx(ix) + cx(ex)) / 2 - textW('F1', ns, s) / 2, (cy(iy) + cy(ey)) / 2 + 0.359 * ns / K, s);
    });
    if (o.noLabel) return;
    // Raute + Nummer
    const ly = y + fh + 3.6;
    diamond(pg, ox + x + 0.6, ly - 0.55, 2.7, p.level);
    pg.fill(0);
    pg.text('F2', 8.5, ox + x + 4.6, ly + 0.55, String(nr));
  }

  function drawA5(pg, side, page) {
    const ox = side * A5W, ps = recto(side) ? 1 : 0;
    const sl = slots(page.layout, ps, page.puzzles.map(p => [p.w, p.h]), perfOn);
    page.puzzles.forEach((p, i) => drawPuzzle(pg, ox, sl[i], p, page.nrs[i], page.solution));
    header(pg, side, page.name, page.pageNo, page.solution && page.ref != null ? `Lösungen zu Seite ${page.ref}` : page.solution ? 'Lösungen' : '');
  }
  // Kopfzeile: Titel am Bund, Seitenzahl außen
  function header(pg, side, name, pageNo, note) {
    const r = recto(side), L = side * A5W + M.side + (r ? perfOn : 0), R = L + awOf(perfOn), w = textW('F2', 15, name || '') + 3;
    const put = (font, size, off, s) => (r ? pg.text(font, size, L + off, HEAD, s) : pg.textR(font, size, R - off, HEAD, s));
    pg.fill(0); put('F2', 15, 0, name || '');
    if (note) { pg.fill(0.35); put('F1', 10, w, note); pg.fill(0); }
    if (pageNo == null) return;
    if (r) pg.textR('F3', 20, R, HEAD, String(pageNo)); else pg.text('F3', 20, L, HEAD, String(pageNo));
  }
  // Anleitung: je Regel ein kleines gelöstes Beispiel und der Text daneben
  const GUIDE = 5;   // Regeln je Seite
  function drawGuide(pg, side, page) {
    header(pg, side, 'Anleitung', page.pageNo);
    const x = side * A5W + M.side + (recto(side) ? perfOn : 0), box = 29, tx = x + box + 6, tw = awOf(perfOn) - box - 6;
    page.items.forEach((it, i) => {
      const p = it.puzzle, cell = box / Math.max(span(p.w), span(p.h)), y = 17 + i * 37;
      drawPuzzle(pg, 0, { x, y, cell, fw: cell * span(p.w), fh: cell * span(p.h) }, p, 0, true, { noLabel: true, keepHidden: true });
      pg.fill(0); pg.text('F2', 12, tx, y + 4, it.name);
      let ty = y + 10;
      for (const t of it.rules) { for (const l of wrap('F1', 9.5, t, tw)) { pg.text('F1', 9.5, tx, ty, l); ty += 4.4; } ty += 1; }
    });
  }

  // ------------------------------------------------------------ Umschlag (Design „Seitenband“)
  function wrap(font, size, text, maxW) {
    const lines = []; let cur = '';
    for (const w of text.split(' ')) {
      const t = cur ? cur + ' ' + w : w;
      if (textW(font, size, t) > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  // Rätselheft-Anmutung: hellgrauer Grund, blasse Inseln, weißes Rätselblatt mit Bleistift-Brücken,
  // dunkelblaue Schrift und eine große Fläche in der Bandfarbe.
  const C = { bg: '#e2e3e5', deco: '#cfd1d4', ink: '#22395a', ink2: '#4f5f75' };
  const lum = h => { const [r, g, b] = hexRgb(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const onAcc = acc => (lum(acc) > 0.55 ? C.ink : '#ffffff');

  function classicBg(pg, ox, deco) {
    pg.rgbF(C.bg); pg.rect(ox, 0, A5W, PH, 'f');
    pg.rgbS(C.deco); pg.lw(0.25); pg.cap(1); pg.dash(0.01, 1.2);
    for (let x = 5; x < A5W; x += 10) pg.line(ox + x, 0, ox + x, PH);
    for (let y = 5; y < PH; y += 10) pg.line(ox, y, ox + A5W, y);
    pg.dash(0); pg.cap(0);
    for (const [x, y, r, n] of deco) {
      pg.rgbS(C.deco); pg.rgbF(C.bg); pg.lw(1); pg.circle(ox + x, y, r, 'B');
      pg.rgbF(C.deco); pg.textC('F1', r * 1.6 * K, ox + x, y + r * 0.58, n);
    }
  }
  function sheet(pg, p, cx, cy, size, rot) {
    pg.save(); pg.rotate(rot, cx, cy);
    pg.rgbF('#9a9da3'); pg.rect(cx - size / 2 + 1.2, cy - size / 2 + 1.2, size, size, 'f');   // Schatten
    const cell = size / (p.w - 1 + 2 * PAD);
    const part = p.solution.filter((_, i) => (i * 7) % 10 < 6);
    drawPuzzle(pg, 0, { x: cx - size / 2, y: cy - size / 2, cell, fw: size, fh: size }, p, 0, true,
      { paper: true, ink: C.ink, bridges: part, noLabel: true });
    pg.restore();
  }
  function title(pg, x, y, col, size = 46, sub = true, subCol) {
    pg.rgbF(col); pg.text('F2', size, x, y, 'Hashi', -0.5);
    if (sub) { pg.rgbF(subCol || col); pg.text('F1', size * 0.24, x + 1, y + size * 0.16, 'Das Brückenrätsel'); }
  }
  function seal(pg, cx, cy, r, fill, txtCol, lines) {
    pg.rgbF(fill); pg.circle(cx, cy, r, 'f');
    pg.rgbS(txtCol); pg.lw(0.3); pg.circle(cx, cy, r - 1.3, 'S');
    pg.rgbF(txtCol);
    lines.forEach((t, i) => pg.textC('F2', 7.2, cx, cy - (lines.length - 1) * 1.6 + i * 3.2 + 1, t));
  }
  const sealText = c => (c.solutions ? ['Mit', 'Lösungen'] : ['Logik', 'pur']);
  const levelsText = c => c.levels || '';
  const bandNum = c => c.band || '';

  // Seitenband – breiter Streifen in der Bandfarbe rechts mit senkrechter Bandnummer
  function cSeite(pg, ox, c, acc) {
    classicBg(pg, ox, [[96, 20, 7, '1']]);
    const on = onAcc(acc), bw = 34;
    pg.rgbF(acc); pg.rect(ox + A5W - bw, 0, bw, PH, 'f');
    title(pg, ox + 12, 40, C.ink, 46, true, C.ink2);
    if (c.puzzle) sheet(pg, c.puzzle, ox + 62, 100, 86, 2);
    pg.save(); pg.rotate(90, ox + A5W - 9, 196);
    pg.rgbF(on); pg.text('F2', 9, ox + A5W - 9, 196, 'BAND', 2);
    pg.text('F2', 64, ox + A5W - 9 + 18, 196, bandNum(c), -2);
    pg.restore();
    seal(pg, ox + 97, 143, 12, acc, on, sealText(c));
    coverList(pg, ox + 12, c);
  }

  // Inhalt des Hefts: je Rätselart eine Insel, die Zahl darin ist die Anzahl der Rätsel. Ab sechs Arten zwei Spalten.
  function coverList(pg, x, c) {
    const T = c.types || [], two = T.length > 5, rows = two ? Math.ceil(T.length / 2) : T.length;
    const y0 = two ? 166.5 : 168, step = two ? 5.9 : 7.6, r = two ? 2.6 : 3.2, fs = two ? 10.5 : 13;
    const head = `${c.count} Rätsel` + (T.length > 1 ? ` in ${T.length} Arten` : '');
    pg.rgbF(C.ink); pg.text('F2', 12, x, 158, head);
    pg.rgbF(C.ink2); pg.text('F1', 9.5, x + textW('F2', 12, head) + 3, 158, levelsText(c));
    T.forEach(([name, n], i) => {
      const cx = x + r + (i >= rows ? 49 : 0), cy = y0 + (i % rows) * step, s = String(n), ns = [1.35, 1.15, 0.95, 0.75][s.length - 1] * r * K;
      pg.rgbS(C.ink);
      if (i % rows < rows - 1 && i < T.length - 1) { pg.lw(0.45); pg.line(cx, cy + r, cx, cy + step - r); }
      pg.fill(1); pg.lw(0.35); pg.circle(cx, cy, r, 'B');
      pg.rgbF(C.ink); pg.textC('F2', ns, cx, cy + 0.359 * ns / K, s);
      pg.text(two ? 'F1' : 'F2', fs, cx + r + 3, cy + 0.35 * fs / K, name);
    });
  }

  function drawCover(pg, ox, c) {
    pg.save(); pg.clip(ox, 0, A5W, PH);
    cSeite(pg, ox, c, c.color);
    pg.restore();
  }

  function drawBack(pg, ox, c) {
    const acc = c.color, on = onAcc(acc);
    pg.save(); pg.clip(ox, 0, A5W, PH);
    classicBg(pg, ox, [[134, 120, 10, '4'], [16, 140, 8, '2']]);
    pg.rgbF(acc); pg.rect(ox, 0, A5W, 14, 'f');
    pg.rgbF(on); pg.text('F2', 8, ox + 13, 9, c.band ? `BAND ${c.band}` : 'HASHI', 2);
    pg.rgbF(C.ink); pg.text('F2', 26, ox + 13, 36, 'Hashi', -0.3);
    const intro = `Ein Netz aus Inseln, ein paar Zahlen und ein Stift – mehr braucht es nicht. Hashi ist schnell erklärt und lässt einen trotzdem lange tüfteln. Dieses Heft enthält ${c.count} Rätsel${c.levels ? ' (' + c.levels + ')' : ''}, jedes mit genau einer Lösung, die sich allein durch Nachdenken finden lässt.${c.guide ? ' Die Regeln der weiteren Rätselarten stehen vorn in der Anleitung.' : ''}`;
    let y = 47;
    pg.rgbF(C.ink);
    for (const l of wrap('F1', 9.8, intro, A5W - 26)) { pg.text('F1', 9.8, ox + 13, y, l); y += 5; }
    const px = ox + 13, py = y + 8, pw = A5W - 26, ph = 62;
    pg.fill(1); pg.rgbS(C.ink); pg.lw(0.3); pg.rect(px, py, pw, ph, 'B');
    pg.rgbF(acc); pg.rect(px, py, 3, ph, 'f');
    pg.rgbF(C.ink); pg.text('F2', 10, px + 8, py + 9, 'So wird gespielt');
    const rules = ['Die Zahl auf einer Insel sagt, wie viele Brücken dort enden.', 'Brücken verlaufen nur waagerecht oder senkrecht.',
      'Zwischen zwei Inseln liegen höchstens zwei Brücken.', 'Brücken kreuzen sich nicht, am Ende hängt alles zusammen.'];
    rules.forEach((r, i) => {
      pg.rgbF(C.ink); pg.text('F2', 8, px + 8, py + 19 + i * 10.5, String(i + 1));
      pg.rgbF(C.ink2); wrap('F1', 7.8, r, pw - 66).forEach((l, k) => pg.text('F1', 7.8, px + 13, py + 19 + i * 10.5 + k * 3.6, l));
    });
    if (c.example) {
      const p = c.example, w = 48, cell = w / (p.w - 1 + 2 * PAD), h = cell * (p.h - 1 + 2 * PAD);
      drawPuzzle(pg, 0, { x: px + pw - w - 4, y: py + (ph - h) / 2, cell, fw: w, fh: h }, p, 0, true, { noLabel: true, ink: C.ink });
    }
    pg.rgbF(acc); pg.rect(ox, 182, A5W, 16, 'f');
    pg.rgbF(on); pg.text('F2', 9.5, ox + 13, 191.8, `${c.count} Rätsel · ${c.levels || ''}`);
    pg.textR('F1', 8.5, ox + A5W - 13, 191.6, 'Rätsel für logisches Denken');
    pg.restore();
  }

  // a5pages: [{layout, puzzles, nrs, pageNo, solution}] oder {type: 'cover'|'back'|'blank', ...}
  function drawAny(pg, side, page) {
    if (!page || page.type === 'blank') return;
    if (page.type === 'cover') drawCover(pg, side * A5W, page);
    else if (page.type === 'back') drawBack(pg, side * A5W, page);
    else if (page.type === 'guide') drawGuide(pg, side, page);
    else if (page.type === 'info') drawInfo(pg, side, page);
    else if (page.type === 'tips') drawTips(pg, side, page);
    else drawA5(pg, side, page);
  }
  // Ausschießen. mode: 'single' = Einzelblätter (Seiten der Reihe nach, mittig schneiden),
  // 'duplex' = Booklet für beidseitigen Druck (kurze Kante), 'manual' = Booklet ohne Duplex
  // (erst alle Vorderseiten, dann alle Rückseiten). a5pages muss bei Booklets ein Vielfaches von 4 sein.
  function impose(a5pages, mode) {
    if (mode === 'single') {
      // Schnittstapel: Blattstapel mittig schneiden, dann den rechten A5-Stapel unter den linken legen.
      // Blatt i trägt links Seite i und rechts Seite S + i.
      // Bei ungerader Seitenzahl kommt die leere Hälfte ganz nach oben (Blatt 1 links),
      // damit die Rückseite das allerletzte A5-Blatt im Stapel ist.
      const P = a5pages.length % 2 ? [{ type: 'blank' }].concat(a5pages) : a5pages;
      const S = P.length / 2, sheets = [];
      for (let i = 0; i < S; i++) sheets.push([P[i], P[S + i]]);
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

  // Innenseite des Covers: allgemeine Angaben zum Heft
  function drawInfo(pg, side, c) {
    const x = side * A5W + M.side + (recto(side) ? perfOn : 0) + 4, w = awOf(perfOn) - 8;
    pg.rgbF(c.color); pg.rect(x, 24, 18, 2.2, 'f');
    pg.rgbF(C.ink); pg.text('F2', 22, x, 40, 'Hashi');
    pg.rgbF(C.ink2); pg.text('F1', 10, x, 47, 'Das Brückenrätsel' + (c.band ? ` · Band ${c.band}` : ''));
    let y = 64;
    const row = (k, v) => {
      pg.rgbS('#c9ccd1'); pg.lw(0.2); pg.line(x, y - 4.6, x + w, y - 4.6);
      pg.rgbF(C.ink2); pg.text('F1', 8.5, x, y, k);
      pg.rgbF(C.ink); pg.text('F2', 8.5, x + 42, y, v);
      y += 8.5;
    };
    for (const [k, v] of c.rows) row(k, v);
    pg.rgbS('#c9ccd1'); pg.lw(0.2); pg.line(x, y - 4.6, x + w, y - 4.6);
    y += 8;
    pg.rgbF(C.ink2);
    for (const l of wrap('F1', 8.5, 'Jedes Rätsel in diesem Heft hat genau eine Lösung. Sie lässt sich allein durch logisches Schließen finden, Raten ist nie nötig. Die Raute neben der Rätselnummer zeigt die Schwierigkeit: leer = leicht, halb gefüllt = mittel, voll = schwer.', w)) {
      pg.text('F1', 8.5, x, y, l); y += 4.3;
    }
    pg.rgbF('#9ba1aa'); pg.text('F1', 7, x, PH - 16, c.footer || '');
  }

  // Tipps-Seite: gleicht bei Einzelblättern eine ungerade Seitenzahl aus
  function drawTips(pg, side, c) {
    const x = side * A5W + M.side + (recto(side) ? perfOn : 0) + 4, w = awOf(perfOn) - 8;
    pg.rgbF(c.color); pg.rect(x, 24, 18, 2.2, 'f');
    pg.rgbF(C.ink); pg.text('F2', 22, x, 40, 'Lösungstipps');
    pg.rgbF(C.ink2); pg.text('F1', 10, x, 47, 'Wie man ein Hashi Schritt für Schritt knackt');
    const tips = [
      ['Volle Inseln', 'Eine 8 in der Mitte, eine 6 am Rand und eine 4 in der Ecke brauchen zu jedem Nachbarn zwei Brücken. Damit fängt man am besten an.'],
      ['Fast volle Inseln', 'Eine 7 in der Mitte, eine 5 am Rand und eine 3 in der Ecke haben zu jedem Nachbarn mindestens eine Brücke.'],
      ['Nur ein Nachbar', 'Erreicht eine Insel nur noch eine einzige andere Insel, gehen alle ihre Brücken dorthin.'],
      ['Keine Inselgruppen', 'Zwei Einsen dürfen nicht miteinander verbunden werden, und zwei Zweien nicht doppelt. Sonst entsteht ein abgeschlossenes Teilnetz.'],
      ['Kreuzungen sperren', 'Jede gezogene Brücke versperrt alle Wege, die sie kreuzt. Oft bleibt einer Insel danach nur noch eine Richtung.'],
      ['Zusammenhang', 'Am Ende hängt alles zusammen. Gibt es für ein Teilnetz nur noch einen Weg nach draußen, muss dort eine Brücke liegen.'],
      ['Abhaken', 'Ist eine Insel fertig, hilft ein kleiner Haken daneben. So sieht man sofort, wo noch etwas fehlt.']];
    let y = 62;
    tips.forEach(([h, t], i) => {
      pg.rgbS('#c9ccd1'); pg.lw(0.2); pg.line(x, y - 5, x + w, y - 5);
      pg.rgbF(c.color); pg.text('F2', 9, x, y, String(i + 1));
      pg.rgbF(C.ink); pg.text('F2', 9, x + 7, y, h);
      y += 4.6;
      pg.rgbF(C.ink2);
      for (const l of wrap('F1', 8.3, t, w - 7)) { pg.text('F1', 8.3, x + 7, y, l); y += 4.1; }
      y += 5.5;
    });
    pg.rgbS('#c9ccd1'); pg.lw(0.2); pg.line(x, y - 5, x + w, y - 5);
  }

  function render(a5pages, opts = {}) {
    const mode = opts.mode || 'single';
    perfOn = +opts.perf || 0;
    CELL = cellFor(perfOn);
    allRecto = mode === 'single';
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
      if (perfOn) {
        // Perforations-/Schnittlinie am Bund jeder Seite
        pg.stroke(0.55); pg.lw(0.3); pg.cap(1); pg.dash(0.01, 1.4);
        // Bund: rechte Seiten links, linke Seiten rechts. Die Rückseite wird bei Einzelblättern
        // umgedreht hinten angelegt, ihr Bund liegt daher rechts.
        const px = (sd, pp) => sd * A5W + (recto(sd) && !(allRecto && pp.type === 'back') ? perfOn : A5W - perfOn);
        for (const [pp, sd] of [[l, 0], [r, 1]]) if (pp && pp.type !== 'blank') pg.line(px(sd, pp), 0, px(sd, pp), PH);
        pg.dash(0); pg.cap(0);
      }
      pages.push(pg);
    }
    return buildPdf(pages, opts.title || 'Hashi');
  }

  const api = { render, impose, LAYOUTS, slots, sizesFor, cellFor, GUIDE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HashiPDF = api;
})(typeof self !== 'undefined' ? self : this);
