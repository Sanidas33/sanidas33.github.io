import bpy, math, random
from mathutils import Vector
# Page coordinates (x along the bar, y up, z from guest side to back bar) map to Blender (x, -z, y).
P=lambda x,y,z:(x,-z,y)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles
    c.device='CPU'; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.use_denoising=True
    try: c.denoiser='OPENIMAGEDENOISE'
    except Exception: pass
    c.max_bounces=8; c.diffuse_bounces=4; c.glossy_bounces=4; c.transmission_bounces=6; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=6
    s.view_settings.view_transform='AgX'
    s.render.threads_mode='AUTO'
    return s
_m={}
def mat(name,color=(.8,.8,.8),rough=.5,metal=0,build=None,**kw):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree
    b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=(*color,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    for k,v in kw.items(): b.inputs[k.replace('_',' ')].default_value=v
    if build: build(nt,b)
    return m
def N(nt,t,**kw):
    n=nt.nodes.new(t)
    for k,v in kw.items():
        if k in n.inputs: n.inputs[k].default_value=v
        else: setattr(n,k,v)
    return n
def coord(nt,scale=(1,1,1),rot=(0,0,0)):
    g=N(nt,'ShaderNodeNewGeometry'); m=N(nt,'ShaderNodeMapping'); m.inputs['Scale'].default_value=scale; m.inputs['Rotation'].default_value=rot
    nt.links.new(g.outputs['Position'],m.inputs['Vector']); return m.outputs['Vector']
def ramp(nt,fac,stops):
    r=N(nt,'ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for el,(p,c) in zip(e,stops): el.position=p; el.color=(*c,1)
    nt.links.new(fac,r.inputs['Fac']); return r.outputs['Color']
def bump(nt,b,h,strength=.2,dist=.002):
    n=N(nt,'ShaderNodeBump',Strength=strength,Distance=dist); nt.links.new(h,n.inputs['Height']); nt.links.new(n.outputs['Normal'],b.inputs['Normal'])
# --- materials
def tile_build(nt,b):       # glazed vertical tile, 24 x 190 mm
    v=coord(nt); s=N(nt,'ShaderNodeSeparateXYZ'); nt.links.new(v,s.inputs[0])
    a=N(nt,'ShaderNodeMath',operation='ADD'); nt.links.new(s.outputs['X'],a.inputs[0]); nt.links.new(s.outputs['Y'],a.inputs[1])
    c=N(nt,'ShaderNodeCombineXYZ'); nt.links.new(s.outputs['Z'],c.inputs['X']); nt.links.new(a.outputs[0],c.inputs['Y'])
    br=N(nt,'ShaderNodeTexBrick',Scale=1.0,offset=.0,offset_frequency=1); br.inputs['Brick Width'].default_value=.19; br.inputs['Row Height'].default_value=.032; br.inputs['Mortar Size'].default_value=.0014; br.inputs['Mortar Smooth'].default_value=.4
    br.inputs['Color1'].default_value=(.012,.060,.040,1); br.inputs['Color2'].default_value=(.030,.115,.078,1); br.inputs['Mortar'].default_value=(.045,.07,.06,1)
    nt.links.new(c.outputs[0],br.inputs['Vector']); 
    no=N(nt,'ShaderNodeTexNoise',Scale=9.0); nt.links.new(v,no.inputs['Vector'])
    mx=N(nt,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs['Factor'].default_value=.5
    nt.links.new(br.outputs['Color'],mx.inputs[6]); nt.links.new(ramp(nt,no.outputs['Fac'],[(.3,(.6,.6,.6)),(.7,(1.3,1.3,1.3))]),mx.inputs[7])
    nt.links.new(mx.outputs[2],b.inputs['Base Color'])
    inv=N(nt,'ShaderNodeMath',operation='SUBTRACT'); inv.inputs[0].default_value=1; nt.links.new(br.outputs['Fac'],inv.inputs[1]); bump(nt,b,inv.outputs[0],.55,.003)
def stone_build(nt,b):      # honed pale grey stone with fine darker veins
    v=coord(nt,(1,1,1),(0,0,.5)); no=N(nt,'ShaderNodeTexNoise',Scale=1.6,Detail=9,Distortion=1.6); nt.links.new(v,no.inputs['Vector'])
    n2=N(nt,'ShaderNodeTexNoise',Scale=34.0,Detail=4); nt.links.new(v,n2.inputs['Vector'])
    base=ramp(nt,no.outputs['Fac'],[(.40,(.60,.615,.63)),(.485,(.56,.575,.59)),(.5,(.33,.345,.36)),(.515,(.57,.585,.60)),(.62,(.66,.67,.68))])
    mx=N(nt,'ShaderNodeMix',data_type='RGBA',blend_type='MULTIPLY'); mx.inputs['Factor'].default_value=.35
    nt.links.new(base,mx.inputs[6]); nt.links.new(ramp(nt,n2.outputs['Fac'],[(.35,(.75,.75,.76)),(.65,(1,1,1))]),mx.inputs[7]); nt.links.new(mx.outputs[2],b.inputs['Base Color'])
def terrazzo_build(nt,b):
    v=coord(nt); vo=N(nt,'ShaderNodeTexVoronoi',Scale=42.0); nt.links.new(v,vo.inputs['Vector'])
    sp=N(nt,'ShaderNodeSeparateColor'); nt.links.new(vo.outputs['Color'],sp.inputs[0])
    chips=ramp(nt,sp.outputs[0],[(0,(.46,.47,.48)),(.45,(.56,.57,.58)),(.72,(.62,.63,.64)),(.86,(.22,.235,.25)),(1,(.74,.75,.76))])
    d=ramp(nt,vo.outputs['Distance'],[(.38,(1,1,1)),(.5,(0,0,0))])
    mx=N(nt,'ShaderNodeMix',data_type='RGBA'); nt.links.new(d,mx.inputs['Factor']); mx.inputs[6].default_value=(.57,.58,.59,1); nt.links.new(chips,mx.inputs[7]); nt.links.new(mx.outputs[2],b.inputs['Base Color'])
def oak_build(c1,c2,axis=0):
    def f(nt,b):
        sc=[(1.2,16,16),(16,16,1.2)][axis]; v=coord(nt,sc); no=N(nt,'ShaderNodeTexNoise',Scale=2.2,Detail=8,Distortion=.6); nt.links.new(v,no.inputs['Vector'])
        nt.links.new(ramp(nt,no.outputs['Fac'],[(.3,c1),(.7,c2)]),b.inputs['Base Color']); bump(nt,b,no.outputs['Fac'],.08,.001)
    return f
def plaster_build(col):
    def f(nt,b):
        v=coord(nt); no=N(nt,'ShaderNodeTexNoise',Scale=1.3,Detail=8); nt.links.new(v,no.inputs['Vector'])
        nt.links.new(ramp(nt,no.outputs['Fac'],[(.3,tuple(x*.9 for x in col)),(.7,col)]),b.inputs['Base Color'])
        n2=N(nt,'ShaderNodeTexNoise',Scale=60.0,Detail=5); nt.links.new(v,n2.inputs['Vector']); bump(nt,b,n2.outputs['Fac'],.12,.002)
    return f
def mats():
    M={}
    M['tile']=mat('tile',rough=.13,build=tile_build,Coat_Weight=.5,Coat_Roughness=.05)
    M['stone']=mat('stone',rough=.32,build=stone_build)
    M['terrazzo']=mat('terrazzo',rough=.28,build=terrazzo_build)
    M['steel']=mat('steel',(.62,.64,.66),.27,1)
    M['steeldk']=mat('steeldk',(.36,.38,.40),.36,1)
    M['black']=mat('black',(.018,.019,.02),.42,.3)
    M['oak']=mat('oak',rough=.45,build=oak_build((.045,.028,.019),(.105,.066,.045)))
    M['oakv']=mat('oakv',rough=.45,build=oak_build((.045,.028,.019),(.105,.066,.045),1))
    M['wall']=mat('wall',rough=.9,build=plaster_build((.70,.71,.72)))
    M['white']=mat('white',(.8,.81,.82),.5)
    M['rubber']=mat('rubber',(.02,.02,.022),.7)
    M['ice']=mat('ice',(.86,.92,.96),.06,0,Transmission_Weight=.75,IOR=1.31)
    M['glass']=mat('glass',(1,1,1),.0,0,Transmission_Weight=1,IOR=1.45)
    M['gA']=mat('gA',(.02,.07,.035),.05,0,Transmission_Weight=.6,IOR=1.45)
    M['gB']=mat('gB',(.33,.12,.025),.05,0,Transmission_Weight=.7,IOR=1.45)
    M['gC']=mat('gC',(.80,.86,.88),.04,0,Transmission_Weight=.85,IOR=1.45)
    M['gD']=mat('gD',(.025,.025,.03),.12)
    M['label']=mat('label',(.78,.78,.76),.6)
    M['prop']=mat('prop',(.86,.87,.88),.35)
    M['opal']=mat('opal',(1,1,1),.3,0,Emission_Color=(1,.93,.84,1),Emission_Strength=5)
    return M
# --- geometry
def link(me,name,m,parent=None):
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    return o
def box(w,h,d,x,y,z,m,bevel=.004,name='box'):  # y is the bottom, as in the page model
    hx,hy,hz=w/2,d/2,h/2; v=[(sx*hx,sy*hy,sz*hz) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)]
    f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); o=link(me,name,m); o.location=P(x,y+h/2,z)
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=min(bevel,min(w,h,d)*.3); b.segments=2; b.limit_method='ANGLE'; b.harden_normals=True
    return o
def lathe(pts,m,x=0,y=0,z=0,seg=32,name='lathe',scale=1,smooth=True,rx=0,ry=0):
    v=[];f=[];n=len(pts)
    for i in range(seg):
        a=2*math.pi*i/seg
        for r,h in pts: v.append((r*math.cos(a),r*math.sin(a),h))
    for i in range(seg):
        for j in range(n-1):
            a,b=i*n+j,((i+1)%seg)*n+j; f.append((a,b,b+1,a+1))
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update()
    for p in me.polygons: p.use_smooth=smooth
    o=link(me,name,m); o.location=P(x,y,z); o.scale=(scale,)*3; o.rotation_euler=(rx,ry,0)
    if smooth: me.set_sharp_from_angle(angle=math.radians(38))
    return o
def cyl(r,h,x,y,z,m,seg=32,bev=.002): return lathe([(0,0),(r-bev,0),(r,bev),(r,h-bev),(r-bev,h),(0,h)],m,x,y,z,seg,'cyl')
def rod(a,b,r,m,seg=12):
    a,b=Vector(P(*a)),Vector(P(*b)); d=b-a; o=lathe([(0,0),(r,0),(r,d.length),(0,d.length)],m,0,0,0,seg,'rod'); o.location=a; o.rotation_mode='QUATERNION'; o.rotation_quaternion=d.to_track_quat('Z','Y'); return o
def tube(pts,r,m,res=8):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; c.resolution_u=res; s=c.splines.new('NURBS'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*P(*q),1)
    s.use_endpoint_u=True; s.order_u=3; o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); c.materials.append(m); return o
