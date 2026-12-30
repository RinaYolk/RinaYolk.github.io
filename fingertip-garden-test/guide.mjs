import {lumi,halo,spark} from './lumi.mjs'
import {displayY,clamp} from './art.mjs'
import {Dwell,plantsIn} from './listen.mjs'
const {sin,cos,PI,abs,min,max}=Math,tau=PI*2
const get=s=>document.querySelector(s)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const emblem=get('#emblem canvas'),sprite=get('#sprite'),skip=get('#skip'),label=get('#instruction'),bar=get('#listenBar')
export function titleSprite(t,opening){
 const c=emblem.getContext('2d')
 c.clearRect(0,0,480,410)
 lumi(c,240,207,388,reduced?1900:t,{orbit:true,look:.42*sin(t*.00074),lift:opening?1:0})
}
function pool(c,x,y,r,t){
 const pulse=reduced?.7:.72+.17*sin(t*.002)
 c.save();c.globalCompositeOperation='lighter'
 halo(c,x,y,r*1.14,49,'#77efbb',.22*pulse)
 halo(c,x,y,r,19,'#b4ffd6',.21*pulse)
 for(let i=0;i<4;i++){
 const q=(i/4+t*.00035)%1
 c.globalAlpha=.66*sin(q*PI)
 c.beginPath();c.ellipse(x,y,r*(.28+.72*q),q*23+3,0,0,tau);c.lineWidth=.8
 c.strokeStyle='#bdfade';c.stroke()
 }
 for(let i=0;i<48;i++){
 const q=(t*.00028+73*i/101)%1
 let u=x+cos(i*89)*r*(1-q*.22),v=y+9*sin(i*48)-q*(26+sin(i*4)*19)
 c.globalAlpha=sin(q*PI)*.74
 if(i%10===0)spark(c,u,v,3.4)
 else{c.beginPath();c.arc(u,v,.6+i%3*.32,0,tau);c.fillStyle='#c8ffcc';c.fill()}
 }
 c.restore()
}
function selectionLight(c,w,h,range,t,progress){
 const from=range.lo*w,to=range.hi*w
 c.save()
 let g=c.createLinearGradient(0,h*.14,0,h)
 g.addColorStop(0,'#ffffdb00');g.addColorStop(1,'#ffffd523')
 c.fillStyle=g;c.fillRect(from,0,to-from,h)
 for(let edge of [from,to]){
 halo(c,edge,h*.76,27,h*.64,'#fce499',.12)
 for(let i=0;i<42;i++){
 let q=(t*.00019+i*7/43)%1,r=sin(q*PI)
 c.globalAlpha=r*.83
 let x=edge+sin(i*37+q*5)*10,y=h*(1-.78*q)
 if(i%11===0)spark(c,x,y,3.7)
 else{c.fillStyle='#fff7cc';c.fillRect(x,y,1.7,1.7)}
 }
 }
 c.globalAlpha=.65;c.strokeStyle='#fff6c2';c.beginPath();c.moveTo(from,h*.66)
 c.lineTo(from+progress*(to-from),h*.66);c.stroke()
 c.restore()
}
export class Guide{
 constructor(g,api){
 this.g=g;this.api=api
 this.hover=new Dwell();this.select=new Dwell()
 this.reset(false)
 }
 get ground(){return this.g.ground||1}
 get floor(){return this.ground-clamp(150/innerHeight,.16,.32)}
 get dock(){return {x:max(.094,53/innerWidth),y:.405}}
 get active(){return this.listening||this.hovering}
 get ready(){return !this.step&&!this.g.replaying&&this.g.events.some(e=>e.type==='plant'&&e.kind!==7&&e.t<=this.g.time)}
 reset(teach=true){
 this.step=teach?'ground':''
 this.dockLatch=false
 this.target=null;this.source='';this.moved=false;this.start=performance.now()
 this.x=.5;this.y=.29;this.tail=[];this.docked=0;this.pointer=null
 this.end()
 }
 skip(){this.step='';this.docked=performance.now();this.target=null}
 cue(p,source){
 if(this.step==='ground'&&p.y>=this.floor-.115){
 this.step='seed';this.start=performance.now();this.source=source
 }
 }
 plant(e,source){
 if(!this.step||!e||this.step==='dew')return
 if(this.step==='rain')return this.skip()
 if(this.target&&e!==this.target)return this.skip()
 this.target=e;this.source=source;this.step='pull'
 this.start=performance.now()
 }
 down(p){this.origin=p.y}
 move(p){
 if(this.step==='pull'&&this.origin-p.y>.082){
 this.step='stretch';this.start=performance.now()
 }
 }
 up(){if(this.step==='stretch'){this.step='rain';this.start=performance.now()}}
 water(){
 if(this.step&&this.target){this.step='dew';this.start=performance.now()}
 }
 end(){
 this.listening=false;this.gestureInput=false;this.hovering=false;this.range=null;this.drag=null;this.preview=null
 this.progress=0;this.hover.reset();this.select.reset()
 this.lastSound=null;this.blocked=performance.now()+480
 this.api.mute(false)
 bar.hidden=true;get('#play').classList.remove('audition')
 }
 hear(){
 if(!this.ready)return
 this.pointer=null;this.listening=true;this.hovering=false;this.range=null;this.progress=0
 this.api.mute(true);this.api.before();this.select.reset();this.hover.reset()
 bar.hidden=false;get('#play').classList.remove('quiet');get('#play').classList.add('audition')
 this.lastSeen=performance.now()
 }
 // Hands are always live pointers, even when musical triggers are suspended.
 hands(hands,now){
 if(this.step){
 let h=hands.find(h=>h.id==='R')
 if(h){
 const before=this.step
 this.cue(h.center,'hand')
 if(before==='ground'&&this.step==='seed'&&h.digit===1)h.lastDigit=0
 }
 return
 }
 if(!this.ready)return
 const atDock=h=>h.open&&Math.hypot((h.center.x-this.dock.x)*innerWidth,(h.center.y-this.dock.y-.035)*innerHeight)<max(62,min(112,innerWidth*.094))
 const over=hands.length===1&&hands.some(atDock)
 if(this.dockLatch){if(over)return;this.dockLatch=false}
 if(now<this.blocked)return
 if(this.listening&&hands.length)this.gestureInput=true
 if(this.listening&&!hands.length&&this.gestureInput&&now-this.lastSeen>2300){this.end();return}
 if(!this.listening){
 if(over!==this.hovering){
 this.hovering=over;this.api.mute(over);if(over)this.api.before()
 }
 this.progress=this.hover.track(over?[1]:null,now,580)
 if(this.progress===1){this.hear();this.gestureInput=true}
 return
 }
 if(this.drag)return
 if(hands.length)this.lastSeen=now
 if(hands.length===2&&hands.every(h=>!h.fist)&&abs(hands[0].center.x-hands[1].center.x)>.075){
 this.preview=null
 let [lo,hi]=hands.map(h=>clamp(h.center.x)).sort((a,b)=>a-b)
 this.range={lo,hi}
 const matches=plantsIn(this.g.events,this.g.time,this.range)
 if(!matches.length){this.select.reset();this.progress=0;return}
 this.progress=this.select.track([lo,hi],now,1080,.055)
 if(this.progress===1)this.api.play(this.range)
 }else{
 this.range=null
 if(over){
 this.preview=null
 this.progress=this.select.track([1],now,1070)
 if(this.progress===1)this.api.play()
 }else{
 this.progress=0
 this.sample(hands[0]?.center,now)
 }
 }
 }
 sample(p,now){
 let flower=null,dist=max(57,min(innerWidth,innerHeight)*.109)
 if(p)for(const e of plantsIn(this.g.events,this.g.time)){
 let r=Math.hypot((p.x-e.x)*innerWidth,(p.y-displayY(e,this.g.events,this.g.time,this.ground))*innerHeight)
 if(r<dist){dist=r;flower=e}
 }
 this.preview=flower
 if(!flower){this.select.reset();this.lastSound=null;return}
 const hold=this.select.track([flower.x,flower.y],now,330,.001)
 if(hold===1&&this.lastSound!==flower){this.api.sample(flower);this.lastSound=flower}
 }
 pointerDown(p,id){
 this.pointer=p;this.gestureInput=false
 if(!this.listening)return false
 this.drag={x:p.x,id};this.sample(p,performance.now())
 return true
 }
 pointerMove(p,id){
 this.pointer=p
 if(!this.listening)return
 this.gestureInput=false
 if(this.drag&&this.drag.id===id&&abs(this.drag.x-p.x)*innerWidth>15){
 this.preview=null;this.range={lo:min(this.drag.x,p.x),hi:max(this.drag.x,p.x)}
 }
 }
 pointerUp(p,id,cancel){
 if(!this.drag||id!==this.drag.id)return
 const range=this.range
 this.range=null;this.drag=null
 if(cancel)return
 if(range)this.api.play(range)
 else{this.sample(p,performance.now());if(this.preview&&this.lastSound!==this.preview){this.api.sample(this.preview);this.lastSound=this.preview}}
 }
 paint(canvas,t,hands,cam,face,words,quiet,paused){
 const w=innerWidth,h=innerHeight,g=this.g
 const c=canvas.getContext('2d')
 const compact=w<590||h<500
 let text='',tx=.5,ty=.54,pt=this.dock,size=compact?60:74
 const time=reduced?0:t
 const ready=this.ready
 if((this.listening||this.hovering)&&!ready)this.end()
 if(!paused&&!hands.length&&(this.hovering||this.gestureInput))this.hands([],t)
 if(!paused&&this.listening&&!this.drag&&this.pointer&&!hands.length)this.sample(this.pointer,t)
 if(this.step==='stretch'&&!this.g.strokes.size)this.up()
 if(this.step==='dew'&&t-this.start>2400||this.step==='rain'&&t-this.start>14500||this.step==='pull'&&t-this.start>19000)this.skip()
 if((!words||quiet)&&this.step)this.skip()
 sprite.hidden=!ready||quiet
 skip.hidden=!this.step||quiet
 if(!sprite.hidden){
 sprite.style.left=this.dock.x*w+'px';sprite.style.top=this.dock.y*h+'px'
 sprite.title=this.listening?'听完整座花园':'靠近星芽，试听或框选'
 }
 if(quiet){label.textContent='';return}
 c.save();c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
 const flowerPos=e=>({x:clamp(e.x,.08,.92),y:displayY(e,g.events,g.time,this.ground)})
 const floor=this.floor
 if(g.replaying){
 let current=g.events.findLast(e=>e.type==='plant'&&e.t<=g.time)
 if(current){
 let p=flowerPos(current)
 pt={x:p.x,y:clamp(p.y-66/h,.14,.85)}
 }else pt={x:.5,y:floor-.1}
 size=compact?44:56
 }else if(this.step){
 let s=this.step,hand=cam&&this.source!=='pointer'
 const right=hands.find(h=>h.id==='R')
 if(s==='ground'||s==='seed'){
 pool(c,w*.5,h*floor,min(w*.44,395),time)
 pt={x:.5,y:floor-.078}
 ty=pt.y-min(.21,95/h)
 text=hand?(s==='ground'?'把右手放到下方的微光里':'伸出食指，种下第一颗种子'):'在光里按住，慢慢向上拉'
 if(hand&&right&&s==='ground'&&right.center.y<floor-.21){
 const u=(1-cos(PI*2*clamp(((t-this.start)%4300)/3300)))*.47
 pt={x:.5+(right.center.x-.5)*u,y:pt.y+(right.center.y-pt.y)*u}
 }
 }else if(this.target){
 const f=flowerPos(this.target)
 if(s==='pull'||s==='stretch'){
 pt={x:clamp(f.x-.095,.1,.9),y:clamp(f.y-.12-.082*sin(time*.003),.2,.76)}
 text=s==='stretch'?'松开手，让花慢慢落回去':hand?'拇指捏住食指，向上提':'按住向上拉，让音符升高'
 tx=pt.x;ty=clamp(f.y-.315,.18,.59)
 }else{
 pt={x:clamp(f.x+80/w,.12,.87),y:clamp(f.y-.08,.38,.8)}
 text=s==='dew'?'有些雨，也会让花生长。':cam&&face?'眨眨眼，送它一点雨水':'轻触下方的水滴，浇灌小花'
 ty=clamp(f.y-.24,.28,.53)
 }
 }
 }else if(this.listening){
 if(this.range){
 let {lo,hi}=this.range
 selectionLight(c,w,h,this.range,time,this.progress)
 const count=plantsIn(g.events,g.time,this.range).length
 text=!count?'将花朵框进微光里':this.drag?'松开，聆听这 '+count+' 朵花':'停一会儿，聆听这 '+count+' 朵花'
 pt={x:lo+(hi-lo)*(.5-.5*cos(time*.0033)),y:.61}
 }else if(this.preview){
 let p=flowerPos(this.preview)
 pt={x:p.x,y:p.y-65/h}
 halo(c,w*p.x,h*p.y,47,47,'#ffedac',.42)
 }else text=this.progress?'托住星芽，听整座花园':cam?'靠近花朵试听，双手框选一片花丛':'靠近花朵试听，左右拖动框选'
 ty=.22
 }else if(ready){
 if(words&&(!this.docked||t-this.docked<7300||this.hovering)){
 this.docked||=t
 text=this.hovering?'继续托住，听整座花园':cam?'托住星芽，聆听花园':'轻触星芽，聆听花园'
 tx=clamp(this.dock.x+55/w,.13,.7);ty=this.dock.y+64/h
 }
 }else{label.textContent='';c.restore();return}
 let lift=0,sleep=ready&&!this.active&&g.idle
 if(ready&&!this.active){
 const event=g.events.findLast(e=>e.t<=g.time&&['hug','note','night','rain'].includes(e.type))
 const age=g.time-(event?.t??-10000)
 const hug=g.events.findLast(e=>e.type==='hug'&&g.time>=e.t&&g.time-e.t<6500)
 if(hug){sleep=true;lift=.5}
 else if(age<1000&&event?.type==='note'){
 const beat=Math.sin(Math.PI*age/1000)
 lift=beat;pt.y-=.011*beat
 }else if(age<2000&&event?.type==='rain')lift=Math.sin(Math.PI*age/2000)
 }
 if(this.active&&!this.range&&this.progress&&hands.length===1){
 pt={x:clamp(hands[0].center.x,.056,.945),y:clamp(hands[0].center.y-41/h,.13,.86)};lift=1
 }
 const dx=pt.x-this.x,dy=pt.y-this.y
 const move=reduced?1:1-Math.exp(-clamp(t-(this.prev||t-17),6,80)/(g.replaying?290:180))
 this.prev=t;this.x+=dx*move;this.y+=dy*move
 let x=this.x*w,y=this.y*h
 this.tail=this.tail.filter(p=>t-p.t<715)
 if(!reduced&&Math.hypot(dx*w,dy*h)>9)this.tail.push({x,y,t})
 for(let p of this.tail){
 const u=(t-p.t)/720;c.globalAlpha=(1-u)*.77
 spark(c,p.x+sin(p.t)*7,p.y+u*13,1.75*(1-u))
 }
 c.globalAlpha=1
 if(this.progress>0&&!this.range){
 c.beginPath();c.arc(x,y,size*.62,-PI/2,tau*this.progress-PI/2)
 c.lineWidth=1.8;c.strokeStyle='#ffe497';c.stroke()
 }
 lumi(c,x,y,size,time,{look:clamp(dx*5,-1,1),lean:clamp(dx*3,-1,1),lift,sleep})
 c.restore()
 if(label.textContent!==(words?text:''))label.textContent=words?text:''
 label.style.left=clamp(tx*w,min(w*.5,text.length*8+38),max(w*.5,w-text.length*8-38))+'px'
 label.style.top=ty*h+'px'
 label.classList.toggle('aside',!!ready&&!this.listening)
 }
}
