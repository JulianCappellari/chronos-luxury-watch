"""Typography, provenance-free studio lighting, material maps and technical plates."""
from math import pi
from pathlib import Path
from xml.sax.saxutils import escape

import numpy as np
from PIL import Image, ImageDraw, ImageOps

from media import LAYER
from model import FONT, emblem_lines
from produce import ASSETS,DOCS,font,webp,open_frame

PALETTE={
    "Obsidian":"#080A0D","Deep graphite":"#191D23","Gunmetal":"#353C45",
    "Titanium":"#969FA8","Champagne":"#C9A574","Ivory":"#EEE8DA","Ruby":"#773444"
}
IVORY=PALETTE["Ivory"]
GOLD=PALETTE["Champagne"]
GRAY="#A4A9AD"


def svg(path,title,description,w,h,body):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img">'
                    f'<title>{escape(title)}</title><desc>{escape(description)}</desc>{body}</svg>\n',encoding="utf8")


def paths(strokes,x,y,sx,sy):
    return "".join('<path d="'+" ".join(
        f"{'M' if i==0 else 'L'}{x+u*sx:.3f} {y-v*sy:.3f}" for i,(u,v) in enumerate(stroke))+'"/>'
        for stroke in strokes)


def wordmarks():
    word='<g fill="none" stroke="currentColor" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round">'
    word+="".join(paths(FONT[c],7+i*49,62,35,51) for i,c in enumerate("CHRONOS"))+"</g>"
    crest='<g fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">'
    crest+=paths(emblem_lines(),47,39,24,24)+"</g>"
    word=word.replace('stroke="currentColor"',f'stroke="{IVORY}"')
    crest=crest.replace('stroke="currentColor"',f'stroke="{GOLD}"')
    svg(ASSETS/"product/chronos-wordmark.svg","CHRONOS","Custom CHRONOS lettering matching the dial",350,76,word)
    svg(ASSETS/"product/chronos-emblem.svg","CHRONOS orbital emblem","Three nested open angular orbits",94,74,crest)


def texture_maps():
    dest=ASSETS/"textures"
    dest.mkdir(parents=True,exist_ok=True)
    y,x=np.mgrid[0:512,0:512]/512
    surfaces={
        "rubber": .14*np.sin(2*pi*(x*79+y*57))+.13*np.sin(2*pi*x*61)*np.cos(2*pi*y*69)
                  +.067*np.cos(2*pi*(x*133-y*181)),
        "titanium": .39*np.sin(2*pi*x*98+.36*np.sin(2*pi*y*5))+.22*np.sin(2*pi*(x*129+y*2))
                    +.09*np.sin(2*pi*(x*193-y*4))
    }
    for label,height in surfaces.items():
        dx=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))*.16
        dy=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))*.16
        n=np.stack((-dx,dy,np.ones_like(height)),axis=-1)
        n/=np.linalg.norm(n,axis=-1,keepdims=True)
        Image.fromarray(np.round((n+1)*127.5).astype(np.uint8)).save(dest/(label+"-normal.png"),optimize=True)
        rough=.68 if label=="rubber" else .32
        Image.fromarray(np.round((rough + .090*height)*255).astype(np.uint8)).save(dest/(label+"-roughness.png"),optimize=True)
    xx,yy=np.meshgrid(np.linspace(-1,1,1440),np.linspace(-1,1,900))
    strength=np.exp(-3.3*((xx-.27)**2+yy**2*.87))
    linear=np.stack((10+14*strength,11+17*strength,15+22*strength),axis=-1)
    webp(Image.fromarray(np.round(linear).astype(np.uint8)),dest/"obsidian-backdrop.webp",87)


def hdr():
    # Analytic reflection environment for viewers that support RGBE equirectangular maps.
    w,h=512,256
    u,v=np.meshgrid((np.arange(w)+.5)/w,(np.arange(h)+.5)/h)
    a=(u-.5)*2*pi
    e=(.5-v)*pi
    ray=np.stack((np.cos(e)*np.cos(a),np.sin(e),np.cos(e)*np.sin(a)),axis=-1)
    colors=np.broadcast_to([.043,.051,.062],(h,w,3)).copy()
    cards=[
        ((-.58,.70,.58),(.77,.90,1.0),.26,.54,4.1),
        ((.74,-.36,.67),(1,.79,.58),.43,.46,1.45),
        ((.45,.76,-.45),(.80,.88,1),.14,.55,4.6),
        ((-.83,-.13,-.39),(.60,.76,1),.10,.69,1.8),
    ]
    for direction,color,wide,tall,strength in cards:
        d=np.asarray(direction)
        d/=np.linalg.norm(d)
        r=np.cross([0,1,0],d)
        r/=np.linalg.norm(r)
        up=np.cross(d,r)
        z=np.maximum(ray@d,.008)
        x,y=np.abs(ray@r)/z,np.abs(ray@up)/z
        panel=np.exp(-.69*((x/wide)**6+(y/tall)**6))*(ray@d>0)
        colors+=panel[:,:,None]*np.asarray(color)*strength
    mx=colors.max(axis=2)
    mantissa,exponent=np.frexp(mx)
    rgb=np.floor(colors*(256*mantissa/mx)[:,:,None]).astype(np.uint8)
    data=np.dstack((rgb,(exponent+128).astype(np.uint8)))
    dst=ASSETS/"textures/studio-light.hdr"
    with dst.open("wb") as file:
        file.write(f"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y {h} +X {w}\n".encode("ascii"))
        for row in data:
            file.write(bytes((2,2,w>>8,w&255)))
            for channel in row.T:
                for values in np.array_split(channel,5):
                    file.write(bytes((len(values),)))
                    file.write(values.tobytes())


