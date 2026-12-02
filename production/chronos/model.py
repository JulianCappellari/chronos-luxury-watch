"""The ÉON 01 studio model. Coordinates and mesh units are millimetres."""
from dataclasses import dataclass
from math import cos, sin, sqrt, atan2, pi, tau, copysign
import numpy as np

MATERIALS = {
    # Linear reflectance, metalness, roughness, finish profile.
    "titanium": ((.135,.154,.184),.94,.30,1),
    "shoulder": ((.190,.222,.263),.94,.34,1),
    "polish": ((.46,.52,.61),.98,.11,0),
    "seal": ((.021,.026,.034),.35,.49,0),
    "graphite": ((.068,.078,.092),.66,.38,2),
    "flange": ((.093,.109,.130),.84,.42,2),
    "champagne": ((.72,.49,.266),.92,.34,2),
    "gold_edge": ((.85,.64,.37),.95,.18,0),
    "brass": ((.50,.302,.13),.89,.40,2),
    "steel": ((.38,.44,.51),.92,.27,1),
    "bright": ((.71,.77,.82),.93,.16,0),
    "blued": ((.099,.147,.208),.82,.27,1),
    "ivory": ((.69,.66,.55),.10,.45,0),
    "print": ((.41,.34,.255),.62,.43,0),
    "rubber": ((.020,.023,.027),.04,.72,3),
    "rubber_edge": ((.029,.034,.038),.07,.56,3),
    "deep": ((.032,.038,.043),.60,.61,4),
    "plate": ((.159,.171,.18),.71,.43,4),
    "bridge": ((.53,.392,.232),.88,.40,5),
    "ruby": ((.45,.033,.076),.35,.24,0),
    "ruby_dark": ((.13,.015,.033),.45,.29,0),
    "glass": ((.67,.82,.92),.0,.09,6),
    "recess": ((.010,.013,.019),.09,.7,0),
}

GROUPS = ("case", "strap", "movement", "dial", "hands", "crystal")
MATERIAL_VARIANTS = {
    "obsidian": {},
    "titanium": {"titanium": (.44,.475,.51), "shoulder": (.53,.56,.59), "polish": (.67,.70,.72)},
    "champagne": {"titanium": (.58,.384,.214), "shoulder": (.62,.423,.248), "polish": (.79,.58,.32)},
}
STRAP_VARIANTS = {
    "carbon": {},
    "umber": {"rubber": (.075,.036,.019), "rubber_edge": (.105,.057,.036)},
}


@dataclass
class Patch:
    name: str
    group: str
    material: str
    positions: np.ndarray
    normals: np.ndarray
    indices: np.ndarray
    pivot: tuple | None = None
    turns: float = 0.0
    oscillates: bool = False


