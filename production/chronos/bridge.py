"""Craft → Precision bridge: a real camera pull-back from the strap-and-lug macro to the closed watch that opens the exploded view.

The first frame uses the camera of materials/strap-and-lug; the last one uses the camera of layers frame 00, with
the same ÉON 01 geometry. Reproduce: python production/chronos/bridge.py
"""
import argparse
from dataclasses import replace
from hashlib import sha256
import json
from math import exp, log

from PIL import Image

from media import STATIC_SHOTS, layers, mix, ease
from produce import ASSETS, compile_master, open_frame, render_batch, webp

COUNT = 16
SIZE = (1152, 648)
START = STATIC_SHOTS["materials/strap-and-lug"]
END = layers(0)


def camera(t):
    q = ease(t)
    return replace(START, size=SIZE, eye=mix(START.eye, END.eye, q), target=mix(START.target, END.target, q),
                   lens=exp(mix(log(START.lens), log(END.lens), q)), roll=mix(START.roll, END.roll, q),
                   center=mix(START.center, END.center, q), key=mix(START.key, END.key, q),
                   exposure=mix(START.exposure, END.exposure, q), backdrop=END.backdrop, groups=63)


def shots():
    out = {f"sequences/bridge/{i:02}.webp": camera(i / (COUNT - 1)) for i in range(COUNT)}
    # the last pose without strap is layers frame 00; this twin keeps the strap so the two can dissolve
    return out


def render(only=None):
    compile_master()
    todo = shots() if only is None else {k: v for k, v in shots().items() if k in only}
    frames = render_batch(todo, "bridge", 1.0)
    for name, src in frames.items():
        img = open_frame(src)
        img.thumbnail((960, 540), resample=3)
        webp(img, ASSETS/name, 84)


def records():
    result = []
    for name in shots():
        path = ASSETS/name
        with Image.open(path) as im:
            im.load()
            assert im.format == "WEBP" and im.size == (960, 540), name
        i = int(path.stem)
        result.append({"path": name, "url": "/assets/chronos/"+name, "format": "webp", "bytes": path.stat().st_size,
                       "sha256": sha256(path.read_bytes()).hexdigest(), "width": 960, "height": 540,
                       "usage": "Recurso original producido para CHRONOS. Uso en el proyecto.",
                       "provenance": "Malla ÉON 01 compartida, estudio local de CHRONOS, puente Craft → Precision.",
                       "focalPoint": list(shots()[name].center), "sequence": "bridge", "sourceFrame": i,
                       "timeSeconds": round(i / (COUNT - 1) * 2.5, 4), "fallback": "materials/strap-and-lug.webp",
                       "integration": "Craft → Precision. Cargar sólo cerca del final de Craft."})
    return result


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--first", type=int, default=0, help="render only the first N frames (test)")
    a = p.parse_args()
    render(None if not a.first else set(list(shots())[:a.first]))
    if not a.first:
        print(f"Bridge: {len(records())} frames checked.")
