"""Check visual deliverables and generate the measured inventory."""
from collections import Counter
from fractions import Fraction
from hashlib import sha256
import json
import struct
import subprocess
import xml.etree.ElementTree as ET

import numpy as np
from PIL import Image, ImageDraw

from media import FILMS, FPS, STATIC_SHOTS, variants
from directors_cut import DARK, CLIP, PORTRAIT, records as director_records
from bridge import records as bridge_records
from model import make_watch, GROUPS
from produce import ASSETS, DOCS, MASTER, font, webp, open_frame

LICENSE = "Recurso original producido para CHRONOS. Uso en el proyecto. Sin licencia abierta declarada."
PROVENANCE = {
    "cgi":"CGI original del modelo ÉON 01 y estudio local .NET.",
    "vector":"Gráfico original del expediente ÉON 01.",
    "texture":"Datos auxiliares originales procedurales, con Python y el estudio local.",
    "glb":"Geometría y materiales originales exportados desde model.py.",
    "video":"CGI original, renderizado cuadro a cuadro y codificado con FFmpeg.",
}


def probe(path):
    return json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-of","json",str(path)]))["streams"]


def validate_glb(path):
    data=path.read_bytes()
    assert struct.unpack_from("<4sII",data)==(b"glTF",2,len(data))
    size,tag=struct.unpack_from("<I4s",data,12)
    assert tag==b"JSON"
    graph=json.loads(data[20:20+size])
    n,tag=struct.unpack_from("<I4s",data,20+size)
    buffer=data[28+size:]
    assert tag==b"BIN\0" and n==len(buffer)==graph["buffers"][0]["byteLength"]
    assert [m["name"] for m in graph["meshes"]]==list(GROUPS)
    assert "KHR_mesh_quantization" in graph["extensionsRequired"]
    options=graph["extensions"]["KHR_materials_variants"]["variants"]
    assert len(options)==6 and len({v["name"] for v in options})==6
    assert all("uri" not in b for b in graph["buffers"])

    for b in graph["bufferViews"]:
        assert b["buffer"]==0 and b["byteOffset"]%4==0 and b["byteOffset"]+b["byteLength"]<=n

    def read(index,components,dtype):
        a=graph["accessors"][index]
        b=graph["bufferViews"][a["bufferView"]]
        item=np.dtype(dtype).itemsize
        stride=b.get("byteStride",components*item)
        assert (a["count"]-1)*stride+item*components<=b["byteLength"]
        values=np.ndarray((a["count"],components),dtype=dtype,buffer=buffer,offset=b["byteOffset"],
                          strides=(stride,item))
        if "min" in a:
            assert np.allclose(values.min(axis=0),a["min"])
            assert np.allclose(values.max(axis=0),a["max"])
        return values

    triangles=vertices=primitives=0
    mapped=Counter()
    for mesh in graph["meshes"]:
        for p in mesh["primitives"]:
            assert p["mode"]==4 and graph["materials"][p["material"]]
            xyz=read(p["attributes"]["POSITION"],3,"<f4")
            normals=read(p["attributes"]["NORMAL"],3,"<i2")
            index=read(p["indices"],1,"<u2")
            assert np.isfinite(xyz).all() and len(normals)==len(xyz)
            assert np.max(index)<len(xyz) and len(index)%3==0
            norm=np.linalg.norm(normals.astype(np.float32)/32767,axis=1)
            assert np.all(np.abs(norm-1)<.005), (mesh["name"],int((norm<.99).sum()))
            assert np.max(np.abs(xyz[:,2]))<.015
            primitives+=1
            triangles+=len(index)//3
            vertices+=len(xyz)
            choices=p.get("extensions",{}).get("KHR_materials_variants",{}).get("mappings",[])
            used=set()
            for option in choices:
                assert graph["materials"][option["material"]]
                assert used.isdisjoint(option["variants"])
                used.update(option["variants"])
                mapped.update(option["variants"])
            assert used.issubset(range(6))

    assert all(mapped[i]>0 for i in range(1,6))
    source=make_watch()
    assert triangles==sum(p.indices.size//3 for p in source.patches)
    glass=np.concatenate([p.positions for p in source.patches if p.group=="crystal"])
    assert np.isclose(np.ptp(glass[:,2]),12.7)
    markers=[p for p in source.patches if p.name=="Applied hour marker"
             and (p.positions[:,2]==np.float32(4.24)).all()]
    assert len(markers)==13
    angles=sorted(int(round(np.degrees(np.arctan2(p.positions.mean(axis=0)[0],
        p.positions.mean(axis=0)[1]))/30))%12 for p in markers)
    assert angles==[0,0,*range(1,12)]
    return {"triangles":triangles,"vertices":vertices,"drawPrimitives":primitives,
            "groups":list(GROUPS),"variants":[v["name"] for v in options]}


def verify_video(path):
    name=path.stem
    _,count,poster=FILMS[name]
    streams=probe(path)
    assert len(streams)==1 and streams[0]["codec_type"]=="video"
    s=streams[0]
    size=(540,720) if name.endswith("-mobile") else (1152,648)
    assert (s["width"],s["height"])==size
    assert s["codec_name"]==("h264" if path.suffix==".mp4" else "vp9")
    assert Fraction(s["avg_frame_rate"])==FPS and s["pix_fmt"]=="yuv420p" and s["color_space"]=="bt709"
    raw=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(path),"-vf",
                                 "scale=64:64:flags=area,format=gray","-f","rawvideo","-threads","1","-"])
    frames=np.frombuffer(raw,np.uint8).reshape(-1,64,64)
    assert len(frames)==count
    delta=np.abs(np.diff(frames.astype(np.int16),axis=0)).mean(axis=(1,2))
    assert (delta>.03).sum()>.55*(count-1) and delta.max()<7, (name,delta.max())
    meta={"frames":count,"fps":FPS,"seconds":round(count/FPS,4),
          "codec":s["codec_name"],"width":size[0],"height":size[1],"audio":False,
          "poster":poster,"fallback":poster,
          "focalPoint":[.52,.59] if name.endswith("-mobile") else [.70,.535] if name in ("origin","final") else [.5,.5]}
    stats={"framesDecoded":count,"deltaMean":round(float(delta.mean()),3),"maxAdjacentDelta":round(float(delta.max()),3)}
    return meta,stats


