"""Close-up study for the Heart macro (movement/heart-macro): shadow-raster resolution and supersampling.

Renders the same ÉON 01 shot as variants and writes full-size crops for side-by-side review.
Reproduce: python production/chronos/macro_study.py [--apply]
--apply writes the adopted variant (d-vol48: 2x supersampling, 48-unit shadow raster) over movement/heart-macro.webp.
"""
import sys
import os
from pathlib import Path

import numpy as np
from PIL import Image

from media import STATIC_SHOTS
from produce import ASSETS, ROOT, compile_master, open_frame, render_batch, webp

OUT = ROOT/"docs/visual-review/craft-precision/macro"
SHOT = STATIC_SHOTS["movement/heart-macro"]
# (name, render scale, shadow volume in world units or None for the studio default)
VARIANTS = [("a-base", 1.0, None), ("b-supersample", 2.0, None), ("c-vol64", 2.0, 64), ("d-vol48", 2.0, 48)]


def run():
    compile_master()
    OUT.mkdir(parents=True, exist_ok=True)
    for name, scale, volume in VARIANTS:
        if volume: os.environ["CHRONOS_SHADOW_VOLUME"] = str(volume)
        else: os.environ.pop("CHRONOS_SHADOW_VOLUME", None)
        path = render_batch({name: SHOT}, "macro-"+name, scale)[name]
        img = open_frame(path, SHOT.size)
        img.save(OUT/f"{name}.png")
    os.environ.pop("CHRONOS_SHADOW_VOLUME", None)
    ref = np.asarray(Image.open(ASSETS/"movement/heart-macro.webp").convert("RGB"), dtype=np.int16)
    base = np.asarray(Image.open(OUT/"a-base.png").convert("RGB"), dtype=np.int16)
    if "--apply" in sys.argv:
        webp(Image.open(OUT/"d-vol48.png").convert("RGB"), ASSETS/"movement/heart-macro.webp", 91)
        print("applied d-vol48 to movement/heart-macro.webp")
    print("a-base vs shipped asset: mean abs diff", float(np.abs(ref-base).mean()))


if __name__ == "__main__":
    run()
