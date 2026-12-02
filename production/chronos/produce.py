"""Render the original Chronos campaign, using local equipment and no services."""
import argparse
from dataclasses import dataclass, replace
from pathlib import Path
import json
import os
import struct
import subprocess
import tempfile

import numpy as np
from PIL import Image, ImageOps, ImageDraw, ImageFont

from model import make_watch, MATERIALS, GROUPS, MATERIAL_VARIANTS, STRAP_VARIANTS

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ASSETS = ROOT / "public/assets/chronos"
DOCS = ROOT / "docs/production"
WORK = Path(tempfile.gettempdir()) / f"chronos-eon01-studio-{os.getpid()}"


@dataclass(frozen=True)
class Shot:
    size: tuple[int, int]
    eye: tuple = (18, 9, 80)
    target: tuple = (0, 0, 0)
    lens: float = 1.52
    roll: float = 0
    center: tuple = (.50,.50)
    key: float = -37
    exposure: float = .91
    time: float = 0
    explode: float = 0
    groups: int = 63
    titanium: int = 0
    strap: int = 0
    backdrop: int = 0
    masks: int = 0


def write_scene(path, watch):
    def color(dst, rgb):
        dst.write(struct.pack("<3f", *rgb))

    with path.open("wb") as dst:
        dst.write(struct.pack("<i", len(MATERIALS)))
        for rgb,metal,rough,finish in MATERIALS.values():
            color(dst,rgb)
            dst.write(struct.pack("<2fi",metal,rough,finish))
        for library in (MATERIAL_VARIANTS,STRAP_VARIANTS):
            dst.write(struct.pack("<i",len(library)))
            for variant in library.values():
                for label,(rgb,*_) in MATERIALS.items():
                    color(dst,variant.get(label,rgb))
        dst.write(struct.pack("<i",len(watch.patches)))
        keys=list(MATERIALS)
        for p in watch.patches:
            dst.write(struct.pack("<2i3ffi2i",GROUPS.index(p.group),keys.index(p.material),
                *(p.pivot or (0,0)),0,p.turns,p.oscillates,len(p.positions),p.indices.size))
            for block in (p.positions,p.normals,p.indices):
                dst.write(block.tobytes())


def render_batch(shots, label, scale=1.0):
    tsv=WORK / (label+".tsv")
    folder=WORK / label
    folder.mkdir(parents=True,exist_ok=True)
    paths={}
    with tsv.open("w",encoding="utf8") as cfg:
        for name,shot in shots.items():
            path = folder / (name.replace("/","--")+".ppm")
            paths[name] = path
            w,h=(round(v*scale) for v in shot.size)
            line=(path,w,h,*shot.eye,*shot.target,shot.lens,shot.roll,*shot.center,shot.key,
                  shot.exposure,shot.time,shot.explode,shot.groups,shot.titanium,shot.strap,
                  shot.backdrop,shot.masks)
            cfg.write("\t".join(map(str,line))+"\n")
    subprocess.run(["dotnet",str(WORK/"bin/Studio.dll"),str(WORK/"scene.bin"),str(tsv)],check=True)
    return paths


def open_frame(path, size=None):
    with Image.open(path) as image:
        if size and image.size != size:
            return image.resize(size,Image.Resampling.LANCZOS)
        return image.copy()


def webp(image,path,quality=89):
    path.parent.mkdir(parents=True,exist_ok=True)
    image.save(path,"WEBP",quality=quality,method=6)


def font(size, kind="sans"):
    assets = {
        "sans": ("segoeui.ttf","DejaVuSans.ttf"),
        "bold": ("segoeuib.ttf","DejaVuSans-Bold.ttf"),
        "serif": ("georgia.ttf","DejaVuSerif.ttf"),
        "mono": ("consola.ttf","DejaVuSansMono.ttf"),
    }
    file,fallback = assets[kind]
    fonts = Path(os.environ.get("WINDIR","C:/Windows")) / "Fonts"
    try:
        return ImageFont.truetype(str(fonts/file),size)
    except OSError:
        return ImageFont.truetype(fallback,size)