BOT=[[(0,0),(.036,0),(.039,.008),(.039,.17),(.034,.195),(.016,.225),(.0135,.285),(.0165,.287),(.0165,.302),(0,.302)],
     [(0,0),(.042,0),(.045,.008),(.045,.13),(.04,.155),(.015,.175),(.0135,.24),(.018,.242),(.018,.262),(0,.262)],
     [(0,0),(.031,0),(.034,.008),(.034,.21),(.026,.245),(.0135,.27),(.0125,.33),(.0155,.332),(.0155,.35),(0,.35)]]
def bottle(x,y,z,M,rnd,kind=None,scale=1):
    k=rnd.randrange(3) if kind is None else kind; g=rnd.choice(['gA','gB','gC','gC','gD','gB'])
    o=lathe(BOT[k],M[g],x,y,z,28,'bottle',scale); r=[.0394,.0454,.0344][k]
    lathe([(r,.045),(r,.045+[.085,.06,.1][k])],M['label'],x,y,z,28,'label',scale); return o
COUPE=[(0,0),(.036,0),(.036,.003),(.005,.01),(.004,.085),(.02,.095),(.044,.118),(.05,.142),(.0485,.142),(.042,.12),(.018,.099),(0,.096)]
def stool(x,z,M):
    cyl(.18,.035,x,.735,z,M['oak'],48,.008); 
    for a in range(4):
        t=math.pi/4+a*math.pi/2; rod((x+.12*math.cos(t),.737,z+.12*math.sin(t)),(x+.2*math.cos(t),0,z+.2*math.sin(t)),.0095,M['black'])
    lathe([(.166+.007*math.cos(i*math.pi/4),.26+.007*math.sin(i*math.pi/4)) for i in range(9)],M['black'],x,0,z,48,'ring')
