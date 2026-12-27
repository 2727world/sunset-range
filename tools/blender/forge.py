"""Metric modeling utilities. X east, Y north, Z up. Exported glTF uses Y up and -Z north.
Each independent moving part owns one transform. Faces are grouped per material.
Run Blender 5.x headless, from the repository root. No add-ons or network needed.
"""
import bpy, bmesh, random, sys, os, math
from pathlib import Path
from math import sin,cos,pi,sqrt,atan2,tau
from mathutils import Vector, Matrix, Euler
from collections import defaultdict
BASE=Path(__file__).resolve().parents[2]
OUT=BASE/'public'/'models'
ART=BASE/'art'
for d in [OUT,ART]:d.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(42)
# name: base color (sRGB), roughness, metalness, UV scale in metres, emission strength
palette={}
def paint(k,color,rough=.64,metal=0.,scale=1.,glow=0.):palette[k]=(color,rough,metal,scale,glow)
for name,hex in {
 'cream':'ffefd0','ivory':'fff4d9','ochre':'d58c32','almond':'c8905b','cedar':'7e4733','crimson':'972722',
 'signal':'df3928','garnet':'601f1b','cherry':'b12820','honey':'eda73e','petrol':'19504f','mint':'62a297',
 'coal':'252321','ink':'142529','rubber':'1c1a1a','copper':'b16645','felt':'3e3427','glass':'77b3b3',
 'milk':'f7f2df','hickory':'50352a','cap':'393a30','canvas':'c4ad83','olive':'617147','sage':'8f9b77',
 'rose':'d16e60','navy':'253f54','jeans':'2b4859','skin':'bd764d','brow':'41271f','tobacco':'7c4626',
 'bread':'f0b366','crust':'b25e20','tomato':'cb2b14','lettuce':'85a644','mustard':'efab15','bun':'dea558',
 'hide':'69402c','facepatch':'e4cfa8','nose':'54413b','hoof':'362d26','horn':'cfad79','eye':'1b100e',
 'rope':'a78356','pupil':'121113','pink':'ae6556','umber':'5b382d','coffee':'3c2b26','pine':'374d2d',
 'whiteTile':'e9e1cc','darkTile':'293c3b','steelBlue':'415560','bodywork':'1b635e','grit':'d89848'
}.items():paint(name,hex)
for k,color,r,m in [('steel','c4c5c0',.31,.77),('chrome','e6e5dc',.18,.89),('iron','3d4442',.51,.65),('brass','d0994f',.28,.71),
 ('bronze','856346',.42,.66),('galvanized','9ba7a6',.39,.74),('zinc','63716d',.37,.78),
 ('cast','282d2c',.62,.65),('glass','9cb7bb',.13,.15),('bodywork','236761',.23,.38),
 ('signal','d73b24',.32,.32),('whiteTile','ece3d3',.34,.06),('darkTile','263e3f',.3,.14),('eye','180f0d',.16,.08),
 ('nose','473432',.3,.1),('mug','faf4e3',.29,.04),('paint','d5c3a8',.34,.3),('neonbase','592923',.3,.41)]:
 paint(k,color,r,m)
for k,c,scale,rough,metal in [
 ('weathered_brown_planks','916948',2.6,.78,0),('oak_wood_planks','ba7a42',2.8,.53,0),
 ('wood_table','ac6943',1.3,.46,0),('wood_plank_wall','ac844f',3.1,.68,0),('red_brick','9f5742',2.3,.76,0),
 ('grass_ground','788048',5,.92,0),('dirt','765138',4,.94,0),('gravel_road','8d8070',5,.9,0),('asphalt_01','34393e',7,.91,0),
 ('leather_red_02','8c2618',1.5,.36,0),('metal_plate','4e5152',2,.42,.67),('dirty_concrete','908d83',3,.79,0),
 ('rock_wall_02','7d7669',2,.9,0),('brown_leather','744028',.85,.62,0),
 ('worn_planks','604431',2.5,.77,0),('box_profile_metal_sheet','898e92',1.5,.46,.68),('fabric_leather_01','977658',1.2,.78,0)]:
 paint(k,c,rough,metal,scale)
for k,c,em in [('neon','ff4729',4.),('lamp','ffb55a',3.2),('bulb','ffdc98',4.),('tube','fff0ac',3.6),('aqua','47fff5',2.6),
  ('display','7afdca',1.8),('ruby','fa2912',2.4),('window','ffaa52',1.2)]:
 paint(k,c,.32,.1,1,em)
