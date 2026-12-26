// Two targets share rendering and rules. They never share network transports.
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {resolve,join,basename} from 'node:path';
import {copyFile,readFile,writeFile,mkdir,readdir,unlink,realpath} from 'node:fs/promises';
const root=fileURLToPath(new URL('../',import.meta.url));
const path=(...s)=>resolve(root,...s);
const local=process.argv.includes('--local');
const out=path(local?'exports/site':'dist');
if(!process.version.match(/^v(2[2-9]|[3-9]\d)\./))throw Error('Use Node 22.13+');
await mkdir(out,{recursive:true});
if(await realpath(out)!==join(await realpath(root),local?'exports/site':'dist'))throw Error('Unexpected build directory');
const entry=local?'node':'vibe';
const bundle=await build({
  absWorkingDir:root,entryPoints:{game:'public/main.js',look:'public/ui/base.css'},
  alias:{'#platform':path('public/platform/'+entry+'.js')},
  entryNames:'[name]-[hash]',chunkNames:'piece-[hash]',outdir:out,write:false,
  metafile:true,assetNames:'[name]',target:['es2022'],splitting:true,format:'esm',bundle:true,
  external:['./fonts/*','./posters/*','./materials/*','./models/*'],
  minify:true,legalComments:'none',charset:'utf8',logLevel:'warning'
});
const modules=Object.keys(bundle.metafile.inputs);
if(modules.some(id=>id.endsWith('/platform/'+(local?'vibe':'node')+'.js')||id.startsWith('server/')))throw Error('Mixed transports');
const keep=new Set();
let html=await readFile(path('public/index.html'),'utf8');
html=html.replace('<!--platform-->',local?'':'<script async src="https://gamesvibe.app/sdk/v3/vibehub.js"></script>');
for(const f of bundle.outputFiles){
 const name=basename(f.path);keep.add(name);
 if(name.startsWith('game-'))html=html.replace('%APP%',name);
 if(name.startsWith('look-'))html=html.replace('%CSS%',name);
 await writeFile(f.path,f.contents);
}
if(/%APP%|%CSS%/.test(html))throw Error('Missing entry point');
for(const dir of ['models','fonts','materials','posters']){
 const folder=path('public',dir);const dest=join(out,dir);
 await mkdir(dest,{recursive:true});
 for(const f of await readdir(folder,{withFileTypes:true})){
  if(!f.isFile()||!/^[-\w.]+\.(glb|woff2|webp|txt|png|jpg|svg)$/i.test(f.name))throw Error('Unexpected asset '+f.name);
  await copyFile(join(folder,f.name),join(dest,f.name));
 }
}
const font=path('node_modules/@fontsource/noto-sans-sc');
await copyFile(join(font,'LICENSE'),join(out,'fonts/noto.LICENSE.txt'));
await copyFile(join(font,'files/noto-sans-sc-chinese-simplified-500-normal.woff2'),join(out,'fonts/noto.woff2'));
let notes=await readFile(path('CREDITS.md'),'utf8');
for(const source of ['three/LICENSE','lucide/LICENSE','meshoptimizer/LICENSE.md']){
 notes+='\n\n'+source+'\n'+await readFile(path('node_modules',source),'utf8');
}
await writeFile(join(out,'licenses.txt'),notes);
await writeFile(join(out,'index.html'),html);
for(const f of await readdir(out,{withFileTypes:true})){
 if(f.isFile()&&!keep.has(f.name)&&/^(game|look|piece)-[0-9A-Z]{8}\.(css|js)$/.test(f.name))await unlink(join(out,f.name));
}
console.log((local?'Node':'VibeHub')+' → '+out+' · '+[...keep].join(' · '));
