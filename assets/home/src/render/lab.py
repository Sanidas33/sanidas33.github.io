# Prep lab, cut away. Order of the benches follows the order of the work.
import sys; sys.path.insert(0,'/home/claude/render')
from lib import *
import time
s=reset(); M=mats(); rnd=random.Random(5)
M['tilew']=mat('tilew',(.74,.76,.77),.18)
M['screen']=mat('screen',(.02,.03,.035),.15); M['ghost']=mat('ghost',(.9,.95,.96),.02,0,Transmission_Weight=.92,IOR=1.1)
M['amber']=mat('amber',(.75,.42,.08),.1,0,Transmission_Weight=.6); M['green']=mat('green',(.35,.55,.10),.1,0,Transmission_Weight=.5); M['redl']=mat('redl',(.55,.03,.03),.1,0,Transmission_Weight=.5)
W,D=7.4,3.6
box(W+.2,.10,D+.2,0,-.10,D/2,M['terrazzo'],.0,'slab')
box(W+.2,2.05,.12,0,0,-.06,M['wall'],.002,'wb'); box(.12,2.05,D+.1,-W/2-.06,0,D/2,M['wall'],.002,'wl')
box(W,1.2,.012,0,.92,.006,M['tile'],0,'splash')
def bench(x0,x1,z,d=.70,shelf=True):
    w=x1-x0;x=(x0+x1)/2; box(w,.04,d,x,.86,z,M['steel'],.004,'b')
    if shelf: box(w-.08,.02,d-.1,x,.24,z,M['steel'],.002,'s')
    for xx in(x0+.05,x1-.05):
        for zz in(z-d/2+.05,z+d/2-.05): rod((xx,0,zz),(xx,.86,zz),.018,M['steel'],16)