class Watch:
    def __init__(self):
        self.patches = []

    def patch(self, name, group, material, positions, indices, normals=None, drive=()):
        positions = np.asarray(positions, np.float32)
        indices = np.asarray(indices, np.uint32).reshape(-1, 3)
        if normals is None:
            p = positions[indices]
            ns = np.cross(p[:,1]-p[:,0], p[:,2]-p[:,0])
            positions = p.reshape(-1, 3)
            normals = np.repeat(ns, 3, axis=0)
            indices = np.arange(len(positions), dtype=np.uint32).reshape(-1, 3)
        normals = np.asarray(normals, np.float32)
        normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-12)
        self.patches.append(Patch(name, group, material, positions, normals, indices, *drive))

    def loop(self, name, group, rows, axis="front", center=(0,0), count=128, shape=None, drive=()):
        angles = np.arange(count) * tau / count
        c, s = np.cos(angles), np.sin(angles)
        if shape is None:
            shape = lambda i, radius: (radius*c, radius*s)
        grids = []
        for i, (radius, z, _) in enumerate(rows):
            x, y = shape(i, radius)
            point = np.stack((x+center[0], y+center[1], np.broadcast_to(z, (count,))), axis=-1)
            if axis == "crown":
                point = point[:,[2,0,1]]  # proper rotation
            grids.append(point)
        for i, (a,b) in enumerate(zip(grids,grids[1:])):
            ta = np.roll(a, -1, axis=0) - np.roll(a, 1, axis=0)
            tb = np.roll(b, -1, axis=0) - np.roll(b, 1, axis=0)
            span = b-a
            indices = [(j,(j+1)%count,(j+1)%count+count) for j in range(count)]
            indices += [(j,(j+1)%count+count,j+count) for j in range(count)]
            self.patch(name, group, rows[i][2], np.vstack((a,b)), indices,
                       np.vstack((np.cross(ta,span), np.cross(tb,span))), drive)

    def disk(self, name, group, r, lo, hi, center, material, edge=None, count=80, drive=(), axis="front"):
        edge = edge or material
        bevel = min(.12, r*.16, (hi-lo)*.27)
        self.loop(name,group,[(.002,lo,material),(r-bevel,lo,edge),(r,lo+bevel,material),
            (r,hi-bevel,edge),(r-bevel,hi,material),(.002,hi,material)],axis,center,count,drive=drive)

    def ring(self, name, group, r, inner, lo, hi, center, material, edge=None, count=128, drive=()):
        edge = edge or material
        b = min(.13,(r-inner)*.22,(hi-lo)*.29)
        self.loop(name,group,[(inner,lo+b,edge),(inner+b,lo,material),(r-b,lo,edge),
            (r,lo+b,material),(r,hi-b,edge),(r-b,hi,material),(inner+b,hi,edge),
            (inner,hi-b,material),(inner,lo+b,material)],center=center,count=count,drive=drive)

    def poly(self, name, group, points, lo, hi, material, bevel=.08, edge=None, drive=()):
        p = np.asarray(points, dtype=float)
        # Orient the contour consistently. Cap triangulation supports concave contours.
        if np.sum(p[:,0]*np.roll(p[:,1],-1)-p[:,1]*np.roll(p[:,0],-1)) < 0:
            p = p[::-1]
        incoming = p - np.roll(p,1,axis=0)
        outgoing = np.roll(p,-1,axis=0) - p
        left = lambda v: (v[:,[1,0]] * [-1,1]) / np.linalg.norm(v,axis=1)[:,None]
        j,k = left(incoming),left(outgoing)
        inset = p + bevel*(j+k)/np.maximum(.48,1+(j*k).sum(axis=1))[:,None]
        tris = triangulate(inset)
        n = len(p)
        v = lambda points,z: np.column_stack((points,np.broadcast_to(z,(n,))))
        self.patch(name,group,material,v(inset,lo),tris[:,::-1],[[0,0,-1]]*n,drive)
        self.patch(name,group,material,v(inset,hi),tris,[[0,0,1]]*n,drive)
        slices=[v(inset,lo),v(p,lo+bevel),v(p,hi-bevel),v(inset,hi)]
        for i in range(3):
            indices = [(j,(j+1)%n,(j+1)%n+n) for j in range(n)]
            indices += [(j,(j+1)%n+n,j+n) for j in range(n)]
            self.patch(name,group,material if i==1 else edge or material,
                       np.vstack(slices[i:i+2]),indices,drive=drive)

    def bar(self,name,group,a,b,width,lo,hi,material,bevel=.045,edge=None,drive=()):
        x,y=np.asarray(a,float),np.asarray(b,float)
        d=y-x
        w = np.array([-d[1],d[0]]) * (width*.5/np.linalg.norm(d))
        self.poly(name,group,[x-w,y-w,y+w,x+w],lo,hi,material,bevel,edge,drive)


def triangulate(points):
    index=list(range(len(points)))
    triangles=[]
    def cross(a,b): return a[0]*b[1]-a[1]*b[0]
    while len(index)>3:
        original=len(index)
        for j,b in enumerate(index):
            a,c=index[j-1],index[(j+1)%len(index)]
            u,v,w=points[[a,b,c]]
            if cross(v-u,w-v)<1e-9:
                continue
            if any(cross(v-u,points[q]-u)>1e-9 and cross(w-v,points[q]-v)>1e-9
                   and cross(u-w,points[q]-w)>1e-9 for q in index if q not in (a,b,c)):
                continue
            triangles.append((a,b,c))
            index.pop(j)
            break
        if len(index)==original:
            raise ValueError("Contour could not be triangulated")
    triangles.append(index)
    return np.asarray(triangles)


def splined(points, steps=5):
    p=np.asarray(points,float)
    return np.array([
        .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
        for i in range(len(p)) for a,b,c,d in [(p[i-1],p[i],p[(i+1)%len(p)],p[(i+2)%len(p)])]
        for t in np.arange(steps)/steps
    ])


def pivot_screw(w,name,group,x,y,z,r=.60,back=False,direction=.3):
    sign=-1 if back else 1
    w.ring(name+" seat",group,r+.22,r*.82,*sorted((z-sign*.13,z+sign*.01)),(x,y),"seal","steel",48)
    w.disk(name,group,r,*sorted((z-sign*.13,z+sign*.11)),(x,y),"steel","bright",48)
    v=np.array([cos(direction),sin(direction)])*r*.78
    w.bar(name+" slot",group,np.array([x,y])-v,np.array([x,y])+v,.16,
          *sorted((z+sign*.107,z+sign*.127)),"recess",.005)


