import * as T from 'three';

// Look through the facade into a shallow room. Project each fragment onto
// a rear wall, an intermediate bookshelf, and a shade right at the glass.
// Each layer has a different optical depth as the pedestrian walks past.
export function shopGlass(){
 const mat=new T.MeshStandardMaterial({roughness:.173,metalness:.38});
 const dusk=mat.userData.twilight={value:0};
 mat.onBeforeCompile=s=>{
  s.uniforms.uTwilight=dusk;
  s.vertexShader='varying vec3 vPane;varying vec3 vFront;varying vec3 vGlassEye;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vPane=position;
   vFront=vec3(0.);
   vGlassEye=vec3(0.,0.,-1.);
   #ifdef USE_INSTANCING
    vFront=instanceMatrix[3].xyz;
    mat4 frame=modelMatrix*instanceMatrix;
    vec3 ray=cameraPosition-(frame*vec4(position,1.)).xyz;
    vGlassEye=vec3(dot(ray,normalize(frame[0].xyz)),dot(ray,normalize(frame[1].xyz)),dot(ray,normalize(frame[2].xyz)));
   #endif
  `);
  s.fragmentShader=`
   uniform float uTwilight;
   varying vec3 vPane;varying vec3 vFront;varying vec3 vGlassEye;
   float shopRand(float a){return fract(sin(a*8.3581+1.5)*4387.62);}
   float shopBox(vec2 v, vec2 r){
    vec2 edge=abs(v)-r;
    return 1.-smoothstep(-.009,.009,max(edge.x,edge.y));
   }
  `+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(vPane.z<-.49){
    vec3 eye=normalize(vGlassEye);
    vec2 delta=clamp(eye.xy/max(.48,-eye.z),vec2(-1.63),vec2(1.63));
    float k=shopRand(floor(vFront.x*11.)+floor(vFront.y)*14.);
    vec2 p=vPane.xy;
    vec2 wall=p-delta*.73;
    vec2 shelf=p-delta*.33;
    float shade=.86-.27*abs(wall.x);
    float lamp=length((wall-vec2(.5-k,.26))*vec2(1.16,1.526));
    float bulb=1.-smoothstep(.049,.081,lamp);
    float variation=k>.22?.89:.32;
    float life=uTwilight*variation;
    vec3 room=mix(vec3(.165,.109,.062),vec3(1.075,.462,.119),life)*shade;
    room*=1.+.085*sin(wall.x*39.+1.);
    room+=vec3(1.28,.71,.182)*(exp(-lamp*4.2)+1.71*bulb)*(.34+.9*life);
    vec2 book=vec2(fract(shelf.x*12.)-.5,shelf.y+.26);
    float gap=shopRand(floor(shelf.x*12.)+k*7.);
    float stack=.076+.167*gap;
    float books=shopBox(book-vec2(0.,stack*.5),vec2(.424,stack*.5));
    room=mix(room,vec3(.016+.056*gap,.026+.042*k,.031)*(1.+life*2.),books*.907);
    room*=1.-.763*shopBox(shelf+vec2(0.,.273),vec2(1.55,.023));
    room*=1.-.47*shopBox(shelf+vec2(0.,.394),vec2(1.55,.102));
    // Scalloped blind, fabric folds, then a reflected fir skyline.
    float fade=1.-smoothstep(8.,24.,length(vViewPosition));
    float shade2=.339+.083*k+.018*cos(p.x*37.);
    room*=1.-smoothstep(shade2,shade2+.014,p.y)*.657;
    float curtain=smoothstep(.317,.397,abs(p.x)+.055*sin(p.y*7.));
    room=mix(room,vec3(.096,.047,.023)*(.96+.53*sin(p.x*138.))*(1.+3.9*life),curtain*.8);
    float angle=clamp(-eye.z,.0,1.);
    float wave=(vFront.x+p.x*1.56+eye.x*18.)*.74;
    float ridgeline=.11+.08*sin(wave*.72)+.051*sin(wave*2.)+.027*cos(wave*12.);
    float treeTops=smoothstep(ridgeline-.018,ridgeline+.039,-eye.y);
    vec3 sky=mix(vec3(.11,.191,.178),vec3(.458,.679,.814),treeTops)*(1.-.85*uTwilight);
    float reflection=clamp(.204+.45*pow(1.-angle,2.),.13,.467);
    vec3 detail=mix(room,sky,reflection);
    vec3 farWindow=mix(vec3(.099,.143,.143),vec3(.913,.416,.113)*variation,life);
    outgoingLight=outgoingLight*.441+mix(farWindow,detail,.58+fade*.42);
   }
   #include <opaque_fragment>`);
 };
 return mat;
}
