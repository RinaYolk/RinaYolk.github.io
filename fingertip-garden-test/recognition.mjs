const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
const avg=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
export class Gestures{
 constructor(callback){this.send=callback;this.hands=[];this.last={};this.resetFace();this.resetPose()}
 resetFace(){
 this.closed=null;this.lastFace=-Infinity;this.turned=false;this.expressions={}
 this.opened=false;this.peak=0;this.baseline=[0,0];this.previousCenter=null
 this.send('eyes',0);this.send('head',0,0);this.send('lids',null)
 }
 resetPose(){
 this.shoulder=null;this.holding=null;this.arms={};this.lastPose=-Infinity
 this.hugFrames=0;this.lastCross=-Infinity;this.unfold=null;this.send('pose',0,1)
 }
 cast(k,t,ms,p){if(t-(this.last[k]??-Infinity)>ms){this.last[k]=t;this.send('cast',k,p)}}
 edge(bucket,k,yes,t,ms,p){
 if(yes&&!bucket[k])this.cast(k,t,ms,p)
 bucket[k]=yes
 }
 face(points,blend,t,aspect=1){
 if(!points||t-this.lastFace>450)this.resetFace()
 if(!points)return
 const center=avg(points[33],points[263]),mouth=points[13]
 const d=(a,b)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y)
 const span=d(points[33],points[263])
 if(this.previousCenter&&d(this.previousCenter,center)>Math.max(.10,span*.65))this.resetFace()
 this.previousCenter=center;this.lastFace=t
 const f=Object.fromEntries(blend.map(c=>[c.categoryName,c.score]))
 const lids=[points[145],points[374]].map(({x,y})=>({x,y:y+span*.013})).sort((a,b)=>a.x-b.x)
 this.send('lids',lids)
 // Estimate vertical lid opening relative to eye width, with a slowly adapting open-eye reference.
 const pairs=[[33,133,159,145,158,153],[362,263,386,374,385,380]]
 const score=pairs.map(([a,b,u,l,j,k],i)=>{
 const width=d(points[a],points[b])
 const ratio=(d(points[u],points[l])+d(points[j],points[k]))/(2*width)
 const blink=(i?f.eyeBlinkLeft:f.eyeBlinkRight)??0
 if(!Number.isFinite(ratio)||width<.008)return blink
 if(blink<.27&&ratio>.115&&ratio<.62)
 this.baseline[i]=Math.max(ratio,this.baseline[i]*.989)
 const base=this.baseline[i]||.29
 const closed=clamp((1-ratio/base)*1.19,0,1)
 return blink*.57+closed*.43
 })
 const weakest=Math.min(...score),both=(score[0]+score[1])*.5
 const shut=weakest>.385&&both>.475
 const open=Math.max(...score)<.365&&both<.30
 if(this.closed===null&&open)this.opened=true
 if(shut&&this.closed===null){
 this.closed=t;this.peak=both;this.samples=0
 }
 if(this.closed!==null){
 const dt=t-this.closed
 if(open){
 if(!this.turned&&this.opened&&dt>=32&&dt<800&&(this.samples>=2||this.peak>.585)){
 this.cast('rain',t,190,{...center,lids})
 }
 this.opened=true;this.closed=null;this.turned=false;this.send('eyes',0)
 }else{
 this.peak=Math.max(this.peak,both)
 if(shut){this.samples++;this.confirmed=t}
 if(t-this.confirmed>175){this.closed=null;this.opened=false;this.send('eyes',0)}
 else if(!this.turned){
 this.send('eyes',dt)
 if(dt>=3000&&shut&&this.samples>=8){
 this.cast('night',t,3100,center);this.turned=true;this.send('eyes',0)
 }
 }
 }
 }
 this.edge(this.expressions,'smile',(f.mouthSmileLeft+f.mouthSmileRight)>.94,t,7000,mouth)
 this.edge(this.expressions,'fly',f.jawOpen>.37,t,5000,mouth)
 this.edge(this.expressions,'blow',f.mouthPucker>.68&&f.jawOpen<.25,t,5500,mouth)
 const w=Math.max(.025,Math.abs(points[263].x-points[33].x))
 this.send('head',clamp((points[33].y-points[263].y)/w,-.55,.55),clamp((points[1].y-center.y)/Math.max(.02,points[152].y-center.y)-.39,-.25,.25))
 }
 body(p,t,aspect=1){
 if(t-this.lastPose>550)this.resetPose()
 if(!p||[11,12].some(i=>!p[i]||(p[i].visibility??1)<.53)){
 if(t-this.lastPose>280)this.resetPose()
 return
 }
 this.lastPose=t
 const [a,b,,,l,r]=p.slice(11,17)
 const dx=(b.x-a.x)*aspect,dy=b.y-a.y,width=Math.hypot(dx,dy)
 if(width<.065||Math.abs(dx)<width*.7){this.holding=null;return}
 const center=avg(a,b)
 this.shoulder??={x:center.x,w:width}
 this.send('pose',clamp((center.x-this.shoulder.x)*2,-.5,.5),clamp(width/this.shoulder.w,.78,1.35))
 // Shoulder-local coordinates. Wrists can be hidden behind the opposite upper arm.
 const local=q=>{
 const x=(q.x-center.x)*aspect,y=q.y-center.y
 return {x:(dx*x+dy*y)/width**2,y:Math.sign(dx)*(dx*y-dy*x)/width**2,v:q.visibility??1}
 }
 const side=(i,sign)=>{
 let wrist=local(p[15+i]),elbow=local(p[13+i])
 let palm=[p[17+i],p[19+i],p[21+i]].filter(q=>q&&(q.visibility??1)>.47).map(local)
 let palmX=palm.reduce((s,q)=>s+q.x,0)/(palm.length||1)
 let across=wrist.x*sign
 let reach=across>.075||(across>-.075&&palm.length>=2&&palmX*sign>.23)
 let folded=elbow.v<.44||(elbow.y>-.1&&elbow.y<1.24&&elbow.y>wrist.y-.035&&sign*(wrist.x-elbow.x)>.105)
 let high=wrist.y>-.31&&wrist.y<.56&&across<.99
 let sure=wrist.v>.38||(wrist.v>.20&&elbow.v>.52&&palm.length>=2&&palmX*sign>.20)
 return {across,ok:reach&&folded&&high&&sure,low:wrist.y>.64}
 }
 const left=side(0,1),right=side(1,-1)
 const crossed=left.ok&&right.ok&&left.across+right.across>.295
 if(crossed){
 this.unfold=null
 if(this.holding===null||t-this.lastCross>315){this.holding=t;this.hugFrames=0}
 this.lastCross=t;this.hugFrames++
 if(t-this.holding>=300&&this.hugFrames>=3)this.edge(this.arms,'hug',true,t,4000,center)
 }else{
 if(t-this.lastCross>250){this.holding=null;this.hugFrames=0}
 if((l.visibility??1)<.42||(r.visibility??1)<.42)return
 if(left.across<-.12||right.across<-.12||left.low||right.low){
 this.unfold??=t
 if(t-this.unfold>350)this.arms.hug=false
 }else this.unfold=null
 }
 if(crossed||this.arms.hug)return
 this.edge(this.arms,'sun',Math.max(l.y,r.y)<center.y-.1,t,5000,center)
 this.edge(this.arms,'spread',Math.abs(l.x-r.x)*aspect>width*2.35&&Math.max(l.y,r.y)<center.y+.18,t,6500,center)
 }
 release(h){if(h.lock){this.send('up',h.id);h.lock=0}h.gone=true}
 stale(t){for(let h of this.hands)if(t-h.t>300)this.release(h)
 if(this.fistHold&&t-this.fistHold.last>225)this.fistHold=null
 if(this.closed!==null&&t-this.lastFace>550)this.resetFace()}
 hand(raw,t,aspect=1){
 const d=(a,b)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y)
 this.stale(t)
 if((this.arms.hug||this.hugFrames>=2)&&t-this.lastCross<360){
 for(const h of this.hands)this.release(h)
 this.fistHold=null;this.duo=null;this.baseY=0;this.send('hands',[]);return
 }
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
 const p=h.p=points.map((u,i)=>({x:h.p[i].x*.24+u.x*.76,y:h.p[i].y*.24+u.y*.76}))
 const w=Math.max(.018,d(p[5],p[17])),tips=[8,12,16,20]
 const dist=tips.map(i=>d(p[i],p[4])/w),curl=tips.filter(i=>d(p[i],p[0])<d(p[i-2],p[0])*1.08).length
 const old=h.center??p[9],center=h.center=avg(p[9],p[0]),vel=(center.x-old.x)/Math.max(16,t-h.t)
 h.t=t;h.dist=dist;h.palm=w;h.progress=0
 // Require fingers to curl back towards the palm, not just meet the thumb.
 const reach=tips.map(i=>d(p[i],p[0])/Math.max(.005,d(p[i-2],p[0])))
 const tucked=tips.filter((i,j)=>reach[j]<1.075&&d(p[i],center)<w*1.14).length
 h.fist=curl>=3&&tucked>=3&&Math.max(...reach)<1.20
 h.confirmedFist=h.fist&&reach.filter(n=>n<1.025).length>=3&&w>.032
 if(h.fist)h.reopenAt=t+190
 if(h.fist){if(h.lock)this.send('up',h.id);h.lock=0;if(!h.wasFist&&raw.length===1&&!this.afterClear(t))this.cast('fist',t,1850,center)}
 else if(h.lock){
 const pt=p[tips[h.lock-1]]
 if(dist[h.lock-1]>.56){this.send('up',h.id);h.lock=0}
 else this.send('move',h.id,avg(pt,p[4]))
 }else{
 const near=Math.min(...dist)
 if(near<.38&&curl<3&&t>=(h.reopenAt??0)&&!this.afterClear(t)){
 h.lock=dist.indexOf(near)+1
 this.send('down',h.id,avg(p[tips[h.lock-1]],p[4]),h.lock-1)
 }
 }
 h.dust=(h.dust||[]).filter(o=>t-o.t<480)
 const j=h.lock||1
 h.dust.push({x:p[4+j*4].x*innerWidth,y:p[4+j*4].y*innerHeight,t,j})
 h.wasFist=h.fist
 h.open=!h.lock&&!h.fist&&curl<=1&&Math.min(...dist)>.51
 this.trackSweep(h,t,aspect)
 if(h.open){
 if(!h.openAt){h.openAt=t;if(!h.seen)h.icons=t+4000;h.seen=true}
 if(t-h.openAt>1000&&t-h.openAt<1400)h.icons=t+2800
 if(this.afterClear(t))h.ready=false
 if(h.ready&&t-h.openAt>230){this.cast('bloom',t,4800,center);h.ready=false}
 if(raw.length===1&&Math.abs(vel)>.00044&&!this.afterClear(t)){
 if(vel*h.sign<0&&t-h.wave<850)this.cast('wave',t,2000,center)
 h.sign=Math.sign(vel);h.wave=t
 }
 }else{h.openAt=0;if(h.fist)h.ready=true}
 visible.push(h)
 }
 this.checkFists(visible,t,d)
 if(visible.length===2&&!this.afterClear(t)&&visible.every(h=>!h.lock&&!h.fist)){
 this.sweep(visible,t)
 const [a,b]=visible.map(h=>h.center),mid=avg(a,b),gap=d(a,b),prev=this.duo
 if(prev&&t-prev.t<380){
 if(gap<.19&&prev.gap>=.19){
 if((prev.gap-gap)/(t-prev.t)>.00085){this.cast('clap',t,2600,mid);this.noCup=t+1300}
 else this.cast('gather',t,3500,mid)
 }
 if(gap>.63&&prev.gap<=.63&&t-(this.last.gust??-Infinity)>370)this.cast('spread',t,5000,mid)
 }
 if(gap<.37&&Math.abs(a.y-b.y)<.17&&t>(this.noCup||0)){
 this.baseY=Math.max(this.baseY||0,mid.y)
 if(this.baseY-mid.y>.095){this.cast('harvest',t,5200,mid);this.baseY=0}
 }else this.baseY=0
 this.duo={gap,t}
 }else{this.duo=null;this.baseY=0}
 this.send('hands',visible)
 }
 afterClear(t){return this.cleared||t<(this.relaxUntil??0)}
 checkFists(hands,t,d){
 const pair=hands.length===2&&hands.every(h=>h.confirmedFist)
 if(!pair){
 this.fistHold=null
 if(this.cleared&&hands.some(h=>h.open)){
 this.cleared=false;this.relaxUntil=t+320
 }
 if(this.cleared&&t-this.clearedAt>1700&&hands.every(h=>!h.fist))this.cleared=false
 return
 }
 hands.forEach(h=>h.ready=false)
 if(this.cleared||this.afterClear(t)||t-this.lastCross<450)return
 const [a,b]=hands
 if(d(a.center,b.center)<.75*Math.max(a.palm,b.palm)){
 this.fistHold=null;return
 }
 this.fistHold??={start:t,last:t,frames:0}
 const hold=this.fistHold
 hold.frames++;hold.last=t
 const progress=Math.min(1,(t-hold.start)/500,hold.frames/4)
 for(const h of hands)h.progress=progress
 if(progress<1)return
 this.cleared=true;this.clearedAt=t;this.fistHold=null
 this.send('clear')
 }
 trackSweep(h,t,aspect){
 // Include the fingertip arc so a small movement at the wrist also works.
 if(!h.open||this.afterClear(t)){h.motion=[];h.sweep=null;return}
 const tip=avg(h.p[8],h.p[16])
 const x=h.center.x*.58+tip.x*.42,y=h.center.y*.58+tip.y*.42
 const history=h.motion=(h.motion||[]).filter(v=>t-v.t<=225)
 history.push({x,y,t})
 h.sweep=null
 if(history.length<2)return
 const prev=history[0],dt=t-prev.t
 if(dt<35)return
 const dx=(x-prev.x)*aspect,dy=y-prev.y
 const dist=Math.hypot(dx,dy),unit=clamp(h.palm,.07,.22)
 if(dist<Math.max(.021,unit*.205)||dist/dt<.00015)return
 h.sweep={dx,dy,strength:clamp(dist/unit*120/dt,.18,1)}
 }
 sweep(hands,t){
 const [a,b]=[...hands].sort((a,b)=>a.center.x-b.center.x)
 if(!a.sweep||!b.sweep||t-this.lastCross<420)return
 const u=a.sweep,v=b.sweep
 const vertical=Math.abs(u.dy)+Math.abs(v.dy)>(Math.abs(u.dx)+Math.abs(v.dx))*1.55
 if(vertical&&b.center.x-a.center.x<.24)return
 const dirs=vertical?[-1,1]:[Math.sign(u.dx),Math.sign(v.dx)]
 if(dirs[0]>0&&dirs[1]<0&&b.center.x-a.center.x<.22)return
 const signature=dirs.join('/')
 const gap=signature===this.lastSweep?770:325
 if(t-(this.last.gust??-Infinity)<=gap)return
 this.lastSweep=signature
 const strength=(u.strength+v.strength)*.5
 const sources=[a,b].map((h,i)=>({...h.center,dir:dirs[i]||1}))
 this.cast('gust',t,gap,{...avg(a.center,b.center),sources,strength})
 a.motion=[];b.motion=[]
 }
}