def jewel(w,name,x,y,z,back=False,r=.48):
    sign=-1 if back else 1
    w.ring(name+" chaton","movement",r+.24,r*.65,*sorted((z-sign*.23,z+sign*.025)),(x,y),"gold_edge",count=48)
    w.loop(name,"movement",[(r,z-sign*.07,"ruby_dark"),(r,z,"ruby"),(r*.76,z+sign*.14,"ruby"),
          (r*.33,z+sign*.185,"ruby_dark"),(.002,z+sign*.185,"ruby_dark")]
          [::sign],center=(x,y),count=48)
    w.disk(name+" pivot","movement",r*.19,*sorted((z+sign*.18,z+sign*.25)),(x,y),"bright",count=24)


def case(w):
    rows = [(18.5,-5.78,"seal"),(19.42,-5.78,"polish"),(20.06,-5.35,"shoulder"),
            (20.5,-4.50,"titanium"),(20.5,1.95,"shoulder"),(19.99,2.68,"polish"),
            (19.44,3.11,"shoulder"),(19.10,3.17,"seal"),(18.50,3.17,"seal"),(18.50,-5.78,"seal")]
    def outline(i,r):
        t=np.arange(192)*tau/192
        # The middle case carries the cushion lobes, the gasket seats are round.
        lobes=[0,.8,1,1,1,.62,.15,0,0,0][i]
        r=r-1.05*lobes*(.5+.5*np.cos(4*t))
        return r*np.cos(t),r*np.sin(t)
    w.loop("Titanium cushion midcase","case",rows,count=192,shape=outline)
    w.loop("Stepped bezel","case",[(17.11,2.93,"seal"),(18.69,2.93,"seal"),(18.82,3.18,"polish"),
        (19.02,3.38,"titanium"),(19.02,4.69,"polish"),(18.73,5.05,"titanium"),
        (17.65,5.15,"polish"),(17.35,5.35,"seal"),(17.11,5.04,"flange"),(17.11,2.93,"seal")],count=208)
    w.ring("Rear exhibition bezel","case",18.50,15.63,-6.26,-5.40,(0,0),"titanium","polish",168)
    w.ring("Front gasket","case",17.35,16.96,4.73,5.32,(0,0),"seal",count=160)
    w.ring("Rear gasket","case",15.86,15.45,-6.27,-5.60,(0,0),"seal",count=140)

    for sx in (-1,1):
        for sy in (-1,1):
            profile = [(10.0,15.2),(13.8,14.6),(15.2,17.1),(13.55,22.1),(12.3,23.9),
                       (10.6,24),(10.75,21.0),(9.9,18.4)]
            w.poly("Forged lug","case",[(sx*x,sy*y) for x,y in profile],-4.8,1.0,"shoulder",.38,"polish")
            w.bar("Lug shoulder facet","case",(sx*11.55,sy*20),(sx*12.0,sy*22.6),
                  .61,.92,1.10,"titanium",.05)
    for i in range(6):
        a=i*tau/6
        pivot_screw(w,"Caseback screw","case",17*cos(a),17*sin(a),-6.27,.55,True,a)

    w.disk("Crown collar","case",3.60,18.9,20.75,(0,-.65),"titanium","polish",80,axis="crown")
    w.disk("Crown gasket","case",2.67,20.58,20.93,(0,-.65),"seal",count=72,axis="crown")
    def flutes(i,r):
        a=np.arange(144)*tau/144
        depth=(0,0,.20,.20,0,0)[i]
        t=(np.arange(144)%6)
        r=r-depth*np.take([.10,0,.06,.85,1.,.81],t)
        return r*np.cos(a),r*np.sin(a)
    w.loop("Crown, 24 flutes","case",[(.01,20.78,"titanium"),(2.69,20.78,"polish"),
        (3.04,21.16,"titanium"),(3.04,22.58,"polish"),(2.79,22.98,"titanium"),
        (.002,23.03,"titanium")],axis="crown",center=(0,-.65),count=144,shape=flutes)
    # The emblem is milled into the crown cap in its local YZ plane.
    first = len(w.patches)
    emblem(w,"Crown engraving","case",(0,-.65),.61,23.032,"seal")
    for patch in w.patches[first:]:
        patch.positions=patch.positions[:,[2,0,1]]
        patch.normals=patch.normals[:,[2,0,1]]

    w.loop("Front domed sapphire","crystal",[(17.17,5.02,"glass"),(17.17,5.31,"glass"),
        (17.01,5.50,"glass"),(16.53,5.70,"glass"),(15.80,5.84,"glass"),
        (13.20,6.02,"glass"),(9.2,6.20,"glass"),(4.6,6.31,"glass"),(.002,6.35,"glass")],count=160)
    w.loop("Rear sapphire","crystal",[(.002,-6.35,"glass"),(15.32,-6.35,"glass"),
        (15.56,-6.21,"glass"),(15.56,-6.04,"glass")],count=144)


