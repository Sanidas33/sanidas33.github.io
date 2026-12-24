import sys; sys.path.insert(0,'/home/claude/render')
from lib import *
import time
s=reset(); M=mats(); rnd=random.Random(4)
bar(M)
W0,W1,D0,D1,H=-5.6,4.6,-6.5,2.95,3.5
box(W1-W0,.1,D1-D0,(W0+W1)/2,-.1,(D0+D1)/2,M['terrazzo'],0,'floor')
box(W1-W0+1.6,H+.4,.2,(W0+W1)/2-.8,0,D1+.1,M['wall'],0,'backwall'); box(.2,H,D1-D0,W1+.1,0,(D0+D1)/2,M['wall'],0,'right'); box(W1-W0,H,.2,(W0+W1)/2,0,D0-.1,M['wall'],0,'behind')
box(W1-W0+1.6,.2,D1-D0+.4,(W0+W1)/2-.8,H,(D0+D1)/2,M['wall'],0,'ceil')
for i in range(9): box(W1-W0+.3,.27,.12,(W0+W1)/2-.15,H-.26,D1-.55-i*1.0,M['wall'],.004,'beam')
# left wall: deep piers with tall openings between them
z=D1; 
while z>D0:
    box(.56,H+.02,.62,W0-.27,-.01,z-.31+(.01 if z==D1 else 0),M['wall'],0,'pier'); z-=1.75
z=D1-.62
while z>D0:
    zc=z-.565; box(.50,.38,1.17,W0-.275,H-.36,zc,M['wall'],0,'lintel'); box(.50,.10,1.13,W0-.275,0,zc,M['stone'],0,'sill')
    for dz in(-.55,.55): box(.05,H-.46,.035,W0-.34,.10,zc+dz,M['black'],0,'fr')
    for y in(.10,2.35,H-.395): box(.05,.035,1.10,W0-.34,y,zc,M['black'],0,'fr')
    z-=1.75
# shelving behind the bar
SX=[-2.72+i*1.088 for i in range(6)]
for x in SX: box(.035,1.72,.30,x,1.28,2.78,M['oakv'],.002,'up')
for y in(1.28,1.70,2.12,2.54,2.965): box(5.475,.035,.30,0,y,2.78,M['oak'],.002,'sh')
box(5.44,1.7,.01,0,1.29,2.935,M['oakv'],0,'bk')
for y in(1.315,1.735,2.155,2.575):
    for k in range(5):
        x=SX[k]+.10
        while x<SX[k+1]-.08:
            if rnd.random()<.84: bottle(x,y,2.77+rnd.uniform(-.03,.03),M,rnd,None if y<2.5 else 1)
            x+=rnd.choice([.105,.112,.12,.2])
for y in(1.70,2.12,2.54,2.965): area((0,y-.004,2.72),(0,y-1,2.76),5.3,.02,22,(1,.80,.56))
for i in range(6): stool(-2.2+i*.88,-.72,M)
for x in(-1.65,0,1.65):
    lathe([(.115*math.sin(math.pi*i/20),.115*(1-math.cos(math.pi*i/20))) for i in range(21)],M['opal'],x,2.02,-.02,40,'globe'); rod((x,2.24,-.02),(x,H-.1,-.02),.004,M['black']); cyl(.018,.05,x,2.235,-.02,M['black'],20)
r2=random.Random(2)
for x in(-1.25,-1.1,-.95): lathe(COUPE,M['glass'],x,1.10,.12,40,'coupe')
for x in(1.15,1.27,1.39,1.51): bottle(x,.92,2.05,M,r2)
box(.3,.05,.13,-.3,1.10,.16,M['steel'],.003)
world((.80,.88,1.0),2.2)
sun((-5.2,2.75,-1.75),15,.6,(1,.90,.76))
for i in range(5): area((W0-.9,1.9,D1-1.2-i*1.75),(0,1.2,D1-1.6-i*1.75),1.1,3.0,60,(.90,.94,1))
which=sys.argv[-2]; q=int(sys.argv[-1])
s.view_settings.exposure=.15; s.view_settings.look='AgX - Medium High Contrast'
if which=='wide': cam((2.35,1.45,-5.0),(-.95,1.33,.7),25,s,1800,1013)
if which=='tall': cam((1.75,1.5,-4.6),(-.75,1.5,.7),24,s,1080,1350,(0,.0))
if q<40: s.render.resolution_percentage=45
t=time.time(); render(s,f'/home/claude/render/room-{which}.png',q); print('T',time.time()-t)
