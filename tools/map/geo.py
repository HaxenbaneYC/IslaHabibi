import sys,math,subprocess,concurrent.futures as cf,os,numpy as np,cv2
TMS={'coastline_3857':'g','terrain_3857':'g'}
def ll(lon,lat,z):
    n=2**z;return ((lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
def get(layer,z,x,y,ext):
    p=f'tiles/{layer}_{z}_{x}_{y}.{ext}'
    if not os.path.exists(p) or os.path.getsize(p)<100:
        subprocess.run(['curl','-sS','-f','--max-time','40','--retry','2','-o',p,f'https://tiles.maps.eox.at/wmts/1.0.0/{layer}/default/{TMS.get(layer,'GoogleMapsCompatible')}/{z}/{y}/{x}.{ext}'],stderr=subprocess.DEVNULL)
    im=cv2.imread(p,cv2.IMREAD_UNCHANGED) if os.path.exists(p) else None
    return x,y,im
def mosaic(layer,bbox,z,ext,out):
    W,S,E,N=bbox;x0,y0=ll(W,N,z);x1,y1=ll(E,S,z)
    X=range(int(x0),int(x1)+1);Y=range(int(y0),int(y1)+1);ch=4 if ext=='png' else 3
    M=np.zeros((len(Y)*256,len(X)*256,ch),np.uint8);miss=0
    with cf.ThreadPoolExecutor(6) as ex:
        for x,y,im in ex.map(lambda t:get(layer,z,*t,ext),[(x,y) for x in X for y in Y]):
            if im is None: miss+=1;continue
            if im.ndim==2: im=cv2.cvtColor(im,cv2.COLOR_GRAY2BGR)
            if im.shape[2]!=ch: im=cv2.cvtColor(im,cv2.COLOR_BGR2BGRA) if ch==4 else im[:,:,:3]
            M[(y-Y[0])*256:(y-Y[0]+1)*256,(x-X[0])*256:(x-X[0]+1)*256]=im
    c=M[int((y0-Y[0])*256):int((y1-Y[0])*256),int((x0-X[0])*256):int((x1-X[0])*256)]
    cv2.imwrite(out,c);print(out,c.shape,'tiles',len(X)*len(Y),'missing',miss)
os.makedirs('tiles',exist_ok=True)
SI=(125.84,9.58,126.24,10.18); PH=(116.0,4.8,128.4,19.6)


A={'siw':((124.945, 8.5263, 127.145, 11.2083), 10),'enw':((118.29, 9.8517, 120.49, 12.5222), 10),'cew':((122.84, 8.973, 125.04, 11.6513), 10),'gu':((49.45, 18.3093, 61.45, 31.722), 8),'en':((119.22,10.98,119.56,11.3932),13),'ce':((123.78,10.12,124.10,10.5096),13),'si':((125.84,9.62,126.25,10.12),13),'ae':((54.35,23.95,56.55,26.42),11),'ph':((116.3,4.7,128.3,19.2),8),'fl':((48,-3,134,36),5)}
if __name__=='__main__':
    import sys
    for k,(b,z) in A.items():
        if k not in sys.argv[1:]: continue
        mosaic('s2cloudless-2024_3857',b,z,'jpg',f'{k}2.png');mosaic('terrain_3857',b,z,'jpg',f'{k}2_t.png')
