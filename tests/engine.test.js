// node tests/engine.test.js   (after python src/build.py)
const assert = require('assert'), path = require('path'), D = path.join(__dirname, '..', 'dist');
globalThis.window = globalThis;
for (const f of ['geo', 'net', 'closures', 'engine', 'places']) require(path.join(D, f + '.js'));
const E = Engine, node = k => ({ node: k }), at = (la, lo) => ({ la, lo });
module.exports = { E, node, at };
for (const e of E.edges) { // each drawn road starts and ends where the graph says
  const a = Geo.at[e.a], b = Geo.at[e.b], p = e.pts[0], q = e.pts[e.pts.length - 1];
  assert(Math.hypot(a[0] - p[0], a[1] - p[1]) < 30 && Math.hypot(b[0] - q[0], b[1] - q[1]) < 30, `${e.road} ${e.a} ${e.b}`);
}
const full = E.closures.filter(c => c.k === 'C'), loose = [...new Set(full.filter(c => !c.on.length).map(c => c.r))];
console.log('full closures', full.length, 'not on a road we route on:', loose.join(' ') || 'none');
// Every pair of main towns gives a sensible answer, and any way round is itself open.
const k = Object.keys(E.nodes).filter(x => E.nodes[x][3]); let n = 0, hit = 0, none = 0, worst = 1;
for (const day of [9, 11]) for (const a of k) for (const b of k) if (a !== b) {
  const r = E.check(node(a), node(b), day * 1440 + 1320); n++;
  assert(r.main.min > 0 && r.main.min < 900, a + b);
  if (r.hits.some(h => h.block)) { hit++; if (!r.alt) none++; else { const g = r.main.min - r.alt.min; if (g > worst) { worst = g; console.log(" way round quicker by", g.toFixed(1), a, b); } } }
}
console.log('pairs', n, 'with a closure', hit, 'with no way round', none);
// Towns and postcodes away from the graph join it sensibly.
const pl = (Places.towns + ';' + Places.post).split(';').map(s => { const [n, a, o] = s.split('|'); return { n, la: +a, lo: +o }; });
let far = [], slow = []; for (const p of pl) { E.join(p); if (p.far > 45) far.push(p.n); const r = E.check(p, node('bir'), 9 * 1440 + 900), km = Math.hypot((p.la - 52.48) * 111, (p.lo + 1.9) * 68); assert(isFinite(r.main.min)); if (r.main.min > km * 1.15 + 75) slow.push(p.n + ' ' + Math.round(km) + 'km ' + Math.round(r.main.min)); }
console.log('places', pl.length, 'too far', far.length, far.slice(0, 12).join(), '| slow', slow.length, slow.slice(0, 15).join('; '));
assert(far.length < 80 && slow.length < 20 && none < hit / 4);