def strap(w):
    for sign,last in [(1,61),(-1,74)]:
        vertices=[]
        rows=82
        cols=48
        yaxis=np.linspace(18.8,last,rows)
        for surf in (1,-1):
            for y in yaxis:
                u=(y-18.8)/(last-18.8)
                tail=max(0,(u-.93)/.07)
                width=10.95-2.02*(1-np.exp(-3.7*u))
                width*=sqrt(max(.008,1-.992*tail*tail))
                for v in np.linspace(-1,1,cols+1):
                    x=width*v
                    center=-2.05-10.0*u**1.7
                    face=(1.68-0.46*u)*sqrt(max(0,1-.995*v**8))
                    ribs=.20*sum(np.exp(-((abs(v)-band)/.021)**2) for band in (.54,.66,.78))
                    z=center+face if surf==1 else center-.73*face
                    z-= (ribs + .28*v*v) if surf==1 else 0
                    if surf==1 and sign<0:
                        for hole in (42,48,54,60,66):
                            z-=.62*np.exp(-((x/1.02)**6+((y-hole)/1.15)**6))
                    vertices.append((x,sign*y,z))
        top_n=rows*(cols+1)
        def sheet():
            for j in range(rows-1):
                for i in range(cols):
                    q=j*(cols+1)+i
                    yield [q,q+1,q+cols+2]
                    yield [q,q+cols+2,q+cols+1]
        tris=np.array(list(sheet()))
        if sign<0:
            tris=tris[:,::-1]
        vertices=np.array(vertices)
        normals=np.zeros_like(vertices)
        for fs in (tris,tris[:,::-1]+top_n):
            p=vertices[fs]
            n=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
            for j in range(3):
                np.add.at(normals,fs[:,j],n)
        w.patch("Sculpted rubber strap","strap","rubber",vertices,np.vstack((tris,tris[:,::-1]+top_n)),normals)
        boundary=list(range(cols+1))+[j*(cols+1)+cols for j in range(1,rows)]
        boundary+=list(range(top_n-2,top_n-cols-2,-1))
        boundary += [j*(cols+1) for j in range(rows-2,0,-1)]
        fs=[]
        for a,b in zip(boundary,boundary[1:]+boundary[:1]):
            fs.extend(((a,a+top_n,b+top_n),(a,b+top_n,b)))
        w.patch("Molded strap perimeter","strap","rubber_edge",vertices,np.asarray(fs)[::,::sign])
        if sign<0:
            for hole in (42,48,54,60,66):
                u=(hole-18.8)/(last-18.8)
                z=-2.05-10*u**1.7+1.68-.46*u-.60
                w.disk("Adjustment recess","strap",.77,z-.025,z+.025,(0,-hole),"recess",count=30)
    # A forged open clasp, with two side bars, rounded rails, and a separate tang.
    buckle=[(-9,55.5),(-10.2,58.5),(-10.2,64.9),(-8.7,67.15),(8.7,67.15),
            (10.2,64.9),(10.2,58.5),(9,55.5),(7.55,57.35),(8.05,60.1),
            (8.05,64),(7.3,64.77),(-7.3,64.77),(-8.05,64),(-8.05,60.1),(-7.55,57.35)]
    w.poly("Open titanium buckle","strap",buckle,-12.9,-9.9,"titanium",.29,"polish")
    w.bar("Buckle tang","strap",(0,57),(0,65.38),1.65,-11.18,-9.76,"steel",.18,"polish")
    for y,z in ((41,-5.2),(46,-6.26)):
        for x in (-9.45,9.45):
            w.bar("Rubber keeper side","strap",(x,y-1.08),(x,y+1.08),1.18,z-3.9,z+.48,"rubber_edge",.22)
        w.bar("Rubber keeper bridge","strap",(-9.48,y),(9.48,y),2.32,z,z+.60,"rubber_edge",.18)


FONT = {
    "A":[[(0,0),(.5,1),(1,0)],[(.18,.38),(.82,.38)]],
    "C":[[(1,.88),(.75,1),(.22,1),(0,.76),(0,.23),(.24,0),(.78,0),(1,.14)]],
    "H":[[(0,0),(0,1)],[(0,.5),(1,.5)],[(1,0),(1,1)]],
    "R":[[(0,0),(0,1),(.77,1),(1,.78),(.95,.60),(.76,.50),(0,.50)],[(.55,.50),(1,0)]],
    "O":[[(.25,0),(.75,0),(1,.25),(1,.75),(.75,1),(.25,1),(0,.75),(0,.25),(.25,0)]],
    "N":[[(0,0),(0,1),(1,0),(1,1)]],
    "S":[[(.96,.93),(.74,1),(.21,1),(0,.82),(.12,.62),(.83,.41),(1,.21),(.80,0),(.24,0),(0,.10)]],
    "E":[[(1,1),(0,1),(0,0),(1,0)],[(0,.51),(.77,.51)]],
    "É":[[(1,1),(0,1),(0,0),(1,0)],[(0,.51),(.77,.51)],[(.52,1.19),(.81,1.39)]],
    "L":[[(0,1),(0,0),(1,0)]],
    "I":[[(.5,0),(.5,1)]],
    "U":[[(0,1),(0,.22),(.22,0),(.78,0),(1,.22),(1,1)]],
    "M":[[(0,0),(0,1),(.5,.45),(1,1),(1,0)]],
    "D":[[(0,0),(0,1),(.66,1),(1,.75),(1,.25),(.65,0),(0,0)]],
    "0":[[(.22,0),(.78,0),(1,.23),(1,.77),(.78,1),(.22,1),(0,.77),(0,.23),(.22,0)]],
    "1":[[(.22,.72),(.64,1),(.64,0)],[(.2,0),(1,0)]],
    ".":[[(.45,0),(.54,0)]],
    " ":[]
}