def linear(c):
 def f(i):
  x=int(c[i:i+2],16)/255
  return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
 return (f(0),f(2),f(4),1.)
materials={};geometry={};groups={};active='static';letters={};parent={}
def material(k):
 if k in materials:return materials[k]
 col,r,m,scale,glow=palette[k];mat=bpy.data.materials.new(k);mat.diffuse_color=linear(col)
 mat.roughness=r;mat.metallic=m;mat.use_nodes=True
 bs=mat.node_tree.nodes.get('Principled BSDF')
 for key,v in [('Base Color',linear(col)),('Roughness',r),('Metallic',m),('Emission Color',linear(col)),('Emission Strength',glow)]:
  if key in bs.inputs:bs.inputs[key].default_value=v
 materials[k]=mat;return mat
def group(name,pivot=(0,0,0),attach=None):
 global active
 active=name
 if name not in groups:groups[name]=Vector(pivot)
 if attach:parent[name]=attach
 return name
def add(verts,faces,mat,smooth=False,bevel=0):
 key=(active,mat,bool(smooth),bevel)
 if key not in geometry:geometry[key]=([],[])
 points,indices=geometry[key];offset=len(points)
 points.extend(verts);indices.extend([tuple(offset+i for i in f) for f in faces])
def rot(r):
 if isinstance(r,(float,int)):return Matrix.Rotation(r,3,'Z')
 return Euler(r,'XYZ').to_matrix() if not isinstance(r,Matrix) else r
def transform(points,c,r):
 center=Vector(c)
 if not r:return [(x+c[0],y+c[1],z+c[2]) for x,y,z in points]
 R=rot(r)
 return [R@Vector(p)+center for p in points]
