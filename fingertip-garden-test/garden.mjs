import * as audio from './sound.mjs'
import {clamp,buds} from './art.mjs'
const {scale,chords,prefs}=audio
const voices={p:'钢琴',h:'竖琴',g:'木吉他',b:'八音盒',f:'长笛'}
const pitches=[60,62,64,65,67]
// Four resonant steps above each selected pitch, always ending on its octave.
const ascent=[[0,4,7,9,12],[0,3,5,7,12],[0,3,5,8,12],[0,4,7,9,12],[0,2,5,9,12]]
const clean=p=>({x:clamp(p.x),y:clamp(p.y)})
const distance=(a,b)=>Math.hypot((a.x-b.x)*innerWidth,(a.y-b.y)*innerHeight)
export const words={rain:'有些雨，也会让花生长。',idle:'什么都不做，也可以。',first:'你刚刚创造了一点美好。',night:'可以先休息一下。',blow:'有些事情，可以慢慢放下。',hug:'不用急着好起来。',harvest:'这朵花，送给今天的你。',many:'原来，慢慢来，也能长出一片花园。'}
let serial=0
const id=()=>Date.now().toString(36)+'-'+(++serial)
export class Garden{
 constructor(ui){this.ui=ui;this.reset()}
 reset(mode=0,record=null){
 this.stopInputs();audio.silence()
 this.ground??=1;this.instrument??='p';this.left=null
 this.beforeClear=null;this.responding=false;this.group=undefined;this.mode=mode;this.time=0;this.last=0;this.idle=false
 this.events=[];this.drops=new WeakMap();this.queue=record?structuredClone(record.events):[]
 // Backing-track dynamics never write to the listener's volume or unmute their device.
 const dynamics=this.queue.filter(e=>e.type==='volume')
 this.volumePeak=dynamics.reduce((v,e)=>Math.max(v,e.value,e.from||0),.01)
 if(dynamics.length)audio.expression((dynamics[0].from??dynamics[0].value)/this.volumePeak)
 this.length=record?.length||0;this.seq=0;this.paused=false;this.replaying=false;this.strokes=new Map()
 this.phrase=[];this.history=[];this.chord=0;this.chordAt=-5000;this.lastWord=-12000;this.hint=0;this.wet=1
 this.night=mode===1||mode===3;this.ui('mode',mode)
 }
 add(type,data={},t=this.time,g=this.group,op=g){
 const e={type,t:Math.floor(t),g,...data}
 if(op!==g)e.op=op
 this.events.push(e);return e
 }
 // Retain a single in-memory undo point. It is never part of a saved seed.
 clearCanvas(){
 if(this.replaying)return false
 this.stopInputs()
 if(!this.queue.length&&!this.events.some(e=>!['pose','text','fist'].includes(e.type)))return false
 const previous={...this,beforeClear:null,phrase:[],responding:false,wet:1}
 const hint=this.hint
 this.reset(this.mode);this.hint=hint
 this.beforeClear=previous
 return true
 }
 restoreCanvas(){
 if(!this.beforeClear||this.replaying)return false
 this.stopInputs();audio.silence()
 Object.assign(this,this.beforeClear)
 this.ui('mode',this.mode)
 return true
 }
 groupStart(){this.group=id();this.history.push(this.group);this.last=this.time;this.idle=false;return this.group}
 note(i,n,v=.6,d=2000,x=.5,delay=0,g=this.group,reply=false,op=g){
 let e=this.add('note',{i,n,v,d,pan:(x-.5)*1.1,id:id(),reply},this.time+delay,g,op)
 if(delay===0)audio.play(e)
 return e
 }
 message(key,x=.5,y=.32,delay=0){
 if(this.time-this.lastWord<10500&&!['hug','harvest','first'].includes(key))return
 this.lastWord=this.time+delay
 let e=this.add('text',{key,x,y},this.lastWord)
 if(!delay)this.ui('text',e)
 }
 plant(p,kind=0,size=27,extra={},delay=0,g=this.group){
 const seed=Math.random()
 let close=0
 for(let a of this.events)if(a.type==='plant'&&distance(p,a)<(a.size+size)*1.24)close++
 if(!extra.special&&extra.bud==null){
 size*=Math.max(.35,1/(1+close*.48))*(.85+seed*.35)
 if(close>2&&kind<3){size=Math.min(size,11);if(!extra.rooted)extra.trail=true}
 }
 const col=extra.digit?(this.night?['#c2e6ff','#acbaff','#91eff2','#dac1fb','#bfe0fa']:['#fff6de','#b8deff','#95e6da','#d2bff9','#c2dade'])[extra.digit-1]:kind<3?(this.night?['#8edfff','#b5aaff','#dfb9ff'][kind]:['#a4e9ed','#bbc1ff','#dbb9f0'][kind]):undefined
 return this.add('plant',{x:p.x,y:p.y,kind,seed,size,col,...extra},this.time+delay,g)
 }
 activeBuds(){
 if(!this.mode)return []
 const opened=new Set(this.events.filter(e=>e.type==='plant'&&e.bud!=null&&e.t<=this.time).map(e=>e.bud))
 return buds(this.mode).filter(b=>!opened.has(b.i))
 }
 touchBud(p,s,prev){
 const free=this.activeBuds()
 if(!free.length)return false
 const radius=clamp(innerWidth*.038,20,39)
 const dist=b=>{
 if(!prev)return distance(p,b)
 const x=(p.x-prev.x)*innerWidth,y=(p.y-prev.y)*innerHeight
 const f=clamp(((b.x-prev.x)*innerWidth*x+(b.y-prev.y)*innerHeight*y)/(x*x+y*y||1))
 return distance(b,{x:prev.x+(p.x-prev.x)*f,y:prev.y+(p.y-prev.y)*f})
 }
 const b=free.find(a=>dist(a)<radius)
 if(!b)return false
 // A single stroke can traverse many buds. Each flower owns its own notes.
 if(s.flower)s.g=id()
 s.flower=this.plant(b,[0,0,1,0,2][this.mode],innerWidth<600?13:17,{bud:b.i,small:true,op:s.op},0,s.g)
 this.tone(s,b,b.n,.65,true)
 if(free.length===1)this.ui('tip','花都开了，接下来可以自由创作。')
 return true
 }
 tone(s,p,n,v,preset=false){
 const {g,op}=s,i=preset?'p':s.i
 if(i==='b')n+=12
 if(s.note)this.finishNote(s)
 this.cancelEcho()
 s.lastNote=this.time
 s.note=this.note(i,n,v,3400,p.x,0,g,false,op)
 s.note.lead=true
 this.phrase.push({x:p.x,y:p.y,n,t:this.time,g,op})
 if(this.phrase.length>7)this.phrase.shift()
 if(this.time-this.chordAt>2850&&this.strokes.size<=1&&!this.queue.slice(this.seq,this.seq+20).some(e=>e.type==='note'&&e.i==='c'&&e.t<this.time+2400)){
 this.chordAt=this.time
 this.chord=audio.choose(n,this.chord)
 let [root,fifth]=chords[this.chord]
 this.add('chord',{index:this.chord},this.time,g,op)
 this.note('c',root,.38,3100,.42,0,g,false,op);this.note('h',fifth,.28,2400,.62,220,g,false,op)
 }
 }
 finishNote(s){
 if(!s.note)return
 const held=this.time-s.note.t
 // A short tap still rings, with the same release duration on replay.
 s.note.d=Math.min(s.note.d,Math.max(1040,held+660))
 audio.release(s.note.id,Math.max(.16,(s.note.d-held)/1000))
 s.note=null
 }
 cycleInstrument(){
 const keys=Object.keys(voices)
 if(!this.replaying)this.instrument=keys[(keys.indexOf(this.instrument)+1)%keys.length]
 return voices[this.instrument]
 }
 volume(p){
 if(this.replaying||!prefs.volume)return
 const {x,y}=clean(p)
 if(!this.left||this.time-this.left.t>370||Math.abs(y-this.left.y)>.32){
 this.left={y,t:this.time,target:prefs.volume,last:-Infinity}
 return
 }
 const left=this.left
 left.t=this.time
 if(this.time-left.last<78)return
 const dy=left.y-y
 if(Math.abs(dy)<.014)return
 left.target=clamp(left.target+dy*155,5,100)
 left.y=y
 const value=Math.round(left.target)
 if(value===prefs.volume)return
 left.last=this.time
 if(!left.g){
 const greens=this.events.filter(e=>e.type==='plant'&&e.rooted&&e.kind===7)
 const closest=greens.sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0]
 left.op=this.groupStart()
 if(!closest||greens.length<(innerWidth<640?3:6)&&Math.abs(closest.x-x)>.128){
 left.g=left.op
 this.plant({x:clamp(x,.075,.93),y:.765+Math.random()*.08},7,19,{rooted:true},0,left.g)
 }else left.g=closest.g
 }
 this.add('volume',{x,y,value:value/100,from:prefs.volume/100},this.time,left.g,left.op)
 prefs.volume=value;audio.adjust();this.ui('volume',value)
 }
 // Free play uses a canonical baseline of 1 even on a user-adjusted background.
 // The first root follows the hand. Subsequent roots prefer unoccupied gaps.
 locate(p,existing){
 const desired=clamp(p.x,.085,.915)
 const y=.754+.115*Math.random()
 if(!existing.length)return {x:desired,y}
 let best=-Infinity,place
 for(let i=0;i<42;i++){
 const spot=i?{x:.062+.876*((i*.618034)%1),y:.736+.14*((i*.41421)%1)}:{x:desired,y}
 const nearest=existing.reduce((v,e)=>Math.min(v,Math.hypot(e.x-spot.x,(e.y-spot.y)*.66)),1)
 const score=Math.min(nearest,.36)-Math.abs(desired-spot.x)*.17/(1+existing.length*.3)
 if(score>best){best=score;place=spot}
 }
 return place
 }
 seed(n,p,s){
 const existing=this.events.filter(e=>e.type==='plant'&&e.rooted&&e.kind<3&&e.t<=this.time)
 s.digit=n;s.i=this.instrument;s.pitch=pitches[n-1]
 // After a dense passage, re-light existing flowers without piling up new stems.
 if(existing.length>=clamp(Math.round(innerWidth/32),14,48)){
 s.flower=existing.reduce((a,b)=>Math.abs(a.x-p.x)<Math.abs(b.x-p.x)?a:b)
 s.g=s.flower.g
 this.add('echo',{x:s.flower.x,y:s.flower.y,rooted:true,seed:s.flower.seed},this.time,s.g,s.op)
 }else{
 const spot=this.locate(p,existing)
 const kind=({p:0,h:1,g:2,b:2,f:1})[s.i]
 const size=(innerWidth<600?21:28)*(1-.22*clamp(existing.length/22))
 s.flower=this.plant(spot,kind,size,{rooted:true,digit:n,pitch:s.pitch,i:s.i,budling:!existing.length},0,s.g)
 }
 this.tone(s,s.flower,s.pitch,.67)
 s.note.digit=n
 return s.flower
 }
 digit(n,p){
 if(this.replaying||this.strokes.has('R')||!pitches[n-1])return
 p=clean(p)
 const g=this.groupStart(),s={g,op:g}
 if(this.touchBud(p,s))return s.flower
 return this.seed(n,p,s)
 }
 down(key,p,brush=0){
 if(this.replaying||this.strokes.has(key))return
 p=clean(p)
 const op=this.groupStart()
 const s={g:op,op,start:p,prev:p,lastNote:-Infinity,last:this.time,step:0}
 this.strokes.set(key,s)
 if(this.touchBud(p,s)){
 s.preset=true
 s.path=this.add('path',{preset:true,brush:2,seed:Math.random(),points:[{...p,t:this.time}]})
 return s.flower
 }
 if(key==='R'){
 const last=this.events.findLast(e=>e.type==='note'&&e.digit&&e.t<=this.time)
 const plant=last&&this.events.findLast(e=>e.type==='plant'&&e.g===last.g&&e.rooted)
 if(plant){
 s.flower=plant;s.g=plant.g;s.digit=last.digit;s.pitch=pitches[s.digit-1];s.i=last.i
 this.cancelEcho()
 }
 }
 if(!s.flower)this.seed(clamp(brush+1,1,5),p,s)
 s.path=this.add('path',{pull:true,brush,seed:Math.random(),points:[{...p,t:this.time,lift:0}]},this.time,s.g,op)
 return s.flower
 }
 pullNote(s,wait=0){
 const n=s.pitch+ascent[s.digit-1][s.step]
 const velocity=clamp(.45+.28*s.speed,.44,.77)
 if(wait){
 const e=this.note(s.i,n+(s.i==='b'?12:0),velocity,1080,s.flower.x,wait,s.g,false,s.op)
 e.lead=true
 this.phrase.push({x:s.flower.x,y:s.flower.y,n:e.n,t:e.t,g:s.g,op:s.op})
 }else this.tone(s,s.flower,n,velocity)
 s.pending=0
 }
 move(key,p){
 const s=this.strokes.get(key)
 if(!s||this.replaying)return
 p=clean(p)
 const dist=distance(s.prev,p),dt=this.time-s.last
 if(dist<Math.max(4,innerWidth*.0035)||dt<14)return
 this.last=this.time;this.idle=false;s.last=this.time
 const prev=s.prev;s.prev=p
 if(s.preset){
 s.path.points.push({...p,t:Math.round(this.time)})
 if(this.time-s.lastNote>115)this.touchBud(p,s,prev)
 return
 }
 const span=clamp(s.start.y*.68,.18,.46)
 const travel=clamp((s.start.y-p.y)/span)
 const lift=Math.min(.44,span*.97)*travel
 s.path.points.push({...p,t:Math.round(this.time),lift})
 const z=travel*4
 if(z>s.step-.63&&z<s.step+.63)return
 s.step=Math.round(z)
 s.speed=clamp(dist/dt/1.2)
 const delay=300-150*s.speed
 s.pending=s.lastNote+delay
 if(this.time>=s.pending)this.pullNote(s)
 }
 up(key){
 const s=this.strokes?.get(key)
 if(!s)return
 this.finishNote(s)
 if(s.pending&&s.step===4)this.pullNote(s,Math.max(1,s.pending-this.time))
 s.path.end=this.time;this.strokes.delete(key);this.last=this.time
 }
 stopInputs(){this.left=null;if(this.strokes)for(let k of this.strokes.keys())this.up(k)}
 cancelEcho(){
 audio.fadeReply()
 if(this.responding){
 this.events=this.events.filter(e=>!e.reply||e.t<=this.time)
 for(const e of this.events)if(e.reply&&e.type==='note')e.d=Math.min(e.d,this.time-e.t+350)
 this.responding=false
 }
 }
 respond(){
 const a=this.phrase.splice(0)
 if(!prefs.reply||!a.length)return
 this.responding=true
 const plants=this.events.filter(e=>e.type==='plant'&&e.t<=this.time)
 let delay=1
 a.forEach((p,j)=>{
 if(j)delay+=clamp(p.t-a[j-1].t,170,870)
 const dest=plants.reduce((best,e)=>!best||distance(e,p)<distance(best,p)?e:best,null)||p
 const n=scale.reduce((a,b)=>Math.abs(b-(p.n-5))<Math.abs(a-(p.n-5))?b:a)
 this.note(this.night?'b':'h',n+(this.night?12:0),.42,1850,1-p.x,delay,p.g,true,p.op)
 this.add('echo',{x:dest.x,y:dest.y,rooted:dest.rooted,seed:Math.random(),reply:true,last:j===a.length-1},this.time+delay,p.g,p.op)
 })
 }
 signature(){
 let length=0,circles=0,rain=0,stars=0,slow=0,seed=.13,inst=new Set(),count=0
 for(let e of this.events){
 if(e.type==='path'){count++;for(let i=1;i<e.points.length;i++){let a=e.points[i-1],b=e.points[i];length+=Math.hypot(a.x-b.x,a.y-b.y)}
 slow+=(e.end||e.t)-e.t}
 if(e.type==='circle'||e.type==='night')circles++
 if(e.type==='rain')rain++
 if(e.type==='star'||e.type==='night'&&e.on)stars++
 if(e.type==='note')inst.add(e.i)
 seed=(seed+(e.seed||0)+e.t*.000017+(e.n||0)*.0013)%1
 }
 return {layers:Math.min(5,2+circles+Math.floor(seed*2)),len:.92+Math.min(.56,length*.085),col:this.night?'#c5c8fb':['#f8bea9','#fee9c3','#f0bacb','#ffe6dc'][Math.floor(seed*4)],seed,rain,stars,core:13+inst.size*4,speed:900+Math.min(1700,slow/(count||1)*.53)}
 }
 magic(k,p={x:.5,y:.5},closedEyes=false){
 if(this.replaying)return
 this.groupStart()
 let x=clamp(p.x,.05,.95),y=clamp(p.y,.14,.84),seed=Math.random()
 if(k==='gust'){
 const sources=(p.sources||[{x:.26,y:.52,dir:1},{x:.6,y:.42,dir:1}]).map(s=>({x:clamp(s.x),y:clamp(s.y),dir:s.dir<0?-1:1}))
 const strength=clamp(p.strength??.77,.18,1)
 const previous=this.events.findLast(e=>e.type==='gust'&&e.sounded)
 const sounded=!previous||this.time-previous.t>1150
 this.add('gust',{x,y,seed,sources,strength,sounded})
 if(sounded){
 const dir=sources[0].dir
 const notes=chords[this.chord].slice(1)
 if(dir<0)notes.reverse()
 notes.forEach((n,i)=>this.note('h',n,.22+.13*strength,1650,.5+dir*(i-1)*.34,i*145))
 }
 return
 }
 if(k==='night'){
 this.night=!this.night;this.ui('mode',this.mode)
 if(closedEyes)this.add('dusk',{on:this.night},Math.max(0,this.time-3000))
 }
 if(k==='rain'){
 // Keep the live eyelid positions out of the persisted timeline.
 const origins=p.lids||[{x:x-.058,y:.315},{x:x+.058,y:.315}]
 const plants=this.events.filter(e=>e.type==='plant'&&e.t<=this.time&&e.rooted&&e.kind<3)
 const recent=this.events.findLast(e=>e.type==='rain'&&e.water)
 const water=!recent||this.time-recent.t>=1950||plants.length&&!recent.targets?.some(t=>t.g)
 const height=new Map(),used=new Set()
 for(const e of this.events)if(e.type==='growth')height.set(e.target,(height.get(e.target)||0)+e.amount)
 const targets=origins.map((o,j)=>{
 const u=clamp(Math.round(o.x*60)/60,.025,.975)
 const cost=e=>Math.abs(e.x-u)+(height.get(e.g)||0)*3+(used.has(e.g)?1:0)
 const near=plants.reduce((best,e)=>!best||cost(e)<cost(best)?e:best,null)
 if(!near)return {x:u,y:.87,rooted:true}
 const prior=height.get(near.g)||0
 if(water&&!used.has(near.g)&&prior<.139){
 const amount=Math.min(.14-prior,.033+near.seed*.012)
 this.add('growth',{target:near.g,amount},this.time+1050+j*75)
 used.add(near.g)
 }
 return {x:near.x,y:near.y-prior,rooted:true,g:near.g}
 })
 x=(targets[0].x+targets[1].x)/2;y=(targets[0].y+targets[1].y)/2
 const e=this.add('rain',{x,y,targets,seed,water:Boolean(water)})
 this.drops.set(e,origins.map(({x,y})=>({x,y})))
 if(water){
 this.note('m',seed>.5?76:72,.44,1800,targets[0].x,1050)
 this.note('b',79,.19,1650,targets[1].x,1180)
 if(plants.length)this.message('rain',x,y+this.ground-1.12,1400)
 }
 return e
 }
 if(['lily','mist','cap'].includes(k)){
 const u={x:.28+seed*.44,y:.715+.08*Math.sin(32*seed)}
 this.plant(u,{lily:4,mist:3,cap:9}[k],21)
 this.note('p',scale[5+Math.floor(5*seed)],.55,1950,u.x)
 }
 if(k==='hug'){x=.5;y=.5;this.plant({x,y},2,48,{},3400)}
 if(k==='harvest')this.plant({x,y},2,clamp(innerWidth*.1,38,69),{special:this.signature()},170)
 const effect=this.add(k,{x,y,seed,on:this.night,closedEyes})
 if(['hug','harvest','night','gather','bloom','sun','spread','smile'].includes(k)){
 let delay=k==='hug'?3500:0
 let ch=chords[this.chord]
 for(let j=0;j<4;j++)this.note(j===0?'c':this.night&&j===3?'b':'p',ch[j]+(this.night&&j===3?12:0),j===0?.56:.43,3700,x,delay+j*(k==='gather'?80:165))
 }
 if(['spread','bloom','smile','sun','wave'].includes(k)){
 for(let j=0;j<7;j++){
 let p={x:clamp(x+(j%2?-1:1)*(j+1)*.052,.06,.94),y:clamp(.73+.06*sin(j*7),.56,.85)}
 if((k==='wave'||j<3)&&!this.events.some(e=>e.type==='plant'&&distance(e,p)<68))this.plant(p,k==='wave'?6:j%2,19,{},140*j)
 if(k==='wave')this.note(j%3?'h':'g',scale[j+3],.42,1500,x,115*j)
 }
 }
 if(k==='fly'||k==='smile')for(let j=0;j<3;j++)this.note('f',[67,72,76][j],.47,960,x,j*310)
 if(k==='clap')this.note('d',60,.65,1300,x)
 if(k==='blow'){
 effect.points=[{x,y,t:this.time}]
 effect.targets=[0,1].map(j=>{
 const pt={x:clamp(x+(x>.5?-1:1)*(.21+j*.13),.075,.925),y:.785+.068*sin(7*seed+j*3),rooted:true}
 const g=id(),delay=3800+300*j
 this.plant(pt,j,15,{small:true,rooted:true,source:effect.g,op:effect.g},delay,g)
 this.note('b',j?79:76,.25,1330,pt.x,delay,g,false,effect.g).lead=true
 return pt
 })
 for(let j=0;j<3;j++)this.note('b',scale[j+9],.32,1830,x,j*340)
 }
 if(words[k]&&(k!=='night'||this.night))this.message(k,x,k==='hug'?.68:y-.12,k==='hug'?4900:k==='rain'?1100:1600)
 return effect
 }
 breeze(p){
 if(this.replaying)return
 const e=this.events.findLast(a=>a.type==='blow'&&a.points&&a.t<=this.time)
 if(!e||this.time-e.t>2350)return
 const prev=e.points.at(-1),pt=clean(p)
 if(this.time-prev.t<40||distance(prev,pt)<5)return
 e.points.push({...pt,t:this.time})
 const dx=pt.x-e.x
 if(Math.abs(dx)<.018)return
 const dir=Math.sign(dx),center=clamp(e.x+dx*1.16+.126*dir,.145,.855)
 const children=this.events.filter(a=>a.type==='plant'&&a.source===e.g)
 children.forEach((a,j)=>{
 a.x=e.targets[j].x=center+dir*(j?1:-1)*.063
 const note=this.events.find(b=>b.type==='note'&&b.g===a.g&&b.lead)
 if(note)note.pan=(a.x-.5)*1.1
 })
 }
 undo(){
 this.stopInputs()
 if(!this.history.length&&this.restoreCanvas())return
 const g=this.history.pop();if(!g){this.ui('tip','还没有可以撤销的笔画。');return}
 audio.silence();this.queue=this.queue.filter((e,j)=>j<this.seq||(e.op??e.g)!==g);this.events=this.events.filter(e=>(e.op??e.g)!==g);this.phrase=[]
 this.night=this.events.findLast(e=>e.type==='night'&&e.t<=this.time)?.on??[1,3].includes(this.mode)
 this.ui('mode',this.mode)
 }
 snapshot(){
 let events=[...this.events,...this.queue.slice(this.seq)].sort((a,b)=>a.t-b.t)
 let length=events.reduce((v,e)=>Math.max(v,e.t+(e.d||({hug:9900,harvest:4600,night:1900,blow:5200,gust:3300}[e.type]||1100)),e.end||0),Math.max(this.time,this.length))
 return structuredClone({events,length,mode:this.mode,flower:this.signature()})
 }
 tick(delta){
 if(this.paused)return
 let before=this.time;this.time+=delta
 const due=[]
 for(let e of this.events)if(e.t>before&&e.t<=this.time)due.push(e)
 const backingStart=due.length
 while(this.seq<this.queue.length&&this.queue[this.seq].t<=this.time){
 const e=this.queue[this.seq++];this.events.push(e);due.push(e)
 }
 for(let i=0;i<due.length;i++){
 const e=due[i]
 if(e.type==='note')audio.play(e,0,i>=backingStart)
 if(e.type==='volume'&&i>=backingStart)audio.expression(e.value/this.volumePeak)
 if(e.type==='text')this.ui('text',e)
 if(e.type==='night'){this.night=e.on;this.ui('mode',this.mode)}
 if(e.type==='chord')this.chord=e.index
 }
 for(const s of this.strokes.values())if(s.pending&&s.pending<=this.time)this.pullNote(s)
 if(!this.replaying&&!this.strokes.size&&this.time-this.last>2450&&this.phrase.length)this.respond()
 if(!this.replaying&&!this.idle&&this.time-this.last>23000&&this.seq>=this.queue.length){this.idle=true;this.message('idle')}
 let fx=this.events.findLast(e=>e.t<=this.time&&['hug','fist','blow','dusk'].includes(e.type)),a=this.time-(fx?.t??-1e5)
 let wet=fx?.type==='dusk'&&a>300&&a<3000?.42:fx?.type==='hug'&&a<3300?.34:fx?.type==='fist'&&a<1600?.26:fx?.type==='blow'&&a<2100?1.5:1
 if(wet!==this.wet){audio.hush(wet);this.wet=wet}
 const gust=this.events.findLast(e=>e.type==='gust'&&e.t<=this.time)
 const phase=gust?(this.time-gust.t)/1550:1
 audio.breeze(phase<1?gust.strength*Math.sin(phase*Math.PI)**2:0)
 if(this.replaying&&this.time>=this.length)this.ui('end')
 }
}
const {sin}=Math
