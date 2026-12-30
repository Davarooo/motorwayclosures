"""Rebuild site/geo.js. Run it from a folder holding the Natural Earth 10m files
(roads, land, urban_areas, admin_0_map_subunits). Needed when site/net.js changes."""
from pathlib import Path
SITE=Path(__file__).resolve().parent.parent/"site"
import json,math,subprocess,heapq
from collections import defaultdict
W,S,E_,N=-6.6,49.75,2.3,56.0
def lines(g):
    return g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]
def polys(g): return g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
def km(a,b): 
    f=math.cos(math.radians((a[1]+b[1])/2));return math.hypot((a[0]-b[0])*f,a[1]-b[1])*111.2
R=[]
for f in json.load(open('ne_10m_roads.json'))['features']:
    g=f['geometry']
    if not g or 'Ferry' in f['properties']['type']: continue
    for l in lines(g):
        l=[tuple(p[:2]) for p in l]
        if any(W<x<E_ and S<y<N for x,y in l) and not any(x>1.45 and y<51.05 for x,y in l): R.append((f['properties']['type'],l))
# densified graph, joining vertices closer than ~250 m
key=lambda p:(round(p[0]*280),round(p[1]*400))
adj=defaultdict(dict);pos={}
for t,l in R:
    prev=None
    for a,b in zip(l,l[1:]):
        k=max(1,int(km(a,b)/1.2))
        for i in range(k+1):
            p=(a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k);q=key(p);pos.setdefault(q,p)
            if prev is not None and prev!=q:
                w=km(pos[prev],pos[q])*(1 if t=='Major Highway' else 1.08);adj[prev][q]=min(w,adj[prev].get(q,9e9));adj[q][prev]=adj[prev][q]
            prev=q
D=json.loads(subprocess.check_output(['node','-e',f"require('{SITE}/net.js');const E=globalThis.Net;console.log(JSON.stringify({{n:E.nodes,e:E.edges.map(e=>[e.a,e.b,e.road])}}))"]))
K=list(pos)
def near(p,r):
    c=sorted((km(p,pos[k]),k) for k in K if abs(pos[k][1]-p[1])<.12 and abs(pos[k][0]-p[0])<.2)
    return [x for x in c if x[0]<r][:14]
def path(p,q,rad=1.5,rat=1.38):
    st=near(p,rad);en={k:d for d,k in near(q,rad)}
    if not st or not en: return None
    dist={k:d*2.2 for d,k in st};pv={};h=[(d,k) for k,d in dist.items()];heapq.heapify(h);best=(9e9,None);lim=km(p,q)*1.5+6
    while h:
        d,k=heapq.heappop(h)
        if d>dist[k]:continue
        if d>=best[0] or d>lim+15:break
        if k in en and d+en[k]*2.2<best[0]: best=(d+en[k]*2.2,k)
        for m,w in adj[k].items():
            if d+w<dist.get(m,9e9): dist[m]=d+w;pv[m]=k;heapq.heappush(h,(d+w,m))
    if not best[1]: return None
    o=[best[1]]
    while o[-1] in pv:o.append(pv[o[-1]])
    P=[p]+[pos[k] for k in o[::-1]]+[q];L=sum(km(a,b) for a,b in zip(P,P[1:]))
    return P if L<km(p,q)*rat+3 else None
def simp(P,e):
    if len(P)<3:return P
    a,b=P[0],P[-1];m=0;j=0
    for i in range(1,len(P)-1):
        p=P[i];f=.6;dx,dy=(b[0]-a[0])*f,b[1]-a[1];L=math.hypot(dx,dy) or 1e-9
        t=max(0,min(1,(((p[0]-a[0])*f)*dx+(p[1]-a[1])*dy)/L/L));d=math.hypot((p[0]-a[0])*f-t*dx,p[1]-a[1]-t*dy)
        if d>m:m=d;j=i
    return [a,b] if m<e else simp(P[:j+1],e)[:-1]+simp(P[j:],e)