def box(c,size,m,r=0,b=0):
 x,y,z=[v*.5 for v in size]
 v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
 add(transform(v,c,r),[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,False,min(b,x*.93,y*.93,z*.93))
def beam(a,b,w,d,m,rounding=0):
 vec=Vector(b)-Vector(a)
 box((Vector(a)+Vector(b))*.5,(w,d,vec.length),m,vec.to_track_quat('Z','Y').to_matrix(),rounding)
def rings(rows,mat,n=20,smooth=True,r=0,c=(0,0,0),axis='z',texture=0,close=True):
 # row=(axis position, first radius, second radius, offset1, offset2)
 verts=[];faces=[]
 for j,row in enumerate(rows):
  u,a,b,*xy=row;x,y=xy or (0.,0.)
  for i in range(n):
   ang=tau*i/n
   f=1+texture*(sin(ang*3+.61*j)+.33*sin(7*ang+j))
   X=x+cos(ang)*a*f;Y=y+sin(ang)*b*f
   verts.append((X,Y,u) if axis=='z' else (u,X,Y) if axis=='x' else (Y,u,X))
   if j:
    k=j*n+i;h=j*n+(i+1)%n;faces.append((k-n,h-n,h,k))
 if close:faces.extend([tuple(reversed(range(n))),tuple(range(len(verts)-n,len(verts)))])
 add(transform(verts,c,r),faces,mat,smooth)
def cylinder(c,rad,h,m,n=16,r=0,top=None,s=True):
 rings([(-h/2,rad,rad),(h/2,top if top!=None else rad,top if top!=None else rad)],m,n,s,r,c)
def pipe(a,b,rad,m,n=10,tip=None):
 d=Vector(b)-Vector(a)
 if d.length>.00001:cylinder((Vector(a)+Vector(b))*.5,rad,d.length,m,n,d.to_track_quat('Z','Y').to_matrix(),tip)
def cable(points,rad,mat,steps=8):
 for i in range(1,len(points)):pipe(points[i-1],points[i],rad,mat,steps)
def ell(c,rad,m,r=0,n=16,k=10,grain=0):
 x,y,z=rad
 rings([(sin(a)*z,x*cos(a),y*cos(a)) for a in [(j/k-.5)*3.115 for j in range(k+1)]],m,n,True,r,c,texture=grain)
def tire(c,rad,t,mat,r=0,n=22,k=8):
 points=[];polys=[]
 for i in range(n):
  for j in range(k):
   a=tau*i/n;u=tau*j/k;R=rad+t*cos(u)
   points.append((R*cos(a),R*sin(a),t*sin(u)))
   h=(i+1)%n;f=(j+1)%k
   polys.append((i*k+j,h*k+j,h*k+f,i*k+f))
 add(transform(points,c,r),polys,mat,True)
def txt(c,word,width,m,extrude=.009,bevel=.002,r=(pi/2,0,0),font='impact',height=None):
 # Built-in Bfont when rebuilding without project fonts.
 data=bpy.data.curves.new('sign',type='FONT')
 data.body=word;data.align_x='CENTER';data.align_y='CENTER';data.extrude=extrude;data.bevel_depth=bevel;data.bevel_resolution=1;data.resolution_u=5
 path=BASE/'tools'/'blender'/'fonts'/(font+'.ttf')
 if path.exists():
  if font not in letters:letters[font]=bpy.data.fonts.load(str(path))
  data.font=letters[font]
 obj=bpy.data.objects.new('Sign',data);bpy.context.scene.collection.objects.link(obj)
 bpy.context.view_layer.update()
 dims=obj.dimensions[:];sx=width/max(.01,dims[0]);sz=(height/dims[1]) if height and dims[1] else sx
 deps=bpy.context.evaluated_depsgraph_get();mesh=bpy.data.meshes.new_from_object(obj.evaluated_get(deps))
 add(transform([(v.co.x*sx,v.co.y*sz,v.co.z) for v in mesh.vertices],c,r),[tuple(p.vertices) for p in mesh.polygons],m,True)
 bpy.data.objects.remove(obj,do_unlink=True);bpy.data.meshes.remove(mesh)
def finish(name,tint=None):
 roots={}
 for k,pivot in groups.items():
  node=bpy.data.objects.new(k,None);bpy.context.scene.collection.objects.link(node);node.location=pivot;roots[k]=node
 for k,v in parent.items():
  roots[k].parent=roots[v];roots[k].location=groups[k]-groups[v]
 for (g,m,smooth,b), (vs,fs) in geometry.items():
  if not vs: continue
  mesh=bpy.data.meshes.new(g+'_'+m)
  off=groups[g]
  mesh.from_pydata([Vector(x)-off for x in vs],[],fs);mesh.update()
  if b:
   bm=bmesh.new();bm.from_mesh(mesh)
   if len(bm.edges):bmesh.ops.bevel(bm,geom=list(bm.edges),offset=b,segments=2,affect='EDGES',profile=.5,clamp_overlap=True)
   bm.normal_update();bm.to_mesh(mesh);bm.free();mesh.update()
  if tint and (shade:=tint(g,m)):
   colors=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='POINT')
   for i,v in enumerate(vs):colors.data[i].color=(*shade(*v),1.)
   mesh.color_attributes.active_color=colors
  uv=mesh.uv_layers.new(name='Surface')
  scale=palette[m][3]
  for poly in mesh.polygons:
   poly.use_smooth=smooth and len(poly.vertices)<=4
   nx,ny,nz=map(abs,poly.normal);a,d=(0,1) if nz>=max(nx,ny) else (0,2) if ny>=nx else (1,2)
   for l in poly.loop_indices:
    p=mesh.vertices[mesh.loops[l].vertex_index].co+off
    uv.data[l].uv=(p[a]/scale,p[d]/scale)
  obj=bpy.data.objects.new(g+'_'+m,mesh);bpy.context.scene.collection.objects.link(obj)
  obj.data.materials.append(material(m));obj.parent=roots[g]
 for o in bpy.data.objects:o.select_set(False)
 bpy.context.scene.unit_settings.system='METRIC'
 bpy.context.scene.render.engine='CYCLES'
 bpy.context.scene.world=bpy.data.worlds.new('Ranch daylight')
 bpy.context.scene.world.color=(.65,.71,.85)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(ART/(name+'.blend')),compress=True)
 bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),export_format='GLB',export_yup=True,export_animations=False,export_materials='EXPORT',export_texcoords=True,export_normals=True,export_vertex_color='ACTIVE' if tint else 'MATERIAL')
 print('Exported',name,'groups',len(roots),'faces',sum(len(x.polygons) for x in bpy.data.meshes),'size',round((OUT/(name+'.glb')).stat().st_size/1024),'KiB')
group('static')