def title(image,eyebrow,name,detail=None):
    d=ImageDraw.Draw(image)
    d.text((55,35),eyebrow,fill=GOLD,font=font(19,"mono"))
    d.text((53,64),name,fill=IVORY,font=font(54,"serif"))
    if detail:
        d.text((56,137),detail,fill=GRAY,font=font(19))
    d.line((55,178,image.width-55,178),fill="#353C45")


def moodboard():
    im=Image.new("RGB",(1600,1100),"#0D0F13")
    title(im,"CHRONOS  /  ÉON 01","Dark precision","Cool edges. Warm mechanics. Obsidian negative space.")
    tiles=[
        ("hero/origin-desktop.webp",(55,205,872,660),(.72,.51),"The opening"),
        ("movement/heart-macro.webp",(890,205,1545,508),(.53,.56),"Illuminated mechanics"),
        ("materials/crown-titanium.webp",(890,526,1545,838),(.68,.49),"Brushed and polished"),
        ("materials/strap-and-lug.webp",(55,678,872,838),(.53,.56),"Molded rubber"),
    ]
    draw=ImageDraw.Draw(im)
    for image,box,anchor,label in tiles:
        x0,y0,x1,y1=box
        rendering=ImageOps.fit(open_frame(ASSETS/image),(x1-x0,y1-y0),Image.Resampling.LANCZOS,centering=anchor)
        im.paste(rendering,(x0,y0))
        draw.rectangle((x0+13,y1-42,x0+30+draw.textlength(label,font=font(17)),y1-14),fill="#0B0E12")
        draw.text((x0+21,y1-40),label,font=font(17),fill=IVORY)
    width=193
    for i,(label,hexcolor) in enumerate(PALETTE.items()):
        x=55+214*i
        draw.rectangle((x,885,x+width,980),fill=hexcolor,outline="#34383E")
        draw.text((x,994),label,fill=IVORY,font=font(18))
        draw.text((x,1022),hexcolor.upper(),fill=GRAY,font=font(17,"mono"))
    webp(im,DOCS/"review/moodboard.webp",92)


def svg_text(x,y,label,size=20,color=IVORY,style="sans-serif",extra=""):
    return f'<text x="{x}" y="{y}" fill="{color}" font-family="{style}" font-size="{size}" {extra}>{escape(label)}</text>'


