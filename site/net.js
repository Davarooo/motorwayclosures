// England's main roads as a simple graph: places, and the roads between them.
(function (root) {
  // id: [name, lat, lon, 1 = can be picked as start or destination]
  const nodes = {
    lon_c: ['Central London', 51.51, -0.12, 1], lon_w: ['Heathrow', 51.480, -0.450, 1],
    m2: ['M25 J2 Dartford', 51.437, 0.243], dar: ['Dartford Crossing', 51.465, 0.259], m30: ['M25 J30', 51.488, 0.275], m28: ['M25 J28 Brentwood', 51.610, 0.262],
    m27: ['M25 J27', 51.682, 0.116], m25j: ['M25 J25', 51.680, -0.055], m23j: ['M25 J23 South Mimms', 51.687, -0.222], m21: ['M25 J21', 51.712, -0.383],
    m16: ['M25 J16', 51.567, -0.531], m15: ['M25 J15', 51.497, -0.495], m13: ['M25 J13', 51.455, -0.530], m12: ['M25 J12', 51.402, -0.538], m10: ['M25 J10', 51.318, -0.448], m7: ['M25 J7', 51.265, -0.128], m5j: ['M25 J5', 51.285, 0.148], m3j: ['M25 J3', 51.392, 0.184],
    lut: ['Luton', 51.878, -0.468, 1], mk: ['Milton Keynes', 52.050, -0.697, 1], nth: ['Northampton', 52.189, -0.897, 1], m45: ['M1 J17', 52.330, -1.150], cat: ['Catthorpe', 52.403, -1.176], lei: ['Leicester', 52.600, -1.194, 1],
    j23a: ['M1 J23a', 52.810, -1.300], j24: ['M1 J24', 52.858, -1.297], j25: ['M1 J25', 52.916, -1.300], not: ['M1 J26', 52.990, -1.230], ngc: ['Nottingham', 52.935, -1.170, 1], m29: ['M1 J29', 53.193, -1.330], m29a: ['M1 J29a', 53.240, -1.335], j32: ['M1 J32', 53.362, -1.261], she: ['Sheffield', 53.415, -1.415, 1], lee: ['Leeds', 53.737, -1.520, 1], hook: ['Hook Moor', 53.817, -1.362],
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
    cam: ['Cambridge', 52.220, 0.080, 1], hun: ['Huntingdon', 52.320, -0.200, 1], ket: ['Kettering', 52.390, -0.720, 1], bse: ['Bury St Edmunds', 52.250, 0.720, 1], nmk: ['Newmarket', 52.260, 0.420, 1], ips: ['Ipswich', 52.030, 1.120, 1], fel: ['Felixstowe', 51.970, 1.300, 1], cmd: ['Chelmsford', 51.740, 0.500, 1], col: ['Colchester', 51.910, 0.870, 1], sou2: ['Southend', 51.560, 0.680, 1], the: ['Thetford', 52.410, 0.720, 1], nor: ['Norwich', 52.600, 1.250, 1], gya: ['Great Yarmouth', 52.612, 1.710, 1], kin: ["King's Lynn", 52.740, 0.420, 1], lin: ['Lincoln', 53.210, -0.600, 1],
    etr: ['Etruria', 53.025, -2.195], m616: ['M6 J16', 53.064, -2.335], m619: ['M6 J19', 53.283, -2.408], brk: ['Brackley', 52.030, -1.150, 1], tow: ['Towcester', 52.130, -0.990, 1],
    sun: ['Sunderland', 54.900, -1.440, 1], tyn: ['Tyne Tunnel', 54.985, -1.490], sea: ['Seaton Burn', 55.065, -1.640], mor: ['Morpeth', 55.160, -1.710, 1], aln: ['Alnwick', 55.405, -1.690, 1], ber: ['Berwick-upon-Tweed', 55.770, -2.030, 1],
    mal: ['Malton', 54.140, -0.790, 1], sca: ['Scarborough', 54.270, -0.420, 1], kes: ['Keswick', 54.605, -3.130, 1], wrk: ['Workington', 54.640, -3.530, 1], whv: ['Whitehaven', 54.540, -3.570, 1], brw: ['Barrow-in-Furness', 54.130, -3.200, 1],
    epo: ['Ellesmere Port', 53.280, -2.910, 1], bkh: ['Birkenhead', 53.390, -3.060, 1], a55b: ['Broughton', 53.170, -2.980], bra: ['Bradford', 53.775, -1.750, 1], m626: ['M62 J26', 53.735, -1.730], hyd: ['Hyde', 53.455, -2.020, 1], brn: ['Barnsley', 53.545, -1.525, 1],
    cbn: ['Camborne', 50.225, -5.290, 1], pzc: ['Penzance', 50.125, -5.530, 1], hrd: ['Hereford', 52.056, -2.715, 1], lud: ['Ludlow', 52.370, -2.700, 1], cir: ['Cirencester', 51.720, -1.950, 1], eve: ['Evesham', 52.090, -1.930, 1],
    low: ['Lowestoft', 52.480, 1.740, 1], bis: ["Bishop's Stortford", 51.870, 0.190, 1], brt: ['Braintree', 51.875, 0.550, 1], hri: ['Harwich', 51.935, 1.250, 1], fak: ['Rye', 50.950, 0.730, 1], bre: ['Brenzett', 51.010, 0.850], sth: ['Skelmersdale', 53.545, -2.760, 1]
  };

  // Chains are written in the "forward" direction of each road.
  const chains = [
    ['M25', 'clockwise', 'anticlockwise', 'm2 m3j m5j m7 m10 m12 m13 m15 m16 m21 m23j m25j m27 m28 m30'],
    ['A282', 'northbound', 'southbound', 'm2 dar m30', 'x'],
    ['M1', 'northbound', 'southbound', 'lon_c m21 lut mk nth m45 cat lei j23a j24 j25 not m29 m29a j32 she brn lee hook'],
    ['A1', 'northbound', 'southbound', 'lon_c m23j'], ['A1(M)', 'northbound', 'southbound', 'm23j ste'], ['A1', 'northbound', 'southbound', 'ste bla alc pet new a57'],
    ['A1(M)', 'northbound', 'southbound', 'a57 don fer hook wet sco dar2 dur ncl'],
    ['M6', 'northbound', 'southbound', 'cat cov m64 bir wal wol sta sto m616 san m619 m20 m21a wig pre lan ken pen car'],
    ['M5', 'southbound', 'northbound', 'wal brg wor m508 che glo alm avo tau exe'],
    ['M4', 'westbound', 'eastbound', 'lon_w m15 rea nbk swi chp alm'], ['A4', 'westbound', 'eastbound', 'lon_c lon_w'],
    ['M40', 'northbound', 'southbound', 'm16 hgh bic ban war m42s'], ['A40', 'westbound', 'eastbound', 'lon_c m16'], ['A34', 'southbound', 'northbound', 'bic oxf nbk win'],
    ['M42', 'northbound', 'southbound', 'brg m42s m42e tam'], ['A42', 'northbound', 'southbound', 'tam j23a'], ['M42', 'northbound', 'southbound', 'm42e m64'],
    ['M3', 'southbound', 'northbound', 'm12 bas win sou'], ['A316', 'westbound', 'eastbound', 'lon_c m12'],
    ['A303', 'westbound', 'eastbound', 'bas ame ilm'], ['A30', 'westbound', 'eastbound', 'ilm hon exe oke tru cbn pzc'], ['A38', 'westbound', 'eastbound', 'exe ply tru'],
    ['M27', 'eastbound', 'westbound', 'sou por'], ['A27', 'eastbound', 'westbound', 'por hav chi bto has'], ['A31', 'westbound', 'eastbound', 'sou rin dch'], ['A338', 'southbound', 'northbound', 'rin bou'], ['A36', 'northbound', 'southbound', 'sou slb'], ['A345', 'northbound', 'southbound', 'slb ame'],
    ['A3', 'southbound', 'northbound', 'lon_c m10 gui hav'], ['M23', 'southbound', 'northbound', 'm7 gat'], ['A23', 'southbound', 'northbound', 'gat bto'], ['A23', 'southbound', 'northbound', 'lon_c m7'],
    ['M20', 'eastbound', 'westbound', 'm3j mai ash fol'], ['A20', 'eastbound', 'westbound', 'fol dov'], ['A20', 'eastbound', 'westbound', 'lon_c m3j'], ['M2', 'eastbound', 'westbound', 'm2 roch cnt'], ['A2', 'eastbound', 'westbound', 'cnt dov'], ['A2', 'eastbound', 'westbound', 'lon_c m2'], ['A21', 'southbound', 'northbound', 'm5j tun has'],
    ['M11', 'northbound', 'southbound', 'm27 bis cam'], ['A14', 'eastbound', 'westbound', 'cat ket hun cam nmk bse ips fel'], ['A1', 'northbound', 'southbound', 'hun alc'], ['A12', 'northbound', 'southbound', 'lon_c m28 cmd col ips'], ['A127', 'eastbound', 'westbound', 'm28 sou2'], ['A13', 'eastbound', 'westbound', 'lon_c m30 sou2'],
    ['A11', 'northbound', 'southbound', 'nmk the nor'], ['A47', 'eastbound', 'westbound', 'pet kin nor gya low'], ['A421', 'westbound', 'eastbound', 'bla bed mk'],
    ['M62', 'eastbound', 'westbound', 'liv m21a m60w m60n m60ne roc hud m626 lee fer goo hul'], ['M602', 'westbound', 'eastbound', 'man m60w'],
    ['M60', 'clockwise', 'anticlockwise', 'm60ne m60e m60s m60w'], ['M56', 'westbound', 'eastbound', 'm60s m56 m20 chs'], ['A34', 'southbound', 'northbound', 'man m60s'],
    ['A500', 'northbound', 'southbound', 'sto etr m616'], ['A556', 'northbound', 'southbound', 'm619 m56'], ['M53', 'southbound', 'northbound', 'bkh epo chs'], ['A55', 'southbound', 'northbound', 'chs a55b'], ['M67', 'eastbound', 'westbound', 'm60e hyd'], ['A628', 'eastbound', 'westbound', 'hyd brn'], ['M58', 'eastbound', 'westbound', 'liv sth wig'],
    ['M606', 'northbound', 'southbound', 'm626 bra'], ['A52', 'eastbound', 'westbound', 'der j25 ngc'], ['A453', 'northbound', 'southbound', 'j24 ngc'], ['A610', 'eastbound', 'westbound', 'not ngc'], ['A43', 'northbound', 'southbound', 'bic brk tow nth'],
    ['A1', 'northbound', 'southbound', 'ncl sea mor aln ber'], ['A66', 'westbound', 'eastbound', 'pen kes wrk'], ['A595', 'southbound', 'northbound', 'wrk whv'], ['A590', 'westbound', 'eastbound', 'ken brw'],
    ['A49', 'southbound', 'northbound', 'shr lud hrd ros'], ['A419', 'northbound', 'southbound', 'swi cir'], ['A417', 'northbound', 'southbound', 'cir glo'], ['A46', 'northbound', 'southbound', 'che eve war'], ['A35', 'westbound', 'eastbound', 'dch hon'],
    ['A120', 'eastbound', 'westbound', 'bis brt col hri'], ['A428', 'westbound', 'eastbound', 'cam bla'], ['A259', 'eastbound', 'westbound', 'has fak bre fol'], ['M69', 'northbound', 'southbound', 'cov lei'],
    ['M61', 'northbound', 'southbound', 'm60n pre'], ['M65', 'eastbound', 'westbound', 'pre blb'], ['M55', 'westbound', 'eastbound', 'pre bpl'], ['M66', 'northbound', 'southbound', 'm60ne blb'],
    ['M18', 'northbound', 'southbound', 'j32 don goo'], ['M180', 'eastbound', 'westbound', 'don gri'], ['A46', 'northbound', 'southbound', 'lei new lin'], ['A46', 'northbound', 'southbound', 'war cov'],
    ['A64', 'eastbound', 'westbound', 'hook yor mal sca'], ['A19', 'northbound', 'southbound', 'yor thi mid sun tyn sea'], ['A168', 'northbound', 'southbound', 'wet thi'], ['A66', 'westbound', 'eastbound', 'mid dar2 sco pen'], ['A69', 'westbound', 'eastbound', 'ncl car'],
    ['A50', 'eastbound', 'westbound', 'sto der j24'], ['A38', 'northbound', 'southbound', 'lic der m29'], ['A38', 'northbound', 'southbound', 'bir lic'], ['M54', 'westbound', 'eastbound', 'wol tel'], ['A5', 'westbound', 'eastbound', 'tel shr'],
    ['M50', 'westbound', 'eastbound', 'm508 ros'], ['M32', 'southbound', 'northbound', 'alm bri'], ['A4', 'westbound', 'eastbound', 'bri avo'], ['M45', 'westbound', 'eastbound', 'm45 cov']
  ];
  const SLOW = /^(A259|A628|A49|A595|A35|A590|A610)$/; // mostly single carriageway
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
      e.min = e.km / (/^(M1|A1|A4|A40|A316|A20|A2|A23|A12|A13|A3)$/.test(road) && e.a === 'lon_c' ? (road === 'M1' ? 60 : 40) : road === 'A34' && e.a === 'man' ? 40 : /M/.test(road) ? 98 : SLOW.test(road) ? 58 : 80) * 60;
      edges.push(e);
      (adj[e.a] = adj[e.a] || []).push([e, e.b, fwd]); (adj[e.b] = adj[e.b] || []).push([e, e.a, back]);
    }
  }
  root.Net = { nodes, edges, adj, dist, rad };
})(typeof window === 'undefined' ? globalThis : window);
