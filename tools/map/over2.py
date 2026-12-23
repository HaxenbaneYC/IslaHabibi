import math,cv2,numpy as np,pathlib,re
from geo import A
from over_parts import cloud,boat,PLANE
from playwright.sync_api import sync_playwright
P=dict(DXB=(55.3657,25.2532),CEB=(123.9794,10.3075),ENI=(119.4161,11.2025),IAO=(126.0140,9.8591),GL=(126.1567,9.7847))
def proj(k,W):
    (a,b,c,d),_=A[k];my=lambda t:math.asinh(math.tan(math.radians(t)));s=W/(c-a)
    return lambda lo,la:((lo-a)*s,(my(d)-my(la))*s*180/math.pi)
def gc(p,q,n=90):
    v=lambda lo,la:np.array([math.cos(math.radians(la))*math.cos(math.radians(lo)),math.cos(math.radians(la))*math.sin(math.radians(lo)),math.sin(math.radians(la))])
    a,b=v(*p),v(*q);w=math.acos(a@b);o=[]
    for t in np.linspace(0,1,n):
        r=(math.sin((1-t)*w)*a+math.sin(t*w)*b)/math.sin(w);o.append((math.degrees(math.atan2(r[1],r[0])),math.degrees(math.asin(r[2]))))
    return o
def dash(d,col='#fff',w=12,g=28): return f'<path d="{d}" stroke="#0a2c44" stroke-width="{w+3}" opacity=".32" fill="none" stroke-dasharray="4 {g}" stroke-linecap="round" transform="translate(4,8)"/><path d="{d}" stroke="{col}" stroke-width="{w}" fill="none" stroke-dasharray="4 {g}" stroke-linecap="round"/>'
def arc(p,q,b): 
    mx,my=(p[0]+q[0])/2,(p[1]+q[1])/2;dx,dy=q[0]-p[0],q[1]-p[1];return f'M{p[0]:.0f} {p[1]:.0f}Q{mx-dy*b:.0f} {my+dx*b:.0f} {q[0]:.0f} {q[1]:.0f}'
