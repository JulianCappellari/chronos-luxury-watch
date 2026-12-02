"""Framing, lighting, motion and web derivatives for the six chapters."""
from dataclasses import replace
from math import cos, pi
from pathlib import Path
import subprocess

from produce import (Shot, ASSETS, DOCS, WORK, render_batch, open_frame, webp, contact,
                     compile_master, continuity)


HERO = Shot((1920,1080),(26,15,88),(0,1,1),1.49,-15,(.702,.535),-47,.88,masks=1)
MOBILE = Shot((900,1200),(21,13,90),(0,4,2),1.13,-12,(.53,.59),-42,.92)
FINAL = Shot((1920,1080),(-32,10,-85),(0,-.7,-1),1.44,13,(.704,.535),-32,.93,backdrop=2)
FINAL_MOBILE = Shot((900,1200),(-23,8,-88),(0,5,-1),1.13,12,(.51,.60),-34,.97,backdrop=2)
HEART = Shot((1600,1000),(13,-17,48),(1.0,-6.57,2.5),3.05,-17,(.52,.51),-29,1.03,masks=1,backdrop=2)
CRAFT = Shot((1500,950),(52,15,43),(18.2,.6,2),3.95,-19,(.63,.56),-52,1.01)
LAYER = Shot((1680,1000),(98,24,56),(0,1,6),1.40,-16,(.47,.45),-24,1.12,explode=29,groups=61,backdrop=1)
CATALOG = Shot((900,1080),(24,11,148),(0,-4,0),.90,-7,(.50,.50),-36,1.02,backdrop=1)
CATALOG_BACK = replace(CATALOG,eye=(-24,11,-148),roll=6,key=-31)

STATIC_SHOTS = {
    "hero/origin-desktop": HERO,
    "hero/origin-silhouette": replace(HERO,size=(1440,810),eye=(40,12,82),key=-77,exposure=.115,masks=0),
    "hero/dial-detail": Shot((1500,960),(13,16,47),(0,2.7,3.5),2.55,-10,(.52,.5),-42,.94),
    "hero/final-desktop": FINAL,
    "mobile/origin-portrait": MOBILE,
    "mobile/final-portrait": FINAL_MOBILE,
    "movement/heart-macro": HEART,
    "movement/regulator": Shot((1440,920),(3,-22,42),(-5.46,-8.3,2.4),4.55,-17,(.52,.52),-33,1.13,backdrop=2),
    "movement/train": Shot((1440,920),(26,-13,48),(6.75,-6.35,2.2),4.11,-19,(.53,.53),-37,1.12,backdrop=2),
    "movement/rear-bridges": Shot((1440,920),(-7,15,-45),(-.8,6,-4.4),2.94,9,(.51,.50),-32,1.02,backdrop=2),
    "materials/crown-titanium": CRAFT,
    "materials/bezel-and-sapphire": Shot((1500,950),(34,28,58),(10.1,13.0,4.9),4.15,23,(.50,.54),-61,1.02),
    "materials/lances": Shot((1500,950),(20,16,45),(-1.4,3.7,4.3),4.28,14,(.51,.53),-33,1.13),
    "materials/strap-and-lug": Shot((1500,950),(22,32,48),(1.7,24.8,-.5),3.54,21,(.49,.54),-49,1.14),
    "materials/buckle": Shot((1400,900),(28,86,51),(0,61.3,-10),3.55,-27,(.50,.54),-37,1.20),
    "engineering/layers": LAYER,
}


def variants():
    for m,metal in enumerate(("obsidian","titanium","champagne")):
        for s,strap in enumerate(("carbon","umber")):
            for label,camera in (("front",CATALOG),("back",CATALOG_BACK)):
                name=f"configurator/{metal}-{strap}-{label}"
                yield name,replace(camera,titanium=m,strap=s)


def render_stills(review_only=False):
    shots = STATIC_SHOTS | dict(variants())
    paths = render_batch(shots,"stills-preview" if review_only else "stills",.55 if review_only else 1.22)
    if review_only:
        contact({name:path for name,path in paths.items() if not name.startswith("configurator/")},
                DOCS/"review/stills-preview.webp","Compositions  /  Look development",columns=4,cell=(414,280))
        return
    public={}
    for name,path in paths.items():
        shot=shots[name]
        image=open_frame(path,shot.size)
        dst=ASSETS/(name+".webp")
        webp(image,dst,90)
        public[name]=dst
        if name in ("hero/origin-desktop","hero/final-desktop","mobile/origin-portrait","mobile/final-portrait"):
            low=image.copy()
            low.thumbnail((960,720),resample=3)
            webp(low,ASSETS/(name+"-compact.webp"),84)
        if shot.masks:
            for symbol in ("depth","mask"):
                png=ASSETS/("textures/"+name.split("/")[-1]+"-"+symbol+".png")
                png.parent.mkdir(parents=True,exist_ok=True)
                open_frame(path.with_name(path.stem+"-"+symbol+".pgm"),shot.size).save(png,optimize=True)
    contact({name:path for name,path in public.items() if not name.startswith("configurator/")},
            DOCS/"review/campaign.webp","Campaign  /  Images",columns=4,cell=(414,280))
    contact({name.replace("configurator/","").replace("-"," "):path for name,path in public.items()
             if name.startswith("configurator/")},
            DOCS/"review/configurator.webp","Finishes  /  Configurator",columns=4,cell=(330,370))