def contact(paths, dest, title, labels=None, columns=3, cell=(480,380), subtitle="CHRONOS  /  ÉON 01"):
    count=len(paths)
    cw,ch=cell
    height=138+((count+columns-1)//columns)*(ch+45)+30
    image=Image.new("RGB",(columns*(cw+24)+24,height),"#0C0E12")
    draw=ImageDraw.Draw(image)
    draw.text((25,23),subtitle.upper(),fill="#C9A574",font=font(17,"mono"))
    draw.text((24,48),title,fill="#EEE8DA",font=font(45,"serif"))
    draw.line((25,115,image.width-25,115),fill="#353C45")
    for i,(name,path) in enumerate(paths.items()):
        left=24+(i%columns)*(cw+24)
        top=138+(i//columns)*(ch+45)
        img=ImageOps.contain(open_frame(path),(cw,ch),Image.Resampling.LANCZOS)
        draw.rectangle((left,top,left+cw-1,top+ch-1),fill="#11151B")
        image.paste(img,(left+(cw-img.width)//2,top+(ch-img.height)//2))
        draw.text((left,top+ch+10),(labels or {}).get(name,name),font=font(18),fill="#DED8CC")
    webp(image,dest,91)


MASTER = {
    "front": Shot((900,1120),(0,0,130),(0,0,0),2.24,center=(.50,.50),backdrop=3),
    "profile": Shot((900,1120),(111,0,3),(0,0,0),1.91,center=(.50,.50),key=-19,backdrop=3),
    "rear": Shot((900,1120),(0,0,-130),(0,0,0),2.24,key=-34,backdrop=3),
    "quarter": Shot((900,1120),(31,11,95),(0,0,0),1.75,roll=-13,key=-47,backdrop=3),
    "regulator": Shot((1080,850),(2,-25,40),(-3.2,-6.7,2.5),4.65,roll=-9,key=-33,backdrop=3),
    "crown": Shot((1080,850),(61,13,39),(18.6,.4,1.4),4.8,roll=-15,key=-13,backdrop=3),
}
MASTER_LABELS = {"front":"01   Face · 10:08", "profile":"02   Profile · crown at three",
                 "rear":"03   Exhibition back · C01", "quarter":"04   Three-quarter",
                 "regulator":"05   Dial opening · balance", "crown":"06   Crown · raised bezel"}


def compile_master():
    WORK.mkdir(parents=True,exist_ok=True)
    watch = make_watch()
    print(f"{len(watch.patches)} surface patches, {sum(p.indices.size//3 for p in watch.patches)} triangles",flush=True)
    write_scene(WORK/"scene.bin",watch)
    sdk_lines = subprocess.check_output(["dotnet","--list-sdks"],text=True).splitlines()
    sdk_version,sdk_root = next(line.split(" [",1) for line in reversed(sdk_lines) if line.startswith("8."))
    sdk_root = Path(sdk_root.removesuffix("]"))
    compiler = sdk_root / sdk_version / "Roslyn/bincore/csc.dll"
    ref_root = sdk_root.parent / "packs/Microsoft.NETCore.App.Ref"
    refs = sorted(ref_root.glob("8.*/ref/net8.0/*.dll"))
    bin_dir = WORK / "bin"
    bin_dir.mkdir(exist_ok=True)
    response = WORK / "compiler.rsp"
    response.write_text("\n".join(["-nologo","-optimize+","-nullable:enable",
                        f'-out:"{bin_dir/"Studio.dll"}"',*(f'-r:"{ref}"' for ref in refs),
                        f'"{HERE/"Studio.cs"}"']),encoding="utf8")
    subprocess.run(["dotnet","exec",str(compiler),"@"+str(response)],check=True)
    config = {"runtimeOptions":{"tfm":"net8.0","framework":{"name":"Microsoft.NETCore.App","version":"8.0.0"}}}
    (bin_dir/"Studio.runtimeconfig.json").write_text(json.dumps(config),encoding="utf8")
    return watch


def continuity(preview):
    files=render_batch(MASTER,"master-preview" if preview else "master",.64 if preview else 1.22)
    dest=(DOCS/"review/continuity-preview.webp") if preview else (ASSETS/"product/master-views.webp")
    contact(files,dest,"Product master  /  Continuity",MASTER_LABELS,cell=(500,414))
    if not preview:
        for label,path in files.items():
            webp(open_frame(path,MASTER[label].size),ASSETS/"product"/(label+".webp"))
    return dest


if __name__=="__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("stage",choices=("preview","master"))
    args=parser.parse_args()
    compile_master()
    print(continuity(args.stage=="preview"))





