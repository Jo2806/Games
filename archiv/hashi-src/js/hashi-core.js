/* Hashi (Brückenrätsel): Generator, Löser, Eindeutigkeitsprüfung.
   Läuft im Browser (Web Worker) und in Node (für Tests). */
(function (root) {
  'use strict';

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ------------------------------------------------------------ Modell
  function buildModel(w, h, islands) {
    const n = islands.length;
    const pos = new Map();
    islands.forEach((p, i) => pos.set(p[1] * w + p[0], i));
    const ea = [], eb = [], cells = [], horiz = [];
    for (let i = 0; i < n; i++) {
      const [x, y] = islands[i];
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        let cx = x + dx, cy = y + dy;
        const path = [];
        while (cx < w && cy < h) {
          const j = pos.get(cy * w + cx);
          if (j !== undefined) { ea.push(i); eb.push(j); cells.push(path); horiz.push(dy === 0); break; }
          path.push(cy * w + cx);
          cx += dx; cy += dy;
        }
      }
    }
    const E = ea.length;
    const cross = Array.from({ length: E }, () => []);
    const cellOwner = new Map();
    for (let e = 0; e < E; e++) for (const c of cells[e]) {
      if (!cellOwner.has(c)) cellOwner.set(c, []);
      cellOwner.get(c).push(e);
    }
    for (const list of cellOwner.values()) {
      for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
        const e = list[a], f = list[b];
        if (horiz[e] !== horiz[f]) { cross[e].push(f); cross[f].push(e); }
      }
    }
    const inc = Array.from({ length: n }, () => []);
    for (let e = 0; e < E; e++) { inc[ea[e]].push(e); inc[eb[e]].push(e); }
    const need = islands.map(p => p[2]);
    return { n, E, ea, eb, inc, cross, need };
  }

  // ------------------------------------------------------------ Propagation
  // Lokale Regeln: Summen, Kreuzungen. Mit iso zusätzlich: zwei Inseln dürfen sich nicht
  // gegenseitig absättigen (z. B. zwei Einsen nicht verbinden).
  function localProp(m, lo, hi, iso = true) {
    const { n, E, inc, cross, need, ea, eb } = m;
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < n; i++) {
        let slo = 0, shi = 0;
        const ie = inc[i];
        for (let k = 0; k < ie.length; k++) { slo += lo[ie[k]]; shi += hi[ie[k]]; }
        if (slo > need[i] || shi < need[i]) return false;
        for (let k = 0; k < ie.length; k++) {
          const e = ie[k];
          const nlo = Math.max(lo[e], need[i] - (shi - hi[e]));
          const nhi = Math.min(hi[e], need[i] - (slo - lo[e]));
          if (nlo > nhi) return false;
          if (nlo !== lo[e] || nhi !== hi[e]) {
            slo += nlo - lo[e]; shi += nhi - hi[e];
            lo[e] = nlo; hi[e] = nhi; changed = true;
          }
        }
      }
      for (let e = 0; e < E; e++) {
        if (lo[e] > 0) {
          const cr = cross[e];
          for (let k = 0; k < cr.length; k++) {
            const f = cr[k];
            if (hi[f] > 0) { if (lo[f] > 0) return false; hi[f] = 0; changed = true; }
          }
        }
        if (iso && n > 2 && hi[e] > lo[e] && hi[e] === need[ea[e]] && hi[e] === need[eb[e]]) {
          hi[e]--; changed = true;
        }
      }
    }
    return true;
  }

  function uf(n) {
    const p = new Int32Array(n);
    for (let i = 0; i < n; i++) p[i] = i;
    const find = x => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; };
    return { find, union: (a, b) => { p[find(a)] = find(b); } };
  }

  // Globale Prüfung: alles muss verbindbar sein, keine abgeschlossene Teilgruppe.
  function globalOK(m, lo, hi) {
    const { n, E, ea, eb, inc, need } = m;
    const U = uf(n);
    let comps = n;
    for (let e = 0; e < E; e++) if (hi[e] > 0) {
      const a = U.find(ea[e]), b = U.find(eb[e]);
      if (a !== b) { U.union(a, b); comps--; }
    }
    if (comps > 1) return false;
    const L = uf(n);
    let lcomps = n;
    for (let e = 0; e < E; e++) if (lo[e] > 0) {
      const a = L.find(ea[e]), b = L.find(eb[e]);
      if (a !== b) { L.union(a, b); lcomps--; }
    }
    if (lcomps === 1) return true;
    const open = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      let slo = 0, und = false;
      for (const e of inc[i]) { slo += lo[e]; if (hi[e] !== lo[e]) und = true; }
      if (und || slo !== need[i]) open[L.find(i)] = 1;
    }
    for (let i = 0; i < n; i++) if (L.find(i) === i && !open[i]) return false;
    return true;
  }

  // Stufe 1: nur Zählen + Kreuzungen. Stufe 2: zusätzlich Teilnetz-Schlüsse (Isolation, Zusammenhang).
  function propagate(m, lo, hi, tier = 2) {
    return tier < 2 ? localProp(m, lo, hi, false) : localProp(m, lo, hi, true) && globalOK(m, lo, hi);
  }

  // Stufe 2: Einen Schritt vorausdenken (Isolations- und Verbindungs-Schlüsse).
  function lookahead(m, lo, hi, stats) {
    let progress = true;
    while (progress) {
      progress = false;
      for (let e = 0; e < m.E; e++) {
        if (lo[e] === hi[e]) continue;
        for (const v of [lo[e], hi[e]]) {
          const l2 = lo.slice(), h2 = hi.slice();
          l2[e] = h2[e] = v;
          if (!propagate(m, l2, h2)) {
            if (v === lo[e]) lo[e]++; else hi[e]--;
            if (!propagate(m, lo, hi)) return false;
            if (stats) stats.steps++;
            progress = true;
            break;
          }
        }
      }
    }
    return true;
  }

  // Runden-Maß für die Schwierigkeit: Wie oft bleibt man mit den einfachen Regeln stecken und muss
  // vorausdenken? Je Runde werden alle Vorausdenk-Schlüsse gesammelt, die im aktuellen Stand möglich sind
  // (breite = wie viele es gab, wenige = schwer zu finden), danach wird normal weitergeschlossen.
  function hardRounds(m, lo, hi, prop) {
    let rounds = 0, width = 0;
    for (;;) {
      const D = [];
      for (let e = 0; e < m.E; e++) {
        if (lo[e] === hi[e]) continue;
        for (const v of [lo[e], hi[e]]) {
          const l2 = lo.slice(), h2 = hi.slice();
          l2[e] = h2[e] = v;
          if (!prop(l2, h2)) D.push([e, v === lo[e]]);
        }
      }
      if (!D.length) break;
      for (const [e, low] of D) { if (low) lo[e]++; else hi[e]--; }
      if (!prop(lo, hi)) return { ok: false, rounds, width };
      rounds++; width += D.length;
    }
    return { ok: true, rounds, width: rounds ? width / rounds : 0 };
  }

  function initDomains(m) {
    const lo = new Int8Array(m.E), hi = new Int8Array(m.E);
    for (let e = 0; e < m.E; e++) hi[e] = Math.min(2, m.need[m.ea[e]], m.need[m.eb[e]]);
    return { lo, hi };
  }
  const isSolved = (lo, hi) => { for (let e = 0; e < lo.length; e++) if (lo[e] !== hi[e]) return false; return true; };

  // Zählt Lösungen (bis limit) per Suche.
  function countSolutions(m, limit = 2, maxNodes = 200000) {
    const { lo, hi } = initDomains(m);
    let count = 0, nodes = 0, first = null, aborted = false;
    (function rec(lo, hi) {
      if (count >= limit || aborted) return;
      if (!propagate(m, lo, hi)) return;
      let best = -1, bestScore = 1e9;
      for (let e = 0; e < m.E; e++) if (lo[e] !== hi[e]) {
        const s = (hi[e] - lo[e]) * 10 - m.cross[e].length;
        if (s < bestScore) { bestScore = s; best = e; }
      }
      if (best < 0) { count++; if (!first) first = Array.from(lo); return; }
      if (++nodes > maxNodes) { aborted = true; return; }
      for (let v = hi[best]; v >= lo[best]; v--) {
        const l2 = lo.slice(), h2 = hi.slice();
        l2[best] = h2[best] = v;
        rec(l2, h2);
      }
    })(lo, hi);
    return { count: aborted ? -1 : count, solution: first, nodes };
  }

  // Logisches Lösen mit gestuften Techniken:
  // 1 = Zählen und Kreuzungen, 2 = + Teilnetz-Schlüsse, 3 = + einen Schritt vorausdenken.
  // Alle Schlüsse sind zwingend: ist danach alles entschieden, ist die Lösung eindeutig.
  function logicSolve(m, tier = 3) {
    const { lo, hi } = initDomains(m);
    if (!propagate(m, lo, hi, tier)) return { ok: false };
    if (isSolved(lo, hi) || tier < 3) return { ok: true, solved: isSolved(lo, hi), steps: 0, lo, hi };
    const stats = { steps: 0 };
    if (!lookahead(m, lo, hi, stats)) return { ok: false };
    return { ok: true, solved: isSolved(lo, hi), steps: stats.steps, lo, hi };
  }

  // ------------------------------------------------------------ Generator
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  function expo(rng, mean) { return -Math.log(1 - rng()) * mean; }

  function generateLayout(w, h, target, rng, dbl, loops, spread) {
    const occ = new Map();  // Zelle -> 'I' | 'H' | 'V'
    const pts = [];
    const bridges = new Map();
    const key = (a, b) => (a < b ? a * 100000 + b : b * 100000 + a);
    const start = [Math.floor(rng() * w), Math.floor(rng() * h)];
    pts.push(start); occ.set(start[1] * w + start[0], 'I');
    const freeForIsland = (x, y) => {
      if (occ.has(y * w + x)) return false;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && occ.get(ny * w + nx) === 'I') return false;
      }
      return true;
    };
    let tries = 0;
    while (pts.length < target && tries < target * 200) {
      tries++;
      const i = Math.floor(rng() * pts.length);
      const [x, y] = pts[i];
      const [dx, dy] = DIRS[Math.floor(rng() * 4)];
      const path = [];
      let cx = x + dx, cy = y + dy;
      while (cx >= 0 && cy >= 0 && cx < w && cy < h && !occ.has(cy * w + cx)) { path.push([cx, cy]); cx += dx; cy += dy; }
      if (path.length < 2) continue;
      const k = Math.min(path.length, 2 + Math.floor(expo(rng, spread)));
      const [nx, ny] = path[k - 1];
      if (!freeForIsland(nx, ny)) continue;
      pts.push([nx, ny]); occ.set(ny * w + nx, 'I');
      for (let t = 0; t < k - 1; t++) occ.set(path[t][1] * w + path[t][0], dy === 0 ? 'H' : 'V');
      bridges.set(key(i, pts.length - 1), rng() < dbl ? 2 : 1);
    }
    // Zusatzbrücken -> Kreise
    const pos = new Map(); pts.forEach((p, i) => pos.set(p[1] * w + p[0], i));
    pts.forEach(([x, y], i) => {
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        if (rng() > loops) continue;
        let cx = x + dx, cy = y + dy; const path = [];
        while (cx < w && cy < h && !occ.has(cy * w + cx)) { path.push(cy * w + cx); cx += dx; cy += dy; }
        if (cx < w && cy < h && occ.get(cy * w + cx) === 'I') {
          const j = pos.get(cy * w + cx);
          if (bridges.has(key(i, j))) continue;
          bridges.set(key(i, j), rng() < dbl ? 2 : 1);
          for (const c of path) occ.set(c, dy === 0 ? 'H' : 'V');
        }
      }
    });
    return { pts, bridges };
  }

  // Schwierigkeit = Anteil der Vorausdenk-Schritte je Insel (0 = nur einfache Abzählregeln)
  // tier = nötige Technikstufe (siehe logicSolve). Ein Rätsel gilt nur dann als mittel/schwer,
  // wenn es mit der Stufe darunter NICHT lösbar ist. schwer braucht zusätzlich spürbar viel Vorausdenken.
  const LEVELS = {
    leicht: { tier: 1, min: 0, dbl: 0.30, loops: 0.10 },
    mittel: { tier: 2, min: 0, open: 0.12, dbl: 0.38, loops: 0.22 },
    schwer: { tier: 3, min: 0.03, open: 0.12, dbl: 0.45, loops: 0.35 },
  };
  const DENSITY = 0.30;

  function connectedWith(m, sol) {
    const U = uf(m.n); let c = m.n;
    for (let e = 0; e < m.E; e++) if (sol[e] > 0) {
      const a = U.find(m.ea[e]), b = U.find(m.eb[e]);
      if (a !== b) { U.union(a, b); c--; }
    }
    return c === 1;
  }

  // Erzeugt ein eindeutiges Rätsel. Mehrdeutige Stellen werden repariert, indem die
  // geplante Lösung an einer unentschiedenen Brücke geändert wird.
  // opts.minRounds: für „schwer“ mindestens so viele Vorausdenk-Runden (siehe hardRounds), opts.maxWidth: höchstens
  // so viele gleichzeitig mögliche Vorausdenk-Schlüsse je Runde im Schnitt. Ohne opts unverändert (PDF-Generator).
  function generate(w, h, level, seed, maxAttempts = 400, opts) {
    const cfg = LEVELS[level];
    const rng = mulberry32(seed);
    const target = Math.max(4, Math.floor(w * h * DENSITY));
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const { pts, bridges } = generateLayout(w, h, target, rng, cfg.dbl, cfg.loops, 1.0);
      if (pts.length < target * 0.85) continue;
      let l = false, r = false, t = false, b = false;
      for (const [x, y] of pts) { if (x === 0) l = true; if (x === w - 1) r = true; if (y === 0) t = true; if (y === h - 1) b = true; }
      if (!(l && r && t && b)) continue;
      // Inseln in Lesereihenfolge
      const order = pts.map((p, i) => i).sort((i, j) => pts[i][1] - pts[j][1] || pts[i][0] - pts[j][0]);
      const remap = new Array(pts.length); order.forEach((old, nw) => { remap[old] = nw; });
      const P = order.map(i => pts[i]);
      const islands0 = P.map(p => [p[0], p[1], 1]);
      const m = buildModel(w, h, islands0);
      const eIndex = new Map();
      for (let e = 0; e < m.E; e++) eIndex.set(m.ea[e] * 100000 + m.eb[e], e);
      const sol = new Int8Array(m.E);
      let bad = false;
      for (const [k, v] of bridges) {
        let a = remap[Math.floor(k / 100000)], c = remap[k % 100000];
        if (a > c) [a, c] = [c, a];
        const e = eIndex.get(a * 100000 + c);
        if (e === undefined) { bad = true; break; }
        sol[e] = v;
      }
      if (bad) continue;
      for (let fix = 0; fix < 60; fix++) {
        const need = new Array(m.n).fill(0);
        for (let e = 0; e < m.E; e++) if (sol[e]) { need[m.ea[e]] += sol[e]; need[m.eb[e]] += sol[e]; }
        if (need.some(d => d === 0)) break;
        m.need = need;
        const res = logicSolve(m, cfg.tier);
        if (!res.ok) break;  // sollte nicht vorkommen
        if (res.solved) {
          const ratio = res.steps / m.n;
          if (ratio < cfg.min) break;
          if (cfg.tier > 1) {   // zu leicht für diese Stufe? Nach Stufe darunter muss genug offen bleiben.
            const low = logicSolve(m, cfg.tier - 1);
            let open = 0; for (let e = 0; e < m.E; e++) if (low.lo[e] !== low.hi[e]) open++;
            if (low.solved || open < cfg.open * m.E) break;
            if (cfg.tier === 3 && opts && opts.minRounds) {
              const hr = hardRounds(m, low.lo, low.hi, (l, h) => propagate(m, l, h));
              if (!hr.ok || hr.rounds < opts.minRounds || (opts.maxWidth && hr.width > opts.maxWidth)) break;
              res.rounds = hr.rounds; res.width = hr.width;
            }
          }
          const islands = P.map((p, i) => [p[0], p[1], need[i]]);
          const solution = [];
          for (let e = 0; e < m.E; e++) if (sol[e] > 0) solution.push([m.ea[e], m.eb[e], sol[e]]);
          return { w, h, level, islands, solution, steps: res.steps, rounds: res.rounds, width: res.width, attempts: attempt + 1 };
        }
        // Reparatur an einer unentschiedenen Brücke
        const und = [];
        for (let e = 0; e < m.E; e++) if (res.lo[e] !== res.hi[e]) und.push(e);
        let done = false;
        for (let tries = 0; tries < 12 && !done; tries++) {
          const e = und[Math.floor(rng() * und.length)];
          const vals = [0, 1, 2].filter(v => v !== sol[e]);
          const v = vals[Math.floor(rng() * vals.length)];
          if (v > 0 && m.cross[e].some(f => sol[f] > 0)) continue;
          const old = sol[e]; sol[e] = v;
          if (v === 0 && !connectedWith(m, sol)) { sol[e] = old; continue; }
          done = true;
        }
        if (!done) break;
      }
    }
    throw new Error(`Kein eindeutiges ${w}×${h}-Rätsel (${level}) gefunden`);
  }

  // Unabhängige Kontrolle einer Lösung (für Tests)
  function checkSolution(p) {
    const n = p.islands.length, deg = new Array(n).fill(0);
    const U = uf(n);
    for (const [a, b, v] of p.solution) { deg[a] += v; deg[b] += v; U.union(a, b); }
    if (deg.some((d, i) => d !== p.islands[i][2])) return false;
    const r = U.find(0);
    for (let i = 0; i < n; i++) if (U.find(i) !== r) return false;
    return true;
  }

  const api = { hardRounds, propagate, generateLayout, generate, buildModel, countSolutions, logicSolve, checkSolution, mulberry32, LEVELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HashiCore = api;
})(typeof self !== 'undefined' ? self : this);