def text3d(w,word,group,center,height,z,material,back=False,width_ratio=.61):
    axis=-1 if back else 1
    advance=height*(width_ratio+.27)
    origin=center[0]-axis*((len(word)-1)*advance+height*width_ratio)/2
    start=center[1]-height*.5
    for i,letter in enumerate(word):
        for stroke in FONT[letter]:
            pts=[(origin+axis*(i*advance+x*height*width_ratio),start+y*height) for x,y in stroke]
            for a,b in zip(pts,pts[1:]):
                w.bar(word,group,a,b,height*.087,*sorted((z,z+axis*.023)),material,.002)


def emblem_lines():
    return [[(-1.6+j*.37,.23+j*.18),(-.39+j*.48,1.12-j*.28),(1.58-j*.26,.33-j*.40),
             (.34-j*.43,-.93+j*.24),(-.74+j*.20,-.55+j*.08)] for j in range(3)]


def emblem(w,name,group,center,s,z,material):
    for stroke in emblem_lines():
        points=np.asarray(stroke)*s+np.asarray(center)
        for a,b in zip(points,points[1:]):
            w.bar(name,group,a,b,.125*s,z,z+.032,material,.003)


def dial(w):
    n=192
    t=np.arange(n)*tau/n
    c,s=np.cos(t),np.sin(t)
    ox,oy=2.25,-5.78
    proj=ox*c+oy*s
    outer=lambda r: -proj+np.sqrt(proj**2+r*r-ox*ox-oy*oy)
    rx=1/np.sqrt((np.cos(t-.56)/15.0)**2+(np.sin(t-.56)/6.58)**2)
    # Cap the opening inside the chapter-ring edge with a smooth minimum.
    limit=outer(14.63)
    inner=(rx+limit-np.sqrt((rx-limit)**2+.6**2))*.5
    def aperture(i,r):
        radius={0:outer(16.83),1:outer(16.83),2:outer(16.71),3:inner+.21,
                4:inner,5:inner,6:inner+.08,7:outer(16.83)}[i]
        return ox+c*radius,oy+s*radius
    w.loop("Asymmetrical open dial","dial",[(0,3.25,"seal"),(0,3.67,"polish"),(0,3.80,"graphite"),
        (0,3.80,"gold_edge"),(0,3.60,"flange"),(0,3.04,"seal"),
        (0,2.98,"flange"),(0,3.25,"seal")],count=n,shape=aperture)
    w.loop("Sloping chapter ring","dial",[(16.04,3.64,"flange"),(16.20,3.83,"flange"),
        (16.94,4.35,"gold_edge"),(17.05,4.43,"flange"),(17.27,4.45,"seal"),
        (17.24,3.54,"flange"),(16.04,3.64,"flange")],count=180)
    for i in range(60):
        t=i*tau/60
        a=np.array([sin(t),cos(t)])
        w.bar("Minute track","dial",a*(16.19 if i%5==0 else 16.47),a*16.85,
              .115 if i%5==0 else .060,4.29,4.335,"print" if i%5 else "ivory",.008)
    for i in range(12):
        t=i*tau/12
        for offset in ((-.39,.39) if i==0 else (0,)):
            width=.52 if i%3==0 else .45
            inner=14.27 if i%3==0 else 14.71
            outer=16.02
            def xy(u,v): return (u*cos(t)+v*sin(t),-u*sin(t)+v*cos(t))
            p=[xy(offset-width*.66,inner),xy(offset+width*.66,inner),xy(offset+width,outer),
               xy(offset-width,outer)]
            w.poly("Applied hour marker","dial",p,3.80,4.24,"champagne",.11,"gold_edge")
            if i%3==0:
                w.bar("Ivory marker insert","dial",xy(offset,inner+.30),xy(offset,outer-.18),
                      .25,4.237,4.279,"ivory",.009)
    text3d(w,"CHRONOS","dial",(0,9.4),1.03,3.81,"ivory",width_ratio=.66)
    emblem(w,"Dial emblem","dial",(0,11.43),.8,3.81,"gold_edge")
    text3d(w,"ÉON 01","dial",(-9.36,1.2),.56,3.81,"print",width_ratio=.58)
    text3d(w,"C01","dial",(8.6,4.30),.52,3.81,"print")


