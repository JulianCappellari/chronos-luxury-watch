"""Production plates for the ÉON 01 director's cut."""
import argparse
from dataclasses import replace
from hashlib import sha256
import json
import subprocess

from PIL import Image

from media import HERO, HEART, CATALOG, CATALOG_BACK, FPS, encode, mix, ease
from produce import ASSETS, compile_master, open_frame, render_batch, webp

DARK = "hero/origin-registered-dark.webp"
PORTRAIT = "mobile/origin-cut.webp"
COMPACT = "mobile/origin-cut-compact.webp"
CLIP = "video/origin-cut-mobile.mp4"
PLATE_SIZE = (900, 1080)
PORTRAIT_SHOT = replace(HERO, size=(900, 1600), eye=(21, 13, 90), target=(0, 3.5, 2),
                        lens=.89, roll=-11, center=(.505, .633), key=-44, exposure=.95, masks=0)
TRAVEL_COUNT = 18
CLIP_COUNT = 84
CASES = ("obsidian", "titanium", "champagne")
STRAPS = ("carbon", "umber")


def inspection_shots():
    for m, metal in enumerate(CASES):
        for s, strap in enumerate(STRAPS):
            for name, camera, sign in (("front", CATALOG, 1), ("back", CATALOG_BACK, -1)):
                yield f"inspection/{metal}-{strap}-{name}.webp", replace(
                    camera, size=PLATE_SIZE, eye=(25 * sign, 15, 82 * sign), target=(0, 2, 0),
                    lens=1.17, roll=-10 * sign, center=(.50, .52), titanium=m, strap=s,
                    key=-44 if name == "front" else -35, exposure=1.02,
                    backdrop=2 if metal == "champagne" else 1,
                )


def passage(t):
    """A dolly and camera arc toward the lower aperture of the dial."""
    q = ease(t)
    turn = ease(max(0, (t - .14) / .86))
    return replace(HERO, size=(1152, 648), eye=mix(HERO.eye, HEART.eye, q),
        target=mix(HERO.target, HEART.target, turn),
        roll=mix(HERO.roll, HEART.roll, q), lens=mix(HERO.lens, HEART.lens, turn),
        center=mix(HERO.center, HEART.center, q), key=mix(HERO.key, HEART.key, q),
        exposure=mix(HERO.exposure, 1.00, q), masks=0)


def stills():
    return {
        DARK: replace(HERO, size=(1440, 810), key=-72, exposure=.068, masks=0),
        PORTRAIT: PORTRAIT_SHOT,
        **dict(inspection_shots()),
        **{f"sequences/sapphire/{i:02}.webp": passage(i / (TRAVEL_COUNT-1)) for i in range(TRAVEL_COUNT)},
    }


def render(passage_only=False):
    compile_master()
    shots = stills()
    if passage_only:
        shots = {name: shot for name, shot in shots.items() if name.startswith("sequences/sapphire/")}
    frames = render_batch(shots, "directors-cut-stills", 1.18)
    for name, src in frames.items():
        webp(open_frame(src, shots[name].size), ASSETS/name, 84 if "sequences/" in name else 91)
    if passage_only:
        return
    webp(open_frame(ASSETS/PORTRAIT, (540, 960)), ASSETS/COMPACT, 87)
    motion = {}
    for i in range(CLIP_COUNT):
        t = i / (CLIP_COUNT - 1)
        g = ease(t)
        motion[f"{i:03}"] = replace(PORTRAIT_SHOT, size=(540, 960),
            eye=mix((37, 9, 83), PORTRAIT_SHOT.eye, g),
            roll=mix(-19, PORTRAIT_SHOT.roll, g),
            key=mix(-77, PORTRAIT_SHOT.key, g),
            exposure=mix(.088, PORTRAIT_SHOT.exposure, ease((t-.13)/.75)))
    frames = render_batch(motion, "directors-cut-mobile", 1.0)
    encode(next(iter(frames.values())).parent/"%03d.ppm", ASSETS/CLIP,
           ["-c:v","libx264","-preset","slow","-crf","22","-movflags","+faststart"])


def records():
    """Validate and describe the new assets. The original production pack remains reproducible."""
    assets = stills()
    names = [*assets, COMPACT, CLIP]
    result = []
    for name in names:
        path = ASSETS/name
        pil = path.suffix == ".webp"
        size = assets[name].size if name in assets else (540, 960)
        if pil:
            with Image.open(path) as im:
                im.load()
                assert im.format == "WEBP" and im.size == size, name
        else:
            streams=json.loads(subprocess.check_output(["ffprobe","-v","error","-count_frames","-show_streams",
                "-of","json",str(path)]))["streams"]
            assert len(streams)==1
            v=streams[0]
            assert (v["codec_name"],v["width"],v["height"],v["nb_read_frames"],v["avg_frame_rate"])==(
                "h264",*size,str(CLIP_COUNT),f"{FPS}/1")
        meta = {"path":name,"url":"/assets/chronos/"+name,"format":path.suffix[1:],
                "bytes":path.stat().st_size,"sha256":sha256(path.read_bytes()).hexdigest(),
                "usage":"Recurso original producido para CHRONOS. Uso en el proyecto.",
                "provenance":"Malla ÉON 01 compartida, estudio local de CHRONOS, Director’s Cut.",
                "width":size[0],"height":size[1],"focalPoint":list(assets.get(name,PORTRAIT_SHOT).center),
                "integration":"Director’s Cut. Cargar sólo en el contexto que usa la toma."}
        if name in (PORTRAIT, COMPACT, CLIP):
            meta["focalPoint"] = [.67, .633]
        if name==DARK:
            meta["fallback"]="hero/origin-desktop.webp"
        if name==PORTRAIT:
            meta["fallback"]=COMPACT
        if name==CLIP:
            meta.update(poster=PORTRAIT,fallback=PORTRAIT,codec="h264",fps=FPS,
                        frames=CLIP_COUNT,seconds=CLIP_COUNT/FPS,audio=False)
        if name.startswith("inspection/"):
            meta["fallback"]=name.replace("inspection/","configurator/")
        if name.startswith("sequences/"):
            i=int(path.stem)
            meta.update(sequence="sapphire",sourceFrame=i,timeSeconds=round(i/(TRAVEL_COUNT-1)*2.5,4),
                        fallback="movement/heart-macro.webp")
        result.append(meta)
    return result


if __name__=="__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--passage-only", action="store_true")
    render(parser.parse_args().passage_only)
    print(f"Director’s cut: {len(records())} media files checked.")