def mobile_proof():
    im=Image.new("RGB",(900,687),"#0D0F13")
    d=ImageDraw.Draw(im)
    d.text((30,20),"CHRONOS / ÉON 01",fill="#C9A574",font=font(16,"mono"))
    d.text((29,48),"Portrait framing",fill="#EEE8DA",font=font(36,"serif"))
    for x,w,name,label in [
        (28,375,"origin-portrait.webp","Apertura · 375 × 500"),
        (445,390,"final-portrait.webp","Cierre · 390 × 520"),
    ]:
        im.paste(open_frame(ASSETS/"mobile"/name,(w,round(w*4/3))),(x,110))
        d.text((x,644),label,fill="#EEE8DA",font=font(18))
    webp(im,DOCS/"review/mobile-375-390.webp",92)


def pack():
    shots=STATIC_SHOTS | dict(variants()) | {"product/"+name:shot for name,shot in MASTER.items()}
    expected={name+".webp" for name in shots}
    expected|={"product/master-views.webp","product/eon-01.glb","product/chronos-wordmark.svg",
        "product/chronos-emblem.svg","engineering/c01-diagram.svg","engineering/assembly-plate.webp",
        "textures/studio-light.hdr","textures/obsidian-backdrop.webp"}
    mobile={
        "hero/origin-desktop":"mobile/origin-portrait",
        "hero/final-desktop":"mobile/final-portrait",
    }
    for name in (*mobile,*mobile.values()):
        expected.add(name+"-compact.webp")
    for source in ("origin-desktop","heart-macro"):
        expected|={f"textures/{source}-{kind}.png" for kind in ("mask","depth")}
    for surface in ("rubber","titanium"):
        expected|={f"textures/{surface}-{kind}.png" for kind in ("normal","roughness")}
    seq={}
    for name,(_,count,poster) in FILMS.items():
        assert (ASSETS/poster).is_file()
        expected.add(f"video/{name}.mp4")
        if not name.endswith("-mobile"):
            expected.add(f"video/{name}.webm")
            step=4 if name=="layers" else 6
            for i,frame in enumerate(sorted({0,*range(step,count-1,step),count-1})):
                rel=f"sequences/{name}/{i:02d}.webp"
                expected.add(rel)
                seq[rel]=(name,frame,poster)

    added = (director_records() + bridge_records()) if (ASSETS/DARK).exists() else []
    expected.update(r["path"] for r in added)
    director_paths = {r["path"] for r in added}
    actual={p.relative_to(ASSETS).as_posix() for p in ASSETS.rglob("*") if p.is_file()}
    assert actual==expected, {"missing":sorted(expected-actual),"extra":sorted(actual-expected)}
    videos={}
    records=[]
    glb={}
    for rel in sorted(expected-director_paths):
        path=ASSETS/rel
        ext=path.suffix
        record={"path":rel,"url":"/assets/chronos/"+rel,"format":ext[1:],"bytes":path.stat().st_size,
                "sha256":sha256(path.read_bytes()).hexdigest(),"usage":LICENSE}
        assert record["bytes"]>0
        if ext in (".mp4",".webm"):
            kind="video"
            info="Cargar por escena y elegir un codec. Conservar el poster para el estado inicial y el movimiento reducido."
            meta,videos[rel]=verify_video(path)
            record.update(meta)
            if path.stem in ("origin","final"):
                record["mobile"]="video/"+path.stem+"-mobile.mp4"
        elif ext in (".webp",".png"):
            kind="cgi"
            info="Imagen sRGB, mantener proporción y encuadre."
            with Image.open(path) as im:
                im.load()
                assert im.format==("WEBP" if ext==".webp" else "PNG")
                width,height=im.size
                if rel.endswith("-mask.png"):
                    assert im.mode=="L" and im.getextrema()[1]==255
                if rel.endswith("-depth.png"):
                    assert im.mode=="L" and np.ptp(im.getextrema())>60
            key=rel.removesuffix(".webp")
            shot=shots.get(key.removesuffix("-compact"))
            if shot and "-compact" not in rel:
                assert (width,height)==shot.size
            record.update({"width":width,"height":height,"focalPoint":list(shot.center) if shot else [.5,.5]})
            if key in mobile:
                record["mobile"]=mobile[key]+".webp"
            if key.removesuffix("-compact") in mobile and "-compact" in rel:
                record["mobile"]=mobile[key.removesuffix("-compact")]+"-compact.webp"
            if key in (*mobile,*mobile.values()):
                record["fallback"]=key+"-compact.webp"
            if rel.startswith("configurator/"):
                record["fallback"]="product/front.webp" if rel.endswith("front.webp") else "product/rear.webp"
                info="Selección explícita. Mantener la imagen anterior durante la carga."
            if rel.startswith("textures/"):
                kind="texture"
                info="Datos lineales auxiliares. Cargar solo para edición o visor."
                if rel.endswith("obsidian-backdrop.webp"):
                    info="Fondo ambiental sRGB. Usar #080A0D como base."
                elif rel.endswith(("-depth.png","-mask.png")):
                    info="Plano auxiliar de superficies opacas. El zafiro transparente queda fuera de la máscara."
            if rel in ("engineering/assembly-plate.webp","product/master-views.webp"):
                kind="vector"
                info="Lámina rasterizada, mantener proporción y ofrecer descripción textual."
            if rel in seq:
                name,source,poster=seq[rel]
                assert (width,height)==(960,540)
                record.update({"sequence":name,"sourceFrame":source,"timeSeconds":round(source/FPS,4),"fallback":poster})
                info="Muestra ordenada por nombre. Leer timeSeconds y diferir la descarga."
            if rel=="hero/origin-silhouette.webp":
                record["fallback"]="hero/origin-desktop.webp"
            if rel=="engineering/assembly-plate.webp":
                record["fallback"]="engineering/layers.webp"
        elif ext==".svg":
            kind="vector"
            info="Vector autocontenido. Conservar viewBox y alternativa textual."
            root=ET.parse(path).getroot()
            assert root.tag=="{http://www.w3.org/2000/svg}svg"
            allowed={"svg","title","desc","g","text","path","circle","rect"}
            assert all(e.tag.split("}")[-1] in allowed and
                not any(k.startswith("on") or "href" in k for k in e.attrib) for e in root.iter())
            width,height=map(float,root.attrib["viewBox"].split()[2:])
            record.update({"width":int(width),"height":int(height),"focalPoint":[.5,.5]})
            if rel.startswith("engineering/"):
                record["fallback"]="engineering/assembly-plate.webp"
            else:
                record["fallback"]="Texto CHRONOS o emblema omitido si es ornamental"
        elif ext==".hdr":
            kind="texture"
            info="RGBE equirectangular lineal, ambiente opcional para el GLB."
            s=probe(path)[0]
            assert s["codec_name"]=="hdr" and (s["width"],s["height"])==(512,256)
            subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(path),"-f","null","-"],check=True)
            record.update({"width":512,"height":256,"focalPoint":None})
        else:
            kind="glb"
            info="GLB estático con materiales editables. Cargar bajo demanda con ambiente de estudio."
            glb=validate_glb(path)
            record.update(glb)
            record.update({"fallback":"product/quarter.webp","focalPoint":[0,0,0]})
        record.update({"provenance":PROVENANCE[kind],"integration":info})
        records.append(record)

    if added:
        for r in records:
            if r["path"] in ("video/origin.mp4", "video/origin.webm"):
                r["mobile"] = CLIP
            if r["path"] == "hero/origin-desktop.webp":
                r["mobile"] = PORTRAIT
        records.extend(added)
        records.sort(key=lambda r:r["path"])
    for r in records:
        for field in ("fallback","mobile","poster"):
            if field in r and "." in r[field]:
                assert r[field] in expected, (r["path"],field,r[field])
    total=sum(r["bytes"] for r in records)
    manifest={"brand":"CHRONOS","collection":"ÉON 01","fileCount":len(records),"totalBytes":total,
              "root":"/assets/chronos/","files":records}
    (DOCS/"ASSET_MANIFEST.json").write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+"\n",encoding="utf8")
    results={"files":len(records),"bytes":total,"formats":dict(Counter(r["format"] for r in records)),
             "video":videos,"model":glb,"checked":"File integrity, source geometry anchors and all video frames."}
    (DOCS/"review/checks.json").write_text(json.dumps(results,indent=2,ensure_ascii=False)+"\n",encoding="utf8")
    measured_markdown(records,total)
    return results


