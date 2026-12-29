const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
const avg=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
export class Gestures{
 constructor(callback){this.send=callback;this.hands=[];this.last={};this.resetFace();this.resetPose()}
 resetFace(){this.closed=null;this.lastFace=-Infinity;this.turned=false;this.expressions={};this.send('eyes',0);this.send('head',0,0)}
 resetPose(){this.shoulder=null;this.holding=0;this.arms={};this.send('pose',0,1)}
 cast(k,t,ms,p){if(t-(this.last[k]??-Infinity)>ms){this.last[k]=t;this.send('cast',k,p)}}
 edge(bucket,k,yes,t,ms,p){
 if(yes&&!bucket[k])this.cast(k,t,ms,p)
 bucket[k]=yes
 }
 face(points,blend,t){
 if(!points||t-this.lastFace>550)this.resetFace()
 if(!points)return
 this.lastFace=t
 const f=Object.fromEntries(blend.map(c=>[c.categoryName,c.score]))
 const eye=Math.min(f.eyeBlinkLeft,f.eyeBlinkRight)
 const closed=eye>(this.closed===null?.47:.3)
 const center=avg(points[33],points[263]),mouth=points[13]
 if(closed){
 this.closed??=t
 let dt=t-this.closed
 if(!this.turned)this.send('eyes',dt)
 if(dt>=3000&&!this.turned){this.cast('night',t,3400,center);this.turned=true;this.send('eyes',0)}
 }else if(this.closed!==null){
 if(!this.turned&&t-this.closed<700)this.cast('rain',t,4500,center)
 this.closed=null;this.turned=false;this.send('eyes',0)
 }
 this.edge(this.expressions,'smile',(f.mouthSmileLeft+f.mouthSmileRight)>.94,t,7000,mouth)
 this.edge(this.expressions,'fly',f.jawOpen>.37,t,5000,mouth)
 this.edge(this.expressions,'blow',f.mouthPucker>.61&&f.jawOpen<.25,t,5500,mouth)
 const w=Math.max(.025,Math.abs(points[263].x-points[33].x))
 this.send('head',clamp((points[33].y-points[263].y)/w,-.55,.55),clamp((points[1].y-center.y)/Math.max(.02,points[152].y-center.y)-.39,-.25,.25))
 }
 body(p,t){
 if(!p||[11,12].some(i=>p[i].visibility<.52)){this.resetPose();return}
 const [a,b,,,l,r]=p.slice(11,17),width=Math.abs(a.x-b.x),d=(u,v)=>Math.hypot(u.x-v.x,u.y-v.y)
 if(width<.06)return
 let center=avg(a,b)
 this.shoulder??={x:center.x,w:width}
 this.send('pose',clamp((center.x-this.shoulder.x)*2,-.5,.5),clamp(width/this.shoulder.w,.78,1.35))
 if(l.visibility<.45||r.visibility<.45){this.holding=0;return}
 const crossed=(l.x-r.x)*(a.x-b.x)<0&&d(l,b)<width*.83&&d(r,a)<width*.83
 if(crossed){
 if(!this.holding)this.holding=t
 if(t-this.holding>440)this.edge(this.arms,'hug',true,t,8500,center)
 }else{this.holding=0;this.arms.hug=false}
 this.edge(this.arms,'sun',!crossed&&Math.max(l.y,r.y)<center.y-.1,t,5000,center)
 this.edge(this.arms,'spread',!crossed&&Math.abs(l.x-r.x)>width*2.35&&Math.max(l.y,r.y)<center.y+.18,t,6500,center)
 }
 release(h){if(h.lock){this.send('up',h.id);h.lock=0}h.gone=true}
 stale(t){for(let h of this.hands)if(t-h.t>300)this.release(h)
 if(this.closed!==null&&t-this.lastFace>550)this.resetFace()}
 hand(raw,t,aspect=1){
 const d=(a,b)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y)
 this.stale(t)
 let used=new Set(),visible=[]
 for(let points of raw.slice(0,2)){
 let h=this.hands.filter(a=>!used.has(a.id)&&!a.gone).sort((a,b)=>d(a.p[9],points[9])-d(b.p[9],points[9]))[0]
 if(!h||d(h.p[9],points[9])>.44){
 let id=this.hands.some(x=>x.id==='L'&&!x.gone)||used.has('L')?'R':'L'
 if(this.hands.some(x=>x.id===id&&!x.gone)||used.has(id))continue
 h={id,p:points,t,lock:0,icons:0,sign:0}
 this.hands=this.hands.filter(a=>a.id!==id);this.hands.push(h)
 }
 used.add(h.id)
 const p=h.p=points.map((u,i)=>({x:h.p[i].x*.34+u.x*.66,y:h.p[i].y*.34+u.y*.66}))
 const w=Math.max(.018,d(p[5],p[17])),tips=[8,12,16,20]
 const dist=tips.map(i=>d(p[i],p[4])/w),curl=tips.filter(i=>d(p[i],p[0])<d(p[i-2],p[0])*1.08).length
 const old=h.center??p[9],center=h.center=avg(p[9],p[0]),vel=(center.x-old.x)/Math.max(16,t-h.t)
 h.t=t;h.dist=dist;h.fist=curl===4
 if(h.fist){if(h.lock)this.send('up',h.id);h.lock=0;if(!h.wasFist)this.cast('fist',t,2400,center)}
 else if(h.lock){
 const pt=p[tips[h.lock-1]]
 if(dist[h.lock-1]>.53){this.send('up',h.id);h.lock=0}
 else this.send('move',h.id,avg(pt,p[4]))
 }else{
 const near=Math.min(...dist)
 if(near<.32){
 h.lock=dist.indexOf(near)+1
 this.send('down',h.id,avg(p[tips[h.lock-1]],p[4]),h.lock-1)
 }
 }
 h.dust=(h.dust||[]).filter(o=>t-o.t<480)
 const j=h.lock||1
 h.dust.push({x:p[4+j*4].x*innerWidth,y:p[4+j*4].y*innerHeight,t,j})
 h.wasFist=h.fist
 h.open=!h.lock&&curl===0&&Math.min(...dist)>.62
 if(h.open){
 if(!h.openAt){h.openAt=t;if(!h.seen)h.icons=t+4000;h.seen=true}
 if(t-h.openAt>1000&&t-h.openAt<1400)h.icons=t+2800
 if(h.ready&&t-h.openAt>280){this.cast('bloom',t,4800,center);h.ready=false}
 if(Math.abs(vel)>.00062){
 if(vel*h.sign<0&&t-h.wave<850)this.cast('wave',t,3000,center)
 h.sign=Math.sign(vel);h.wave=t
 }
 }else{h.openAt=0;if(h.fist)h.ready=true}
 visible.push(h)
 }
 if(visible.length===2&&visible.every(h=>!h.lock&&!h.fist)){
 const [a,b]=visible.map(h=>h.center),mid=avg(a,b),gap=d(a,b),prev=this.duo
 if(prev&&t-prev.t<380){
 if(gap<.19&&prev.gap>=.19){
 if((prev.gap-gap)/(t-prev.t)>.00085){this.cast('clap',t,2600,mid);this.noCup=t+1300}
 else this.cast('gather',t,3500,mid)
 }
 if(gap>.63&&prev.gap<=.63)this.cast('spread',t,5000,mid)
 }
 if(gap<.37&&Math.abs(a.y-b.y)<.17&&t>(this.noCup||0)){
 this.baseY=Math.max(this.baseY||0,mid.y)
 if(this.baseY-mid.y>.095){this.cast('harvest',t,5200,mid);this.baseY=0}
 }else this.baseY=0
 this.duo={gap,t}
 }else{this.duo=null;this.baseY=0}
 this.send('hands',visible)
 }
}
