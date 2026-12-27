import * as T from 'three';
const TAU=Math.PI*2;
const shader=`
uniform float clock,needle,turn,progress,season,beat,wind,startAt;
uniform vec4 eggs[6];
uniform vec4 tracks[8];
attribute vec4 seed;
varying vec3 tint;
vec4 palette(float s) {
 if(s<.5)return vec4(.455,.675,.267,.238);
 if(s<1.5)return vec4(.17,.506,.253,.37);
 if(s<2.5)return vec4(.933,.645,.245,.675);
 return vec4(.90,.945,1.,.142);
}
void main(){
 vec2 base=seed.xy;
 #ifdef GROUND
 base=position.xz;
 #endif
 float sn=sin(turn),cs=cos(turn);
 vec2 pt=mat2(cs,sn,-sn,cs)*base;
 float a=mod(atan(base.y,base.x)-startAt,6.2831853);
 float f=smoothstep(-.023,.023,progress-a);
 if(progress<=.0001)f=0.;
 float next=mod(season+1.,4.);
 vec4 style=mix(palette(season),palette(next),f);
 float rnd=seed.z;
 float gust=sin(pt.x*3.1+pt.y*2.6-clock*1.75)+sin(pt.y*4.7-pt.x*1.64-clock*1.23)*.5;
 float fuzz=sin(base.x*5.7+sin(base.y*6.4))*sin(base.y*4.8+sin(base.x*3.));
 float shade=.998-.032*pt.x-.02*pt.y+.045*gust+.069*fuzz;
 float height=style.w*(.64+.64*seed.w);
 vec2 dir=vec2(cos(needle),sin(needle));
 float along=dot(pt,dir);
 float sweep=dot(pt,vec2(-dir.y,dir.x));
 float reach=smoothstep(0.,1.,along);
 float bend=reach*exp(-abs(sweep)*mix(3.,12.,step(0.,sweep)));
 float shadeArm=exp(-abs(sweep-.064)*mix(30.,9.,smoothstep(3.2,3.8,along)))*reach;
 shade*=1.-.42*shadeArm;
 vec2 push=vec2(0.);
 float flatten=0.;
 for(int i=0;i<6;i++){
  vec4 e=eggs[i];
  if(e.z<.01)break;
  vec2 d=pt-e.xy;
  float dist=length(d)/e.z;
  float close=1.-smoothstep(.4,1.32,dist);
  push+=d/max(.05,length(d))*close*.23*e.w;
  flatten=max(flatten,close*e.w);
  float occ=length(d-vec2(.20,-.1)*e.z)/e.z;
  shade*=1.-.79*(1.-smoothstep(.23,1.43,occ))*e.w;
 }
 for(int i=0;i<8;i++){
  vec4 trail=tracks[i];
  float age=clock-trail.z;
  if(age>3.)continue;
  float gap=length(pt-trail.xy)/max(.15,trail.w);
  float ripple=(1.-smoothstep(.08,.46,abs(gap-age*4.5)))*(1.-smoothstep(.1,.72,age));
  flatten=max(flatten,.38*ripple);
  if(style.w<.17){
   float trailMark=(1.-smoothstep(.36,.86,gap))*(1.-age/3.);
   flatten=max(flatten,.69*trailMark);shade*=1.-.23*trailMark;
  }
 }
 shade*=.66+.34*smoothstep(1.07,1.32,length(pt));
 float flow=gust*.115*wind+beat*.09;
 vec2 force=vec2(.21+flow,.08+gust*.06)+vec2(-dir.y,dir.x)*bend*.67;
 vec3 v=vec3(pt.x,.004,pt.y);
 #ifdef GROUND
 tint=style.rgb*shade*.57;
 #elif defined(BLOSSOM)
 float spring=mix(1.-step(.5,season),1.-step(.5,next),f);
 float size=step(.5,spring)*(1.-flatten)*(.6+.55*seed.w);
 v.xz+=height*force+push+position.xz*size;
 v.y+=height*(1.-bend*.45)+.036*size+position.y*size;
 vec3 petals=mix(vec3(1.,.991,.87),vec3(1.,.666,.604),step(.79,rnd));
 tint=mix(petals,vec3(1.,.67,.1),position.y>.014?1.:0.)*clamp(shade+.16,.52,1.16);
 #else
 float h=position.y;
 vec2 lean=vec2(cos(rnd*91.),sin(rnd*91.));
 v.xz+=(force+.225*lean)*height*h*h+push*h+vec2(position.x,0.)*(.77+.45*rnd);
 v.y+=height*h*(1.-.59*bend-.66*flatten);
 float speck=(.745+.27*rnd+.14*seed.w);
 float snow=mix(step(2.5,season),step(2.5,next),f);
 tint=style.rgb*shade*mix(.55,1.24,h)*speck;
 tint+=vec3(.14,.096,.028)*smoothstep(.68,1.,h)*rnd;
 tint=mix(tint,vec3(.84,.91,1.)*shade*(.8+h*.21+.08*seed.z),snow*.77);
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
}`;
const frag=`varying vec3 tint;
void main(){gl_FragColor=vec4(tint,1.);}`;
export function meadow(scene,low){
 const uniforms={};
 for(const name of ['clock','needle','turn','progress','season','beat','wind','startAt'])uniforms[name]={value:0};
 uniforms.eggs={value:Array.from({length:6},()=>new T.Vector4())};
 uniforms.tracks={value:Array.from({length:8},()=>new T.Vector4(0,0,-10,0))};
 let s=9823;
 function rand(){s=(s*16807)%2147483647;return s/2147483647}
 function mesh(g,tag){
  const m=new T.ShaderMaterial({uniforms,defines:{[tag]:1},vertexShader:shader,fragmentShader:frag,side:T.DoubleSide});
  const o=new T.Mesh(g,m);o.frustumCulled=false;scene.add(o);return o;
 }
 const ground=new T.RingGeometry(1.065,4.979,192,5).rotateX(-Math.PI/2);
 ground.setAttribute('seed',new T.BufferAttribute(new Float32Array(ground.attributes.position.count*4),4));
 mesh(ground,'GROUND');
 function instances(v,indices,count,tag){
  const geo=new T.InstancedBufferGeometry(),seeds=new Float32Array(count*4);
  for(let i=0;i<count;i++){
   const a=rand()*TAU,r=Math.sqrt(1.17+rand()*23.63);
   seeds.set([Math.cos(a)*r,Math.sin(a)*r,rand(),rand()],4*i);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(indices);
  geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));geo.instanceCount=count;
  mesh(geo,tag);
  return geo;
 }
 const w=low?.030:.018;
 const grass=instances([-w,0,0,w,0,0,-w*.62,.58,0,w*.62,.58,0,0,1,0],[0,1,2,1,3,2,2,3,4],low?35000:93000,'GRASS');
 const verts=[],idx=[];
 function petal(x,z,angle,r,h){
  const start=verts.length/3;
  for(let j=0;j<8;j++){
   const u=r*Math.cos(TAU*j/8),v=r*.81*Math.sin(TAU*j/8);
   verts.push(x+Math.cos(angle)*u-Math.sin(angle)*v,h+.004*u/r,z+Math.sin(angle)*u+Math.cos(angle)*v);
   if(j>1)idx.push(start,start+j-1,start+j);
  }
 }
 for(let i=0;i<5;i++){const a=TAU*i/5;petal(Math.cos(a)*.033,Math.sin(a)*.033,a,.03,.006)}
 petal(0,0,0,.024,.021);
 instances(verts,idx,low?245:440,'BLOSSOM');
 return {uniforms,grass};
}
