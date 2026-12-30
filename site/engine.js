// Route checker for planned closures. No network calls: a simplified graph of
// England's main roads (geometry in geo.js) plus the closures in closures.js.
// All times are minutes from 00:00 UK time on Feed.base.
(function (root) {
  // id: [name, lat, lon, 1 = can be picked as start or destination]
  const nodes = {
    lon_c: ['Central London', 51.51, -0.12, 1], lon_w: ['Heathrow', 51.480, -0.450, 1],
    m2: ['M25 J2 Dartford', 51.437, 0.243], dar: ['Dartford Crossing', 51.465, 0.259], m30: ['M25 J30', 51.488, 0.275], m28: ['M25 J28 Brentwood', 51.610, 0.262],
    m27: ['M25 J27', 51.682, 0.116], m25j: ['M25 J25', 51.680, -0.055], m23j: ['M25 J23 South Mimms', 51.687, -0.222], m21: ['M25 J21', 51.712, -0.383],
    m16: ['M25 J16', 51.567, -0.531], m15: ['M25 J15', 51.497, -0.495], m13: ['M25 J13', 51.455, -0.530], m12: ['M25 J12', 51.402, -0.538], m10: ['M25 J10', 51.318, -0.448], m7: ['M25 J7', 51.265, -0.128], m5j: ['M25 J5', 51.285, 0.148], m3j: ['M25 J3', 51.392, 0.184],
    lut: ['Luton', 51.878, -0.468, 1], mk: ['Milton Keynes', 52.050, -0.697, 1], nth: ['Northampton', 52.189, -0.897, 1], m45: ['M1 J17', 52.330, -1.150], cat: ['Catthorpe', 52.403, -1.176], lei: ['Leicester', 52.600, -1.194, 1],
    j23a: ['M1 J23a', 52.810, -1.300], j24: ['M1 J24', 52.858, -1.297], not: ['Nottingham', 52.968, -1.250, 1], m29: ['M1 J29', 53.193, -1.330], m29a: ['M1 J29a', 53.240, -1.335], j32: ['M1 J32', 53.362, -1.261], she: ['Sheffield', 53.415, -1.415, 1], lee: ['Leeds', 53.737, -1.520, 1], hook: ['Hook Moor', 53.817, -1.362],
    der: ['Derby', 52.880, -1.480, 1], sto: ['Stoke-on-Trent', 52.985, -2.205, 1], lic: ['Lichfield', 52.680, -1.790, 1],
    ste: ['Stevenage', 51.900, -0.215, 1], bla: ['Black Cat', 52.190, -0.298], bed: ['Bedford', 52.115, -0.480, 1], alc: ['Alconbury', 52.370, -0.260], pet: ['Peterborough', 52.555, -0.330, 1], new: ['Newark', 53.090, -0.785, 1], a57: ['A1 J33 Blyth', 53.390, -1.070], don: ['Doncaster', 53.490, -1.180, 1], fer: ['Ferrybridge', 53.704, -1.270], wet: ['Wetherby', 53.930, -1.370], sco: ['Scotch Corner', 54.441, -1.671], dur: ['Durham', 54.780, -1.530, 1], ncl: ['Newcastle', 54.960, -1.650, 1],
    yor: ['York', 53.925, -1.110, 1], hul: ['Hull', 53.725, -0.440, 1], goo: ['Goole', 53.700, -0.900], gri: ['Grimsby', 53.570, -0.170, 1], thi: ['Thirsk', 54.220, -1.330], mid: ['Middlesbrough', 54.560, -1.280, 1], dar2: ['Darlington', 54.530, -1.560, 1],
    cov: ['Coventry', 52.450, -1.440, 1], m64: ['M6 J4', 52.470, -1.715], bir: ['Birmingham', 52.512, -1.868, 1], wal: ['M6 J8', 52.554, -1.963], wol: ['M6 J10a', 52.640, -2.050], sta: ['Stafford', 52.830, -2.150, 1], san: ['Sandbach', 53.145, -2.340], m20: ['M6 J20', 53.350, -2.500], m21a: ['M6 J21a', 53.423, -2.565], wig: ['Wigan', 53.545, -2.690, 1], pre: ['Preston', 53.725, -2.645, 1], lan: ['Lancaster', 54.070, -2.770, 1], ken: ['Kendal', 54.280, -2.670, 1], pen: ['Penrith', 54.655, -2.765, 1], car: ['Carlisle', 54.880, -2.890, 1],
    bpl: ['Blackpool', 53.800, -2.970, 1], blb: ['Blackburn', 53.725, -2.450, 1], tel: ['Telford', 52.690, -2.450, 1], shr: ['Shrewsbury', 52.700, -2.720, 1],
    liv: ['Liverpool', 53.410, -2.880, 1], m60w: ['M60 J12', 53.485, -2.373], m60n: ['M60 J15', 53.528, -2.357], m60ne: ['M60 J18', 53.548, -2.262], man: ['Manchester', 53.475, -2.250, 1], m60s: ['M60 J5', 53.405, -2.270], m60e: ['M60 J24', 53.455, -2.115], roc: ['Rochdale', 53.590, -2.160, 1], hud: ['Huddersfield', 53.690, -1.760, 1], m56: ['M56 J7', 53.367, -2.386], chs: ['Chester', 53.215, -2.850, 1],
    m42e: ['M42 J7a', 52.485, -1.715], tam: ['Tamworth', 52.600, -1.640, 1], m42s: ['M42 J3a', 52.360, -1.790], brg: ['M5 J4a', 52.350, -2.040], wor: ['Worcester', 52.190, -2.160, 1], m508: ['M5 J8', 52.050, -2.140], che: ['Cheltenham', 51.900, -2.150, 1], glo: ['Gloucester', 51.850, -2.200, 1], alm: ['Almondsbury', 51.553, -2.553], bri: ['Bristol', 51.460, -2.590, 1], avo: ['Avonmouth', 51.500, -2.690], tau: ['Taunton', 51.020, -3.060, 1], exe: ['Exeter', 50.700, -3.470, 1], ply: ['Plymouth', 50.390, -4.080, 1], tru: ['Truro', 50.300, -5.040, 1], oke: ['Okehampton', 50.730, -4.000, 1], ros: ['Ross-on-Wye', 51.920, -2.560, 1],
    swi: ['Swindon', 51.540, -1.830, 1], chp: ['M4 J17', 51.514, -2.120], nbk: ['M4 J13', 51.450, -1.310], rea: ['Reading', 51.420, -0.980, 1], oxf: ['Oxford', 51.760, -1.200, 1], hgh: ['High Wycombe', 51.615, -0.750, 1], bic: ['M40 J9', 51.870, -1.200], ban: ['Banbury', 52.070, -1.310, 1], war: ['Warwick', 52.250, -1.610, 1],
    bas: ['Basingstoke', 51.225, -1.140, 1], win: ['Winchester', 51.070, -1.290, 1], sou: ['Southampton', 50.950, -1.400, 1], por: ['Portsmouth', 50.845, -1.075, 1], gui: ['Guildford', 51.240, -0.600, 1], hav: ['Havant', 50.850, -0.980, 1], chi: ['Chichester', 50.830, -0.780, 1], bto: ['Brighton', 50.860, -0.150, 1], gat: ['Gatwick', 51.150, -0.180, 1], bou: ['Bournemouth', 50.780, -1.850, 1], rin: ['Ringwood', 50.845, -1.790], dch: ['Dorchester', 50.710, -2.440, 1], slb: ['Salisbury', 51.070, -1.790, 1], ame: ['Amesbury', 51.170, -1.780, 1], ilm: ['Ilminster', 50.930, -2.930, 1], hon: ['Honiton', 50.800, -3.190, 1],
    mai: ['Maidstone', 51.290, 0.510, 1], ash: ['Ashford', 51.150, 0.880, 1], fol: ['Folkestone', 51.095, 1.120, 1], dov: ['Dover', 51.130, 1.300, 1], roch: ['Rochester', 51.370, 0.480, 1], cnt: ['Canterbury', 51.270, 1.070, 1], has: ['Hastings', 50.870, 0.550, 1], tun: ['Tonbridge', 51.180, 0.260, 1],
    cam: ['Cambridge', 52.220, 0.080, 1], hun: ['Huntingdon', 52.320, -0.200, 1], ket: ['Kettering', 52.390, -0.720, 1], bse: ['Bury St Edmunds', 52.250, 0.720, 1], nmk: ['Newmarket', 52.260, 0.420, 1], ips: ['Ipswich', 52.030, 1.120, 1], fel: ['Felixstowe', 51.970, 1.300, 1], cmd: ['Chelmsford', 51.740, 0.500, 1], col: ['Colchester', 51.910, 0.870, 1], sou2: ['Southend', 51.560, 0.680, 1], the: ['Thetford', 52.410, 0.720, 1], nor: ['Norwich', 52.600, 1.250, 1], gya: ['Great Yarmouth', 52.612, 1.710, 1], kin: ["King's Lynn", 52.740, 0.420, 1], lin: ['Lincoln', 53.210, -0.600, 1]
  };

  // Chains are written in the "forward" direction of each road.
  const chains = [
    ['M25', 'clockwise', 'anticlockwise', 'm2 m3j m5j m7 m10 m12 m13 m15 m16 m21 m23j m25j m27 m28 m30'],
    ['A282', 'northbound', 'southbound', 'm2 dar m30', 'x'],
    ['M1', 'northbound', 'southbound', 'lon_c m21 lut mk nth m45 cat lei j23a j24 not m29 m29a j32 she lee hook'],
    ['A1', 'northbound', 'southbound', 'lon_c m23j'], ['A1(M)', 'northbound', 'southbound', 'm23j ste'], ['A1', 'northbound', 'southbound', 'ste bla alc pet new a57'],
    ['A1(M)', 'northbound', 'southbound', 'a57 don fer hook wet sco dar2 dur ncl'],
    ['M6', 'northbound', 'southbound', 'cat cov m64 bir wal wol sta sto san m20 m21a wig pre lan ken pen car'],
    ['M5', 'southbound', 'northbound', 'wal brg wor m508 che glo alm avo tau exe'],
    ['M4', 'westbound', 'eastbound', 'lon_w m15 rea nbk swi chp alm'], ['A4', 'westbound', 'eastbound', 'lon_c lon_w'],
    ['M40', 'northbound', 'southbound', 'm16 hgh bic ban war m42s'], ['A40', 'westbound', 'eastbound', 'lon_c m16'], ['A34', 'southbound', 'northbound', 'bic oxf nbk win'],
    ['M42', 'northbound', 'southbound', 'brg m42s m42e tam'], ['A42', 'northbound', 'southbound', 'tam j23a'], ['M42', 'northbound', 'southbound', 'm42e m64'],
    ['M3', 'southbound', 'northbound', 'm12 bas win sou'], ['A316', 'westbound', 'eastbound', 'lon_c m12'],
    ['A303', 'westbound', 'eastbound', 'bas ame ilm'], ['A30', 'westbound', 'eastbound', 'ilm hon exe oke tru'], ['A38', 'westbound', 'eastbound', 'exe ply tru'],
    ['M27', 'eastbound', 'westbound', 'sou por'], ['A27', 'eastbound', 'westbound', 'por hav chi bto has'], ['A31', 'westbound', 'eastbound', 'sou rin dch'], ['A338', 'southbound', 'northbound', 'rin bou'], ['A36', 'northbound', 'southbound', 'sou slb'], ['A345', 'northbound', 'southbound', 'slb ame'],
    ['A3', 'southbound', 'northbound', 'lon_c m10 gui hav'], ['M23', 'southbound', 'northbound', 'm7 gat'], ['A23', 'southbound', 'northbound', 'gat bto'], ['A23', 'southbound', 'northbound', 'lon_c m7'],
    ['M20', 'eastbound', 'westbound', 'm3j mai ash fol'], ['A20', 'eastbound', 'westbound', 'fol dov'], ['A20', 'eastbound', 'westbound', 'lon_c m3j'], ['M2', 'eastbound', 'westbound', 'm2 roch cnt'], ['A2', 'eastbound', 'westbound', 'cnt dov'], ['A2', 'eastbound', 'westbound', 'lon_c m2'], ['A21', 'southbound', 'northbound', 'm5j tun has'],
    ['M11', 'northbound', 'southbound', 'm27 cam'], ['A14', 'eastbound', 'westbound', 'cat ket hun cam nmk bse ips fel'], ['A1', 'northbound', 'southbound', 'hun alc'], ['A12', 'northbound', 'southbound', 'lon_c m28 cmd col ips'], ['A127', 'eastbound', 'westbound', 'm28 sou2'], ['A13', 'eastbound', 'westbound', 'lon_c m30 sou2'],
    ['A11', 'northbound', 'southbound', 'nmk the nor'], ['A47', 'eastbound', 'westbound', 'pet kin nor gya'], ['A421', 'westbound', 'eastbound', 'bla bed mk'],
    ['M62', 'eastbound', 'westbound', 'liv m21a m60w m60n m60ne roc hud lee fer goo hul'], ['M602', 'westbound', 'eastbound', 'man m60w'],
    ['M60', 'clockwise', 'anticlockwise', 'm60ne m60e m60s m60w'], ['M56', 'westbound', 'eastbound', 'm60s m56 m20 chs'], ['A34', 'southbound', 'northbound', 'man m60s'],
    ['M61', 'northbound', 'southbound', 'm60n pre'], ['M65', 'eastbound', 'westbound', 'pre blb'], ['M55', 'westbound', 'eastbound', 'pre bpl'], ['M66', 'northbound', 'southbound', 'm60ne blb'],
    ['M18', 'northbound', 'southbound', 'j32 don goo'], ['M180', 'eastbound', 'westbound', 'don gri'], ['A46', 'northbound', 'southbound', 'lei new lin'], ['A46', 'northbound', 'southbound', 'war cov'],
    ['A64', 'eastbound', 'westbound', 'hook yor'], ['A19', 'northbound', 'southbound', 'yor thi mid dur'], ['A168', 'northbound', 'southbound', 'wet thi'], ['A66', 'westbound', 'eastbound', 'mid dar2 sco pen'], ['A69', 'westbound', 'eastbound', 'ncl car'],
    ['A50', 'eastbound', 'westbound', 'sto der j24'], ['A38', 'northbound', 'southbound', 'lic der m29'], ['A38', 'northbound', 'southbound', 'bir lic'], ['M54', 'westbound', 'eastbound', 'wol tel'], ['A5', 'westbound', 'eastbound', 'tel shr'],
    ['M50', 'westbound', 'eastbound', 'm508 ros'], ['M32', 'southbound', 'northbound', 'alm bri'], ['A4', 'westbound', 'eastbound', 'bri avo'], ['M45', 'westbound', 'eastbound', 'm45 cov']
  ];
  const rad = Math.PI / 180;
  const dist = (a, b, c, d) => { const x = (d - b) * rad * Math.cos((a + c) / 2 * rad), y = (c - a) * rad; return Math.hypot(x, y) * 6371; };
  const edges = [], adj = {};
  for (const [road, fwd, back, list] of chains) {
    const ids = list.split(' ');
    for (let i = 1; i < ids.length; i++) {
      const A = nodes[ids[i - 1]], B = nodes[ids[i]];
      if (!A || !B) throw new Error('Unknown place in ' + road + ': ' + ids[i - 1] + ' ' + ids[i]);
      const e = { i: edges.length, road, a: ids[i - 1], b: ids[i], fwd, back };
      e.km = dist(A[1], A[2], B[1], B[2]) * 1.15;
      e.min = e.km / (/^(M1|A1|A4|A40|A316|A20|A2|A23|A12|A13|A3)$/.test(road) && e.a === 'lon_c' ? (road === 'M1' ? 60 : 40) : road === 'A34' && e.a === 'man' ? 40 : /M/.test(road) ? 98 : 80) * 60;
      edges.push(e);
      (adj[e.a] = adj[e.a] || []).push([e, e.b, fwd]); (adj[e.b] = adj[e.b] || []).push([e, e.a, back]);
    }
  }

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
  const alias = { M60: ['M60', 'M62'], 'A3(M)': ['A3'], A1: ['A1', 'A1(M)'], 'A1(M)': ['A1(M)', 'A1'], A63: ['M62'], A180: ['M180'], A48: [], M48: [] };
  const closures = Feed.rows.map(([r, d, k, t, near, la, lo, s, e, ends, to, off], id) => ({ id, r, d: d || 'b', k, t, near, la, lo, s, e, to, off, ends: [[ends[0], ends[1]], [ends[2], ends[3]]] }));
  for (const c of closures) {
    const own = edges.filter(e => (alias[c.r] || [c.r]).includes(e.road)); c.on = [];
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
    return { main, hits, alt, short: direct < main.min }; // short: quicker on local roads we do not check
  }
  const ord = r => (r[0] === 'M' ? 0 : 1e5) + parseInt(r.slice(1), 10) + (/\(M\)/.test(r) ? .5 : 0);
  root.Engine = { nodes, edges, closures, check, join, slice, XY, ord };
})(typeof window === 'undefined' ? globalThis : window);
