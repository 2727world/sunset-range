import * as T from 'three';

// Linear HDR scene + depth, screen-space contact shading and separable highlight bloom.
// Low quality skips all post-processing. No prerecorded backdrop is used for live play.
export class Film {
 constructor(renderer) {
  this.renderer=renderer;
  this.enabled=renderer.extensions.has('EXT_color_buffer_float');
  if(!this.enabled)return;
  const opts={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat};
  this.full=new T.WebGLRenderTarget(2,2,{...opts,depthBuffer:true,samples:2});
  this.full.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType);
  this.x=new T.WebGLRenderTarget(2,2,{...opts,depthBuffer:false});
  this.y=new T.WebGLRenderTarget(2,2,{...opts,depthBuffer:false});
  this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  this.fxScene=new T.Scene();
  const vertexShader='varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const U=this.uniforms={
   sceneMap:{value:this.full.texture},bloomMap:{value:this.y.texture},depthMap:{value:this.full.depthTexture},
   px:{value:new T.Vector2()},horizon:{value:new T.Vector2()},focus:{value:0},power:{value:.17},strength:{value:1}
  };
  const blur=(x)=>{
   const uniforms={...U,source:{value:x?this.full.texture:this.x.texture}};
   return new T.ShaderMaterial({uniforms,vertexShader,toneMapped:false,depthTest:false,depthWrite:false,
    fragmentShader:`uniform sampler2D source; varying vec2 uv0; uniform vec2 px;
    void main(){
     vec3 sum=vec3(0.);float total=0.;
     for(int i=-5;i<=5;i++){
      float t=float(i);float w=exp(-t*t*.115);
      vec3 sampleColor=texture2D(source,uv0+px*vec2(${x?'2.98*t,0.':'0.,2.98*t'})).rgb;
      ${x?'sampleColor*=smoothstep(.65,1.83,max(sampleColor.r,max(sampleColor.g,sampleColor.b)));':''}
      sum+=min(vec3(7.),sampleColor)*w;total+=w;
     }
     gl_FragColor=vec4(sum/total,1.);
    }`});
  };
  this.blurX=blur(true);this.blurY=blur(false);
  this.combine=new T.ShaderMaterial({uniforms:U,vertexShader,depthTest:false,depthWrite:false,fragmentShader:`
   varying vec2 uv0;
   uniform sampler2D sceneMap,depthMap,bloomMap;
   uniform vec2 px,horizon;
   uniform float focus,power,strength;
   float distAt(vec2 uv){
     float z=texture2D(depthMap,uv).x;
     return (horizon.x*horizon.y)/(horizon.y-z*(horizon.y-horizon.x));
   }
   float grain(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711,.005837))));}
   void main(){
    vec2 off=uv0-.5;
    float z=distAt(uv0),ao=0.;
    float radius=clamp(.16/(z*px.y),3.,13.);
    vec3 rgb=texture2D(sceneMap,uv0).rgb;
    float blur=focus<=.0?.0:smoothstep(.22,1.6,abs(z-focus)/max(z,.3));
    if(z<36. || blur>.0) {
      vec3 extra=vec3(.0);
      for(int i=0;i<12;i++){
       float a=float(i)*2.399963;
       vec2 v=vec2(sin(a),cos(a))*sqrt((float(i)+.5)/12.);
       float delta=z-distAt(uv0+v*radius*px);
       ao+=smoothstep(.006,.085,delta)*(1.-smoothstep(.117,.58,delta));
       if(blur>.0) extra+=texture2D(sceneMap,uv0+v*px*blur*9.).rgb;
      }
      rgb=mix(rgb,extra/12.,blur*.96);
    }
    rgb*=max(.5,1.-ao*strength*.066);
    rgb+=texture2D(bloomMap,uv0).rgb*power;
    rgb*=1.06-smoothstep(.027,.575,dot(off,off))*.27;
    float l=dot(rgb,vec3(.2126,.7152,.0722));
    rgb=mix(vec3(l),rgb,1.058);
    rgb=mix(rgb*vec3(.974,1.,1.041)+vec3(.001,.002,.004),rgb*vec3(1.075,1.01,.93),smoothstep(.0,1.1,l));
    gl_FragColor=vec4(max(vec3(.0),rgb),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(grain(gl_FragCoord.xy)-.5)*.013;
   }`});
  this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.combine);this.quad.frustumCulled=false;this.fxScene.add(this.quad);
 }
 render(scene,camera,{focus=0,bloom=.14,strength=1,off=false}={}){
   const r=this.renderer;
   if(!this.enabled||off){r.setRenderTarget(null);r.render(scene,camera);return}
   const w=r.domElement.width,h=r.domElement.height;
   if(w!==this.full.width||h!==this.full.height){
    this.full.setSize(w,h);
    this.x.setSize(Math.ceil(w/3),Math.ceil(h/3));this.y.setSize(this.x.width,this.x.height);
    this.uniforms.px.value.set(1/w,1/h);
   }
   this.uniforms.horizon.value.set(camera.near,camera.far);
   this.uniforms.focus.value=focus;this.uniforms.power.value=bloom;this.uniforms.strength.value=strength;
   r.setRenderTarget(this.full);r.render(scene,camera);
   for(const [target,material] of [[this.x,this.blurX],[this.y,this.blurY],[null,this.combine]]){
     this.quad.material=material;r.setRenderTarget(target);r.render(this.fxScene,this.camera);
   }
 }
 dispose(){
  if(!this.enabled)return;
  for(const target of [this.full,this.x,this.y,this.blurX,this.blurY,this.combine,this.quad.geometry])target.dispose();
 }
}
