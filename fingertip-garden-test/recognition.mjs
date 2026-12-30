const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
const avg=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
export class Gestures{
 constructor(callback){this.send=callback;this.hands=[];this.last={};this.resetFace();this.resetPose()}
 setListening(on){
  if(!!this.listening===!!on)return
  this.listening=!!on
  this.fistHold=null;this.circleHold=null;this.moonLatched=false
  this.cool=0;this.cleared=false;this.relaxUntil=0
  this.resetFace();this.resetPose()
  for(const h of this.hands){
   this.disarm(h);h.motion=[];h.outside=true
  }
 }
 resetFace(){
 this.closed=null;this.lastFace=-Infinity;this.expressions={}
 this.opened=false;this.peak=0;this.baseline=[0,0];this.previousCenter=null
 this.mouth=null
 this.send('lids',null)
 }
 resetPose(){
 this.holding=null;this.arms={};this.lastPose=-Infinity
 this.hugFrames=0;this.lastCross=-Infinity;this.unfold=null
 }
 cast(k,t,ms,p){
  if(this.listening||t-(this.last[k]??-Infinity)<=ms)return false
  this.last[k]=t;this.send('cast',k,p);return true
 }
 edge(bucket,k,yes,t,ms,p){
 const fired=yes&&!bucket[k]&&this.cast(k,t,ms,p)
 bucket[k]=yes
 return fired
 }
 face(points,blend=[],t,aspect=1){
 if(this.listening)return
 if(!points||t-this.lastFace>450)this.resetFace()
 if(!points)return
 const center=avg(points[33],points[263]),mouth=points[13]
 const d=(a,b)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y)
 const span=d(points[33],points[263])
 if(this.previousCenter&&d(this.previousCenter,center)>Math.max(.10,span*.65))this.resetFace()
 this.previousCenter=center;this.lastFace=t;this.mouth=mouth
 this.nearRadius=clamp(span*1.18,.12,.245)
 const f=Object.fromEntries(blend.map(c=>[c.categoryName,c.score]))
 const lids=[points[145],points[374]].map(({x,y})=>({x,y:y+span*.013})).sort((a,b)=>a.x-b.x)
 this.send('lids',lids)
 if(t-this.lastCross<360||this.circleHold||this.fistHold||this.afterClear(t)){
  this.opened=false;this.closed=null;return
 }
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
 if(this.opened&&dt>=32&&dt<800&&(this.samples>=2||this.peak>.585)){
 this.cast('rain',t,190,{...center,lids})
 }
 this.opened=true;this.closed=null
 }else{
 this.peak=Math.max(this.peak,both)
 if(shut){this.samples++;this.confirmed=t}
 if(t-this.confirmed>175){this.closed=null;this.opened=false}
 }
 }
 const pucker=f.mouthPucker>.66&&(f.jawOpen??0)<.29
 if(pucker){
  const h=this.hands.filter(h=>!h.gone&&Math.abs(t-h.t)<300&&this.atMouth(h,d))
    .sort((a,b)=>d(a.center,mouth)-d(b.center,mouth))[0]
  if(this.edge(this.expressions,'blow',true,t,4000,h?.center??{x:mouth.x,y:mouth.y})){
   this.blowHand=h?.id;this.blowUntil=t+2200
   this.disarmAll()
  }
 }else if((f.mouthPucker??0)<.46)this.expressions.blow=false
 if(t<(this.blowUntil??0)||pucker)return
 if(f.jawOpen>.39)this.edge(this.expressions,'fly',true,t,4000,{x:mouth.x,y:mouth.y})
 else if((f.jawOpen??0)<.22)this.expressions.fly=false
 }
 atMouth(h,d){
  return this.mouth&&(d(h.center,this.mouth)<this.nearRadius||d(h.p[8],this.mouth)<this.nearRadius*.65)
 }
 body(p,t,aspect=1){
 if(this.listening)return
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
 this.disarmAll()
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
 }
 unpin(h){
  if(h.lock)this.send('up',h.id)
  h.lock=0;h.loose=null
 }
 disarm(h){
  this.unpin(h)
  h.fisting=null;h.candidate=0;h.readyAt=null;h.touchAt=null
  h.motion=[];h.sweep=null
 }
 disarmAll(){
  for(const h of this.hands)this.disarm(h)
  this.fistHold=null;this.circleHold=null
 }
 release(h){this.disarm(h);h.gone=true}
 stale(t){
  let lost=false
  for(const h of this.hands)if(!h.gone&&t-h.t>320){
   this.release(h);lost=true
  }
  if(lost)this.send('hands',this.hands.filter(h=>!h.gone))
  if(this.fistHold&&t-this.fistHold.last>225)this.fistHold=null
  if(this.circleHold&&t-this.circleHold.last>250)this.circleHold=null
  if(this.moonLatched&&t-this.moonAt>900)this.moonLatched=false
  if(this.mouth&&t-this.lastFace>480)this.resetFace()
 }
 // Assign the two observations together. A noisy handedness label should
 // not swap hands, nor should a reversal of the worker's detection order.
 match(raw,sides,single,d){
  const cost=(i,id)=>{
   const p=raw[i][9],side=sides?.[i],h=this.hands.find(h=>!h.gone&&h.id===id)
   const pos=(id==='L'?p.x:1-p.x)
   const confidence=side?.score>.6?(side.id===id?0:.23):0
   const near=h?Math.min(.49,d(h.p[9],p)):.26
   return near+confidence+pos*.13
  }
  if(!raw.length)return []
  if(single){
   const pick=raw.length===1||cost(0,'R')<cost(1,'R')?0:1
   return [[raw[pick],'R']]
  }
  const leftFirst=raw.length===1?cost(0,'L')<cost(0,'R'):cost(0,'L')+cost(1,'R')<=cost(0,'R')+cost(1,'L')
  return raw.slice(0,2).map((p,i)=>[p,(i===0)===leftFirst?'L':'R'])
 }
 observe(points,id,d,t){
  let h=this.hands.find(a=>a.id===id&&!a.gone)
  if(!h||d(h.p[9],points[9])>.53){
   if(h)this.release(h)
   h={id,p:points,t,lock:0,dust:[],lastDigit:0}
   this.hands=this.hands.filter(a=>a.id!==id)
   this.hands.push(h)
  }
  const p=h.p=points.map((v,i)=>({x:h.p[i].x*.24+v.x*.76,y:h.p[i].y*.24+v.y*.76}))
  const w=h.palm=Math.max(.018,d(p[5],p[17]),d(p[0],p[9])*.7)
  const center=h.center=avg(p[9],p[0])
  const tips=[8,12,16,20]
  const reach=tips.map(i=>d(p[i],p[0])/Math.max(.005,d(p[i-2],p[0])))
  const tucked=tips.filter((i,j)=>reach[j]<1.075&&d(p[i],center)<w*1.14).length
  h.fist=tucked>=3&&Math.max(...reach)<1.18
  h.confirmedFist=h.fist&&reach.filter(n=>n<1.025).length>=3&&w>.032
  h.gap=d(p[8],p[4])/w
  h.pinch=!h.fist&&h.gap<.37&&d(p[8],center)>w*.42
  // Match exactly the extended fingers. OK (middle/ring/pinky) is never 3.
  const extended=reach.map(r=>r>1.14?'1':'0').join('')
  const thumb=d(p[4],p[17])/w>(h.digit===5?1.22:1.34)
  h.digit=h.gap<.52||h.fist?0:({'1000':1,'1100':2,'1110':3,'1111':thumb?5:4}[extended]||0)
  h.open=h.digit===5
  h.byMouth=!!this.atMouth(h,d)
  h.t=t;h.progress=0;h.circle=0;h.blowing=false
  const q=h.pinch||h.lock?avg(p[4],p[8]):center
  h.dust=h.dust.filter(o=>t-o.t<480)
  h.dust.push({x:q.x*(globalThis.innerWidth||1),y:q.y*(globalThis.innerHeight||1),t})
  return h
 }
 hand(raw,t,aspect=1,sides=[],single=false){
  const d=(a,b)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y)
  this.stale(t)
  const visible=this.match(raw,sides,single,d).map(([p,id])=>this.observe(p,id,d,t))
  // The app can enter the listening overlay synchronously on this callback.
  this.send('hands',visible)
  if(this.listening)return
  if(this.hugFrames&&t-this.lastCross<370){
   this.disarmAll();return
  }
  if(t<(this.blowUntil??0)){
   this.disarmAll()
   if(!this.blowHand)this.blowHand=visible.find(h=>h.byMouth)?.id
   const hand=visible.find(h=>h.id===this.blowHand)
   if(hand){hand.blowing=true;this.send('breeze',{...hand.center})}
   return
  }
  const left=visible.find(h=>h.id==='L'),right=visible.find(h=>h.id==='R')
  if(!left||!left.fist)this.fistLatched=false
  if(this.checkCircle(visible,t,d))return
  this.checkFists(visible,t,d)
  if(this.fistHold||this.afterClear(t)){
   for(const h of visible){this.disarm(h);h.lastDigit=h.digit;h.outside=true}
   return
  }
  for(const h of visible)this.trackSweep(h,t,aspect)
  if(visible.length===2&&visible.every(h=>h.open))this.sweep(visible,t)
  if(t<(this.cool??0)||t-(this.last.gust??-Infinity)<380){
   if(right){right.candidate=0;right.lastDigit=right.digit}
   if(left)left.fisting=null
   return
  }
  if(left){
   if(left.confirmedFist&&!right?.fist&&!left.byMouth){
    left.fisting??=t
    if(!this.fistLatched&&t-left.fisting>=350&&t-(this.last.instrument??-Infinity)>700){
     this.fistLatched=true;this.last.instrument=t;this.send('instrument')
    }
   }else left.fisting=null
   if(left.open&&!left.byMouth)this.send('volume',{...left.center})
  }
  // An open right palm is the neutral accompaniment to a left-hand timbre change.
  if(left?.confirmedFist&&right?.open&&!right.lock){
   right.lastDigit=5;right.candidate=0
  }else if(right)this.melody(right,t)
 }
 melody(h,t){
  const p=h.p,pt=avg(p[4],p[8])
  if(h.fist||h.byMouth&&!h.lock){
   this.disarm(h);h.lastDigit=0;return
  }
  if(h.lock){
   if(h.gap>.55){
    h.loose??=t
    if(t-h.loose>80){
     this.unpin(h)
     h.lastDigit=h.digit;h.released=t
    }
   }else{
    h.loose=null
    this.send('move','R',pt)
   }
   return
  }
  if(h.pinch){
   h.candidate=0;h.touchAt??=t
   if(t-h.touchAt>=32){
    h.lock=1;h.touchAt=null
    this.send('down','R',pt,0)
   }
   return
  }
  h.touchAt=null
  // Ignore the open hand used to release a pinch or finish a two-hand gesture.
  if(h.outside||t-(h.released??-Infinity)<160){
   h.lastDigit=h.digit;h.outside=false;h.candidate=0;return
  }
  if(h.candidate!==h.digit){h.candidate=h.digit;h.readyAt=t;return}
  if(!h.digit){
   if(t-h.readyAt>220)h.lastDigit=0
   return
  }
  const wait=h.digit===5?185:90
  if(h.lastDigit!==h.digit&&t-h.readyAt>=wait){
   h.lastDigit=h.digit
   this.send('digit',h.digit,{...h.center})
  }
 }
 checkCircle(hands,t,d){
  const [a,b]=[...hands].sort((a,b)=>a.center.x-b.center.x)
  if(a&&b&&!a.fist&&!b.fist&&!this.afterClear(t)){
   const p=a.p,q=b.p,top=avg(p[8],q[8]),bottom=avg(p[4],q[4])
   const w=(a.palm+b.palm)/2
   const gap=Math.max(.044,w*.78)
   const inward=p[8].x>a.center.x&&q[8].x<b.center.x
   const arch=bottom.y-top.y>Math.max(.058,w*.46)&&d(a.center,b.center)>w*1.45
   if(inward&&arch&&d(p[8],q[8])<gap&&d(p[4],q[4])<gap){
    this.fistHold=null;this.moonAt=t
    this.circleHold??={start:t,frames:0}
    const hold=this.circleHold
    hold.last=t;hold.frames++
    const progress=Math.min(1,(t-hold.start)/520,hold.frames/4)
    for(const h of hands){this.disarm(h);h.circle=progress;h.outside=true}
    if(progress>=1&&!this.moonLatched){
     this.moonLatched=true;this.cast('night',t,1500,avg(top,bottom))
    }
    this.cool=t+350
    return true
   }
  }
  this.circleHold=null
  if(t-this.moonAt>300)this.moonLatched=false
  return false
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
 if(!h.open||h.lock||this.afterClear(t)){h.motion=[];h.sweep=null;return}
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
 if(vertical)return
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
