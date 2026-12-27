import * as T from 'three';
import {GLTFLoader} from './vendor/examples/jsm/loaders/GLTFLoader.js';
import {meadow} from './meadow.js';
const {PI,cos,sin,atan2,random,abs,min,max,hypot,exp}=Math, TAU=PI*2;
const clamp=(x,a,b)=>max(a,min(b,x)),mod=x=>(x%TAU+TAU)%TAU;
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const lerp=(x,y,s)=>x+(y-x)*s;
const choice=a=>a[Math.floor(random()*a.length)];
export async function garden({state,kinds,listen,seasonUI,note,$}){
 const canvas=$('garden'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,4,-4,.1,100);
 const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
 const low=innerWidth<760||!!(info&&/SwiftShader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)));
 const softLight=new T.HemisphereLight(0xfff5e6,0xffc99e,1.44);
 scene.add(softLight);
 function lamp(x,y,z,color,power){
  const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light);return light;
 }
 lamp(-4,7,4,0xfff4de,2.14);lamp(3,4,-4,0xffefbb,2.23);lamp(4,2,3,0xc0e6ff,.43);
 const data=await new GLTFLoader().loadAsync('assets/atelier.glb?v=green2');
 const find=n=>data.scene.getObjectByName(n);
 const record=find('Platter'),arm=find('Wheat'),model=find('Egg');
 for(const o of [record,arm])o.traverse(m=>{
  if(!m.material)return;
  m.material.metalness*=.62;
  if(['Brass','Honey','Grain'].includes(m.material.name)){
   m.material.emissive.set('#ffa128');m.material.emissiveIntensity=.13;
  }
 });
 scene.add(record,arm);
 const {uniforms:u,grass}=meadow(scene,low);
 let width,height,scale,tilt;
 function resize(){
  width=innerWidth;height=innerHeight;
  const mobile=width<=740&&width<height,short=height<=540&&width>height;
  renderer.setPixelRatio(min(devicePixelRatio,low?1.55:1.85));
  renderer.setSize(width,height,false);
  tilt=mobile?.80:short?.545:.611;
  const diameter=min(width*(mobile?.945:.82),(height-(mobile?277:short?115:226))/(sin(tilt)+.09));
  scale=max(min(width*.78,height*.68),diameter)/10;
  cam.left=-width/scale/2;cam.right=-cam.left;cam.top=height/scale/2;cam.bottom=-cam.top;
  const target=vec(0,-(mobile?min(51,height*.059):short?9:21)/scale/cos(tilt),0);
  cam.position.copy(target).add(vec(0,sin(tilt)*20,cos(tilt)*20));cam.lookAt(target);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
 }
 window.addEventListener('resize',resize);resize();
 // Soft circular sprite for floating lights
 const image=document.createElement('canvas');image.width=image.height=64;
 const c=image.getContext('2d'),glow=c.createRadialGradient(32,32,0,32,32,32);
 for(const [n,a] of [[0,1],[.16,.95],[.28,.42],[.5,.13],[1,0]])glow.addColorStop(n,'rgba(255,255,255,'+a+')');
 c.fillStyle=glow;c.fillRect(0,0,64,64);
 const texture=new T.CanvasTexture(image);
 const skyCount=260,sky=new Float32Array(skyCount*3),dustGeo=new T.BufferGeometry();
 dustGeo.setAttribute('position',new T.BufferAttribute(sky,3));
 const dust=new T.Points(dustGeo,new T.PointsMaterial({size:.085,transparent:true,opacity:.84,map:texture,depthWrite:false,color:0xffeba7,blending:T.AdditiveBlending}));
 dust.frustumCulled=false;scene.add(dust);
 const motes=Array.from({length:skyCount},(_,i)=>[random()*TAU,i<75?5.4+random()*5:Math.sqrt(random())*5,random()*5,random()]);
 const petals=new T.InstancedMesh(new T.SphereGeometry(1,8,5),new T.MeshStandardMaterial({color:0xffb5b0,roughness:.74}),32);
 const flake=new T.Object3D();
 petals.frustumCulled=false;scene.add(petals);
 const sphere=new T.SphereGeometry(1,14,10);
 const materials={};
 function bead(group,color,x,y,z,w,h,d){
  const mat=materials[color]??=new T.MeshStandardMaterial({color,roughness:.44});
  const o=new T.Mesh(sphere,mat);o.scale.set(w,h,d);o.position.set(x,y,z);group.add(o);return o;
 }
 function blossom(){
  const g=new T.Group();
  for(let i=0;i<6;i++){
   const a=TAU*i/6;bead(g,0xfff8dc,.135*cos(a),0,.135*sin(a),.108,.062,.082).rotation.y=-a;
  }
  bead(g,0xffb423,0,.059,0,.109,.076,.109);return g;
 }
 const eggList=[];
 let footprint=0;
 function imprint(e){
  u.tracks.value[footprint++%8].set(e.x,e.z,t,e.r);
  e.trail={x:e.x,z:e.z};
 }
 let t=0,needle=-.59,turn=0,startAt=needle,progress=0,season=0,mode=-1,spin=0,flex=0;
 let pointer=null,lastPair=5,groupAction=9;
 const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const childOf=e=>eggList.find(q=>q.base===e);
 function freeSpot(r){
  let best=vec(),score=-Infinity;
  for(let i=0;i<75;i++){
   const a=random()*TAU,rr=1.16+r+random()*(3.62-2*r),x=rr*cos(a),z=rr*sin(a);
   const gap=min(...eggList.map(e=>dist(e,{x,z})-r-e.r));
   const points=min(gap,1.1)+.095*z-.25*(Math.abs(x)<1.2&&z>2.8);
   if(points>score){score=points;best=vec(x,0,z)}
  }
  return best;
 }
 function add(type,initial=false){
  if(eggList.length>=6)return note('草地已经坐满啦');
  const [,w,h,color]=kinds[type],o=model.clone(true),r=w*.94;
  const pt=initial?vec(-1.17,0,2.32):freeSpot(r);
  const body=o.getObjectByName('Body');body.material=body.material.clone();body.material.color.set(color);
  body.material.roughness=.48;
  const eyes=o.children.filter(p=>/^Eye/.test(p.name));
  const smile=o.getObjectByName('Smile');
  const sparks=o.children.filter(p=>p.name.startsWith('Spark'));
  const flower=blossom();flower.visible=false;o.add(flower);
  const snow=bead(o,0xffffff,0,2.026,0,.48,.118,.41);snow.visible=false;
  const bug=new T.Sprite(new T.SpriteMaterial({map:texture,color:0xffff69,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));bug.visible=false;bug.scale.setScalar(.26);
  scene.add(o,bug);
  const e={o,body,eyes,sparks,smile,lid:0,gaze:0,laugh:0,flower,snow,bug,type,w,h,r,x:pt.x,z:pt.z,y:initial?0:2.4,vy:0,vx:0,vz:0,
   seed:random()*10,action:'idle',until:0,next:t+1+random()*3,look:0,lean:0,press:0,bounce:0,
   blink:t+2+random()*3,base:null,ride:0,bump:0,hat:0,secret:t+(initial?4:3+random()*6),last:-9};
  eggList.push(e);$('count').textContent=eggList.length+'/6';
  if(eggList.length===6)note('草地已经坐满啦');
 }
 add(0,true);
 function release(e){
  const above=childOf(e);if(above){above.base=null;above.vx=1.3;above.vz=.5}
  e.base=null;
 }
 function remove(e){
  release(e);scene.remove(e.o,e.bug);e.bug.material.dispose();e.body.material.dispose();
  eggList.splice(eggList.indexOf(e),1);$('count').textContent=eggList.length+'/6';
 }
 function act(e,name,duration){e.action=name;e.since=t;e.until=t+duration;e.next=e.until+1.5+random()*4;e.friend=null}
 function hop(e,speed=3){
  if(!e.base&&e.y<.035&&e.vy<=.03){e.vy=speed;e.bounce=.12}
 }
 function bound(e){
  const d=hypot(e.x,e.z)||.001,a=d<.01?1:e.x/d,b=d<.01?0:e.z/d;
  const radius=clamp(d,1.09+e.r*.88,4.91-e.r);
  if(d!==radius){
   e.x=a*radius;e.z=b*radius;const v=e.vx*a+e.vz*b;
   if((d-radius)*v>0){e.vx-=1.35*v*a;e.vz-=1.35*v*b}
  }
 }
 function stack(e,b){
  if(!b||b===e||childOf(b)||b.base?.base||childOf(e)||b===pointer?.egg||b.y>3.7)return;
  e.base=b;e.x=b.x;e.z=b.z;e.vy=e.vx=e.vz=0;e.y=b.y+b.h*1.94+.13;
  e.ride=t+4+random()*4;act(e,'seat',6);act(b,'sway',2);
 }
 function seasonAt(x,z){
  if(mode>=0)return mode;
  return (season+(mod(atan2(z,x)-turn-startAt)<progress?1:0))%4;
 }
 function together(){
  const free=eggList.filter(e=>!e.base&&!childOf(e)&&e!==pointer?.egg&&e.y<.2);
  if(free.length<2)return;
  const a=choice(free),b=free.filter(e=>e!==a).sort((x,y)=>dist(x,a)-dist(y,a))[0];
  const cold=seasonAt(a.x,a.z)===3;
  const run=!cold&&random()<.35;
  const small=a.r<b.r?a:b,big=a===small?b:a;
  act(small,run?'chase':'nuzzle',cold?5.6:3.2);small.friend=big;
  act(big,run?'walk':'nuzzle',3.15);big.friend=small;
  small.climb=!cold&&!run&&small.r<big.r*.87&&random()<.55;
 }
 function actions(e,dt,local){
  if(t>e.until&&e.action!=='idle'){e.action='idle';e.friend=null}
  if(e.base){
   if(t>e.ride){release(e);e.vx=1.8;e.vy=1.4}return;
  }
  if(t>e.next&&!childOf(e)){
   const moves=[['sway','look','rest'],['walk','hop','sway'],['look','sway','look'],['rest','roll','sway'],['hide','look','rest'],['hop','walk','roll']];
   const action=choice(moves[e.type]);act(e,action,action==='roll'?1.45:1.4+random()*2);
   if(action==='hop')hop(e,3.4);
   if(action==='roll')e.vx=e.x>0?-1.4:1.4;
  }
  // Small seasonal vignettes run independently of the music clock.
  if(t>e.secret&&!childOf(e)){
   e.secret=t+9+random()*8;
   if(local===0)act(e,'sneeze',3.1);
   if(local===1)act(e,'firefly',4.5);
   if(local===2)act(e,'hide',2.8);
   if(local===3){act(e,'rest',4);lastPair=0}
  }
  if(e.action==='walk'||e.action==='roll'){
   e.vx+=(-e.z*.89)*dt;e.vz+=(e.x*.89)*dt;
  }
  if(e.friend&&eggList.includes(e.friend)&&e.friend!==pointer?.egg){
   const b=e.friend,d=dist(e,b)||.001;
   const pull=min(5,max(0,d-e.r-b.r+.12)*5);
   e.vx+=(b.x-e.x)*pull/d*dt;e.vz+=(b.z-e.z)*pull/d*dt;
   if(e.climb&&e.action==='nuzzle'&&d<e.r+b.r+.16){stack(e,b);e.climb=false}
  }
  if(e.action==='firefly'){
   e.vx+=sin(t*2+e.seed)*dt*3;e.vz+=cos(t*2+e.seed)*dt*2;
  }
  const rel=atan2(e.z,e.x)-needle;
  const side=sin(rel)*hypot(e.x,e.z),ahead=cos(rel)>0;
  if(spin>.02&&ahead&&abs(side)<e.r+.21&&e.bump<t&&e.y<.6){
   e.bump=t+1.65;flex=.095;
   if(e.type===3||e.type===4){
    act(e,'roll',1.25);e.vx-=sin(needle)*2.6;e.vz+=cos(needle)*2.6;
   }else {hop(e,4.1);act(e,'hop',.84)}
  }
  if(spin>.02&&ahead&&abs(side)<e.r+.075&&e.y<.67)flex=max(flex,.095);
 }
 function physics(dt){
  if(t>lastPair){together();lastPair=t+5+random()*5}
  if(t>groupAction&&state.playing&&state.pulse>.47){
   for(const e of eggList)if(e!==pointer?.egg&&!childOf(e))hop(e,2.2+random()*1.15);
   groupAction=t+8+random()*7;
  }
  for(const e of eggList){
   if(e===pointer?.egg)continue;
   actions(e,dt,seasonAt(e.x,e.z));
   if(e.base)continue;
   const angle=spin*.065*dt;
   if(spin<.1){
    const side=cos(needle)*e.z-sin(needle)*e.x;
    if(e.x*cos(needle)+e.z*sin(needle)>0&&abs(side)<e.r+.13){
     const push=(e.r+.14-abs(side))*Math.sign(side||1)*dt*10;
     e.x-=sin(needle)*push;e.z+=cos(needle)*push;
    }
   }
   const x=e.x;
   e.x+=dt*e.vx-angle*e.z;e.z+=dt*e.vz+angle*x;
   e.vx*=exp(-2.1*dt);e.vz*=exp(-2.1*dt);
   e.vy-=11*dt;e.y+=e.vy*dt;
   if(e.y<0){
    if(e.vy<-.9){e.bounce=clamp(-e.vy*.048,0,.28);imprint(e)}
    else if(seasonAt(e.x,e.z)===3&&(!e.trail||dist(e.trail,e)>.45))imprint(e);
    e.vy=e.vy<-1?-e.vy*.24:0;e.y=0;
   }
   bound(e);
  }
  for(let pass=0;pass<3;pass++)for(let i=0;i<eggList.length;i++){
   const a=eggList[i];if(a.base||a===pointer?.egg)continue;
   for(const b of eggList.slice(i+1)){
    if(b.base||b===pointer?.egg||abs(b.y-a.y)>1.2)continue;
    const d=dist(a,b),push=(a.r+b.r-d)*.51;
    if(push<=0)continue;
    const nx=d<.001?1:(a.x-b.x)/d,nz=d<.001?0:(a.z-b.z)/d;
    a.x+=push*nx;a.z+=push*nz;b.x-=push*nx;b.z-=push*nz;
    bound(a);bound(b);
   }
  }
  for(let n=0;n<2;n++)for(const e of eggList)if(e.base){
   e.x=e.base.x;e.z=e.base.z;e.y=e.base.y+e.base.h*1.955;
  }
 }
 function pose(e,dt,i){
  const local=seasonAt(e.x,e.z),p=t+e.seed,k=e.action;
  const age=t-(e.since||0),held=pointer?.egg===e,drag=held&&pointer.drag;
  const head=!!childOf(e),sneeze=k==='sneeze'&&!held&&!head;
  const relax=k==='rest'||held&&!drag&&pointer.held;
  if(t>e.blink+.18)e.blink=t+2+random()*4;
  const eyeClosed=relax||t>e.blink||sneeze&&age>1.85&&age<2.24;
  // Independent shape keys on each clone. Eyes look down on ascent and up on descent.
  const jumping=!drag&&!e.base&&e.y>.035;
  e.lid=lerp(e.lid,eyeClosed?1:0,1-exp(-dt*36));
  e.gaze=lerp(e.gaze,jumping?clamp(-e.vy*.6,-1,1):k==='firefly'?.51:0,1-exp(-dt*14));
  e.laugh=lerp(e.laugh,jumping&&(k==='hop'||t-e.last<1||e.type===5)?1:0,1-exp(-dt*17));
  for(const eye of e.eyes){
   const mix=eye.morphTargetInfluences,ids=eye.morphTargetDictionary;
   mix[ids.Blink]=e.lid;
   mix[ids.LookDown]=max(0,-e.gaze)*(1-e.lid);
   mix[ids.LookUp]=max(0,e.gaze)*(1-e.lid);
  }
  e.smile.morphTargetInfluences[e.smile.morphTargetDictionary.Laugh]=e.laugh;
  e.sparks.forEach(o=>o.visible=e.lid<.25);
  const soft=state.soft?.45:1;
  const wiggle=sin(4*p)*.03+sin(1.82*p)*.035;
  const friend=e.friend&&eggList.includes(e.friend)?e.friend:null;
  const look=friend?clamp((friend.x-e.x)*.35,-.62,.62):k==='look'?.58*sin(age*2):k==='firefly'?.53*sin(2*age):sin(p)*.16;
  e.look=lerp(e.look,look,min(1,dt*5));
  e.lean=lerp(e.lean,k==='sway'?.19*sin(age*4):k==='nuzzle'?-e.look*.28:relax?.11:k==='seat'?.14*sin(age*4):k==='dizzy'?.25*sin(age*16):0,min(1,dt*8));
  e.press=lerp(e.press,drag?-.14:held&&pointer.held?.26:k==='hide'?.42:relax?.09:0,min(1,dt*10));
  e.bounce*=exp(-dt*9);
  let squeeze=e.bounce+e.press+.023*sin(p*2.6)+state.pulse*.082*soft;
  if(sneeze&&age>1.48&&age<2.15)squeeze+=sin((age-1.48)*7)*.155;
  if(jumping)squeeze-=.14*min(1,e.y*3.8)*soft;
  const phase=clamp(age/(e.until-e.since||1),0,1);
  let roll=k==='roll'?TAU*phase*phase*(3-2*phase):0;
  const spring=e.h*(1-squeeze);
  e.o.scale.set(e.w*(1+squeeze*.43),spring,e.w*(1+squeeze*.43));
  e.o.rotation.order='YXZ';
  const pitch=tilt-.067+wiggle*.36;
  e.o.rotation.set(-pitch,e.look,(wiggle+e.lean)*soft+roll);
  const rel=atan2(e.z,e.x)-needle,side=abs(sin(rel))*hypot(e.x,e.z);
  const pass=cos(rel)>0&&spin>.01?1-clamp((side-e.r*.76)/.31,0,1):0;
  const lift=e.base?(e.base.lift||0):max(0,pass*.82-e.y);
  e.lift=lift;
  // Pivot close to the body's centre to keep both its feet and its shadow in place.
  const centre=cos(roll)*spring;
  // A slight setback keeps the lower egg's eyes clear from the elevated camera.
  let setback=0;
  for(let q=e;q.base;q=q.base)setback+=(q.h+q.base.h)*.84*sin(tilt/2);
  e.o.position.set(e.x+sin(roll)*spring,e.y+lift+spring*.922-centre*cos(pitch),e.z+centre*sin(pitch)-setback);
  const s=clamp((age-2.01)*2.3,0,2.8);
  e.flower.visible=sneeze&&age<2.98;
  if(sneeze){
   e.flower.position.set(-.17+.6*s,2.08+max(0,1-age*1.5)+s*.92-s*s*.42,.08+.54*s);
   e.flower.rotation.set(.34+s,.23,-.17+s*2);e.flower.scale.setScalar(min(1,(3.02-age)*3));
  }
  e.hat=lerp(e.hat,local===3&&!head?1:0,dt*1.7);
  e.snow.visible=e.hat>.05;e.snow.scale.set(.5*e.hat,.14*e.hat,.48*e.hat);
  e.bug.visible=k==='firefly'&&!held;
  if(e.bug.visible)e.bug.position.set(e.x+sin(age*2)*1.1,e.y+1.5+cos(age*3)*.2,e.z+.77);
  u.eggs.value[i].set(e.x,e.z,e.r,clamp(1-e.y*.56-lift*.55,.05,1));
 }
 const ray=new T.Raycaster(),ground=new T.Plane(vec(0,1,0),0);
 function screen(ev){
  const uv=new T.Vector2(ev.clientX/width*2-1,1-ev.clientY/height*2);
  ray.setFromCamera(uv,cam);return ray.ray.intersectPlane(ground,vec());
 }
 function pick(ev,skip){
  screen(ev);
  const list=eggList.filter(e=>e!==skip);
  const hit=ray.intersectObjects(list.map(e=>e.body),false)[0];
  if(hit)return eggList.find(e=>e.body===hit.object);
  return list.find(e=>{
   const uv=vec(e.x,e.y+e.h,e.z).project(cam);
   return hypot((uv.x+1)*width*.5-ev.clientX,(1-uv.y)*height*.5-ev.clientY)<max(19,e.r*scale);
  });
 }
 canvas.onpointerdown=ev=>{
  if(pointer||ev.button!==0)return;
  const egg=pick(ev);if(!egg)return;
  const from=screen(ev);
  canvas.setPointerCapture(ev.pointerId);
  pointer={egg,id:ev.pointerId,from,px:ev.clientX,py:ev.clientY,x:egg.x,z:egg.z,time:t,drag:false,held:false};
  canvas.style.cursor='grabbing';act(egg,'idle',.5);
 };
 canvas.onpointermove=ev=>{
  if(!pointer){canvas.style.cursor=pick(ev)?'grab':'';return}
  if(ev.pointerId!==pointer.id)return;
  const p=pointer,e=p.egg;
  if(!p.drag&&hypot(p.px-ev.clientX,p.py-ev.clientY)>6){
   p.drag=true;release(e);$('bin').hidden=false;document.body.classList.add('moving');
  }
  if(!p.drag)return;
  const v=screen(ev);e.x=p.x+v.x-p.from.x;e.z=p.z+v.z-p.from.z;
  e.y=.94;e.vy=e.vx=e.vz=0;
  const r=$('bin').getBoundingClientRect();
  p.discard=ev.clientY>r.top-23&&abs(ev.clientX-width*.5)<r.width*.63;
  $('bin').classList.toggle('hot',p.discard);
 };
 function drop(ev,cancel=false){
  const p=pointer;if(!p||ev.pointerId!==p.id)return;
  const e=p.egg;pointer=null;canvas.style.cursor='';
  $('bin').hidden=true;document.body.classList.remove('moving');
  if(cancel){e.x=p.x;e.z=p.z;return}
  if(p.drag){
   if(p.discard){remove(e);return}
   const target=pick(ev,e);
   const b=(target!==e&&target)||eggList.filter(b=>b!==e&&!childOf(b)&&dist(e,b)<(e.r+b.r)*.68).sort((a,b)=>b.y-a.y)[0];
   bound(e);
   if(b)stack(e,b);
  }else if(!p.held){
   if(e.base)release(e);
   e.vy=3.34;e.bounce=.18;
   if(t-e.last<.6){act(e,'dizzy',1);e.vx=(random()-.5)*2.7}
   else act(e,'hop',.84);
   e.last=t;
  }else act(e,'sway',1);
 }
 canvas.onpointerup=ev=>drop(ev);
 canvas.onpointercancel=ev=>drop(ev,true);
 canvas.onlostpointercapture=ev=>drop(ev,true);
 canvas.oncontextmenu=ev=>ev.preventDefault();
 function updateDust(){
  const which=progress>PI?(season+1)%4:season;
  // Petals and chaff only appear over the corresponding part of the record.
  let count=0;
  for(let i=0;i<32;i++){
   const [dir,r,ph,rate]=motes[i+80],stage=(ph+t*(.25+rate*.15))%3;
   const a=dir+turn+.09*sin(t+ph),x=r*cos(a),z=r*sin(a);
   const s=seasonAt(x,z);
   if(s!==0&&s!==2)continue;
   const size=Math.sin(PI*stage/3)*(.65+rate*.45);
   flake.position.set(x,s===0?3.3-stage:.42+stage*.56,z);
   flake.scale.set(.069*size,.012*size,(s===0?.039:.016)*size);
   flake.rotation.set(t+ph,rate+t*.8,dir+t);
   flake.updateMatrix();petals.setMatrixAt(count,flake.matrix);
   petals.setColorAt(count,petals.material.color.setHex(s===0?0xffb5b0:0xffcc71));count++;
  }
  petals.material.color.setHex(0xffffff);petals.count=count;
  petals.instanceMatrix.needsUpdate=true;
  if(petals.instanceColor)petals.instanceColor.needsUpdate=true;
  dust.material.color.setHex([0xffefa4,0xe3ff5e,0xffcc69,0xe1f5ff][which]);
  dust.material.size=clamp(scale*.1,5,12)*([.92,1.47,.93,1.02][which]+state.high*.5);
  dust.material.opacity=[.55,.87,.77,.98][which];
  for(let i=0;i<skyCount;i++){
   const [dir,r,ph,rate]=motes[i],a=dir+.04*t*(rate+.4);
   const y=which===3?5-((ph+t*.67)%5):.32+(ph+t*(.14+.13*rate))%4.5;
   if(i>124&&which!==3&&which!==2){sky[3*i+1]=-50;continue}
   sky[3*i]=r*cos(a)+.19*sin(t+ph);
   sky[3*i+1]=i<80?y-1.6:y;
   sky[3*i+2]=r*sin(a);
  }
  dustGeo.attributes.position.needsUpdate=true;
 }
 let last=performance.now(),frames=0,shown=-1;
 function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden){last=now;return}
  const elapsed=(now-last)/1000;
  if(elapsed<(low?1/37:1/73))return;
  const dt=min(.09,elapsed);last=now;t+=dt;
  listen(dt,t);
  spin=lerp(spin,state.playing?(.655+.42*state.bass)*(state.soft?.66:1):0,1-exp(-dt*3.2));
  if(spin<.001)spin=0;
  needle+=dt*spin;turn+=dt*spin*.145;
  if(state.season!==mode){
   mode=state.season;if(mode>=0)season=mode;
   else if(progress>PI)season=(season+1)%4;
   progress=0;startAt=needle-turn;
   for(const e of eggList)e.secret=t+1.4+random()*3;
  }
  if(mode<0){
   progress=needle-turn-startAt;
   if(progress>=TAU){season=(season+1)%4;progress-=TAU;startAt+=TAU}
  }
  const nowSeason=progress>PI?(season+1)%4:season;
  if(shown!==nowSeason){shown=nowSeason;seasonUI(shown)}
  if(pointer&&!pointer.drag&&t-pointer.time>.36)pointer.held=true;
  flex*=exp(-dt*6);
  const steps=Math.ceil(dt*80);for(let n=0;n<steps;n++)physics(dt/steps);
  record.rotation.y=-turn;arm.rotation.y=-needle;arm.rotation.z=flex*.24+sin(t*2)*.006;
  eggList.forEach((e,i)=>pose(e,dt,i));
  for(let i=eggList.length;i<6;i++)u.eggs.value[i].set(0,0,0,0);
  const env={clock:t,needle,turn,progress,season,startAt,beat:state.pulse,wind:state.soft?.4:1};
  for(const name in env)u[name].value=env[name];
  updateDust();
  renderer.render(scene,cam);
  if(++frames===45&&t>2.5)grass.instanceCount=min(42000,grass.instanceCount);
 }
 document.addEventListener('visibilitychange',()=>last=performance.now());
 requestAnimationFrame(frame);
 return {add};
}
