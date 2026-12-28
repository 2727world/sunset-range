import {kinds} from './wildlife.js';
import {read,write} from './save.js';

const key='valley-frames';
export const jpeg=url=>typeof url==='string'&&url.length<=1550000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(url);
export function framed(){
 const raw=read(key);
 return kinds.map(id=>{
  const v=raw?.[id];
  return !v||!jpeg(v.url)||v.url.length>156000||!Number.isSafeInteger(v.day)||v.day<1?null:{id,url:v.url,day:v.day,gold:v.gold===true};
 });
}
// Only a small, locally stored print is hung in the restaurant. The album
// can rotate independently, and saves/room traffic never contain images.
let serial=0;
export const frameVersion=()=>serial;
export function hang(id,img,day,gold){
 const originals=framed().filter(Boolean);
 if(!kinds.includes(id)||!img.width||!img.height)return false;
 const copy=document.createElement('canvas');
 copy.width=436;copy.height=304;
 const ctx=copy.getContext('2d'),scale=Math.max(copy.width/img.width,copy.height/img.height);
 const w=img.width*scale,h=img.height*scale;
 ctx.drawImage(img,(copy.width-w)/2,(copy.height-h)/2,w,h);
 const fresh={url:copy.toDataURL('image/jpeg',.83),day,gold:!!gold};
 if(fresh.url.length>156000)fresh.url=copy.toDataURL('image/jpeg',.55);
 const data=Object.fromEntries(originals.map(o=>[o.id,o]));
 if(data[id]?.gold&&!gold)return false;
 data[id]=fresh;
 if(!write(key,data))return false;
 serial++;return true;
}
export function takeDown(id){
 const data=Object.fromEntries(framed().filter(v=>v&&v.id!==id).map(o=>[o.id,o]));
 if(write(key,data))serial++;
}

export function watchFrames(){
 if(typeof window!=='undefined')window.addEventListener('storage',e=>{
  if(e.key===null||e.key==='sunset.v1.'+key)serial++;
 });
}
