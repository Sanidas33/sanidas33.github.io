import numpy as np, gzip, shutil, os, sys
from PIL import Image
O='/home/claude/sanidas33.github.io/assets/home/model/'; os.makedirs(O,exist_ok=True)
R='/home/claude/render/'
def den(a):
    import pyoidn
    return np.asarray(pyoidn.denoise(np.ascontiguousarray(a),hdr=True,filter_type='RT'))
def _old(a):
    try:
        import pyoidn; from pyoidn import denoise
        return denoise_lm(a)
    except Exception as e: print('no denoise',repr(e)[:80]); return a
def denoise_lm(a):
    import pyoidn as o
    a=np.ascontiguousarray(a.astype(np.float32)); out=np.zeros_like(a)
    r=o.denoise(a,hdr=True) if callable(getattr(o,'denoise',None)) else None
    return np.asarray(r) if r is not None else out
def tone(x,k):                       # gentle shoulder so sunlit steel and stone keep detail
    x=x*k; return np.where(x<.6,x,.6+.4*(1-np.exp(-(x-.6)/.4)))
def srgb(x): x=np.clip(x,0,1); return np.where(x<.0031308,x*12.92,1.055*x**(1/2.4)-.055)
def save(x,n,q,size=None):
    im=Image.fromarray((srgb(x)*255+.5).astype(np.uint8))
    if size: im=im.resize(size,Image.LANCZOS)
    im.save(O+n,quality=q,method=6); print(n,im.size,os.path.getsize(O+n)//1024,'KB')
m=np.load(R+'b_main.npy').astype(np.float32); f=np.load(R+'b_slab.npy').astype(np.float32); g=np.load(R+'b_ground.npy').astype(np.float32)
m=den(m); f=den(f); g=den(g)
save(tone(m,.80),"bar.webp",84); save(tone(f,.80),'floor.webp',80,(min(2048,f.shape[1]),int(min(2048,f.shape[1])*4.6/6.9)))
l=g.mean(-1); full=np.percentile(l,97); a=np.clip(1-l/full,0,1)
h,w=a.shape; yy,xx=np.mgrid[0:h,0:w]; e=np.minimum(np.minimum(xx,w-1-xx)/(w*.10),np.minimum(yy,h-1-yy)/(h*.10)).clip(0,1); a=np.clip(a-.015,0,1)*e*e*(3-2*e)
rgba=np.zeros((h,w,4),np.uint8); rgba[...,:3]=(18,24,30); rgba[...,3]=(np.clip(a*.62,0,.62)*255).astype(np.uint8)
Image.fromarray(rgba).save(O+'ground.webp',quality=80,method=6); print('ground',os.path.getsize(O+'ground.webp')//1024,'KB')
b=open(R+'mesh.bin','rb').read(); open(O+'bar.bin.gz','wb').write(gzip.compress(b,9,mtime=0)); shutil.copy(R+'mesh.json',O+'bar.json'); print('mesh',os.path.getsize(O+'bar.bin.gz')//1024,'KB')