X=lambda p:(round((p[0]+6.6)*1000*.6),round((56-p[1])*1000))
def d(P,close=False):
    q=[X(p) for p in P];s='M%d %d'%q[0]
    for a,b in zip(q,q[1:]):
        if a!=b:s+='l%d %d'%(b[0]-a[0],b[1]-a[1])
    return s+('z' if close else '')
maj=set()
for t,l in R:
    if t=='Major Highway':
        for a,b in zip(l,l[1:]):
            k=max(1,int(km(a,b)/1.2))
            for i in range(k+1): maj.add(key((a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k)))
road=defaultdict(set)
for a,b,r in D['e']: road[a].add(r);road[b].add(r)
snap={}
for n,(nm,la,lo,*_) in D['n'].items():
    p=(lo,la);snap[n]=p
    if n=='lon_c': continue
    M=any('M' in r for r in road[n]);c=sorted((km(p,pos[k]),k) for k in (maj if M else K) if abs(pos[k][1]-la)<.09 and abs(pos[k][0]-lo)<.14)
    if c and c[0][0]<9: snap[n]=pos[c[0][1]]
edges=[];miss=[]
for a,b,r in D['e']:
    A,B=D['n'][a],D['n'][b];p,q=snap[a],snap[b];P=path(p,q) or ('lon_c' not in(a,b) and (path(p,q,7,1.5) or path(p,q,13,1.6))) or None
    if not P: miss.append((a,b,r));P=[p,q]
    edges.append(d(simp(P,.004)))
def clip(r): return any(W-1<x<E_+.6 and S-1<y<N+1 for x,y in r)
land=''
from shapely.geometry import shape,box,Polygon
from shapely.ops import unary_union
bx=box(W-2.5,S-1.5,E_+1.5,N+1)
def geo(file,flt=lambda p:True,tol=.004,mina=0):
    s=''
    for f in json.load(open(file))['features']:
        if not f['geometry'] or not flt(f['properties']):continue
        for poly in polys(f['geometry']):
            if not clip(poly[0]):continue
            try:g=Polygon(poly[0],poly[1:]).buffer(0).intersection(bx).simplify(tol)
            except Exception as e:continue
            for h in getattr(g,'geoms',[g]):
                if h.geom_type=='Polygon' and h.area>mina:s+=d(list(h.exterior.coords),True)+''.join(d(list(i.coords),True) for i in h.interiors)
    return s
land=geo('ne_10m_land.json',tol=.004,mina=.0008);urb=geo('ne_10m_urban_areas.json',tol=.004,mina=.0012)
sub=''
for f in json.load(open('ne_10m_admin_0_map_subunits.json'))['features']:
    if f['properties'].get('SUBUNIT') in('Wales','Scotland'):
        for poly in polys(f['geometry']):
            g=Polygon(poly[0]).buffer(0).intersection(bx).simplify(.004)
            for h in getattr(g,'geoms',[g]):
                if h.geom_type=='Polygon' and h.area>.001:sub+=d(list(h.exterior.coords),True)
roads=''.join(d(simp(l,.005)) for t,l in R)
open(SITE/'geo.js','w').write('// Coast, towns and roads: Natural Earth (public domain). Units: x=(lon+6.6)*600, y=(56-lat)*1000.\nwindow.Geo='+json.dumps(dict(land=land,urban=urb,other=sub,roads=roads,edges=edges,at={n:X(p) for n,p in snap.items()}),separators=(',',':'))+';\n')
print('miss',len(miss),miss);print({k:len(v) for k,v in dict(land=land,urb=urb,sub=sub,roads=roads).items()},sum(map(len,edges)))
open('t.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="700 700 4700 5500" width="1000" height="1170"><rect x="-3000" y="-3000" width="20000" height="20000" fill="#cfe1e8"/><path d="{land}" fill="#f4f1ea"/><path d="{sub}" fill="#e9e6de"/><path d="{urb}" fill="#ddd8cf"/><path d="{roads}" fill="none" stroke="#fff" stroke-width="14"/><path d="{"".join(edges)}" fill="none" stroke="#6a93bd" stroke-width="9"/></svg>')