# --- the bar itself, shared by the room rendering, the model and the page
A=-1.2; PITCH=2.5
def bar(M,lights=False,detail=True):
    box(5.5,.04,.70,0,1.06,-.02,M['stone'],.003,'bartop')
    box(5.38,1.0,.10,0,.06,-.20,M['tile'],.002,'front'); box(5.34,.06,.08,0,0,-.18,M['black'],0,'plinth')
    for s in(-1,1): box(.04,1.0,.50,s*2.67,.06,.09,M['tile'],.002,'end')
    rod((-2.5,.2,-.36),(2.5,.2,-.36),.019,M['steel'],20)
    for x in(-2.3,-1.15,0,1.15,2.3): rod((x,.2,-.36),(x,.2,-.25),.009,M['steel'])
    # underbar
    parts=[(-2.65,A-.28),(A+.28,-.16),(.26,A+PITCH-.28),(A+PITCH+.28,2.65)]
    for a,b in parts: box(b-a,.035,.50,(a+b)/2,.74,.55,M['steel'],.004,'work')
    for x,w in((A,.56),(A+PITCH,.56),(.05,.42)):            # wells and sink: rim, walls, floor
        for zz in(.315,.785): box(w,.035,.03,x,.74,zz,M['steel'],.003,'rim')
        d=.26; box(w,.01,.44,x,.74-d,.55,M['steeldk'],0,'wellfloor')
        for s in(-1,1): box(.008,d,.44,x+s*(w/2-.002),.74-d,.55,M['steeldk'],0,'wall1')
        for zz in(.332,.768): box(w,d,.008,x,.74-d,zz,M['steeldk'],0,'wall2')
    box(5.3,.10,.02,0,.775,.31,M['steel'],.003,'splash')
    for x in(-2.62,-1.62,-.62,.42,.86,1.80,2.62):
        for zz in(.34,.76): rod((x,0,zz),(x,.74,zz),.016,M['steel'],16)
    box(5.26,.02,.42,0,.20,.55,M['steel'],.003,'shelf')
    for x in(A,A+PITCH):                                     # speed rails
        box(1.0,.006,.12,x,.50,.865,M['steel'],0,'rail'); box(1.0,.10,.006,x,.50,.925,M['steel'],0,'railf'); box(1.0,.16,.006,x,.50,.803,M['steel'],0,'railb')
        for s in(-1,1): box(.006,.10,.12,x+s*.5,.50,.865,M['steel'],0,'raile')
    box(.70,.66,.46,2.28,.03,.55,M['steel'],.005,'fridge'); box(.30,.014,.02,2.28,.6,.79,M['steeldk'],.002,'handle')
    tube([(.05,.775,.35),(.05,1.02,.35),(.05,1.06,.40),(.05,1.05,.50),(.05,.98,.52)],.011,M['steel'])
    # back bar
    box(5.5,.04,.58,0,.88,2.12,M['stone'],.003,'backtop'); box(5.4,.80,.52,0,.08,2.14,M['oak'],.002,'backcase'); box(5.3,.08,.46,0,0,2.14,M['black'],0,'backplinth')
    for i in range(8):
        x=-2.7+.3375+i*.675; box(.66,.77,.012,x,.095,1.874,M['oakv'],.002,'door'); box(.18,.01,.014,x,.79,1.862,M['black'],.002,'pull')
