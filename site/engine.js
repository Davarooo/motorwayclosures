// Route checker for planned closures. No network calls: a simplified graph of
// England's main roads plus the closures saved from the National Highways feed.
(function (root) {
  const days = [4, 5, 6, 7, 8, 9, 10].map((d, i) => {
    const w = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i];
    return { d, short: w.slice(0, 3) + ' ' + d, long: w + ' ' + d + ' January' };
  });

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

  // road|direction (n s e w c a, b = both)|text|kind C carriageway, S slip, L link|lat|lon|nights|start|end
  const raw = `A1(M)|s|Southbound J7 entry slip closed|S|51.884|-.205|8|21:00|05:00
A1(M)|n|Northbound J8 exit slip closed|S|51.925|-.221|5 6|21:00|05:00
A1|n|Northbound, Wyboston to Black Cat roundabout|C|52.195|-.299|8 9 10|21:00|05:00
A1|n|Northbound Coddington exit slip closed|S|53.079|-.772|4 5 6|20:00|06:00
A1|n|Northbound Kettering Road entry slip closed|S|52.638|-.490|7|21:00|05:00
A2|w|Westbound Bridge entry slip closed|S|51.255|1.113|6|20:00|06:00
A3|s|Southbound Milford entry and exit slips closed|S|51.180|-.651|6|23:00|06:00
A3(M)|s|Southbound J3 entry slip closed|S|50.875|-1.013|7|21:00|06:00
A11|n|Northbound, A1075 to Attleborough|C|52.445|.835|5 7 8|20:00|06:00
A14|w|Westbound J55 entry slip closed|S|52.036|1.097|4 5|21:00|05:00
A19|n|Northbound Norton exit slip closed|S|54.595|-1.303|6|20:00|06:00
A19|s|Southbound Norton entry slip closed|S|54.597|-1.303|4 7|20:00|06:00
A19|n|Northbound Holystone entry and Killingworth exit slips closed|S|55.035|-1.535|8|20:00|06:00
A21|s|Southbound, Morleys roundabout to Vauxhall|C|51.215|.232|7|20:00|06:00
A27|e|Eastbound, Langstone to Warblington|C|50.847|-.978|6|21:00|06:00
A27|e|Eastbound Harts Farm Way entry slip closed|S|50.847|-1.005|5 6|21:00|06:00
A30|e|Eastbound, Sourton to Tongue End|C|50.716|-4.045|6 8|20:00|06:00
A31|b|Both directions, Merley to Lake Gates|C|50.791|-2.005|6|21:00|06:00
A31|b|Both directions, Roundhouse to Bere Regis|C|50.780|-2.120|8|21:00|06:00
A36|b|Both directions, Alderbury to West Wellow|C|51.000|-1.661|5|21:00|06:00
A46|b|Both directions at Binley, between the slips|C|52.396|-1.432|7|20:00|06:00
A47|b|Both directions, Acle to Vauxhall roundabout|C|52.625|1.640|6|20:00|06:00
A50|w|Westbound Derby services entry slip closed|S|52.867|-1.369|4 6|20:00|06:00
A64|w|Westbound Bilbrough Top exit slip closed|S|53.908|-1.185|4 6 7|20:00|06:00
A64|w|Westbound Askham Bar entry slip closed|S|53.926|-1.118|6 7|20:00|06:00
A64|w|Westbound Copmanthorpe exit slip closed|S|53.920|-1.153|5 8|20:00|06:00
A66|w|Westbound Boathouse entry slip closed|S|54.553|-1.316|4 5 6 8|20:00|06:00
A66|w|Westbound Yarm Road slips closed|S|54.547|-1.333|5 6 7 8|20:00|06:00
A259|b|Both directions, Brenzett to East Guldeford|C|51.002|.848|5 6|20:00|06:00
A259|e|Eastbound, London Road to Dorset Road|C|50.846|.468|7|20:00|06:00
A282|n|Northbound Dartford Crossing, west tunnel only|S|51.453|.242|5 6 9|22:00|05:30
A303|e|Eastbound to M3 northbound link closed|L|51.200|-1.204|4 9 10|21:00|06:00
A303|e|Eastbound Deptford exit slip closed|S|51.143|-1.989|7|21:00|06:00
A421|w|Westbound Elstow exit slip closed|S|52.109|-.470|9|20:00|06:00
A500|n|Northbound Queensway roundabout, between the slips|C|52.993|-2.182|7 8|20:00|06:00
A500|n|Northbound Hanford entry slip closed|S|52.982|-2.199|5 6 7 8|20:00|06:00
M1|s|Southbound, J26 to J25|C|52.930|-1.290|9 10|20:00|06:00
M1|n|Northbound, J29 to J29a|C|53.205|-1.323|7|22:00|06:00
M1|n|Northbound J12 Toddington exit slip closed|S|51.958|-.517|6|21:00|05:00
M1|s|Southbound J26 exit slip closed|S|52.994|-1.232|7|20:00|06:00
M1|s|Southbound J27 entry slip closed|S|53.063|-1.267|7|20:00|06:00
M1|s|Southbound J15a exit slip closed|S|52.211|-.944|6|21:00|06:00
M4|e|Eastbound, J17 to J16|C|51.549|-1.939|9 10|21:00|06:00
M4|e|Eastbound, J14 to J13|C|51.451|-1.392|7 8|21:00|06:00
M4|e|Eastbound J19 exit slip closed|S|51.517|-2.521|7 8|21:00|06:00
M5|n|Northbound J12 exit slip closed|S|51.797|-2.291|7|21:00|06:00
M5|s|Southbound J8 exit slip, lane closed|S|52.053|-2.138|5 7|21:00|06:00
M6|s|Southbound, J6 to J5|C|52.508|-1.840|5 6|21:00|06:00
M6|s|Southbound, J7 to J6|C|52.527|-1.892|10|22:00|05:00
M6|s|Southbound J6 slips closed|S|52.512|-1.866|4 5|21:00|06:00
M6|n|Northbound J11 exit slip closed|S|52.656|-2.063|6|21:00|05:00
M6|n|Northbound J11 entry slip closed|S|52.659|-2.066|7 8|21:00|05:00
M6|s|Southbound J12 entry slip closed|S|52.689|-2.102|8|22:00|05:00
M6|s|Southbound J17 entry slip and J16 exit slip closed|S|53.120|-2.340|4|22:00|06:00
M6|n|Northbound J17 exit slip closed|S|53.153|-2.347|10|21:00|06:00
M6|s|Southbound to M56 eastbound link closed|L|53.356|-2.504|10|21:00|05:00
M6|n|Northbound J22 exit slip closed|S|53.438|-2.580|7|22:30|06:00
M6|n|Northbound J26 entry slip closed|S|53.535|-2.700|10|21:00|05:00
M25|c|Clockwise, J2 to J3|C|51.415|.214|9|22:00|05:30
M25|c|Clockwise, J12 to J13|C|51.441|-.532|7|22:00|05:30
M25|c|Clockwise, J23 to J25, carriageway and slips|C|51.687|-.160|4 5 6|22:00|05:30
M25|c|Clockwise, J23 to J25, carriageway and slips|C|51.687|-.160|8|23:00|06:00
M25|a|Anticlockwise, J16 to J15|C|51.520|-.505|4 5 6|22:00|05:30
M25|a|Anticlockwise, J29 to J28|C|51.590|.270|4 7|22:00|05:30
M25|a|Anticlockwise, J29 to J28|C|51.590|.270|8|23:00|05:30
M25|c|Clockwise J26 entry slip closed|S|51.679|.029|7|22:00|05:30
M25|c|Clockwise J9 entry slip closed|S|51.304|-.322|8|22:00|05:30
M27|w|Westbound J10 exit slip closed|S|50.867|-1.182|5|21:00|06:00
M32|n|Northbound, J3 to J2|C|51.475|-2.561|4|21:00|06:00
M32|n|Northbound J1 exit slip closed|S|51.501|-2.530|6|21:00|06:00
M40|s|J1a to M25 J16 link closed|L|51.565|-.555|7|22:00|05:30
M40|s|J1a to M25 J16 link closed|L|51.565|-.555|8|23:00|06:00
M42|s|Southbound, J9 to J7a|C|52.519|-1.726|8|20:00|06:00
M45|e|Eastbound, Thurlaston to M1 J17|C|52.334|-1.298|4 5|20:00|06:00
M56|e|Eastbound, J7 to J6|C|53.375|-2.350|8|22:00|06:00
M56|e|Eastbound to A34 northbound link closed|L|53.399|-2.236|5 9 10|21:00|06:00
M56|e|Eastbound J2 entry slip closed|S|53.397|-2.256|9 10|21:00|06:00
M57|n|Northbound J4 exit slip closed|S|53.459|-2.874|7|21:00|05:00
M60|c|Clockwise, J15 to J17|C|53.538|-2.300|10|23:00|06:00
M60|a|Anticlockwise at J11, between the slips|C|53.480|-2.370|9|21:00|06:00
M61|s|Southbound to M60 clockwise link closed|L|53.527|-2.362|9 10|23:00|06:00
M62|e|Eastbound J20 exit slip closed|S|53.586|-2.166|4 5|21:00|06:00
M62|w|Westbound J30 entry slip closed|S|53.728|-1.459|7|20:00|06:00
M62|w|Westbound J32 exit slip closed|S|53.709|-1.325|7|20:00|06:00
M62|w|Westbound J37 entry slip closed|S|53.734|-.866|6 7|20:00|06:00
M65|e|Eastbound J3 exit slip closed|S|53.716|-2.569|4|21:00|05:00
M602|w|Westbound J2 entry slip closed|S|53.486|-2.331|9|23:59|06:00`;
  const min = s => +s.slice(0, 2) * 60 + +s.slice(3);
  const closures = raw.split('\n').map((l, i) => {
    const [r, d, t, k, la, lo, n, s, e] = l.split('|');
    return { id: i, r, d, t, k, la: +la, lo: +lo, n: n.split(' ').map(Number), s, e, from: min(s), to: min(e) + 1440 };
  });
  // The Wyboston works run straight through from Friday night to Monday morning.
  const allDay = c => c.r === 'A1' && c.k === 'C';

  // Attach each closure to the stretch of the same road it sits on. The M60 and
  // M62 share the carriageway north of Manchester, so either name may match.
  const alias = { M60: ['M60', 'M62'], 'A3(M)': ['A3'], A259: [], A500: [], M57: [], A282: ['A282'] };
  for (const c of closures) {
    let best = null;
    for (const e of edges) {
      if (!(alias[c.r] || [c.r]).includes(e.road)) continue;
      const A = nodes[e.a], B = nodes[e.b], f = Math.cos(c.la * rad);
      const bx = (B[2] - A[2]) * f, by = B[1] - A[1], px = (c.lo - A[2]) * f, py = c.la - A[1];
      const u = Math.max(0, Math.min(1, (px * bx + py * by) / (bx * bx + by * by)));
      const off = Math.hypot(px - u * bx, py - u * by) * 111.2;
      if (off < 14 && (!best || off < best.off)) best = { e, u, off };
    }
    c.on = best;
  }
  const letter = { northbound: 'n', southbound: 's', eastbound: 'e', westbound: 'w', clockwise: 'c', anticlockwise: 'a' };
  function sameWay(c, e, dir) {
    if (c.d === 'b' || c.d === letter[dir]) return true;
    if (c.r === 'M60' && e.road === 'M62') return (c.d === 'c') === (dir === 'eastbound'); // northern side of the ring
    return false;
  }
  function active(c, night, t) { // t = minutes from 00:00 on the chosen night's date
    return [night - 1, night].some(n => { if (!c.n.includes(n)) return false; const o = (n - night) * 1440; return allDay(c) && c.n.includes(n + 1) ? t >= c.from + o && t <= c.from + o + 1440 : t >= c.from + o - 15 && t <= c.to + o + 10; });
  }

  function route(from, to, banned) {
    const best = { [from]: 0 }, prev = {}, done = new Set();
    for (;;) {
      let u = null; for (const k in best) if (!done.has(k) && (u === null || best[k] < best[u])) u = k;
      if (u === null) return null; if (u === to) break; done.add(u);
      for (const [e, v, dir] of adj[u] || []) {
        if (banned && banned.has(e.i + dir)) continue;
        const w = best[u] + e.min + (prev[u] && prev[u].e.road !== e.road ? 2 : 0);
        if (!(v in best) || w < best[v]) { best[v] = w; prev[v] = { u, e, dir }; }
      }
    }
    const steps = []; for (let v = to; v !== from; v = prev[v].u) steps.unshift({ ...prev[v], v });
    return steps;
  }
  function describe(steps, t0) {
    const legs = []; let t = t0;
    for (const s of steps) {
      s.at = t; t += s.e.min; let l = legs[legs.length - 1];
      if (!l || l.road !== s.e.road) legs.push(l = { road: s.e.road, dir: s.dir, from: s.u, at: s.at, km: 0, es: [] });
      l.es.push(s.e); l.km += s.e.km; l.to = s.v;
    }
    return { legs, min: t - t0 };
  }
  // A closed link road only blocks you if your route turns onto that next road.
  const linkTo = { A303: ['M3'], M40: ['M25'], M56: ['A34'], M6: ['M56'], M61: ['M60', 'M62'] };
  function hitsOn(steps, night) {
    const out = [];
    for (const [k, s] of steps.entries()) for (const c of closures) {
      if (!c.on || c.on.e !== s.e || !sameWay(c, s.e, s.dir)) continue;
      const u = s.u === s.e.a ? c.on.u : 1 - c.on.u, at = s.at + s.e.min * u;
      const next = steps[k + 1], turns = c.k === 'L' && next && linkTo[c.r].includes(next.e.road);
      if (c.k === 'L' && !turns) continue;
      if (active(c, night, at)) out.push({ c, at, i: s.e.i, dir: s.dir, block: c.k === 'C' || turns });
    }
    return out.sort((a, b) => a.at - b.at);
  }
  function check(from, to, night, t0) {
    const steps = route(from, to), main = describe(steps, t0), hits = hitsOn(steps, night);
    const banned = new Set(); let alt = null, bad = hits.filter(h => h.block);
    for (let n = 0; bad.length && n < 25; n++) { // keep rerouting until the way round is itself clear
      bad.forEach(h => banned.add(h.i + h.dir));
      const s = route(from, to, banned); if (!s) { alt = null; break; }
      alt = describe(s, t0); bad = hitsOn(s, night).filter(h => h.block); if (bad.length) alt = null;
    }
    return { main, hits, alt };
  }
  const ord = r => (r[0] === 'M' ? 0 : 1e5) + parseInt(r.slice(1), 10) + (/\(M\)/.test(r) ? .5 : 0);
  root.Engine = { days, nodes, edges, closures, check, ord };
})(typeof window === 'undefined' ? globalThis : window);