def diagram():
    w,h=1440,930
    head='<rect width="1440" height="930" fill="#101319"/>'
    head+=svg_text(64,57,"CHRONOS / ÉON 01",20,GOLD,"monospace")
    head+=svg_text(61,116,"The architecture of C01",53,IVORY,"Georgia, serif")
    head+=svg_text(64,155,"Esquema funcional de un calibre conceptual",20,GRAY)
    head+='<path d="M64 191h1312M64 828h1312" stroke="#353C45"/>'
    diagram='<g fill="none" stroke="#747C86" stroke-width="1.5">'
    diagram+='<circle cx="724" cy="520" r="256"/><circle cx="724" cy="520" r="237"/>'
    diagram+='<circle cx="724" cy="520" r="268" stroke="#353C45" stroke-dasharray="2 8"/>'
    diagram+='<path d="M724 236v569M439 520h569" stroke="#3D4650" stroke-dasharray="5 8"/>'
    diagram+='<path d="M977 489h25q10 0 10 10v42q0 9-10 9h-25"/>'
    diagram+='<path d="M529 349Q572 290 658 292Q784 269 853 342Q953 331 951 457Q937 516 884 497Q832 451 793 458Q747 442 727 411Q679 365 641 366Q569 417 529 349Z" fill="#24252A" stroke="#A07E58"/>'
    diagram+='<path d="M595 625q51-56 108 5l-16 16q-47-29-80 6z" fill="#353C45"/>'
    diagram+='</g>'
    def point(x,y): return 724+12.0*x,520-12.0*y
    axes=[
        (*point(-5.74,5.25),75,36,"#9EA8B4"),
        (*point(10.42,-2.13),39,26,GOLD),
        (*point(6.37,-7.08),36,24,GOLD),
        (*point(1.18,-9.33),30,20,GOLD),
        (*point(-1.58,-5.05),22,16,"#9EA8B4"),
        (*point(-5.72,-8.23),51,12,GOLD),
    ]
    for cx,cy,r,teeth,c in axes:
        diagram+=f'<g fill="none" stroke="{c}" stroke-width="1.5"><circle cx="{cx}" cy="{cy}" r="{r}"/>'
        diagram+=f'<circle cx="{cx}" cy="{cy}" r="{r-8}"/><circle cx="{cx}" cy="{cy}" r="4" fill="#773444"/>'
        for i in range(teeth):
            diagram+=f'<path d="M{cx} {cy-r+4}v-9" transform="rotate({i*360/teeth:.4f} {cx} {cy})"/>'
        diagram+="</g>"
    diagram+='<path d="M667 520Q725 433 821 480" fill="none" stroke="#C9A574" stroke-width="1.75" stroke-dasharray="5 6"/>'
    mapping=[
        ("01","Barrilete","Energía almacenada",65,359,axes[0][:2],435),
        ("02","Corona","Cuerda y puesta en hora",1085,403,(1004,519),1051),
        ("03","Tren","Ruedas de transmisión",1085,568,axes[2][:2],1023),
        ("04","Escape","Entrega de energía",1085,718,axes[4][:2],974),
        ("05","Volante","Órgano regulador",65,694,axes[5][:2],448),
    ]
    for n,label,line,x,y,(u,v),elbow in mapping:
        anchor=x+269 if x<600 else x-20
        diagram+=f'<path d="M{anchor} {y+9}H{elbow}L{u} {v}" fill="none" stroke="#A48C6D" stroke-width="1.3"/>'
        diagram+=f'<circle cx="{u}" cy="{v}" r="3.6" fill="{GOLD}"/>'
        diagram+=svg_text(x,y,n,18,GOLD,"monospace")
        diagram+=svg_text(x+39,y+1,label,26)
        diagram+=svg_text(x+39,y+30,line,18,GRAY)
    footer=svg_text(64,877,"Planta editorial · Órganos distribuidos en varios planos",18,GRAY)
    footer+=svg_text(1376,877,"C01 / ESTUDIO DE ARQUITECTURA",17,GOLD,"monospace",'text-anchor="end"')
    svg(ASSETS/"engineering/c01-diagram.svg","Arquitectura conceptual del C01",
        "Ilustración de barrilete, corona, tren, escape y volante. Las piezas pertenecen a planos distintos.",w,h,head+diagram+footer)


def assembly_plate():
    image=Image.new("RGB",(1740,1310),"#0D0F13")
    title(image,"CHRONOS  /  CAL. C01","Assembly study","Apertura conceptual sobre el eje del movimiento.")
    picture=ImageOps.contain(open_frame(ASSETS/"engineering/layers.webp"),(1630,890),Image.Resampling.LANCZOS)
    pastetop=204
    left=(image.width-picture.width)//2
    image.paste(picture,(left,pastetop))
    d=ImageDraw.Draw(image)
    eye=np.asarray(LAYER.eye,dtype=float)
    front=np.asarray(LAYER.target,dtype=float)-eye
    front/=np.linalg.norm(front)
    right=np.cross(front,[0,1,0])
    right/=np.linalg.norm(right)
    up=np.cross(right,front)
    a=np.deg2rad(LAYER.roll)
    right,up=right*np.cos(a)+up*np.sin(a),up*np.cos(a)-right*np.sin(a)

    def project(point):
        p=np.asarray(point)-eye
        scale=LAYER.lens*picture.height/(p@front)
        return (left+picture.width*LAYER.center[0]+scale*(p@right),
                pastetop+picture.height*LAYER.center[1]-scale*(p@up))

    parts=[
        ("01","Zafiro frontal",(0,11,6.05+29*1.55),90),
        ("02","Agujas",(0,1,5.02+29*1.07),357),
        ("03","Esfera",(-7,-8,3.84+29*.66),624),
        ("04","Calibre",(0,-4.8,2.8+29*.02),891),
        ("05","Caja",(8,-12,2.5-29*.65),1158),
        ("06","Zafiro trasero",(14.7,2.4,-6.35-29*1.23),1425),
    ]
    for number,label,point,x in parts:
        tx,ty=project(point)
        d.line((x+4,1130,x+4,1070,tx,ty),fill="#9B805E",width=1)
        d.ellipse((tx-4,ty-4,tx+4,ty+4),fill=GOLD)
        d.text((x,1142),number,font=font(18,"mono"),fill=GOLD)
        d.text((x,1170),label,font=font(29,"serif"),fill=IVORY)
    d.line((55,1228,1685,1228),fill="#353C45")
    d.text((55,1251),"Posiciones según el modelo compartido · sin cotas de montaje ni tolerancias",fill=GRAY,font=font(20))
    webp(image,ASSETS/"engineering/assembly-plate.webp",92)


if __name__=="__main__":
    wordmarks()
    texture_maps()
    hdr()
    moodboard()
    diagram()
    assembly_plate()