def hands(w):
    for name,angle,length,width,z in [
        ("Hour lance",10+8/60,9.9,.79,4.49),("Minute lance",8/5,13.28,.54,4.85)
    ]:
        t=angle*tau/12
        def xy(x,y): return (x*cos(t)+y*sin(t),-x*sin(t)+y*cos(t))
        shape=[xy(0,length),xy(-width,length-2.35),xy(-width*.64,.90),
               xy(-width*.62,-1.42),xy(width*.62,-1.42),xy(width*.64,.90),xy(width,length-2.35)]
        w.poly(name,"hands",shape,z,z+.25,"champagne",.08,"gold_edge")
        ridge=np.array([xy(0,length-.16),xy(-width*.85,length-2.36),xy(-width*.53,.96),xy(0,1.20)])
        w.patch(name+" ridge","hands","gold_edge",np.column_stack((ridge,[z+.21,z+.237,z+.24,z+.37])),
                [[0,1,2],[0,2,3]])
        inlay=[xy(0,length-1.25),xy(-width*.24,length-2.48),xy(-width*.18,1.49),
               xy(width*.18,1.49),xy(width*.24,length-2.48)]
        w.poly(name+" ivory flute","hands",inlay,z+.244,z+.291,"ivory",.012)
    w.disk("Pointer stack cap","hands",.83,4.25,5.25,(0,0),"champagne","gold_edge",64)
    w.disk("Blued arbor tip","hands",.28,5.24,5.33,(0,0),"blued","bright",42)



def wheel(w,name,center,teeth,pitch,z,phase,turns,back=False,metal="champagne",spokes=5):
    x,y=center
    sign=-1 if back else 1
    drive=(center,turns,False)
    n=teeth*8
    a=np.arange(n)*tau/n+phase
    delta=np.resize([.103,.103,.050,-.080,-.144,-.144,-.080,.05],n)
    def cut(i,r):
        tooth=1 if i in (2,3) else .66 if i in (1,4) else 0
        return (r+delta*tooth)*np.cos(a),(r+delta*tooth)*np.sin(a)
    hoop=pitch*.72
    r=pitch
    rows=[(hoop,z-sign*.15,"brass"),(r-.04,z-sign*.15,"gold_edge"),
          (r,z-sign*.09,"brass"),(r,z+sign*.09,"gold_edge"),
          (r-.04,z+sign*.15,metal),(hoop+.06,z+sign*.15,"gold_edge"),
          (hoop,z+sign*.09,"brass"),(hoop,z-sign*.15,"brass")]
    if back:
        # Reverse the contour and map bevel/teeth to the reversed row indices.
        rr=rows[::-1]
        rows=[(a,b,rows[(len(rows)-2-i)%len(rows)][2]) for i,(a,b,_) in enumerate(rr)]
    w.loop(name,"movement",rows,center=center,count=n,
           shape=(lambda i,r:cut(len(rows)-1-i,r)) if back else cut,drive=drive)
    w.ring(name+" polished shoulder","movement",pitch*.818,hoop-.018,*sorted((z+sign*.148,z+sign*.192)),
           center,metal,"gold_edge",n,drive)
    for i in range(spokes):
        theta=i*tau/spokes+phase+.13
        u=np.array([cos(theta),sin(theta)])
        v=np.array([-u[1],u[0]])
        base=np.asarray(center)
        p=[base+u*.40+v*.23,base+u*(hoop*.74)+v*.14,base+u*(hoop+.17)+v*.29,
           base+u*(hoop+.20)-v*.37,base+u*(hoop*.66)-v*.24,base+u*.39-v*.20]
        w.poly(name+" curved spoke","movement",p,*sorted((z-sign*.15,z+sign*.158)),
               metal,.047,"gold_edge",drive)
    w.disk(name+" arbor","movement",pitch*.26,*sorted((z-sign*.23,z+sign*.31)),center,metal,
           "gold_edge",48,drive)
    w.disk(name+" hub","movement",pitch*.115,*sorted((z+sign*.28,z+sign*.365)),center,"blued","steel",42)
    w.disk(name+" pivot","movement",pitch*.07,*sorted((z+sign*.36,z+sign*.42)),center,"bright",count=32)


def bridge(w,name,points,lo,hi,material):
    w.poly(name,"movement",splined(points),lo,hi,material,.135,"gold_edge" if material=="bridge" else "bright")


