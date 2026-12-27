import assert from 'node:assert/strict';

// Use only public controls and the projected point positions on the board.
export async function makeBatch(p,mobile,slot,ss=async()=>{}){
 const cdp=mobile?await p.context().newCDPSession(p):null;
 const guide=async name=>{
  const sel='.'+name+'[style]';
  await p.locator(sel).waitFor();
  return p.locator(sel).evaluate(e=>({
   x:parseFloat(e.style.left),y:parseFloat(e.style.top),width:parseFloat(e.style.width),
   a:Number(e.style.transform.match(/rotate\(([^r]+)rad/)?.[1]??0)
  }));
 };
 async function path(samples,point){
  for(let i=0;i<=samples;i++){
   const [x,y]=point(i/samples);
   if(mobile){
    await cdp.send('Input.dispatchTouchEvent',{type:i===0?'touchStart':'touchMove',touchPoints:[{x,y,id:1}]});
   }else{
    await p.mouse.move(x,y);
    if(!i)await p.mouse.down();
   }
  }
  if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  else await p.mouse.up();
 }
 // A short tap must not slice the batch.
 const a=await guide('blade-path');
 await path(2,t=>[a.x+t*2,a.y+t*2]);
 assert.deepEqual((await slot()).prep.knife,{x:[],z:[]});
 for(let i=0;i<4;i++){
  const {x,y,width,a}=await guide('blade-path');
  await path(5,t=>[x+(.07+.86*t)*width*Math.cos(a),y+(.07+.86*t)*width*Math.sin(a)]);
  const w=(await slot()).prep;
  assert.equal(w.knife.x.length+w.knife.z.length,i+1);
 }
 await p.locator('.prep-surface[data-work=cut]').waitFor();
 await ss('HandMill');
 for(let i=0;i<2;i++){
  const a=await guide('load-guide'),b=await guide('funnel-guide');
  await path(5,t=>[a.x+t*(b.x-a.x),a.y+t*(b.y-a.y)]);
  await p.waitForTimeout(540);
  const wheel=await guide('wheel-guide'),handle=await guide('handle-guide');
  const a0=Math.atan2(handle.y-wheel.y,handle.x-wheel.x);
  const turn=t=>[wheel.x+wheel.width*.5*Math.cos(a0+t*Math.PI*2),wheel.y+wheel.width*.5*Math.sin(a0+t*Math.PI*2)];
  if(!i){
   // Returning to the same screen point after a backwards circle is not a tap.
   await path(14,t=>turn(-t));
   assert.equal((await slot()).prep.crank.turns,0,'a reverse turn does not grind');
   await path(6,t=>turn(t*.5));
   await p.waitForTimeout(300);
   assert.equal((await slot()).prep.crank.turns,2,'releasing the handle stops grinding');
   await ss('HalfTurn');
   await path(6,t=>turn(.5+t*.5));
  }else await path(14,turn);
  const s=await slot();
  if(!i){assert.equal(s.prep.crank.turns,4);assert.equal(s.today.made,0)}
  else {assert.equal(s.prep.step,'ground');assert.equal(s.today.made,1120)}
 }
 if(cdp)await cdp.detach();
}
