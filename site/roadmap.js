// A small still map of one road with this week's full closures on it.
(() => {
  const box = document.getElementById('rmap'), r = box.dataset.road, G = window.Geo, N = window.Net, F = window.Feed;
  const alias = { A282: ['A282', 'M25'], A63: ['M62'], A180: ['M180'], A56: ['M66'], 'A3(M)': ['A3'], A160: ['M180'] }, own = N.edges.filter(e => (alias[r] || [r]).includes(e.road));
  const XY = (la, lo) => [(lo + 6.6) * 600, (56 - la) * 1000], t0 = (Date.now() - Date.parse(F.base + 'T00:00Z')) / 6e4;
  const pins = F.rows.filter(c => c[0] === r && c[2] !== 'S' && !c[11] && c[5] !== null && c[8] > t0 && c[7] < t0 + 7 * 1440).map(c => XY(c[5], c[6]));
  const ends = own.flatMap(e => [G.at[e.a], G.at[e.b]]), P = r === 'A282' ? [XY(51.42, .16), XY(51.52, .34)] : [...ends, ...pins];
  if (!P.length) { box.remove(); return; }
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]), W = box.clientWidth, H = box.clientHeight, cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const w = Math.max(260, (Math.max(...xs) - Math.min(...xs)) * 1.3, (Math.max(...ys) - Math.min(...ys)) * 1.25 * W / H), k = w / W, x = cx - w / 2, y = cy - w * H / W / 2;
  const used = [], names = Object.entries(N.nodes).filter(([, n]) => n[3]).map(([id, n]) => ({ n: id === 'lon_c' ? 'London' : n[0], p: G.at[id], own: own.some(e => e.a === id || e.b === id) })).sort((a, b) => b.own - a.own)
    .filter(o => { const s = [(o.p[0] - x) / k, (o.p[1] - y) / k], wd = o.n.length * 4 + 6; if (s[0] < wd || s[0] > W - wd || s[1] < 26 || s[1] > H - 22 || used.some(u => Math.abs(u[0] - s[0]) < u[2] + wd && Math.abs(u[1] - s[1]) < 20)) return false; used.push([...s, wd]); return true; });
  const V = 'vector-effect="non-scaling-stroke"', d = own.map(e => G.edges[e.i]).join('');
  box.innerHTML = `<svg viewBox="${x} ${y} ${w} ${w * H / W}"><path d="${G.land}" fill="var(--land)"/><path d="${G.other}" fill="var(--oth)"/><path d="${G.urban}" fill="var(--urb)"/><path d="${G.edges.join('')}" fill="none" stroke="var(--net)" stroke-width="1.8" ${V}/><path d="${d}" fill="none" stroke="var(--halo)" stroke-width="9" stroke-linejoin="round" ${V}/><path d="${d}" fill="none" stroke="var(--rt)" stroke-width="5.5" stroke-linejoin="round" ${V}/>` +
    names.map(o => `<g transform="translate(${o.p[0]} ${o.p[1]}) scale(${k})"><text text-anchor="middle" y="-10">${o.n}</text></g>`).join('') +
    pins.map(p => `<g transform="translate(${p[0]} ${p[1]}) scale(${k})"><circle r="11" fill="#cc2229" stroke="#fff" stroke-width="2.5"/><rect x="-6.6" y="-2.1" width="13.2" height="4.2" fill="#fff"/></g>`).join('') + '</svg>';
})();
