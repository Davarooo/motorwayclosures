// Route checker for planned closures. No network calls: a simplified graph of
// England's main roads (geometry in geo.js) plus the closures in closures.js.
// All times are minutes from 00:00 UK time on Feed.base.
(function (root) {
  const { nodes, edges, adj, dist, rad } = root.Net;
  // --- geometry: the drawn line of each road, so distances follow the road
  const Geo = root.Geo, Feed = root.Feed;
  const XY = (la, lo) => [(lo + 6.6) * 600, (56 - la) * 1000], LL = p => [56 - p[1] / 1000, p[0] / 600 - 6.6];
  const gap = (p, q) => { const a = LL(p), b = LL(q); return dist(a[0], a[1], b[0], b[1]); };
  for (const e of edges) {
    let x = 0, y = 0; e.pts = Geo.edges[e.i].match(/[Ml]-?\d+ -?\d+/g).map((s, i) => { const [a, b] = s.slice(1).split(' ').map(Number); if (i) { x += a; y += b } else { x = a; y = b } return [x, y]; });
    e.cum = [0]; for (let i = 1; i < e.pts.length; i++) e.cum.push(e.cum[i - 1] + gap(e.pts[i - 1], e.pts[i]));
    e.len = e.cum[e.cum.length - 1] || 1;
  }
  function project(e, p) { // nearest point of a road: how far off it is, and how far along (0 to 1)
    let best = { off: 1e9 };
    const kx = 111.2 * Math.cos(LL(p)[0] * rad) / 600, ky = .1112;
    for (let i = 1; i < e.pts.length; i++) {
      const a = e.pts[i - 1], b = e.pts[i], bx = (b[0] - a[0]) * kx, by = (b[1] - a[1]) * ky, px = (p[0] - a[0]) * kx, py = (p[1] - a[1]) * ky;
      const v = Math.max(0, Math.min(1, (px * bx + py * by) / (bx * bx + by * by || 1))), off = Math.hypot(px - v * bx, py - v * by);
      if (off < best.off) best = { off, u: (e.cum[i - 1] + v * (e.cum[i] - e.cum[i - 1])) / e.len, at: [a[0] + v * (b[0] - a[0]), a[1] + v * (b[1] - a[1])] };
    }
    return best;
  }
  function slice(e, u0, u1) { // the piece of a road between two points, for drawing
    const [a, b] = [Math.min(u0, u1) * e.len, Math.max(u0, u1) * e.len], out = [];
    const at = d => { let i = 1; while (i < e.cum.length - 1 && e.cum[i] < d) i++; const v = (d - e.cum[i - 1]) / (e.cum[i] - e.cum[i - 1] || 1); return [0, 1].map(k => e.pts[i - 1][k] + v * (e.pts[i][k] - e.pts[i - 1][k])); };
    out.push(at(a)); e.cum.forEach((c, i) => { if (c > a && c < b) out.push(e.pts[i]); }); out.push(at(b)); return u0 > u1 ? out.reverse() : out;
  }

  // --- closures, each tied to the stretch of road it sits on
  const alias = { M60: ['M60', 'M62'], 'A3(M)': ['A3'], A1: ['A1', 'A1(M)'], 'A1(M)': ['A1(M)', 'A1'], A63: ['M62'], A180: ['M180'], A259: ['A259', 'A27'], A56: ['M66'], A500: ['A500', 'A50'], A19: ['A19'] };
  const closures = Feed.rows.map(([r, d, k, t, near, la, lo, s, e, ends, to, off, dv], id) => ({ id, r, d: d || 'b', k, t, near, la, lo, s, e, to, off, dv, ends: ends.length ? [[ends[0], ends[1]], [ends[2], ends[3]]] : [] }));
  for (const c of closures) {
    const own = edges.filter(e => (alias[c.r] || [c.r]).includes(e.road)); c.on = [];
    if (c.la === null) { c.lost = true; continue; } // named in the report, but we do not know where it is
    for (const [la, lo] of [[c.la, c.lo], ...c.ends]) {
      let b = null; for (const e of own) { const q = project(e, XY(la, lo)); if (q.off < 9 && (!b || q.off < b.off)) b = { e, ...q }; }
      if (!b) continue;
      const z = c.on.find(o => o.e === b.e); if (z) { z.u0 = Math.min(z.u0, b.u); z.u1 = Math.max(z.u1, b.u); } else c.on.push({ e: b.e, u0: b.u, u1: b.u, at: b.at });
    }
    if (c.r === 'M60' && c.on.some(o => o.e.road === 'M60')) c.on = c.on.filter(o => o.e.road === 'M60'); // the M62 only stands in for the shared stretch
    c.xy = c.on.length ? c.on[0].at : XY(c.la, c.lo);
  }
  const letter = { northbound: 'n', southbound: 's', eastbound: 'e', westbound: 'w', clockwise: 'c', anticlockwise: 'a' };
  const sameWay = (c, e, dir) => c.d === 'b' || c.d === letter[dir] || (c.r === 'M60' && e.road === 'M62' && (c.d === 'c') === (dir === 'eastbound'));
  const shutAt = (c, t) => !c.off && t >= c.s - 15 && t <= c.e + 10;

  // --- places: a town, a postcode or where you are, joined to the nearest main roads
  function join(p) {
    if (p.node) return p; if (p.acc) return p;
    const q = XY(p.la, p.lo), all = edges.map(e => ({ e, ...project(e, q) })).sort((a, b) => a.off - b.off);
    p.acc = all.filter(x => x.off < all[0].off * 1.8 + 4).slice(0, 7).map(x => ({ ...x, min: x.off * 1.3 / 45 * 60 })); p.far = all[0].off; return p;
  }
  // A step is one road, one way, from fraction a to fraction b of its length.
  const step = (e, a, b) => ({ e, a, b, dir: b > a ? e.fwd : e.back, km: e.km * Math.abs(b - a), min: e.min * Math.abs(b - a) });
  const lo = s => Math.min(s.a, s.b), hi = s => Math.max(s.a, s.b);
  function route(from, to, banned) {
    const shut = s => (banned || []).some(b => b.e === s.e && b.dir === s.dir && b.u1 >= lo(s) - .004 && b.u0 <= hi(s) + .004);
    const S = from.node || '<', T = to.node || '>', best = { [S]: 0 }, prev = {}, done = new Set();
    const out = u => {
      const o = (adj[u] || []).map(([e, v]) => [step(e, v === e.b ? 0 : 1, v === e.b ? 1 : 0), v, 0]);
      if (u === '<') for (const x of from.acc) {
        o.push([step(x.e, x.u, 1), x.e.b, x.min], [step(x.e, x.u, 0), x.e.a, x.min]);
        for (const y of to.acc || []) if (y.e === x.e) o.push([step(x.e, x.u, y.u), '>', x.min + y.min]);
      }
      if (to.acc && u !== '<') for (const y of to.acc) { if (y.e.a === u) o.push([step(y.e, 0, y.u), '>', y.min]); if (y.e.b === u) o.push([step(y.e, 1, y.u), '>', y.min]); }
      return o;
    };
    for (;;) {
      let u = null; for (const k in best) if (!done.has(k) && (u === null || best[k] < best[u])) u = k;
      if (u === null) return null; if (u === T) break; done.add(u);
      for (const [s, v, local] of out(u)) {
        if (done.has(v) || shut(s)) continue;
        const w = best[u] + s.min + local + (prev[u] && prev[u].s.e.road !== s.e.road ? 2 : 0);
        if (!(v in best) || w < best[v]) { best[v] = w; prev[v] = { u, s, local, v }; }
      }
    }
    const steps = []; for (let v = T; v !== S; v = prev[v].u) { const p = prev[v]; steps.unshift({ ...p.s, u: p.u, v, before: p.u === '<' && from.acc ? from.acc.find(x => x.e === p.s.e).min : 0, local: p.local }); }
    return steps;
  }
  function describe(steps, t0) {
    const legs = []; let t = t0;
    for (const s of steps) {
      s.at = t + s.before; t += s.min + s.local; let l = legs[legs.length - 1];
      if (!l || l.road !== s.e.road) legs.push(l = { road: s.e.road, dir: s.dir, km: 0, es: [] });
      l.es.push(s); l.km += s.km; l.to = s.v;
    }
    return { legs, steps, min: t - t0 };
  }
  function hitsOn(steps) {
    const out = [];
    steps.forEach((s, k) => {
      for (const c of closures) for (const o of c.on) {
        if (o.e !== s.e || o.u1 < lo(s) - .004 || o.u0 > hi(s) + .004 || !sameWay(c, s.e, s.dir)) continue;
        const nx = steps[k + 1], turns = c.k === 'L' && nx && c.to.length && nx.e.road === c.to[0] && (!c.to[1] || c.to[1].includes(letter[nx.dir]));
        if (c.k === 'L' && !turns || c.k === 'S' && k && k < steps.length - 1) continue; // slips only matter where you join or leave
        const near = s.b > s.a ? Math.max(o.u0, s.a) : Math.min(o.u1, s.a), at = s.at + (Math.abs(s.b - s.a) ? s.min * Math.abs(near - s.a) / Math.abs(s.b - s.a) : 0);
        if (shutAt(c, at) && !out.some(h => h.c.r === c.r && h.c.t === c.t)) out.push({ c, at, e: s.e, dir: s.dir, u0: o.u0, u1: o.u1, block: c.k === 'C' || !!turns, s });
      }
    });
    return out.sort((a, b) => a.at - b.at);
  }
  // Full closures on a road you use that we could not place on the map.
  const unsure = steps => closures.filter(c => c.lost && c.k === 'C' && steps.some(s => s.e.road === c.r && sameWay(c, s.e, s.dir) && c.s < s.at + s.min && c.e > s.at));
  function check(from, to, t0) {
    join(from); join(to);
    const steps = route(from, to), main = describe(steps, t0), hits = hitsOn(steps), banned = [];
    let alt = null, bad = hits.filter(h => h.block);
    for (let n = 0; bad.length && n < 25; n++) { // keep rerouting until the way round is itself clear
      for (const h of bad) banned.push(h.c.k === 'L' ? { e: h.e, dir: h.dir, u0: h.s.b, u1: h.s.b } : h);
      const s = route(from, to, banned); if (!s) { alt = null; break; }
      alt = describe(s, t0); bad = hitsOn(s).filter(h => h.block); if (bad.length) alt = null;
    }
    const a = from.node ? nodes[from.node].slice(1) : [from.la, from.lo], b = to.node ? nodes[to.node].slice(1) : [to.la, to.lo];
    const direct = dist(a[0], a[1], b[0], b[1]) * 1.3 / 52 * 60;
    return { main, hits, alt, unsure: unsure(steps), short: direct < main.min }; // short: quicker on local roads we do not check
  }
  const ord = r => (r[0] === 'M' ? 0 : 1e5) + parseInt(r.slice(1), 10) + (/\(M\)/.test(r) ? .5 : 0);
  root.Engine = { nodes, edges, closures, check, join, slice, XY, ord };
})(typeof window === 'undefined' ? globalThis : window);
