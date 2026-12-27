// This optional mesh supplies the distant, animated silhouettes. It is derived
// entirely from the published cattle rig and never blocks entry to the range.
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
const doc=await io.read(model('cattle'));
// The near and far rigs share the original shader-driven torso. Tiny parts,
// eyelashes and individual tufts give way to the silhouette at this distance.
for(const n of doc.getRoot().listNodes()){
 if(/^(Ox_hide|Blink|Forelock|Mantle|Head_(glint|guardHair|milk|amber)|Ear._(brass|ink|guardHair))/.test(n.getName()))n.dispose();
}
for(const m of doc.getRoot().listMeshes()){
 for(const p of m.listPrimitives())p.setAttribute('TEXCOORD_0',null);
}
await doc.transform(prune(),simplify({simplifier:MeshoptSimplifier,ratio:.13,error:.052}),
 meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:14}));
await io.write(model('cattle-far'),doc);
