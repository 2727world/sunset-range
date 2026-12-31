// Two targets share rendering and rules. They never share network transports.
import {build} from 'esbuild';
import {reels} from '../public/voice-index.js';
import {fileURLToPath} from 'node:url';
import {resolve,join,basename} from 'node:path';
import {copyFile,readFile,writeFile,mkdir,readdir,unlink,realpath} from 'node:fs/promises';
const root=fileURLToPath(new URL('../',import.meta.url));
const path=(...s)=>resolve(root,...s);
const local=process.argv.includes('--local');
const out=path(local?'exports/site':'dist');
// Only the independent server requires Node 22.13+ for SQLite.
await mkdir(out,{recursive:true});
if(await realpath(out)!==join(await realpath(root),local?'exports/site':'dist'))throw Error('Unexpected build directory');
const entry=local?'node':'vibe';
const bundle=await build({
  absWorkingDir:root,entryPoints:{game:'public/main.js',look:'public/style.css'},
  alias:{'#platform':path('public/platform/'+entry+'.js')},
  entryNames:'[name]-[hash]',chunkNames:'piece-[hash]',outdir:out,write:false,
  // VibeHub may serve a module from a content-addressed response URL.
  // Resolve every static and dynamic import against index.html at this release.
  publicPath:local?'':'range-modules/',
  metafile:true,assetNames:'[name]',target:['es2022'],splitting:true,format:'esm',bundle:true,
  external:['./fonts/*','./posters/*','./materials/*','./models/*'],
  minify:true,legalComments:'none',charset:'utf8',logLevel:'warning'
});
const modules=Object.keys(bundle.metafile.inputs);
if(modules.some(id=>id.endsWith('/platform/'+(local?'vibe':'node')+'.js')||id.startsWith('server/')))throw Error('Mixed transports');
const keep=new Set();
let html=await readFile(path('public/index.html'),'utf8');
html=html.replace('<!--platform-->',local?'':'<script type="importmap">{"imports":{"range-modules/":"./"}}</script>\n<script async src="https://gamesvibe.app/sdk/v3/vibehub.js"></script>');
for(const f of bundle.outputFiles){
 const name=basename(f.path);
 if(!local&&name.startsWith('look-')){
  // A cached stylesheet can change base URL too. Keep font & poster URLs
  // relative to the document, with no knowledge of the release id or host.
  if(/<\/style/i.test(f.text))throw Error('Invalid stylesheet');
  html=html.replace('<link rel="stylesheet" href="./%CSS%">',()=>'<style>'+f.text+'</style>');
  continue;
 }
 keep.add(name);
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
// Only ship reels referenced by this release. A new mix has a new hash.
const voices=join(out,'voices'),used=new Set(Object.values(reels).flatMap(cues=>Object.values(cues).map(([f])=>f)));
const mp3=/^[a-z]+-[0-9a-f]{12}\.mp3$/;
await mkdir(voices,{recursive:true});
if(await realpath(voices)!==join(await realpath(out),'voices'))throw Error('Unexpected voice directory');
for(const name of used){
 if(!mp3.test(name))throw Error('Unexpected reel '+name);
 await copyFile(path('public','voices',name),join(voices,name));
}
for(const f of await readdir(voices,{withFileTypes:true})){
 if(f.isFile()&&mp3.test(f.name)&&!used.has(f.name))await unlink(join(voices,f.name));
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
