// Reuse each named rigid pivot. Generate meshopt-compressed geometry for
// actors too far from the camera to see stitching, individual lashes or hair.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {meshopt,simplify,prune} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
import {fileURLToPath} from 'node:url';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const model=name=>fileURLToPath(new URL('../public/models/'+name+'.glb',import.meta.url));
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
 'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder
});
for(const name of ['horse','rancher','sheepdog']){
 const doc=await io.read(model(name));
 const triangles=()=>doc.getRoot().listMeshes().reduce((n,mesh)=>
  n+mesh.listPrimitives().reduce((m,p)=>m+p.getIndices().getCount()/3,0),0);
 const before=triangles();
 for(const m of doc.getRoot().listMeshes()){
  for(const p of m.listPrimitives())p.setAttribute('TEXCOORD_0',null);
 }
 await doc.transform(prune(),simplify({simplifier:MeshoptSimplifier,ratio:.208,error:.022}),
  meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:14}));
 console.log(name,before,triangles());
 await io.write(model(name+'-range'),doc);
}