def cam(loc,look,lens,s,w,h,shift=(0,0)):
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=P(*loc); o.rotation_mode='QUATERNION'
    o.rotation_quaternion=(Vector(P(*look))-Vector(P(*loc))).to_track_quat('-Z','Y'); c.lens=lens; c.shift_x,c.shift_y=shift; s.camera=o; s.render.resolution_x=w; s.render.resolution_y=h; return o
def sun(rot,energy,angle=.9,color=(1,.95,.88)):
    l=bpy.data.lights.new('sun','SUN'); l.energy=energy; l.angle=math.radians(angle); l.color=color; o=bpy.data.objects.new('sun',l); bpy.context.collection.objects.link(o)
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=(-Vector(P(*rot))).to_track_quat('-Z','Y'); return o
def area(loc,look,w,h,energy,color=(1,1,1)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=w; l.size_y=h; l.energy=energy; l.color=color; o=bpy.data.objects.new('a',l); bpy.context.collection.objects.link(o); o.location=P(*loc)
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=(Vector(P(*look))-Vector(P(*loc))).to_track_quat('-Z','Y'); return o
def world(col,strength):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; b=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); b.inputs[0].default_value=(*col,1); b.inputs[1].default_value=strength
def render(s,path,spp):
    s.cycles.samples=spp; s.render.filepath=path; s.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)
