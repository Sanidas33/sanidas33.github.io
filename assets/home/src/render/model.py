# The bar cut out of the room as a model. Bakes its light into textures and writes the mesh for the page.
import sys; sys.path.insert(0,'/home/claude/render')
from lib import *
import time, json, struct, numpy as np
RES=int(sys.argv[-2]); SPP=int(sys.argv[-1])
s=reset(); M=mats()
s.cycles.max_bounces=5
# diffuse-only stand-ins for metal, so steel also carries baked light; its shine is added live on the page
for n,c in(('steel',(.60,.62,.64)),('steeldk',(.30,.32,.34))):
    b=next(x for x in M[n].node_tree.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Metallic'].default_value=0; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=.6
bar(M)
for i in range(6): stool(-2.2+i*.88,-.72,M)
slab=box(6.9,.10,4.6,0,-.10,.82,M['terrazzo'],0,'slab')
gr=box(14,.01,12,0,-.112,.82,M['white'],0,'ground')
world((.88,.93,1.0),.95); sun((-4.6,6.0,1.7),3.4,1.4,(1,.94,.85))
def apply_all(objs):
    dg=bpy.context.evaluated_depsgraph_get(); out=[]
    for o in objs:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); n=bpy.data.objects.new(o.name+'_m',me); out.append(n)
    for o in objs: bpy.data.objects.remove(o)
    for n in out: bpy.context.collection.objects.link(n)
    return out
def join(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name=name; return o
stat=[o for o in bpy.data.objects if o.type in('MESH','CURVE') and o not in(slab,gr)]
main=join(apply_all(stat),'main'); slab=apply_all([slab])[0]
print('verts',len(main.data.vertices),'polys',len(main.data.polygons))
def uv(o,margin):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    for l in list(o.data.uv_layers): o.data.uv_layers.remove(l)
    o.data.uv_layers.new(name='bake'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=margin,area_weight=0,correct_aspect=True,scale_to_bounds=False)
    bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=margin,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
t=time.time(); uv(main,.0012); print('uv',time.time()-t)
# slab: straight projection from above, sides take the edge colour
me=slab.data
for l in list(me.uv_layers): me.uv_layers.remove(l)
ul=me.uv_layers.new(name='bake')
for lp in me.loops:
    c=me.vertices[lp.vertex_index].co; ul.data[lp.index].uv=((c.x+3.45)/6.9,((c.y+.82)+2.3)/4.6)
# ground: only the shadow is kept
me=gr.data; ul=me.uv_layers.new(name='bake')
for lp in me.loops:
    c=me.vertices[lp.vertex_index].co; ul.data[lp.index].uv=((c.x)/14+.5,(c.y)/12+.5)
def bake(o,w,h,name,spp):
    img=bpy.data.images.new(name,w,h,float_buffer=True); img.colorspace_settings.name='Linear Rec.709'
    for m in o.data.materials:
        nt=m.node_tree; n=nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage'); n.name='BK'; n.image=img; nt.nodes.active=n; n.select=True
        for x in nt.nodes: x.select=(x.name==n.name)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    s.cycles.samples=spp; b=s.render.bake; b.use_pass_direct=True; b.use_pass_indirect=True; b.use_pass_color=True; b.margin=6; b.use_clear=True
    t=time.time(); print(bpy.ops.object.bake(type='DIFFUSE'),img.is_dirty,o.data.uv_layers.active.name); a=np.empty(w*h*4,np.float32); img.pixels.foreach_get(a); a=a.reshape(h,w,4)[::-1]; np.save(f'/home/claude/render/{name}.npy',a[...,:3].astype(np.float16)); print('bake',name,round(time.time()-t),float(a[...,:3].max()),flush=True)
for o in(main,): o.data.uv_layers.active_index=0
# slab ground texture bakes hit the side faces last, so bake only the top
bpy.context.view_layer.objects.active=slab
import bmesh
bm=bmesh.new(); bm.from_mesh(slab.data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.normal.z<.5],context='FACES'); top=bpy.data.meshes.new('top'); bm.to_mesh(top); bm.free()
sidemesh=slab.data; so=bpy.data.objects.new('top',top); bpy.context.collection.objects.link(so)
for m in sidemesh.materials: 
    if m.name not in [x.name for x in top.materials]: top.materials.append(m)
so.location.z=.0006
bake(so,RES,int(RES*4.6/6.9),'b_slab',SPP); so.hide_render=True
bake(gr,1024,878,'b_ground',SPP*3)
bake(main,RES,RES,'b_main',SPP)
# --- write the mesh: one buffer, split by how shiny each part is
KL={'steel':1,'steeldk':1,'tile':2,'stone':3}
def dump(o):
    me=o.data; me.calc_loop_triangles(); nl=len(me.loops)
    co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    vi=np.empty(nl,np.int32); me.loops.foreach_get('vertex_index',vi)
    nn=np.empty(nl*3,np.float32); me.corner_normals.foreach_get('vector',nn); nn=nn.reshape(-1,3)
    u=np.empty(nl*2,np.float32); me.uv_layers[0].data.foreach_get('uv',u); u=u.reshape(-1,2)
    tr=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',tr); mi=np.empty(len(me.loop_triangles),np.int32); me.loop_triangles.foreach_get('material_index',mi)
    pos=co[vi][:,[0,2,1]]*[1,1,-1]; nor=nn[:,[0,2,1]]*[1,1,-1]
    pq=np.round(pos*4000).astype(np.int16) if np.abs(pos).max()<8 else None
    key=np.concatenate([np.round(pos*4000).astype(np.int32),np.round(nor*100).astype(np.int32),np.round(u*65535).astype(np.int32)],1)
    _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1)
    names=[m.name for m in me.materials]; cls=np.array([KL.get(n,0) for n in names]); tc=cls[mi]; tris=inv[tr].reshape(-1,3); order=np.argsort(tc,kind='stable'); tris=tris[order]; groups=[[int(k),int((tc==k).sum()*3)] for k in range(4)]
    return pos[first],nor[first],u[first],tris,groups
p,n,u,t3,g=dump(main)
blob=b''.join([np.round(p*4000).astype('<i2').tobytes(),np.clip(np.round(n*127),-127,127).astype('i1').tobytes(),np.round(np.clip(u,0,1)*65535).astype('<u2').tobytes(),t3.astype('<u4').tobytes()])
json.dump({'verts':len(p),'tris':len(t3),'groups':g},open('/home/claude/render/mesh.json','w')); open('/home/claude/render/mesh.bin','wb').write(blob); print('mesh',len(p),len(t3),g,len(blob))
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/render/model.blend')