bench(-3.62,1.15,.40); T=.90
# 1 receiving and cutting
box(.46,.03,.32,-3.2,T,.42,M['white'],.006); [lathe([(.036*math.sin(math.pi*i/12),.036*(1-math.cos(math.pi*i/12))) for i in range(13)],M['green'],-3.32+.075*(i%4),T+.03,.36+.08*(i//4),20) for i in range(7)]
for i in range(3): box(.34,.12,.24,-3.2+i*.42,.26,.40,M['white'],.01); 
# 2 rotary evaporator
def rotovap(x,z):
    box(.34,.10,.34,x+.24,T,z,M['white'],.02); lathe([(0,0),(.13,0),(.145,.01),(.145,.15),(.135,.15),(.135,.02),(0,.02)],M['steel'],x+.24,T+.10,z,40)
    box(.16,.10,.34,x-.18,T,z,M['white'],.02); rod((x-.18,T+.08,z),(x-.18,T+.66,z),.022,M['steel']); box(.17,.17,.15,x-.13,T+.42,z,M['white'],.025); box(.10,.055,.004,x-.13,T+.48,z+.077,M['screen'],0)
    f=lathe([(.018,0),(.018,.13),(.05,.17),(.093,.24),(.10,.30),(.08,.365),(.03,.395),(0,.4)],M['ghost'],0,0,0,40); f.location=P(x-.05,T+.50,z); f.rotation_euler=(0,math.radians(128),0)
    c=lathe([(0,0),(.05,.01),(.055,.05),(.055,.36),(.045,.42),(.015,.45),(.015,.5)],M['ghost'],x-.30,T+.52,z,36); tube([(x-.30+.026*math.cos(a*.9),T+.58+a*.0058,z+.026*math.sin(a*.9)) for a in range(56)],.006,M['white'],2)
    rod((x-.30,T+.54,z),(x-.18,T+.50,z),.017,M['steel']); lathe([(0,0),(.05,.005),(.075,.05),(.075,.09),(.05,.14),(.016,.17),(.016,.24)],M['ghost'],x-.36,T+.26,z,36)
rotovap(-1.95,.40)
# 3 centrifuge, floor-standing at the end wall; 4 Spinzall on the bench
def centrifuge(x,z):
    box(.68,.78,.72,x,.06,z,M['white'],.03); box(.60,.06,.64,x,0,z,M['black'],0); lathe([(.24,0),(.26,.0),(.26,.03),(.24,.03)],M['steel'],x,.835,z+.04,48); lathe([(0,0),(.235,0),(.235,.004),(0,.004)],M['black'],x,.842,z+.04,48)
    for i in range(6): lathe([(0,0),(.042,0),(.042,.03),(.03,.03),(.03,.01),(0,.01)],M['steel'],x+.13*math.cos(i*math.pi/3),.846,z+.04+.13*math.sin(i*math.pi/3),24)
    l=lathe([(0,0),(.27,0),(.28,.02),(.27,.06),(.20,.085),(0,.09)],M['white'],0,0,0,48); l.location=P(x,1.16,z-.32); l.rotation_euler=(math.radians(76),0,0); box(.24,.09,.03,x+.18,.72,z+.355,M['screen'],.004)
centrifuge(-3.28,1.55)
def spinzall(x,z):
    lathe([(0,0),(.13,0),(.14,.015),(.14,.17),(.13,.19),(0,.19)],M['steel'],x,T,z,48); lathe([(.0,0),(.128,0),(.128,.05),(.09,.09),(0,.095)],M['ghost'],x,T+.19,z,48); lathe([(0,0),(.09,0),(.09,.045),(0,.045)],M['white'],x,T+.195,z,36); rod((x,T+.28,z),(x,T+.36,z),.012,M['white']); cyl(.02,.012,x-.05,T+.05,z+.13,M['black'],20)
spinzall(-1.05,.42)
# 5 sous-vide
def sous(x,z):
    for a in((0,.20),(0,-.20)): box(.52,.24,.008,x,T,z+a[1]*.8,M['ghost'],.002)
    for a in(-.26,.26): box(.008,.24,.32,x+a,T,z,M['ghost'],.002)
    box(.50,.18,.31,x,T+.004,z,M['ghost'],0); box(.075,.30,.075,x+.19,T+.06,z-.10,M['black'],.012); box(.05,.035,.004,x+.19,T+.31,z-.06,M['opal'],0)
    for i in range(4): box(.012,.15,.22,x-.17+i*.075,T+.03,z,M['amber' if i%2 else 'green'],.004)
sous(-.35,.40)
# 6 ultrasonic homogenizer
def sonic(x,z):
    box(.24,.26,.30,x-.12,T,z-.03,M['white'],.015); box(.13,.06,.004,x-.14,T+.15,z+.122,M['screen'],0); cyl(.025,.02,x-.06,T+.05,z+.11,M['black'],24)
    box(.18,.015,.20,x+.16,T,z,M['steel'],.003); rod((x+.23,T,z-.07),(x+.23,T+.52,z-.07),.008,M['steel']); rod((x+.23,T+.40,z-.07),(x+.15,T+.40,z),.007,M['steel']); cyl(.026,.17,x+.15,T+.34,z,M['steel'],28); rod((x+.15,T+.13,z),(x+.15,T+.34,z),.007,M['steel']); lathe([(0,0),(.052,0),(.055,.005),(.055,.13),(.052,.13),(.052,.006),(0,.006)],M['ghost'],x+.15,T+.015,z,36); lathe([(0,0),(.05,0),(.05,.07),(0,.07)],M['green'],x+.15,T+.023,z,36)
sonic(.55,.42)
# island: 7 batching bench and vacuum sealer
bench(-1.95,1.05,2.05,.78)
for i,(m,h) in enumerate((('amber',.24),('green',.18),('redl',.22),('amber',.15))):
    x=-1.70+i*.29; lathe([(0,0),(.095,0),(.10,.01),(.10,.33),(.095,.33),(.095,.012),(0,.012)],M['ghost'],x,T,1.95,40); lathe([(0,0),(.093,0),(.093,h),(0,h)],M[m],x,T+.014,1.95,40)
for i in range(9): bottle(-1.74+i*.10,T,2.27,M,rnd,2)
def vac(x,z):
    box(.50,.24,.52,x,T,z,M['steel'],.02); box(.43,.004,.40,x,T+.24,z-.02,M['black'],.0); l=box(.46,.055,.46,x,T,z,M['ghost'],.02); l.location=P(x,T+.42,z-.36); l.rotation_euler=(math.radians(68),0,0); box(.42,.05,.004,x,T+.15,z+.262,M['screen'],0); box(.24,.012,.20,x,T+.247,z-.02,M['amber'],.004)
vac(.62,2.05)
for i in range(5): box(.30,.10,.22,-1.68+i*.55,.262,2.05,M['white'],.01)
# 8 cold room and glycol chiller
X0,X1,Z0,Z1,HH=1.45,3.62,.08,2.2,1.95
box(X1-X0,HH,.07,(X0+X1)/2,0,Z0+.03,M['white'],.003); box(.07,HH,Z1-Z0,X1,0,(Z0+Z1)/2,M['white'],.003); box(.07,HH,Z1-Z0,X0,0,(Z0+Z1)/2,M['white'],.003)
for x in(X0+.06,(X0+X1)/2,X1-.06): box(.05,HH,.05,x,0,Z1,M['steeldk'],.003)
for y in(.0,HH-.05): box(X1-X0,.05,.05,(X0+X1)/2,y,Z1,M['steeldk'],.003)
box((X1-X0)/2-.08,HH-.1,.012,X0+(X1-X0)*.25+.01,.05,Z1,M['ghost'],0)
for y in(.35,.80,1.25):
    box(1.95,.02,.44,2.535,y,.42,M['steel'],.002)
    for i in range(15):
        if rnd.random()<.9: bottle(1.66+i*.125,y+.02,.44,M,rnd,2)
for x in(1.62,3.45): 
    for z in(.24,.62): rod((x,0,z),(x,1.6,z),.012,M['steel'])
for i in range(4): lathe([(0,0),(.115,0),(.12,.02),(.12,.50),(.10,.55),(.05,.56),(.05,.60),(0,.60)],M['steel'],1.80+i*.30,0,1.35,40)
box(.62,.62,.52,2.95,.05,2.85,M['steel'],.015); lathe([(.0,0),(.19,0),(.19,.01),(.0,.01)],M['black'],0,0,0,40).location=P(2.95,.36,3.115)
g=bpy.context.collection.objects[-1]; g.rotation_euler=(math.radians(-90),0,0)
for i in range(5): lathe([(.03+i*.034,0),(.034+i*.034,0),(.034+i*.034,.006)],M['steel'],0,0,0,40).location=P(2.95,.36,3.127); bpy.context.collection.objects[-1].rotation_euler=(math.radians(-90),0,0)
for dx in(-.08,.08): tube([(2.95+dx,.67,2.95),(2.95+dx,.95,2.95),(2.95+dx,1.05,2.8),(2.95+dx,1.05,2.36)],.022,M['black'])
ground=box(60,.01,60,0,-.115,0,M['white'],0,'g')
ground.is_shadow_catcher=True; s.render.film_transparent=True
world((.88,.93,1.0),1.0); sun((3.6,6.0,4.6),4.2,1.6,(1,.94,.86))
s.view_settings.exposure=-.1; s.view_settings.look='AgX - Medium High Contrast'
q=int(sys.argv[-1])
cam((3.9,5.0,10.9),(.06,.62,1.42),42,s,2000,1125)
s.render.image_settings.color_mode='RGBA'
if q<40: s.render.resolution_percentage=50
t=time.time(); render(s,'/home/claude/render/lab.png',q); print('T',time.time()-t)
from bpy_extras.object_utils import world_to_camera_view as w2c
for n,p in dict(cut=(-3.2,1.0,.42),rotovap=(-1.95,1.75,.40),centrifuge=(-3.28,1.3,1.55),spinzall=(-1.05,1.3,.42),sousvide=(-.35,1.25,.40),ultrasonic=(.60,1.45,.42),vacuum=(.62,1.3,2.05),batching=(-1.27,1.25,1.95),cold=(2.5,1.95,1.0),glycol=(2.95,.68,2.85)).items():
    v=w2c(s,s.camera,Vector(P(*p))); print('L',n,round(v.x,4),round(1-v.y,4))