def balance(w,back=False):
    sign = -1 if back else 1
    x,y = (-5.72,-8.23)
    z = -3.44 if back else 2.27
    drive = ((x,y),0.0,True)
    r=4.39
    w.ring("Balance rim","movement",r,3.80,*sorted((z-sign*.27,z+sign*.34)),(x,y),
           "champagne","gold_edge",118,drive)
    w.ring("Balance polished lip","movement",r-.04,r-.27,
           *sorted((z+sign*.30,z+sign*.41)),(x,y),"gold_edge",count=112,drive=drive)
    for j in range(3):
        a=.45+j*tau/3
        u=np.array([cos(a),sin(a)])
        v=np.array([-u[1],u[0]])
        p=np.array([x,y])
        shape=[p+u*.27-v*.49,p+u*1.38-v*.48,p+u*2.35-v*.16,p+u*3.98-v*.22,
               p+u*4.05+v*.38,p+u*2.35+v*.57,p+u*1.15+v*.66,p+u*.21+v*.49]
        w.poly("Balance arcing arm","movement",splined(shape,4),*sorted((z-sign*.15,z+sign*.16)),
               "champagne",.065,"gold_edge",drive)
    for j in range(12):
        a=j*tau/12+.15
        u=np.asarray((cos(a),sin(a)))
        p=np.asarray((x,y))
        w.bar("Balance timing weight","movement",p+u*3.92,p+u*4.36,.36,
              *sorted((z+sign*.33,z+sign*.46)), "bright",.034,drive=drive)
    w.disk("Balance collet","movement",.79,*sorted((z-sign*.06,z+sign*.46)),(x,y),"steel","bright",54,drive)
    # A connected Archimedean ribbon, rendered as an illustration of the spring.
    a=np.linspace(0,8.2*tau,440)
    inner=.48+a*.043
    sides = [np.column_stack((x+(inner+offset)*np.cos(a),y+(inner+offset)*np.sin(a),
             np.full(len(a),z+sign*.50))) for offset in (0,.069)]
    n=len(a)
    fs = [(i,i+1,i+1+n) for i in range(n-1)] + [(i,i+1+n,i+n) for i in range(n-1)]
    w.patch("Hairspring ribbon","movement","blued",np.vstack(sides),fs,[[0,0,sign]]*(2*n),drive)

    points=[(-10.65,-8.45),(-9.95,-7.56),(-8.07,-7.12),(-6.15,-7.46),(-4.55,-8.57),
            (-4.75,-9.22),(-5.90,-9.00),(-7.38,-8.49),(-9.12,-8.84),(-10.22,-9.30)]
    top = z+sign*.94
    bridge(w,"Crescent balance cock",points,*sorted((top-sign*.49,top)),"steel")
    w.disk("Balance cock bearing","movement",.96,*sorted((top-sign*.10,top+sign*.06)),
           (x,y),"steel","bright",64)
    jewel(w,"Balance jewel",x,y,top+sign*.08,back,.49)
    pivot_screw(w,"Balance cock screw","movement",-9.9,-8.43,top,.50,back,1.1)