def ease(x):
    return .5-.5*cos(pi*min(1,max(0,x)))


def mix(a,b,x):
    if isinstance(a,tuple):
        return tuple(mix(i,j,x) for i,j in zip(a,b))
    return a+(b-a)*x


def reveal(t,mobile=False):
    base=MOBILE if mobile else HERO
    return replace(base,eye=mix((42,9,82),base.eye,ease(t)),
                   roll=mix(-24,base.roll,ease(t)),key=mix(-78,base.key,ease(t)),
                   exposure=mix(.10,base.exposure,ease((t-.07)/.81)),masks=0)


def heart(t):
    return replace(HEART,eye=mix((22,-21,50),HEART.eye,ease(t)),
                   key=mix(-46,-23,ease(t)),time=t*2.54,masks=0)


def craft(t):
    return replace(CRAFT,eye=mix((52,20,52),(53,12,43),ease(t)),
                   target=mix((17.8,2.6,2.0),CRAFT.target,ease(t)),
                   key=mix(-70,-22,ease(t)),exposure=mix(.71,1.10,ease(t)))


def layers(t):
    return replace(LAYER,eye=mix((61,23,76),LAYER.eye,ease(t)),target=mix((0,0,1),LAYER.target,ease(t)),
                   explode=29*ease(t),roll=mix(-8,LAYER.roll,ease(t)))


def close(t,mobile=False):
    base=FINAL_MOBILE if mobile else FINAL
    return replace(base,eye=mix((-46,21,-73),base.eye,ease(t)),
                   key=mix(-72,base.key,ease(t)),roll=mix(21,base.roll,ease(t)),
                   exposure=mix(.50,base.exposure,ease(t)))


FILMS={
    "origin": (reveal,84,"hero/origin-desktop.webp"),
    "heart": (heart,64,"movement/heart-macro.webp"),
    "craft": (craft,60,"materials/crown-titanium.webp"),
    "layers": (layers,76,"engineering/layers.webp"),
    "final": (close,78,"hero/final-desktop.webp"),
    "origin-mobile": (lambda t:reveal(t,True),84,"mobile/origin-portrait.webp"),
    "final-mobile": (lambda t:close(t,True),78,"mobile/final-portrait.webp"),
}
FPS=24


def encode(pattern, dest, encoding):
    return subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y",
        "-framerate",str(FPS),"-i",str(pattern),"-an","-threads","4",*encoding,
        "-pix_fmt","yuv420p","-colorspace","bt709","-color_primaries","bt709",
        "-color_trc","bt709",str(dest)],check=True)


def render_motion(names):
    video=ASSETS/"video"
    video.mkdir(parents=True,exist_ok=True)
    for name in names:
        camera,count,_=FILMS[name]
        tall=name.endswith("-mobile")
        size=(540,720) if tall else (1152,648)
        shots={f"{i:03d}":replace(camera(i/(count-1)),size=size) for i in range(count)}
        paths=render_batch(shots,"film-"+name,1.0)
        pattern=next(iter(paths.values())).parent/"%03d.ppm"
        encode(pattern,video/(name+".mp4"),["-c:v","libx264","-preset","slow","-crf","18","-movflags","+faststart"])
        if not tall:
            encode(pattern,video/(name+".webm"),["-c:v","libvpx-vp9","-b:v","0","-crf","27","-row-mt","1","-deadline","good","-cpu-used","3"])
        step=4 if name=="layers" else 6
        chosen=sorted({0,*range(step,count-1,step),count-1})
        if not tall:
            for position,index in enumerate(chosen):
                source=paths[f"{index:03d}"]
                preview=open_frame(source)
                preview.thumbnail((960,540),resample=3)
                webp(preview,ASSETS/f"sequences/{name}/{position:02d}.webp",86)
        inspection={}
        capture_indices=sorted({0,round((count-1)*.17),round((count-1)*.33),
            round((count-1)*.50),round((count-1)*.67),round((count-1)*.83),count-1})
        for i in capture_indices:
            capture=WORK/f"film-{name}"/f"encoded-{i:03d}.png"
            subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(video/(name+".mp4")),
                "-vf",f"select=eq(n\\,{i})","-frames:v","1",str(capture)],check=True)
            inspection[f"{i/FPS:.2f} s · frame {i:03d}"]=capture
        contact(inspection,DOCS/f"review/motion-{name}.webp",name.replace("-"," ").title()+"  /  Motion",
                columns=4,cell=(340,390 if tall else 195))
        print(f"Encoded and sampled {name}: {count} frames at {FPS} fps",flush=True)


if __name__=="__main__":
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument("stage",choices=("preview","stills","motion","all"))
    parser.add_argument("films",nargs="*",choices=tuple(FILMS),metavar="FILM")
    args=parser.parse_args()
    compile_master()
    if args.stage=="all":
        continuity(False)
    if args.stage in ("preview","stills","all"):
        render_stills(args.stage=="preview")
    if args.stage in ("motion","all"):
        render_motion(args.films or FILMS)



