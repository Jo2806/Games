/* Ein Rätsel für das Heft erzeugen, für alle Spielarten gleich. Läuft im Browser, im Web Worker und in Node (Tests). */
(function (root) {
  'use strict';
  const core = root.HashiCore, V = root.HashiVar;

  // Ergänzt, was das PDF zum Zeichnen braucht: p.lines = gelöste Brücken als Strecken in Gitterkoordinaten
  // (v Brücken, Richtung dx/dy, wrap = über den Rand, over = führt über eine andere Brücke), p.cells = Felder je Insel.
  function forPdf(p) {
    const m = V.buildV(p);
    p.lines = [];
    for (let e = 0; e < m.E; e++) if (p.sv[e]) {
      const [dx, dy] = m.dir[e];
      p.lines.push({ v: p.sv[e], dx, dy, seg: m.seg[e], wrap: !!m.wr[e], over: p.mode === 'kreuz' && dy !== 0 && m.xo[e].some(f => p.sv[f] > 0) });
    }
    p.lines.sort((a, b) => a.over - b.over);
    p.cells = m.cells;
    return p;
  }

  const SHOWS = { drei: l => l.v === 3, kreuz: l => l.over, diag: l => l.dx && l.dy, ring: l => l.wrap };
  function make(mode, w, h, level, seed) {
    if (mode === 'classic') return core.generate(w, h, level, seed);
    // Das Besondere der Spielart soll in der Lösung auch vorkommen, sonst lieber ein neues Rätsel
    let p;
    for (let t = 0; t < 12; t++) { p = forPdf(V.generateV(mode, w, h, level)); if (!SHOWS[mode] || p.lines.some(SHOWS[mode])) break; }
    return p;
  }

  // Kleines gelöstes Beispiel für die Anleitungsseite
  function example(mode) {
    const p = JSON.parse(JSON.stringify(V.exP(mode)));
    p.level = 'leicht';
    return forPdf(p);
  }

  // Reihenfolge und Gruppen wie in Denkart Games. Nebel lebt vom Aufdecken beim Spielen, Zwei Etagen braucht die
  // doppelte Fläche und passt nicht in die Seitenlayouts.
  const GROUPS = V.GRP.map(([n, l]) => [n, l.filter(m => m !== 'nebel' && m !== 'etagen')]).filter(g => g[1].length);
  const MODES = GROUPS.flatMap(g => g[1]);
  const name = m => V.MD[m].n;

  // Regeln für die gedruckte Anleitung
  const BASE = ['Die Zahl auf einer Insel sagt, wie viele Brücken dort enden.',
    'Brücken laufen waagerecht oder senkrecht, zwischen zwei Inseln liegen höchstens zwei.',
    'Brücken kreuzen sich nicht, und am Ende hängen alle Inseln zusammen.'];
  const RULES = {
    baum: 'Die Brücken bilden keinen Rundweg: Von jeder Insel führt genau ein Weg zu jeder anderen. Eine doppelte Brücke zählt nicht als Rundweg.',
    netze: 'Weiße und graue Inseln bilden je ein eigenes Netz. Brücken verbinden nur Inseln gleicher Farbe und kreuzen sich auch zwischen den Netzen nicht.',
    felsen: 'Im Wasser liegen Felsen. Über einen Felsen führt keine Brücke.',
    bojen: 'Im Wasser schwimmen Bojen (graue Ringe). Über jede Boje führt am Ende eine Brücke, einfach oder doppelt.',
    maut: 'Die Zahl in einer Raute sagt, auf wie vielen der vier Felder direkt daneben eine Brücke liegt. Eine doppelte Brücke zählt einfach, Inseln zählen nicht. Über die Raute selbst führt keine Brücke.',
    schiffe: 'Jedes Schiff braucht freie Fahrt zum Rand. Es fährt waagerecht und senkrecht über freies Wasser, Inseln und Brücken versperren ihm den Weg. Am Ende darf also kein Schiff eingeschlossen sein. Über ein Schiff führt keine Brücke.',
    drei: 'Zwischen zwei Inseln dürfen bis zu drei Brücken liegen.',
    kreuz: 'Brücken dürfen übereinander führen und sich kreuzen.',
    diag: 'Brücken laufen auch schräg im 45°-Winkel. Auch schräge Brücken kreuzen sich nicht.',
    frage: 'Eine Insel mit ? verrät ihre Zahl nicht. Sie braucht mindestens eine Brücke.',
    gross: 'Manche Inseln sind zwei oder drei Felder lang. An jedem ihrer Felder können Brücken anlegen, auch mehrere nebeneinander zur selben Insel. Die Zahl zählt alle Brücken der ganzen Insel.',
    ring: 'Das Spielfeld ist an den Rändern verbunden: Eine Brücke darf am Rand hinaus und auf der gegenüberliegenden Seite wieder herein führen.',
  };
  const guide = modes => ['classic', ...modes.filter(m => m !== 'classic')].map(m => ({
    name: m === 'classic' ? 'Grundregeln' : name(m), rules: m === 'classic' ? BASE : [RULES[m]], puzzle: example(m) }));

  const guideCount = modes => new Set(['classic', ...modes]).size;

  const api = { make, forPdf, example, guide, guideCount, GROUPS, MODES, name, text: m => V.MD[m].d, RULES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HashiRezept = api;
})(typeof self !== 'undefined' ? self : globalThis);
