import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {surveyLevels} from '../public/render/ground-detail.js';

test('coarser survey grids keep the complete seam with no reversed faces or interior cracks',()=>{
 for(const [w,h] of [[78,78],[4,6],[47,35],[77,30],[19,78],[6,5]]){
  const geo=new T.PlaneGeometry(1,1,w,h),pick=surveyLevels(geo,w,h);
  const n=w+1;
  let count=Infinity;
  for(const x of [0,65,132,281]){
   pick(x,0,false);
   const {start,count:used}=geo.drawRange;
   assert(used<=count);count=used;
   const boundary=new Set();
   function pair(a,b){
    if(boundary.has(b+' '+a))boundary.delete(b+' '+a);
    else{assert(!boundary.has(a+' '+b));boundary.add(a+' '+b)}
   }
   let area=0;
   const indices=geo.index.array;
   for(let i=start;i<start+used;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    assert(Math.max(a,b,c)<n*(h+1));
    const A=(c%n-a%n)*(Math.floor(b/n)-Math.floor(a/n))-(b%n-a%n)*(Math.floor(c/n)-Math.floor(a/n));
    assert(A>0);area+=A;pair(a,b);pair(b,c);pair(c,a);
   }
   assert.equal(area,2*w*h);
   for(let u=0;u<w;u++){pair(u,u+1);pair(h*n+u+1,h*n+u)}
   for(let v=0;v<h;v++){pair((v+1)*n,v*n);pair(v*n+w,(v+1)*n+w)}
   assert.equal(boundary.size,0);
  }
  if(w>30&&h>20)assert(count<6*w*h*.18);
 }
});
