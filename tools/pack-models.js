import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {meshopt,weld} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
 'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder
});
const dir='public/models/';
await mkdir('.tmp/raw',{recursive:true});
for(const file of await readdir(dir)) {
 if(!file.endsWith('.glb'))continue;
 const raw=await readFile(dir+file);
 const doc=await io.readBinary(raw);
 if(doc.getRoot().listExtensionsUsed().some(e=>e.extensionName==='EXT_meshopt_compression')){console.log(file,'compressed, skip');continue}
 const pivots=doc.getRoot().listNodes().filter(n=>n.listChildren().length).map(n=>n.getName());
 await writeFile('.tmp/raw/'+file,raw);
 await doc.transform(weld(),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:16,quantizeTexcoord:14}));
 const glb=await io.writeBinary(doc);
 const check=await io.readBinary(glb);
 for(const p of pivots)assert(check.getRoot().listNodes().some(n=>n.getName()===p),p);
 await writeFile(dir+file,glb);
 console.log(file,raw.length,'→',glb.length);
}