def measured_markdown(records,total):
    rows=[
        "# Manifiesto técnico","",
        f"**{len(records)} recursos · {total/1024/1024:.2f} MiB** en disco. La transferencia de página depende de la selección y la carga diferida.",
        "",
        "El [manifiesto JSON](ASSET_MANIFEST.json) registra bytes, SHA-256, dimensiones, procedencia, permiso de uso, punto focal y alternativas por archivo.",
        "",
        "| Archivo bajo /assets/chronos/ | Tamaño | Dimensiones y formato | Poster o alternativa |",
        "|---|---:|---|---|",
    ]
    for r in records:
        if "sequence" in r:
            continue
        dims=f'{r["width"]} × {r["height"]}' if "width" in r else f'{r["triangles"]:,} triángulos'
        desc=r.get("codec",r["format"]).upper()
        if "fps" in r:
            desc+=f' · {r["seconds"]:g} s · {r["fps"]} fps'
        rows.append(f'| {r["path"]} | {r["bytes"]/1024:.1f} KiB | {dims} · {desc} | {r.get("fallback","—")} |')
    rows += ["","## Secuencias WebP","","960 × 540 en las secuencias originales. Sapphire usa 1152 × 648. Los índices y tiempos de origen figuran en el JSON.",
             "","| Secuencia | Fotogramas | Tamaño (KiB) |","|---|---:|---:|"]
    for film in ("origin","heart","craft","layers","final","sapphire","bridge"):
        files=[r for r in records if r.get("sequence")==film]
        if not files:
            continue
        rows.append(f'| sequences/{film}/ | {len(files)} | {sum(x["bytes"] for x in files)/1024:.1f} |')
    rows += ["","## Procedencia y uso","",LICENSE,
             "Se produjeron localmente las imágenes, el modelo, los mapas, los videos y el lettering. Las tipografías de sistema se rasterizaron en las láminas.",
             "El modelo editable vive en [production/chronos](../../production/chronos/). Los mapas de normales usan OpenGL +Y. La profundidad relativa aumenta hacia cámara."]
    (DOCS/"ASSET_MANIFEST.md").write_text("\n".join(rows)+"\n",encoding="utf8")


if __name__=="__main__":
    mobile_proof()
    print(json.dumps(pack(),indent=2,ensure_ascii=False))

