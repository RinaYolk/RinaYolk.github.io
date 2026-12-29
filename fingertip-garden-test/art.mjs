import {scores} from './sound.mjs'
const {sin,cos,PI,abs,min,max,sqrt}=Math,T=PI*2
export const clamp=(n,l=0,h=1)=>max(l,min(h,n))
const ease=x=>1-(1-clamp(x))**3
const rand=x=>{let f=sin(x*173.37+3.9)*48135;return f-Math.floor(f)}
const ivory='#fff6de',gold='#ffda89',sage='#a8c68e',sky='#b5e9ff',rose='#f5c3bc',lilac='#d3c4ef'
const colors=[ivory,rose,'#eda39b',ivory,sky,sage,'#adc690','#96cea6',ivory,'#eca987']
let c,W,H,U,time,night,sway,bob,zoom,low,dense
const sprites=new WeakMap()
function line(x,y,X,Y,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);stroke(col,w)}
function stroke(col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function fill(col){c.fillStyle=col;c.fill()}
function dot(x,y,r,col,ry=r){if(r<=0||ry<=0)return;c.beginPath();c.ellipse(x,y,r,ry,0,0,T);fill(col)}
function glow(x,y,r,col,opacity=.3){
 if(r<1)return
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(1,col+'00')
 c.save();c.globalAlpha*=clamp(opacity);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function star(x,y,r,col=gold){
 c.save();c.translate(x,y);c.beginPath();c.moveTo(0,-r*1.45)
 for(let i=0;i<4;i++){c.quadraticCurveTo(r*.1,-r*.12,r,0);c.rotate(PI/2)}
 fill(col);c.restore()
}
function leaf(x,y,a,r,col=sage){
 c.save();c.translate(x,y);c.rotate(a)
 c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-r*.27,-r*.33,-r*.21,-r*.78,0,-r);c.bezierCurveTo(r*.14,-r*.62,r*.4,-r*.39,0,0)
 fill(col);line(0,0,0,-r*.85,'#f3e9b359',.7);c.restore()
}
function flower(r,kind,s,q=1,col=colors[kind],special){
 if(q<.02||r<.1)return
 c.save();c.rotate(s*4)
 if(kind===8){
 for(let i=0;i<35*q;i++){c.rotate(2.4);let z=r*(.5+rand(s+i)*.55)*q;line(0,0,0,-z,'#fff9db96',.75);dot(0,-z,1.5,ivory)}
 dot(0,0,r*.12,gold);c.restore();return
 }
 let layers=special?special.layers:kind===2?3:kind===0?2:1,count=kind===0?13:kind===3?5:6+Math.floor(s*3)
 const len=special?.len||1
 for(let j=layers-1;j>=0;j--){
 let size=r*(.51+.49*(j+1)/layers),w=size*(kind===0?.14:kind===2?.53:.4)/len
 let shade=c.createLinearGradient(0,0,0,-size*len)
 shade.addColorStop(0,kind===2?'#ac5151':'#cf986a')
 shade.addColorStop(.56,col);shade.addColorStop(1,j%2?ivory:col)
 for(let i=0;i<count;i++){
 c.rotate(T/count);let k=ease((q-.25*i/count-.13*j)/.6)
 if(!k)continue
 let z=size*(.86+.18*rand(s+7*i+j))*k*len
 let b=w*(.6+.45*k)
 c.beginPath();c.moveTo(0,0)
 c.bezierCurveTo(-b*.44,-z*.28,-b*1.68,-z*1.09,0,-z)
 c.bezierCurveTo(b*1.42,-z*1.12,b*.73,-z*.34,0,0)
 fill(shade);stroke('#fffbe488',.6)
 if(r>13){line(0,-z*.17,-b*.1,-z*.82,'#fff9ef8a',.62);line(0,-z*.2,b*.39,-z*.66,'#a075781f',.65)}
 if(special&&j===layers-1){
 if(i<special.rain){dot(0,-z*.73,r*.065,'#a7deefc0');dot(-r*.022,-z*.75,r*.023,'white')}
 if(i<special.stars)star(0,-z,r*.09)
 }
 }
 c.rotate(.34)
 }
 dot(0,0,r*.21,'#ad7039')
 for(let i=0;i<(special?.core||16);i++){
 let a=i*2.4,z=r*.216*sqrt(i/(special?.core||16))
 dot(cos(a)*z,sin(a)*z,r*.048+0.25,i%3?gold:'#efb252')
 }
 c.restore()
}
function plant(e,age,boost,light){
 if(!dense||age<2900||e.special||light>.04||boost>.03)return botanical(e,age,boost,light)
 let tex=sprites.get(e)
 if(!tex||tex.u!==U||Math.abs(tex.n-night)>.4||Math.abs(tex.z-zoom)>.08){
 const saved=c,r=Math.ceil(e.size*U*zoom)
 const img=document.createElement('canvas'),w=img.width=r*6,h=img.height=r*9
 c=img.getContext('2d');c.translate(w/2,h/4);c.lineCap='round'
 const wind=sway,dy=bob;sway=0;bob=0
 botanical({...e,x:0,y:0},age,0,0)
 sway=wind;bob=dy;c=saved
 tex={img,u:U,n:night,z:zoom};sprites.set(e,tex)
 }
 const img=tex.img
 c.save();c.translate(e.x*W,e.y*H+img.height*.41)
 c.rotate(sway+.028*sin(time*.0016+e.seed*15))
 c.drawImage(img,-img.width/2,-img.height*.66+bob*e.size);c.restore()
}
function botanical(e,age,boost,light){
 let {x,y,kind:k,seed:s,size}=e
 let f=e.special
 let growth=ease(age/(f?1700:650)),q=clamp((age-(f?450:130))/(f?f.speed:900))
 if(growth<=0)return
 let r=U*size*zoom*(1+boost*.14+light*.1),height=(k===9?1.35:2.6+3*s)*r
 if(e.small)height*=.58
 let dx=sin(18*s)*height*.23,wind=(sin(time*.0013+12*s)*.047+sway)*height
 let X=x*W+wind*growth,Y=y*H+height*(1-growth)+bob*r
 let baseX=x*W+dx,baseY=y*H+height
 let bend=((s>.5)?1:-1)*height*.22
 c.save();c.translate(X,Y)
 let u=baseX-X,v=baseY-Y
 if(k!==9){
 c.beginPath();c.moveTo(u,v);c.bezierCurveTo(u-bend,v*.74,bend,v*.24,0,0)
 stroke('#456f5c',max(1.2,r*.087));stroke('#d5dd9bba',max(.65,r*.044))
 for(let j=0;j<(k===5?19:3);j++){
 let a=(j+1)/(k===5?21:4.8),b=1-a,dir=j%2?1:-1
 let lx=3*b*b*a*bend+3*b*a*a*(u-bend)+u*a**3,ly=v*(.72*b*b*a+2.22*b*a*a+a**3)
 leaf(lx,ly,dir*(.89+s*.44),r*(k===5?1.45*sin(a*PI):.66+a*.86)*growth,j%2?'#91b885':'#709e7c')
 }
 }
 if(light||night>.05||f)glow(0,0,r*2.55,night>.5?'#b6dcff':gold,.21*night+.52*light+(f?.24:0))
 c.rotate(-.32+s*.64+sway*.5)
 if(k===6){
 for(let i=-3;i<=3;i++)leaf(u,v,i*.23,v*(1-abs(i)*.12),i%2?sage:'#8faf72')
 }else if(k===5||k===7){
 for(let j=0;j<25;j++){let a=j*.23,z=r*(1-j/28)*growth;dot(sin(a)*z,-z+cos(a)*z,1.2*U,sage)}
 }else if(k===9){
 dot(0,r*.48*growth,r*.21*growth,ivory,r*.87*growth)
 c.scale(growth,growth);c.beginPath();c.arc(0,0,r,PI,T);c.quadraticCurveTo(0,r*.37,-r,0);fill(colors[9]);dot(0,0,r,'#f3d3aa',r*.13)
 for(let i=0;i<6;i++)dot((rand(i)-.5)*r*1.3,-r*(.2+rand(i+1)*.53),r*.1,ivory)
 }else if(k===3||k===4){
 for(let j=0;j<(k===3?10:5);j++){
 let a=(j%2?1:-1)*(.55+rand(j+s)*1.02)*r,b=(j*.33-.5)*r
 c.save();c.beginPath();c.moveTo(0,b+r);c.quadraticCurveTo(a,b-r*.55,a,b);stroke(sage,1.15);c.translate(a,b)
 let g=ease(q*1.65-j*.072)
 if(k===3)flower(r*.305,3,rand(j+s),g)
 else{c.scale(g,g);c.rotate(-a*.2/r);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(r*.3,0,r*.17,r*.33,r*.4,r*.5);c.quadraticCurveTo(0,r*.77,-r*.4,r*.5);c.bezierCurveTo(-r*.17,r*.33,-r*.3,0,0,0);fill('#e4eaf2');dot(0,r*.57,r*.25,'#b5b8dc',r*.079)}
 c.restore()
 }
 }else{
 const col=f?.col||e.col||colors[k]
 if(q<.73){leaf(0,r*.19,-.45,r*.75);leaf(0,r*.19,.45,r*.75);dot(0,0,r*.25,col,r*.4)}
 flower(r,k,s,q,col,f)
 }
 c.restore()
}
export function portrait(canvas,f){
 c=canvas.getContext('2d');canvas.width=canvas.height=540;c.translate(270,270);glow(0,0,255,'#c4d791',.28);flower(152,2,f.seed,1,f.col,f)
}
function wing(x,y,r,s,bee=false){
 c.save();c.translate(x,y);c.rotate(sin(s)*.45)
 for(let side of [-1,1]){
 c.save();c.scale(side*(.55+.38*sin(time*.012+s)),1)
 for(let j=0;j<2;j++){
 c.rotate(j*1.12)
 c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.14*r,-r,r*1.7,-r*1.49,r*.96,-.3*r);c.quadraticCurveTo(r*.48,.31*r,0,0)
 fill(bee?'#ffffffa5':j?'#ffc790cc':'#ffe3a2e6');stroke(ivory,.8);line(0,0,r*.86,-r*.62,'#ad785c8a',.7);dot(.96*r,-r*.46,r*.065,ivory)
 c.scale(.65,.65)
 }
 c.restore()
 }
 dot(0,0,r*(bee?.32:.09),bee?gold:'#674532',r*.44)
 if(bee)line(-r*.3,0,r*.3,0,'#513b29',2)
 c.restore()
}
function trail(e){
 let p=e.points
 if(p.length<2)return
 c.beginPath();c.moveTo(p[0].x*W,p[0].y*H)
 for(let i=1;i<p.length&&p[i].t<=time;i++){
 let a=p[i-1],b=p[i]
 c.quadraticCurveTo(W*a.x,H*a.y,(a.x+b.x)*W/2,(a.y+b.y)*H/2)
 }
 if(e.brush===3){stroke('#ffe9a555',.85);return}
 if(e.brush===2)return
 stroke('#234837b0',3.1*U);stroke('#bdd197dd',1.4*U)
 for(let i=2;i<p.length&&p[i].t<=time;i+=3){
 let a=p[i-1],b=p[i]
 leaf(b.x*W,b.y*H,Math.atan2((b.y-a.y)*H,(b.x-a.x)*W)+(i%2?.58:2.52),U*(12+rand(i+e.seed)*20)*ease((time-b.t)/400),i%2?'#bdd597':'#8fc5a4')
 }
}
export function buds(index){
 let notes=scores[index].notes,cols=W<570?6:Math.ceil(notes.length/4),rows=Math.ceil(notes.length/cols)
 return notes.map((n,i)=>{
 let row=Math.floor(i/cols),col=i%cols
 return {x:.09+(row%2?cols-1-col:col)*(W<570?.716:.77)/(cols-1),y:.255+row*.47/max(1,rows-1)+(66-n)*.002+sin(col*1.1)*.017,n,i}
 })
}
function drawBuds(index,opened){
 let next=0
 while(opened.has(next))next++
 for(let {x,y,i} of buds(index)){
 if(opened.has(i))continue
 c.save();c.translate(x*W,y*H);c.scale(U,U);c.rotate(sin(i)*.3)
 line(0,0,2,26,sage,1.2);leaf(2,19,1,13);leaf(0,6,-.5,13);leaf(0,6,.5,13)
 if(i===next){glow(0,0,39+sin(time*.003)*5,gold,.75);star(0,-23,6)}
 dot(0,-3,i===next?8:6,i===next?ivory:'#d3c3a7',10)
 c.restore()
 }
}
function fx(e,a,plants){
 let x=e.x*W,y=e.y*H,s=e.seed,k=e.type
 if(k==='rain'){
 const t=clamp(a/930),Y=y-(1-t*t)*H*.42
 if(t<1){glow(x,Y,21,sky,.65);dot(x,Y,4,sky,7);dot(x-1,Y-2,1.7,'white')}
 else{let u=clamp((a-930)/2050);c.save();c.globalAlpha=1-u;glow(x,y,85,sky,.5)
 for(let j=0;j<2;j++){c.beginPath();c.ellipse(x,y,(u+.02)*92/(1+j*.4),(u+.02)*28/(1+j*.4),0,0,T);stroke(sky,1.5)}c.restore()}
 }
 if(k==='hug'){
 let u=ease((a-850)/3500)*clamp((9900-a)/2300)
 if(u<=0)return
 glow(x,y,W*.45,gold,u*.34)
 for(let dir of [-1,1]){
 c.save();c.globalAlpha=u
 const at=t=>[W*(.5+dir*(.57-.17*u-.15*sin(t*PI)-.08*t)),H*(1-t*.81)]
 c.beginPath()
 for(let i=0;i<=80*u;i++)c.lineTo(...at(i/80))
 stroke('#c9d399',2.3)
 for(let j=0;j<27*u;j++){
 const [X,Y]=at(j/27)
 leaf(X,Y,(j%2?-1:1)*dir,47*U*min(1,27*u-j))
 if(j%4===1){c.save();c.translate(X,Y);flower(25*U,j%3,rand(j*dir),ease(27*u-j));c.restore()}
 }
 c.restore()
 }
 }
 if(['smile','sun','spread'].includes(k))glow(W*.46,0,H,'#ffe4aa',.28*sin(PI*clamp(a/4700)))
 if((k!=='echo'||e.last)&&['fly','smile','spread','echo','bee'].includes(k)){
 for(let i=0;i<(k==='fly'||k==='spread'?4:k==='smile'?2:1);i++){
 let u=clamp(a/5400),g=ease(u*.75)/ease(.75)
 let target=plants[Math.floor(rand(i+s)*plants.length)]
 let X=(target&&k!=='echo'?target.x:.42+rand(i+s)*.32)*W,Y=(target&&k!=='echo'?target.y:.35)*H
 c.save();c.globalAlpha=clamp((7400-a)/1300)*ease(a/450)
 wing(x+(X-x)*g+sin(a*.002+i*3)*W*.12*sin(PI*u),y+(Y-y)*g-(.12+.06*cos(a*.003+i))*H*sin(PI*u),U*(k==='bee'?9:16),s*10+i,k==='bee');c.restore()
 }
 }
 if(['clap','spread','fist','gather','blow','fly'].includes(k)){
 let u=clamp(a/(k==='blow'?4900:2200)),reverse=k==='gather'||k==='fist'
 for(let i=0;i<(low?12:26);i++){
 let angle=rand(i+s)*T,r=(reverse?1-u:ease(u))*(60+rand(i*3)*250)*U
 let X=x+r*sin(angle),Y=y+r*cos(angle)*.66
 c.save();c.globalAlpha=sin(u*PI)
 if(k==='blow'){
 X=x+W*u*(.15+.46*rand(i+s))*(e.x>.6?-1:1);Y=y+sin(i*19+u*6)*53-H*u*rand(i)*.23
 line(X,Y,X+6,Y-9,ivory,.8)
 for(let j=-2;j<=2;j++)line(X+6,Y-9,X+6+j*3,Y-15+abs(j),ivory,.75)
 }else if(i%4===0)star(X,Y,5);else dot(X,Y,2,gold)
 c.restore()
 }
 if(k==='clap'){c.save();c.globalAlpha=1-u;c.beginPath();c.ellipse(x,y,220*u,51*u,0,0,T);stroke(gold,1);c.restore()}
 }
 if(k==='star'){let t=sin(a*.002+s*13);glow(x,y,27+4*t,gold,.48);star(x,y,7*e.size/20+t,ivory)}
}
function drawHands(hands,now){
 for(let h of hands){
 let p=h.p.map(v=>[v.x*W,v.y*H])
 c.save();c.globalAlpha=clamp(1-(now-h.t-100)/250)
 let outline=[0,1,2,3,4,3,5,6,7,8,7,6,9,10,11,12,11,10,13,14,15,16,15,14,17,18,19,20,19,18,17,0]
 c.beginPath()
 for(let j=1;j<outline.length;j++){
 let [x,y]=p[outline[j-1]],[X,Y]=p[outline[j]]
 c.quadraticCurveTo(x,y,(x+X)/2,(y+Y)/2)
 }
 stroke('#dcf4d677',2);fill('#ddfff00d')
 for(let j=0;j<5;j++){
 let [x,y]=p[4+j*4],z=j?clamp((.95-h.dist[j-1])/.65):.2
 glow(x,y,18+z*19,gold,.6);dot(x,y,2.5,ivory)
 if(j===h.lock||j===1){
 for(let old of h.dust||[]){let age=now-old.t;if(age>480||old.j!==j)continue
 dot(old.x+sin(old.t)*age*.013,old.y+age*.028,1.6*(1-age/480),gold)}
 }
 if(h.icons>now||z>.05||!j){
 c.save();c.translate(x,y-(j?29:0));c.scale(.88+z*.42,.88+z*.42)
 if(!j){c.beginPath();c.arc(0,0,10,0,T);stroke(gold,1.3)}
 if(j===1)flower(11,1,.5,.47+z*.53)
 if(j===2)leaf(-4,7,.62+sin(time*.005)*(.1+z*.3),24)
 if(j===3)wing(0,0,12,1)
 if(j===4)star(0,0,10+z*4)
 c.restore()
 }
 }
 c.restore()
 }
}
export function draw(canvas,state){
 const {events,now,clock,home,hands,eyes,mode,hidden,slow}=state
 W=state.w;H=state.h;U=clamp(min(W/750,H/680),.73,1.3)
 c=canvas.getContext('2d');time=clock;low=slow
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);c.clearRect(0,0,W,H);c.lineCap='round';c.lineJoin='round'
 if(hidden)return
 let plants=[],trails=[],effects=[],boost=0,wind=0,echo=[],opened=new Set(),body=null,fade=0
 night=mode===1||mode===3?1:0
 for(let e of events){
 let a=time-e.t;if(a<0)continue
 if(e.type==='dusk'&&a<3000){night+=(Number(e.on)-night)*clamp((a-1000)/2000)*.9;continue}
 if(e.type==='night'){night+=(Number(e.on)-night)*(e.closedEyes?.9+.1*ease(a/550):ease(a/1700));continue}
 if(e.type==='pose')body=e
 if(e.type==='plant'){plants.push(e);if(e.bud!=null)opened.add(e.bud)}
 if(e.type==='path')trails.push(e)
 if(e.type==='echo'&&a<1600)echo.push(e)
 if(e.type==='fist'&&a<2300)fade=sin(a/2300*PI)
 if(['bloom','smile','rain'].includes(e.type)&&a<3600)boost=max(boost,sin(a/3600*PI))
 if(e.type==='wave'&&a<3700)wind=.29*sin(a*.003)*sin(a/3700*PI)
 if(e.type==='star'||a<10000&&!['plant','path','note','pose','text','chord'].includes(e.type))effects.push(e)
 }
 const dark=night+(1-2*night)*clamp((eyes-1000)/2000)*.9
 if(dark>0){c.fillStyle='rgba(11,21,55,'+dark*.72+')';c.fillRect(0,0,W,H);c.globalAlpha=dark
 for(let j=0;j<(low?70:155);j++){let x=rand(j+15)*W,y=rand(j*2)*H*.73;dot(x,y,.5+rand(j*11),ivory);if(j%14===0)star(x,y,3+sin(time*.001+j))}
 c.globalAlpha=1}
 const count=(low?20:home?66:plants.length>60?18:40)
 for(let i=0;i<count;i++){
 let x=rand(i+4)*W+sin(time*.00035+i)*27,y=rand(i+23)*H+cos(time*.00038+i*3)*20
 c.globalAlpha=(.52+.37*sin(i*17+time*.0011))*(1-fade)
 let r=.6+rand(i)*1.55
 glow(x,y,r*8,gold,.43);dot(x,y,r,gold)
 if(i%11===0)star(x,y,r*2.9)
 }
 c.globalAlpha=1
 if(home)return
 sway=(body?.s||0)+wind;zoom=body?.z||1;bob=body?.b||0
 if(mode)drawBuds(mode,opened)
 for(let e of trails)trail(e)
 dense=plants.length>(low?14:34);plants.sort((a,b)=>a.size-b.size)
 for(let e of plants){
 let a=time-e.t,light=0
 for(let drop of effects)if(drop.type==='rain'&&time-drop.t>930&&time-drop.t<3000&&Math.hypot(e.x-drop.x,e.y-drop.y)<.16)light=Math.max(light,sin((time-drop.t-930)/2070*PI))
 for(let f of echo)if(Math.hypot(e.x-f.x,e.y-f.y)<.135)light=sin((time-f.t)/1600*PI)
 plant(e,a+boost*550,boost,light)
 }
 for(let e of effects)fx(e,time-e.t,plants)
 drawHands(hands,now)
}
