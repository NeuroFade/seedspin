// Headless balance + determinism test. Usage: node bot_test.js [runs]
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const core = html.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const m = { exports: {} };
new Function('module', core)(m);
const { Game, LINES, FIELD, MAX_WAVE } = m.exports;

function pickLocks(g) {
  // greedy: lock the best pair on any line (same symbol or wild), up to maxLocks
  const want = [];
  for (const L of LINES) {
    const s = L.map(i => g.reels[i]);
    if (s.some(x => x == null)) {
      continue;
    }
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
      const x = s[a], y = s[b];
      if (x === y || x === 'W' || y === 'W') {
        const coin = (x === 'C' || y === 'C') ? 1 : 0;
        want.push({ cells: [L[a], L[b]], coin });
      }
    }
  }
  want.sort((p, q) => p.coin - q.coin);
  const set = new Set();
  for (const w of want) {
    const add = w.cells.filter(c => !set.has(c));
    if (set.size + add.length <= g.maxLocks) add.forEach(c => set.add(c));
  }
  return set;
}

function playRun(seed, smart) {
  const g = new Game(seed);
  let guard = 0;
  while ((g.phase === 'prep' || g.phase === 'relic') && guard++ < 5000) {
    if (g.phase === 'relic') { g.apply('r0'); continue; }
    let n = 0;
    while (g.gold >= g.spinCost()) {
      if (++n > 400) { g.runaway = true; break; }
      if (smart) {
        const want = pickLocks(g);
        for (const i of g.locks.slice()) if (!want.has(i)) g.apply('l' + i);
        for (const i of want) if (!g.locks.includes(i)) g.apply('l' + i);
      }
      if (!g.apply('s')) break;
      if (smart && g.units.length >= FIELD.COLS * FIELD.ROWS - 2) {
        // fuse lowest same-type pair
        const u = g.units.slice().sort((a, b) => a.lvl - b.lvl);
        outer: for (const a of u) for (const b of u) if (a !== b && a.type === b.type) { g.apply('f' + a.id + '>' + b.id); break outer; }
      }
    }
    g.apply('g');
  }
  return g;
}

const N = +process.argv[2] || 200;
for (const smart of [false, true]) {
  const dist = {}; let won = 0, det = 0, sumScore = 0, runaway = 0;
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const g = playRun('t' + i, smart);
    const reached = g.phase === 'won' ? 'WON' : 'w' + String(g.wave).padStart(2, '0');
    dist[reached] = (dist[reached] || 0) + 1;
    if (g.phase === 'won') won++;
    sumScore += g.score;
    if (g.runaway) runaway++;
    const r = Game.replay(g.seed, g.log.slice());
    if (r.ok && r.game.digest() === g.digest()) det++;
  }
  console.log(smart ? 'SMART bot (locks pairs, fuses)' : 'NAIVE bot (no locks)');
  console.log('  runs', N, 'won', won, 'avgScore', Math.round(sumScore / N), 'replay-identical', det + '/' + N, 'runaway', runaway, 'ms', Date.now() - t0);
  console.log('  ', Object.keys(dist).sort().map(k => k + ':' + dist[k]).join(' '));
}
// tamper check: a forged log must be rejected or produce a different digest
const g = playRun('tamper', true);
const forged = g.log.slice(); forged.splice(1, 0, 's', 's', 's', 's', 's', 's', 's', 's', 's', 's', 's', 's', 's', 's', 's');
const fr = Game.replay(g.seed, forged);
console.log('tamper: replay ok=' + fr.ok + (fr.ok ? ' digestSame=' + (fr.game.digest() === g.digest()) : ' rejectedAt=' + fr.at));