plane=lambda x,y,r,s:f'<g transform="translate({x:.0f},{y:.0f}) rotate({r:.0f}) scale({s})">{PLANE}</g>'
dot=lambda p,r=1:f'<circle cx="{p[0]:.0f}" cy="{p[1]:.0f}" r="{21*r}" fill="#fff"/><circle cx="{p[0]:.0f}" cy="{p[1]:.0f}" r="{11*r}" fill="#ff5d8f"/>'
pin=lambda p,s=1:f'<div class="pin" style="left:{p[0]:.0f}px;top:{p[1]:.0f}px;transform:translate(-50%,-100%) scale({s})"><b></b><i style="background-image:url(him.png)"></i><i style="background-image:url(her.png)"></i></div>'
def lab(x,y,t,n='',s=1,al='0'): return f'<div class="lab" style="left:{x:.0f}px;top:{y:.0f}px;transform:translate({al},-50%) scale({s})">{f"<em>{n}</em>" if n else ""}{t}</div>'
V={}
q=proj('si',1700);i,g=q(*P['IAO']),q(*P['GL']);r=arc((0,i[1]-150),i,.06)
V['1-siargao']=('si',1700,2105,dash(r)+dash(arc(i,g,-.1),'#ff8db2')+dot(i)+boat(1470,640,.85,-8)+boat(215,1500,.75,10)+boat(1330,1850,.7,-4)+plane(i[0]*.46,i[1]-84,103,1.4)+cloud(1420,210,1.45)+cloud(190,260,1.15)+cloud(1100,1960,1.0),pin(g)+lab(i[0]+110,470,'Siargao',s=1.1,al='-50%'))
q=proj('ae',1700);D=q(*P['DXB']);t=[q(*p) for p in gc(P['DXB'],P['CEB'],400)];t=[p for p in t if p[0]<1760];d='M'+'L'.join(f'{a:.0f} {b:.0f}' for a,b in t);m=t[int(len(t)*.66)];n=t[int(len(t)*.66)+1]
V['2-dubai']=('ae',1700,2109,dash(d)+dot(D)+boat(330,760,.85,-6)+boat(1180,260,.7,8)+plane(m[0],m[1],math.degrees(math.atan2(n[1]-m[1],n[0]-m[0]))+90,1.5)+cloud(260,250,1.35)+cloud(1290,1880,1.2),pin(D)+lab(D[0]-250,D[1]+150,'Dubai',s=1.1,al='-50%'))
q=proj('ph',1700);c,e,i=q(*P['CEB']),q(*P['ENI']),q(*P['IAO']);t=[q(*p) for p in gc(P['DXB'],P['CEB'],900)];t=[p for p in t if p[0]>-60];d='M'+'L'.join(f'{a:.0f} {b:.0f}' for a,b in t);m=t[int(len(t)*.36)];n=t[int(len(t)*.36)+1]
V['3-philippines']=('ph',1700,2105,dash(d)+dash(arc(c,e,.16),'#ff8db2')+dash(arc(c,i,-.3),'#ffd36b')+dot(c)+dot(e)+dot(i)+plane(m[0],m[1],math.degrees(math.atan2(n[1]-m[1],n[0]-m[0]))+90,1.25)+boat(1430,480,.75,-8)+boat(330,1800,.65,8)+cloud(260,250,1.3)+cloud(1500,250,1.15)+cloud(1540,1880,1.1),lab(c[0]+22,c[1]-92,'Cebu','1',.82,'-10%')+lab(e[0]-30,e[1]+92,'El Nido','2',.82,'-62%')+lab(i[0]-60,i[1]+86,'Siargao','3',.82,'-30%'))
q=proj('fl',2600);t=[q(*p) for p in gc(P['DXB'],P['CEB'])];d='M'+'L'.join(f'{a:.0f} {b:.0f}' for a,b in t);m,n=t[46],t[47]
V['4-the-flight']=('fl',2600,1259,dash(d)+dot(t[0])+dot(t[-1])+plane(m[0],m[1],math.degrees(math.atan2(n[1]-m[1],n[0]-m[0]))+90,1.3)+cloud(560,900,1.0)+cloud(1180,1080,.9),pin(t[0],.74)+lab(t[0][0],t[0][1]+72,'Dubai',s=.7,al='-50%')+lab(t[-1][0]+30,t[-1][1]-70,'Cebu',s=.7,al='-30%'))
css='''*{box-sizing:border-box;margin:0}.p{position:relative;overflow:hidden;background-size:100% 100%}svg{position:absolute;inset:0}.pin{position:absolute;transform-origin:50% 100%;display:flex;padding-bottom:44px}.pin i{position:relative;width:210px;height:210px;border-radius:50%;border:13px solid #fff;background:#ffe9d6 center/118% no-repeat;box-shadow:0 14px 30px rgba(0,30,50,.45)}.pin i+i{margin-left:-46px}.pin b{position:absolute;left:50%;bottom:0;transform:translateX(-50%);border:46px solid transparent;border-top:92px solid #fff;border-bottom:0}
.lab{position:absolute;white-space:nowrap;font:700 70px Poppins,Arial,sans-serif;color:#0b2f45;background:rgba(255,255,255,.94);border-radius:60px;padding:10px 40px;display:flex;align-items:center;gap:22px;box-shadow:0 10px 26px rgba(0,30,50,.35)}.lab em{font-style:normal;background:#ff5d8f;color:#fff;width:84px;height:84px;border-radius:50%;display:grid;place-items:center;margin-left:-28px}'''
with sync_playwright() as pw:
    b=pw.chromium.launch()
    for nme,(k,W,H,s,h) in V.items():
        pathlib.Path('o.html').write_text(f'<meta charset=utf8><style>{css}</style><div class=p style="width:{W}px;height:{H}px;background-image:url({k}_map.png)"><svg viewBox="0 0 {W} {H}" width="{W}" height="{H}">{s}</svg>{h}</div>')
        pg=b.new_page(viewport={'width':W,'height':H});pg.goto('file:///home/claude/maptest/o.html');pg.wait_for_timeout(400);pg.screenshot(path=f'map-{nme}.jpg',type='jpeg',quality=88);pg.close()
    b.close()
a=[cv2.imread(f'map-{x}.jpg') for x in list(V)[:3]];cv2.imwrite('l4.jpg',np.hstack([cv2.resize(x,(800,990),interpolation=cv2.INTER_AREA) for x in a]))