def movement(w):
    w.ring("Movement seating band","movement",16.64,15.66,-5.42,2.81,(0,0),"plate","steel",144)
    w.disk("Calibre base web","movement",15.78,-1.65,-.76,(0,0),"deep","steel",144)
    for x,y,r in [(-5.72,-8.23,4.91),(6.58,-7.21,3.99),(10.42,-2.13,3.70),(-5.85,4.39,5.5)]:
        w.ring("Machined pocket lip","movement",r,r-.22,-.75,-.29,(x,y),"plate","steel",84)
        w.disk("Recessed pocket floor","movement",r-.27,-.79,-.53,(x,y),"recess",count=80)
    centers=[(10.42,-2.13),(6.37,-7.08),(1.18,-9.33)]
    counts=[26,24,20]
    pitches=[n*.128 for n in counts]
    first_axis=atan2(centers[1][1]-centers[0][1],centers[1][0]-centers[0][0])
    phases=[first_axis,first_axis+pi-pi/counts[1]]
    next_axis=atan2(centers[2][1]-centers[1][1],centers[2][0]-centers[1][0])
    phase_at_mesh=(next_axis-phases[1])*counts[1]
    phases.append(next_axis+pi-(pi-phase_at_mesh)/counts[2])
    speeds=[.105,-.105*counts[0]/counts[1],.105*counts[0]/counts[2]]
    for i,(ctr,n,r,p,s) in enumerate(zip(centers,counts,pitches,phases,speeds)):
        wheel(w,["Intermediate wheel","Third wheel","Fourth wheel"][i],ctr,n,r,2.12+.04*i,p,s,
              metal=("brass","champagne","champagne")[i],spokes=(5,5,4)[i])
        w.disk("Wheel stack column","movement",r*.38,-.34,1.94,ctr,"blued","steel",40)
        wheel(w,"Rear wheel "+str(i+1),ctr,n,r,-3.27-.04*i,p,s,True,metal="brass",spokes=5)
    # A discrete escape wheel and its pallet-like fork are conceptual, independent of the loop.
    wheel(w,"Concept escape wheel",(-1.58,-5.05),16,1.88,1.74,.19,.17,metal="steel",spokes=4)
    w.bar("Concept pallet lever","movement",(-2.08,-6.23),(-3.65,-6.80),.38,2.04,2.26,"blued",.055,"steel")
    w.bar("Concept pallet ruby","movement",(-2.04,-6.18),(-1.86,-6.38),.31,2.18,2.34,"ruby",.038)

    bridge(w,"Lower calibre bridge",[(.15,-12.63),(2.85,-11.64),(5.92,-10.38),(9.20,-9.12),
           (10.31,-7.40),(11.90,-8.35),(11.08,-10.64),(8.59,-12.82),
           (5.61,-14.14),(1.16,-14.25),(-.83,-13.70)],2.66,3.28,"bridge")
    bridge(w,"Crown side calibre bridge",[(8.4,2.87),(10.00,3.71),(13.28,3.53),(15.27,1.55),
           (15.27,-1.36),(13.66,-4.4),(12.34,-5.19),(12.24,-3.40),(13.04,-.61),
           (12.17,1.45),(10.57,1.76),(8.52,1.38)],2.60,3.20,"bridge")
    for j,(x,y,r) in enumerate([(-.07,-13.12,.56),(8.61,-11.88,.57),(13.86,1.88,.55),
                                (14.18,-1.85,.48)]):
        pivot_screw(w,"Bridge screw","movement",x,y,3.27 if j<2 else 3.20,r,False,.34+j*.7)
    jewel(w,"Lower bridge jewel",5.28,-12.72,3.27,r=.49)
    jewel(w,"Crown-side jewel",12.1,2.70,3.20,r=.39)
    balance(w)

    bx,by=-5.74,5.25
    wheel(w,"Ratchet and barrel", (bx,by),36,6.64,-4.35,.2,0,True,metal="steel",spokes=6)
    w.disk("Barrel cap radial satin","movement",5.12,-4.81,-3.19,(bx,by),"plate","bright",112)
    for j in range(5):
        r=3.32+j*.28
        w.ring("Barrel concentric turning","movement",r,r-.055,-4.840,-4.805,(bx,by),"steel",count=98)
    pivot_screw(w,"Barrel center screw","movement",bx,by,-4.85,1.03,True,.18)
    bridge(w,"Rear upper bridge",[(-12.9,8.04),(-10.5,11.45),(-6.25,13.75),(-2.21,13.9),
           (1.57,12.04),(4.86,10.38),(8.91,10.92),(11.77,9.7),(13.50,6.55),
           (13.20,3.99),(10.56,2.62),(7.34,3.80),(4.78,5.62),(2.14,5.57),
           (.48,8.02),(-3.62,10.72),(-7.24,10.78),(-10.90,8.18)],-4.94,-3.97,"bridge")
    bridge(w,"Rear island bridge",[(1.32,3.11),(3.9,4.3),(6.30,3.13),(7.96,.82),(7.64,-1.92),
           (5.62,-3.95),(4.07,-6.28),(3.43,-9.29),(1.22,-10.41),(-.1,-8.43),(.88,-5.45),
           (1.32,-1.98),(-.49,.4)],-4.95,-3.84,"steel")
    bridge(w,"Rear perimeter bridge",[(-14.35,3.25),(-12.47,4.41),(-11.74,2.22),(-12.55,-.67),
           (-13.1,-3.85),(-11.71,-6.04),(-12.04,-8.34),(-13.84,-7.18),(-15.03,-4.55),
           (-15.4,-.21)],-4.7,-3.52,"bridge")
    for j,(x,y,z) in enumerate([(-10.95,9.98,-4.94),(-4.01,12.25,-4.94),(11.30,7.89,-4.94),
           (9.87,4.37,-4.94),(-13.46,1.89,-4.70),(-13.57,-5.18,-4.70),
           (4.45,-3.83,-4.95),(1.29,-8.93,-4.95)]):
        pivot_screw(w,"Rear filister screw","movement",x,y,z,.57,True,j*.78)
    for x,y,z in [(3.92,1.32,-4.95),(7.93,7.89,-4.94),(1.23,10.64,-4.94),(-13.44,-1.92,-4.70)]:
        jewel(w,"Rear chaton",x,y,z,True,.51)
    balance(w,True)

    # Reverse-side reading order is mirrored on the model.
    text3d(w,"CAL. C01","movement",(-.34,11.57),.56,-4.959,"ivory",True)
    text3d(w,"CHRONOS","case",(0,16.85),.69,-6.277,"ivory",True)
    text3d(w,"ÉON 01","case",(0,-16.98),.56,-6.278,"print",True)


def make_watch():
    w=Watch()
    case(w)
    strap(w)
    movement(w)
    dial(w)
    hands(w)
    return w



