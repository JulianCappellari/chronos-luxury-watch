"""Export the shared master as a compact, editable, self-contained glTF binary."""
from collections import defaultdict
import json
import struct

import numpy as np

from model import MATERIALS, GROUPS, MATERIAL_VARIANTS, STRAP_VARIANTS, make_watch
from produce import ASSETS


def export_glb(watch, path):
    blob = bytearray()
    accessors, views = [], []
    materials, meshes, nodes = [], [], []
    groups = defaultdict(list)
    for patch in watch.patches:
        groups[patch.group,patch.material].append(patch)

    def store(array, target, component, kind, bounds=False):
        offset=len(blob)
        blob.extend(array.tobytes())
        length=len(blob)-offset
        blob.extend(b"\0"*((-length)%4))
        view = {"buffer":0,"byteOffset":offset,"byteLength":length,"target":target}
        views.append(view)
        accessor={"bufferView":len(views)-1,"componentType":component,"count":len(array),"type":kind}
        if component==5122 and kind=="VEC3":
            view["byteStride"]=8
            accessor["normalized"]=True
        if bounds:
            accessor["min"]=array.min(axis=0).tolist()
            accessor["max"]=array.max(axis=0).tolist()
        accessors.append(accessor)
        return len(accessors)-1

    def material(name, title=None, rgb=None):
        color,metal,rough,finish=MATERIALS[name]
        pbr={"baseColorFactor":[*(rgb or color),1.0],"metallicFactor":metal,"roughnessFactor":rough}
        data={"name":title or name,"pbrMetallicRoughness":pbr,"doubleSided":True}
        if finish==6:
            data["extensions"]={"KHR_materials_transmission":{"transmissionFactor":.98},
                                "KHR_materials_ior":{"ior":1.76}}
        materials.append(data)
        return len(materials)-1

    base = {name: material(name) for name in MATERIALS}
    options = [
        (f"{case}-{strap}",cd | sd) for case,cd in MATERIAL_VARIANTS.items()
        for strap,sd in STRAP_VARIANTS.items()
    ]
    color_materials = {}
    for variant, updates in options:
        for name,rgb in updates.items():
            if (name,rgb) not in color_materials:
                color_materials[name,rgb]=material(name,f"{name} · {variant}",rgb)

    def primitives(group, label):
        parts=groups.get((group,label), [])
        if not parts:
            return
        # Keep each WebGL index buffer 16-bit. Duplicate shared patch borders once per material bucket.
        chunks=[[]]
        count=0
        for patch in parts:
            if count+len(patch.positions)>65000:
                chunks.append([])
                count=0
            chunks[-1].append(patch)
            count+=len(patch.positions)
        for patches in chunks:
            positions=np.vstack([p.positions for p in patches])
            normals=np.vstack([p.normals for p in patches])
            starts=np.cumsum([0]+[len(p.positions) for p in patches[:-1]])
            fs=np.concatenate([p.indices.reshape(-1)+start for start,p in zip(starts,patches)]).astype(np.int32)
            # Canonicalize near-coincident coordinates while retaining intentional material and normal seams.
            ps=np.round(positions*10000).astype(np.int32)
            ns=np.round(np.clip(normals,-1,1)*32767).astype(np.int32)
            data,inv=np.unique(np.column_stack((ps,ns)),axis=0,return_inverse=True)
            pos=(data[:,:3]*1e-7).astype("<f4")
            normal=np.column_stack((data[:,3:],np.zeros(len(data),dtype=np.int32))).astype("<i2")
            fs=inv[fs].astype("<u2")
            prim={"attributes":{"POSITION":store(pos,34962,5126,"VEC3",True),
                                "NORMAL":store(normal,34962,5122,"VEC3")},
                  "indices":store(fs,34963,5123,"SCALAR"),"material":base[label],"mode":4}
            mapping=defaultdict(list)
            for index,(_,overrides) in enumerate(options):
                if label in overrides:
                    mapping[color_materials[label,overrides[label]]].append(index)
            if mapping:
                prim["extensions"]={"KHR_materials_variants":{"mappings":[
                    {"material":index,"variants":variants} for index,variants in sorted(mapping.items())
                ]}}
            yield prim

    for group in GROUPS:
        ps=[p for label in MATERIALS for p in primitives(group,label)]
        meshes.append({"name":group,"primitives":ps,"extras":{"namedComponents":sorted(
            {p.name for p in watch.patches if p.group==group})}})
        nodes.append({"name":group,"mesh":len(meshes)-1})
    gltf={
        "asset":{"version":"2.0","generator":"CHRONOS ÉON 01 studio","extras":{
            "license":"Original project asset. Cleared for CHRONOS project use.",
            "units":"metres","mechanism":"Concept CGI. The CAD and rate have not been validated."}},
        "scene":0,"scenes":[{"nodes":list(range(len(nodes)))}],"nodes":nodes,"meshes":meshes,"materials":materials,
        "accessors":accessors,"bufferViews":views,"buffers":[{"byteLength":len(blob)}],
        "extensionsUsed":["KHR_mesh_quantization","KHR_materials_transmission","KHR_materials_ior","KHR_materials_variants"],
        "extensionsRequired":["KHR_mesh_quantization"],
        "extensions":{"KHR_materials_variants":{"variants":[{"name":name} for name,_ in options]}}
    }
    manifest=json.dumps(gltf,separators=(",",":"),ensure_ascii=False).encode("utf-8")
    manifest+=b" "*((-len(manifest))%4)
    payload=(struct.pack("<I4s",len(manifest),b"JSON")+manifest+
             struct.pack("<I4s",len(blob),b"BIN\0")+blob)
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(struct.pack("<4sII",b"glTF",2,len(payload)+12)+payload)
    return {"bytes":path.stat().st_size,"triangles":sum(p.indices.size//3 for p in watch.patches),
            "drawPrimitives":sum(len(mesh["primitives"]) for mesh in meshes),"materials":len(materials)}


if __name__=="__main__":
    print(export_glb(make_watch(),ASSETS/"product/eon-01.glb"))

