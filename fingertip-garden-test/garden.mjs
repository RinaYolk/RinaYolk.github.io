import * as audio from './sound.mjs'
import {clamp,buds} from './art.mjs'
const {scale,chords,scores,prefs}=audio
const distance=(a,b)=>Math.hypot((a.x-b.x)*innerWidth,(a.y-b.y)*innerHeight)
export const words={rain:'有些雨，也会让花生长。',idle:'什么都不做，也可以。',first:'你刚刚创造了一点美好。',night:'可以先休息一下。',blow:'有些事情，可以慢慢放下。',hug:'不用急着好起来。',harvest:'这朵花，送给今天的你。',many:'原来，慢慢来，也能长出一片花园。'}
let serial=0
const id=()=>Date.now().toString(36)+'-'+(++serial)
export class Garden{
 constructor(ui){this.ui=ui;this.reset()}
 reset(mode=0,record=null){
 this.stopInputs();audio.silence()
 this.beforeClear=null;this.responding=false;this.group=undefined;this.mode=mode;this.time=0;this.last=0;this.idle=false
 this.events=[];this.drops=new WeakMap();this.queue=record?structuredClone(record.events):[]
 this.length=record?.length||0;this.seq=0;this.paused=false;this.replaying=false;this.strokes=new Map()
 this.phrase=[];this.history=[];this.chord=0;this.chordAt=-5000;this.lastWord=-12000;this.hint=0;this.wet=1
 this.night=mode===1||mode===3;this.ui('mode',mode)
 }
 add(type,data={},t=this.time,g=this.group){
 const e={type,t:Math.floor(t),g,...data}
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
 note(i,n,v=.6,d=2000,x=.5,delay=0,g=this.group,reply=false){
 let e=this.add('note',{i,n,v,d,pan:(x-.5)*1.1,id:id(),reply},this.time+delay,g)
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
 if(close>2&&kind<3){size=Math.min(size,11);extra.trail=true}
 }
 const col=kind<3?(this.night?['#8edfff','#b5aaff','#dfb9ff'][kind]:['#a4e9ed','#bbc1ff','#dbb9f0'][kind]):undefined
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
 let x=(p.x-prev.x)*innerWidth,y=(p.y-prev.y)*innerHeight
 let f=clamp(((b.x-prev.x)*innerWidth*x+(b.y-prev.y)*innerHeight*y)/(x*x+y*y||1))
 return distance(b,{x:prev.x+(p.x-prev.x)*f,y:prev.y+(p.y-prev.y)*f})
 }
 const b=free.find(a=>dist(a)<radius)
 if(!b)return false
 this.plant(b,[0,0,1,0,2][this.mode],innerWidth<600?13:17,{bud:b.i,small:true},0,s.g)
 this.tone(s,b,b.n,.65,true)
 if(free.length===1)this.ui('tip','花都开了，接下来可以自由创作。')
 return true
 }
 tone(s,p,n,v,preset=false){
 let {g,brush}=s
 let instrument=preset?'p':['p','h','f','b'][brush]
 if(!preset&&s.brush===1&&(s.kind===6||s.step%3===1))instrument='g'
 if(instrument==='b')n+=12
 if(instrument==='f')n=Math.max(60,n)
 if(!preset&&s.pitch===n)n=scale.reduce((a,b)=>Math.abs(b-(n+(s.step%2?4:-3)))<Math.abs(a-(n+(s.step%2?4:-3)))?b:a)
 s.pitch=n;s.step++;s.lastNote=this.time;s.travel=0
 if(s.note)this.finishNote(s)
 this.cancelEcho()
 s.note=this.note(instrument,n,v,4100,p.x,0,g)
 this.phrase.push({x:p.x,y:p.y,n,t:this.time,g})
 if(this.phrase.length>7)this.phrase.shift()
 if(this.time-this.chordAt>2850&&this.strokes.size<=1&&!this.queue.slice(this.seq,this.seq+20).some(e=>e.type==='note'&&e.i==='c'&&e.t<this.time+2400)){
 this.chordAt=this.time
 this.chord=audio.choose(n,this.chord)
 let [root,fifth]=chords[this.chord]
 this.add('chord',{index:this.chord},this.time,g)
 this.note('c',root,.38,3100,.42,0,g);this.note('h',fifth,.28,2400,.62,220,g)
 }
 }
 finishNote(s){
 if(!s.note)return
 s.note.d=Math.min(4100,Math.max(580,this.time-s.note.t+520))
 if(this.time-s.note.t>100)audio.release(s.note.id,.52)
 s.note=null
 }
 down(key,p,brush=0){
 if(this.replaying||this.strokes.has(key))return
 let g=this.groupStart()
 let s={g,brush,start:p,prev:p,total:0,travel:0,lastNote:-1000,last:this.time,step:0,shift:key==='L'?-2:key==='R'?2:0}
 this.strokes.set(key,s)
 s.path=this.add('path',{brush,seed:Math.random(),points:[{...p,t:this.time}]})
 if(this.touchBud(p,s)){s.preset=true;this.ui('clearTip');return}
 if(!this.hint&&prefs.words){this.hint=1;this.ui('tip','慢慢向上移动，看看它会长成什么样。')}
 let count=this.events.filter(e=>e.type==='plant').length
 s.kind=brush===0?[0,1,0,2,1][count%5]:brush===1?[5,7,6][count%3]:0
 if(brush<2)this.plant(p,s.kind,brush?23:31)
 else this.add(brush===2?'fly':'star',{...p,seed:Math.random(),size:26})
 if(!count&&!brush)this.message('first',p.x,p.y-.1,2300)
 if(count===11)this.message('many',p.x,p.y,1800)
 if(count%18===14)this.add('bee',{...p,seed:Math.random()})
 this.tone(s,p,scale[clamp(Math.round((1-p.y)*9)+3+s.shift,0,14)],.68)
 }
 move(key,p){
 const s=this.strokes.get(key)
 if(!s||this.replaying)return
 const dist=distance(s.prev,p),dt=this.time-s.last
 if(dist<Math.max(7,innerWidth*.006)||dt<14)return
 this.last=this.time;this.idle=false;s.last=this.time
 const prev=s.prev;s.prev=p;s.total+=dist;s.travel+=dist
 s.path.points.push({...p,t:Math.round(this.time)})
 if(s.total>60&&this.hint===1){this.ui('clearTip');this.hint=2}
 if(s.preset&&this.activeBuds().length){
 if(this.time-s.lastNote>115)this.touchBud(p,s,prev)
 return
 }
 const v=clamp(dist/Math.max(1,dt)/1.35)
 if(s.travel<clamp(innerWidth*.05,38,77)||this.time-s.lastNote<340-190*v)return
 let dy=(p.y-prev.y)*innerHeight,dx=(p.x-prev.x)*innerWidth
 let n=scale[clamp(Math.round((1-p.y)*9)+3+s.shift,0,14)]
 if(abs(dx)>abs(dy)*1.8)n=chords[this.chord][s.step%4]+(s.shift<0?0:12)
 let circle=s.total>245&&distance(s.start,p)<48&&!s.circle
 if(circle){
 s.circle=true;this.add('circle',{...p},this.time,s.g)
 for(let j=0;j<8;j++){
 let u=s.path.points[Math.floor(j*s.path.points.length/8)]
 if(!this.events.some(e=>e.type==='plant'&&distance(e,u)<46))this.plant(u,j%2,15,{small:true,trail:true},j*95,s.g)
 if(j%2)this.note('h',scale[5+j],.34,1350,u.x,j*165,s.g)
 }
 }
 if(s.brush<2){
 const space=s.brush===0?106:74
 if(!circle&&s.total-(s.lastFlower||0)>space&&!this.events.some(e=>e.type==='plant'&&distance(e,p)<space*.66)){
 this.plant(p,s.brush===0?(s.step%3===0?1:0):s.step%2?6:5,dy>8?14:20,{small:true,trail:true},0,s.g)
 s.lastFlower=s.total
 }
 }
 else if(s.brush===3||s.step%3===0)this.add(s.brush===3?'star':'fly',{...p,size:14,seed:Math.random()},this.time,s.g)
 this.tone(s,p,n,.43+.4*v)
 }
 up(key){const s=this.strokes?.get(key);if(!s)return
 this.finishNote(s);s.path.end=this.time;this.strokes.delete(key);this.last=this.time}
 stopInputs(){if(this.strokes)for(let k of this.strokes.keys())this.up(k)}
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
 this.note(this.night?'b':'h',n+(this.night?12:0),.42,1850,1-p.x,delay,p.g,true)
 this.add('echo',{x:dest.x,y:dest.y,seed:Math.random(),reply:true,last:j===a.length-1},this.time+delay,p.g)
 })
 }
 signature(){
 let length=0,circles=0,rain=0,stars=0,slow=0,seed=.13,inst=new Set(),count=0
 for(let e of this.events){
 if(e.type==='path'){count++;for(let i=1;i<e.points.length;i++){let a=e.points[i-1],b=e.points[i];length+=Math.hypot(a.x-b.x,a.y-b.y)}
 slow+=(e.end||e.t)-e.t}
 if(e.type==='circle')circles++
 if(e.type==='rain')rain++
 if(e.type==='star')stars++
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
 const plants=this.events.filter(e=>e.type==='plant'&&e.t<=this.time&&!e.special)
 const recent=this.events.findLast(e=>e.type==='rain'&&e.water)
 const water=!recent||this.time-recent.t>=1950
 const targets=origins.map((o,j)=>{
 const u=clamp(Math.round(o.x*60)/60,.025,.975)
 const near=plants.filter(e=>e.y>o.y+.12&&e.y<.91&&Math.abs(e.x-u)<.064)
 .sort((a,b)=>Math.abs(a.x-u)-Math.abs(b.x-u))[0]
 const landing=near?.y??clamp(.744+.052*Math.sin(seed*9+j*2),o.y+.11,.93)
 const tx=near?u+(near.x-u)*.55:u
 if(water&&!near&&!plants.some(e=>distance(e,{x:tx,y:landing})<80))
 this.plant({x:tx,y:landing},j,18+5*seed,{small:true},1050+j*75)
 return {x:tx,y:landing}
 })
 x=(targets[0].x+targets[1].x)/2;y=(targets[0].y+targets[1].y)/2
 const e=this.add('rain',{x,y,targets,seed,water})
 this.drops.set(e,origins.map(({x,y})=>({x,y})))
 if(water){
 this.note('m',seed>.5?76:72,.44,1800,targets[0].x,1050)
 this.note('b',79,.19,1650,targets[1].x,1180)
 this.message('rain',x,y-.12,1400)
 }
 return
 }
 if(['lily','mist','cap'].includes(k)){
 const u={x:.28+seed*.44,y:.715+.08*Math.sin(32*seed)}
 this.plant(u,{lily:4,mist:3,cap:9}[k],21)
 this.note('p',scale[5+Math.floor(5*seed)],.55,1950,u.x)
 }
 if(k==='hug'){x=.5;y=.5;this.plant({x,y},2,48,{},3400)}
 if(k==='harvest')this.plant({x,y},2,clamp(innerWidth*.1,38,69),{special:this.signature()},170)
 this.add(k,{x,y,seed,on:this.night,closedEyes})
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
 this.plant({x,y},8,21)
 for(let j=0;j<4;j++){
 this.plant({x:clamp(x+(x>.6?-1:1)*(.12+j*.11),.08,.92),y:.55+sin(j+seed)*.15},j?0:8,15,{},3400+j*370)
 this.note('b',scale[j+9],.35,1830,x,j*340)
 }
 }
 if(words[k]&&(k!=='night'||this.night))this.message(k,x,k==='hug'?.68:y-.12,k==='hug'?4900:k==='rain'?1100:1600)
 }
 undo(){
 this.stopInputs()
 if(!this.history.length&&this.restoreCanvas())return
 const g=this.history.pop();if(!g){this.ui('tip','还没有可以撤销的笔画。');return}
 audio.silence();this.events=this.events.filter(e=>e.g!==g);this.phrase=[]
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
 while(this.seq<this.queue.length&&this.queue[this.seq].t<=this.time){
 const e=this.queue[this.seq++];this.events.push(e);due.push(e)
 }
 for(let e of due){
 if(e.type==='note')audio.play(e)
 if(e.type==='text')this.ui('text',e)
 if(e.type==='night'){this.night=e.on;this.ui('mode',this.mode)}
 if(e.type==='chord')this.chord=e.index
 }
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
const {abs,sin}=Math
