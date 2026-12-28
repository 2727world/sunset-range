import * as T from 'three';

// Stitched emblems are shared between the vest and the cabin display.
// All paths use the same small embroidery hoop, in 100 x 100 units.
const motifs={
 peak:'M19 64 39 32 48 45 56 38 81 69 23 69 M32 45 39 49 43 43 M43 56 48 45 M55 26a7 7 0 1 0 14 0a7 7 0 1 0 -14 0',
 wheat:'M49 75V42 M50 45Q37 35 50 21Q63 35 50 45 M48 56Q32 55 30 39Q45 40 48 56 M51 56Q68 55 70 39Q55 40 51 56 M48 69Q32 68 30 54Q45 54 48 69 M51 69Q68 68 70 54Q55 54 51 69',
 sprout:'M35 74Q50 70 65 74 M50 71Q49 53 58 42 M53 55Q50 27 76 27Q75 55 53 55M49 62Q24 63 24 40Q47 39 49 62',
 heart:'M50 73C41 64 15 49 25 33Q35 19 50 35Q65 19 75 33C85 49 59 64 50 73 M23 51H39L44 44L51 58L57 51H77',
 antlers:'M43 72Q44 57 34 52Q17 45 22 30M34 51Q31 46 33 28M43 58Q46 51 42 40 M25 44L18 40 M57 72Q56 57 66 52Q83 45 78 30M66 51Q69 46 67 28M57 58Q54 51 58 40 M75 44L82 40M40 73H60',
 shoe:'M28 27H42L39 40Q31 66 50 65Q69 66 61 40L58 27H72Q91 79 50 79Q9 79 28 27 M28 43H29M27 54H28M31 65H32M71 43H72M72 54H73M68 65H69',
 paw:'M50 48C40 48 23 72 36 73Q50 68 64 73C77 72 60 48 50 48 M34 33a6 9 0 1 0 12 0a6 9 0 1 0 -12 0M54 33a6 9 0 1 0 12 0a6 9 0 1 0 -12 0M22 48a5 7 -24 1 0 10 -3a5 7 -24 1 0 -10 3M78 48a5 7 24 1 1 -10 -3a5 7 24 1 1 10 3',
 flame:'M55 78Q85 64 65 36Q66 46 60 46Q61 29 44 20Q49 34 38 42L35 31Q10 69 46 78C33 61 52 56 49 44Q67 62 55 78'
};
const patches=new Map(),shapes=new WeakMap();
export function emblem(item){
 if(!patches.has(item)){
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d');
  ctx.translate(8,8);ctx.scale(2.4,2.4);ctx.lineCap=ctx.lineJoin='round';
  const hoop=r=>{ctx.beginPath();ctx.arc(50,50,r,0,Math.PI*2)};
  const trim='#'+item.trim.toString(16).padStart(6,'0');
  hoop(49);ctx.fillStyle='#302419';ctx.fill();ctx.strokeStyle=trim;ctx.lineWidth=2;ctx.stroke();
  hoop(45);ctx.fillStyle='#'+item.vest.toString(16).padStart(6,'0');ctx.fill();
  ctx.fillStyle='rgba(18,11,8,.32)';ctx.fill();
  ctx.setLineDash([1.6,3]);ctx.stroke();ctx.setLineDash([]);
  ctx.lineWidth=4.1;ctx.stroke(new Path2D(motifs[item.icon]));
  ctx.globalCompositeOperation='source-atop';ctx.lineWidth=.37;
  ctx.strokeStyle='rgba(252,241,216,.31)';
  for(let x=-100;x<=100;x+=1.24){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+100,100);ctx.stroke()}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  patches.set(item,new T.MeshStandardMaterial({map,roughness:.91,alphaTest:.42,side:T.DoubleSide}));
 }
 return patches.get(item);
}

// Project onto the *packed* back panel. Quantized GLB meshes can have a
// residual translation and scale below the Vest pivot. Use those directly
// to follow every crease without a rectangular card floating above it.
export function seam(vest){
 const body=vest.children.find(o=>o.isMesh&&o.name==='Vest_duck');
 if(!body)return;
 if(!shapes.has(body.geometry)){
  body.updateMatrix();
  const g=body.geometry,points=[],uv=[],nrm=[],v=new T.Vector3(),n=new T.Vector3();
  const position=g.getAttribute('position'),normal=g.getAttribute('normal');
  const count=g.index?.count??position.count,verts=[];
  for(let j=0;j<position.count;j++){
   v.fromBufferAttribute(position,j).applyMatrix4(body.matrix);
   n.fromBufferAttribute(normal,j).transformDirection(body.matrix);
   verts.push({x:v.x,y:v.y,z:v.z,n:n.clone()});
  }
  for(let j=0;j<count;j+=3){
   const tri=[0,1,2].map(k=>verts[g.index?g.index.getX(j+k):j+k]);
   if(tri.some(p=>p.z>-.078)||tri.every(p=>p.y> .068)||tri.every(p=>p.y<-.172)||
      tri.every(p=>p.x<-.122)||tri.every(p=>p.x>.122))continue;
   for(const p of tri){
    points.push(p.x,p.y,p.z-.00165);nrm.push(p.n.x,p.n.y,p.n.z);
    uv.push(.5-p.x/.222,.5+(p.y+.052)/.222);
   }
  }
  const cloth=new T.BufferGeometry();
  for(const [name,data,size] of [['position',points,3],['normal',nrm,3],['uv',uv,2]])cloth.setAttribute(name,new T.Float32BufferAttribute(data,size));
  shapes.set(body.geometry,cloth);
 }
 return shapes.get(body.geometry);
}
export function sew(vest,item){
 let patch=vest.getObjectByName('Keepsake');
 if(!item?.icon){if(patch)patch.visible=false;return}
 if(!patch){
  const g=seam(vest);if(!g)return;
  patch=new T.Mesh(g,emblem(item));patch.name='Keepsake';vest.add(patch);patch.receiveShadow=true;
 }
 patch.material=emblem(item);patch.visible=true;
}
