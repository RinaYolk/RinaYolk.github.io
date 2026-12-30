import {bendAt,drawWind} from './wind.mjs'
import {scores} from './sound.mjs'
const {sin,cos,PI,abs,min,max,sqrt}=Math,T=PI*2
export const clamp=(n,l=0,h=1)=>max(l,min(h,n))
const ease=x=>1-(1-clamp(x))**3
const rand=x=>{let f=sin(x*173.37+3.9)*48135;return f-Math.floor(f)}
const ivory='#fff6e6',gold='#f9dfa3',sage='#81bfc0',sky='#b5e9ff',rose='#f5c3bc',lilac='#d3c4ef'
const winter=['#a7e8f7','#b6b9ff','#dab5f8','#e0ecff','#99ccd9']
const colors=[...winter,'#75b6af','#98d8d1','#9ad2ce',ivory,'#cfacf8']
let c,W,H,U,time,night,sway,bob,zoom,low,gusts=[]
function breeze(x,y){
 let v=0
 for(let g of gusts)v+=bendAt(g,time,x,y)
 return Math.tanh(v)*.49
}
function drift(p){return p.x*W+breeze(p.x,p.y)*min(122,H*.16)}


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
// Each flower grows towards the light from a fixed root. Irregular petals are
// translucent near the edge, with a warm corona and small, separate stamens.
function iris(r,k,s,q=1,col=winter[k%5],shine=0,voice='p'){
 if(q<=0||r<.4)return
 c.save()
 const narrow=voice==='g'||k===2&&voice==='p'
 const petals=({g:11,f:5,h:7,b:6})[voice]||(k===0?6:k===1?5:9)
 const width=narrow?.198:k===1?.465:.325
 const bright=clamp(shine)
 glow(0,0,r*2.34,col,(.18+bright*.39)*q)
 glow(0,0,r*1.12,col,(.13+bright*.25)*q)
 c.rotate(s*3)
 for(let j=0;j<petals;j++){
 c.save()
 c.rotate(j*T/petals+(rand(s+j)-.5)*.15)
 let open=ease((q-j*.16/petals)/.84)
 let z=r*(.78+.29*rand(4*s+j))*open,b=z*width*(.88+.23*rand(s+2*j))
 if(z<.15){c.restore();continue}
 let tip=(rand(j-s)-.5)*b*.65
 let g=c.createLinearGradient(0,0,tip,-z)
 g.addColorStop(0,'#f7fff9');g.addColorStop(.27,col+'df')
 g.addColorStop(.83,col+'85');g.addColorStop(1,'#ecfbffc2')
 c.beginPath();c.moveTo(0,0)
 if(voice==='b'||(k===0&&voice!=='h')){
 c.bezierCurveTo(-b*.5,-z*.24,-b*1.63,-z*.65,tip,-z)
 c.bezierCurveTo(b*1.18,-z*.68,b*.97,-z*.36,0,0)
 }else{
 c.bezierCurveTo(-b*.44,-z*.23,-b*1.5,-z*1.05,tip,-z*.93)
 c.bezierCurveTo(b*1.21,-z*1.16,b*1.04,-z*.44,0,0)
 }
 fill(g);stroke('#edfcff67',.66)
 if(!low&&r>13){
 c.beginPath();c.moveTo(0,-z*.1);c.quadraticCurveTo(-b*.27,-z*.48,tip,-z*.85)
 if(r>22){c.moveTo(0,-z*.23);c.quadraticCurveTo(b*.54,-z*.49,b*.37,-z*.73)}
 stroke('#ffffed61',.63)
 }
 c.restore()
 }
 glow(0,0,r*.45,'#f8fff7',.59)
 dot(0,0,r*.115,'#ffeda6')
 if(r>11)for(let n=0;n<petals;n++){
 const angle=n*T/petals+.27,rr=(.14+.115*rand(n+s))*r
 const x=rr*cos(angle),y=rr*sin(angle)
 line(0,0,x,y,'#fff9e7b8',.7)
 dot(x,y,.65+.015*r,n%2?gold:ivory)
 }
 c.restore()
}
// A pointed, folded leaf with a gently curved vein. Thin enough to belong
// to the same stem as the bell-shaped flowers.
function blade(x,y,a,r,side,lit,ratio=.13){
 if(r<1)return
 c.save();c.translate(x,y);c.rotate(a);c.scale(side*r,r)
 c.beginPath();c.moveTo(0,0)
 c.bezierCurveTo(-ratio*1.52,-.26,-.11,-.7,.17,-1)
 c.bezierCurveTo(.12,-.69,ratio*1.63,-.36,0,0)
 fill(lit?'#93d9b6a1':'#4dabab73')
 c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.018,-.32,-.036,-.58,.17,-1)
 stroke(lit?'#d5ffe28f':'#8cd9c1b0',.66/r)
 c.bezierCurveTo(.12,-.69,ratio*1.63,-.36,0,0);fill('#ccf5ab28')
 c.restore()
}
// Cubic stem and alternating foliage share the same curve and tangent.
function filament(x,y,base,off,r,col,s,wind,foliage=false,bloom=1,amount=.6,lit=0){
 const h=base-y
 if(h<1)return
 c.save()
 const ax=x+wind,root=x+off,bend=sin(s*12)*min(h*.18,40*U)
 const x1=root+off*.095+bend*.52,x2=ax+bend-wind*.35
 const g=c.createLinearGradient(0,y,0,base)
 g.addColorStop(0,foliage?'#adf1c6':col+'ef');g.addColorStop(.55,'#86dabbc2');g.addColorStop(1,'#4d958e77')
 c.beginPath();c.moveTo(root,base)
 c.bezierCurveTo(x1,base-h/3,x2,base-2*h/3,ax,y)
 const w=clamp(r*.062,.93,1.73)
 stroke('#103f4930',w+1.5);stroke(g,w)
 let n=foliage?7+Math.floor(s*3):h<70?1:s>.5?3:2
 for(let j=0;j<n;j++){
 const t=foliage?.15+j*.83/n:.24+j*.53/n,u=1-t
 const a=root*u**3+3*x1*u*u*t+3*x2*u*t*t+ax*t**3,b=base-h*t
 const dx=3*((x1-root)*u*u+2*(x2-x1)*t*u+(ax-x2)*t*t)
 const dir=(j+(s>.48?1:0))%2?1:-1
 const ang=(foliage?.42+amount*.47:.58)+sin(j*7+s*24)*.16
 const size=min(foliage?43*U:r*1.68,h*(foliage?.24:.26))*(.6+.47*sin(PI*t))
 const leafSize=size*ease((bloom-t*.67)/.46)*(foliage?.48+.65*amount:.7+rand(j+s)*.28)
 const angle=Math.atan2(dx,h)+ang*dir+.04*sin(time*.0014+s*11+j)
 blade(a,b,angle,leafSize,dir,j%3===0)
 if(foliage&&j===n-1)blade(a,b,Math.atan2(dx,h),min(.13*h,29*U),-dir,true)
 if(lit>.04&&j%2===0){
 const X=a+sin(angle)*leafSize*.76,Y=b-cos(angle)*leafSize*.76
 glow(X,Y,10*U,'#afffd1',lit*.45);dot(X,Y,1.3*lit*U,ivory)
 }
 }
 c.restore()
}
function shore(home,mirror,planted){
 if(mirror)return
 const phone=W/H<.82
 const mx=W*(phone?.81:.775)
 for(let j=0;j<(low?14:30);j++){
 let y=H*(.758+rand(j+35)*.21),offset=cos(j*2+time*.00046)
 let x=mx+(rand(j)-.5)*W*.114+offset*7
 c.globalAlpha=(.3+sin(time*.0015+2*j)*.21)*clamp((H-y)/(.23*H))
 line(x,y,x+U*(8+rand(j+2)*31),y,'#fff3dc',1)
 }
 c.globalAlpha=1
 const sides=[
 [[.028,.697,15,1],[.102,.615,29,0],[.169,.748,17,2],[.055,.853,29,2],[.206,.88,14,0]],
 [[.041,.61,18,2],[.107,.703,32,0],[.171,.833,19,1],[.034,.872,24,1]]]
 for(let i=0;i<2;i++){
 c.save()
 if(i){c.translate(W,0);c.scale(-1,1)}
 c.globalAlpha=home?1:planted?.16:.34
 // Long blades recede in blue-green shadow at the edge of the lake.
 for(let j=0;j<(phone?12:28);j++){
 const s=rand(i*40+j),h=H*(.046+.153*rand(6*j+4)),x=W*(s*.27-.03)
 const bound=phone?.64:1,y=H+5
 const a=sin(j*7)*.41+.037*sin(time*.00066+j)+(i?-1:1)*breeze(i?1-x/W:x/W,.88)
 c.save();c.globalAlpha*=.38
 blade(x,y,a,h*bound,(j%2?1:-1),j%7===2,.055)
 c.restore()
 }
 for(let j=0;j<(phone?2:3);j++){
 const s=rand(i*19+j*4),x=W*(j*.075+.033),ht=H*(.29-j*.04+s*.083)*(phone?.55:1)
 c.save();c.globalAlpha*=.57
 filament(x,H-ht,H*1.025,-.026*W,17*U,sage,s,sin(time*.0009+s*7)*7,true)
 c.restore()
 }
 for(let [j,[u,v,z,k]] of sides[i].entries()){
 if(phone&&j>3)continue
 let s=rand(i*17+j*8+2),x=u*W,y=H*(phone?.79+(v-.59)*.57:v),r=z*U*(phone?.81:1)
 let wind=sin(time*.00072+7*s)*r*.22+(i?-1:1)*breeze(i?1-u:u,y/H)*min(192,H-y)
 let col=['#a4edee','#e0eaff','#cbc5ff'][k]
 filament(x,y,H*1.02,-W*(.025+s*.041),r,col,s,wind)
 c.save();c.translate(x+wind,y)
 c.rotate((s-.5)*.8+wind*.013);c.scale(1,.71+s*.23)
 iris(r,k,s,1,col,.18,j===2?'g':'p');c.restore()
 }
 c.restore()
 }
}
function pullSample(path,clock){
 const points=path.points
 if(!points.length)return null
 let i=points.length-1
 while(i>0&&points[i].t>clock)i--
 const a=points[i],b=points[i+1]||a
 const u=clamp((clock-a.t)/(b.t-a.t||1))
 const t=path.end==null?0:max(0,clock-path.end)
 // Damped release gives one small overshoot before the stem settles.
 const spring=t?cos(t*.0105)*Math.exp(-t/229)*clamp((1400-t)/350):1
 return {lift:((a.lift||0)*(1-u)+(b.lift||0)*u)*spring,x:a.x*(1-u)+b.x*u,y:a.y*(1-u)+b.y*u,f:clamp(1-t/440)}
}
const groundY=(p,ground)=>p.y+(p.rooted?ground-1:0)
const growthAt=(e,clock)=>e.amount*ease((clock-e.t)/1350)
const liftedY=(e,ground,growth,pull)=>max(.075,groundY(e,ground)-min(growth,.14)-(pull?.lift||0))
export function displayY(e,events,clock,ground=1){
 let growth=0,pull=null
 for(let a of events){
 if(a.t>clock)continue
 if(a.type==='growth'&&a.target===e.g)growth+=growthAt(a,clock)
 if(a.type==='path'&&a.pull&&a.g===e.g&&(a.end==null||a.end+1400>=clock))pull=pullSample(a,clock)
 }
 return liftedY(e,ground,growth,pull)
}
function tether(x,y,pt,col){
 if(pt.f<=0)return
 const px=pt.x*W,py=pt.y*H,dist=Math.hypot(px-x,py-y)
 c.save();c.globalAlpha*=pt.f
 const bend=min(dist*.09,37)*sin(time*.0035)
 let x1=x+bend*.7,x2=px+bend
 c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x1,y+(py-y)*.33,x2,y+(py-y)*.67,px,py)
 stroke(col+'57',.83*U)
 for(let j=0;j<(low?9:17);j++){
 const t=(time*.00056+rand(j))%1,u=1-t
 const x0=x*u**3+3*x1*u*u*t+3*x2*u*t*t+px*t**3+sin(j*t*4+time*.003)*u*9
 const y0=y+(py-y)*t
 c.save();c.globalAlpha*=sin(PI*t)
 if(j%4===0)glow(x0,y0,7*U,col,.63)
 dot(x0,y0,(.7+.72*rand(j+42))*U,j%3===0?ivory:col)
 c.restore()
 }
 glow(px,py,27*U,col,.43)
 dot(px,py,2.55*U,ivory)
 c.restore()
}
function plant(e,age,boost,light,ground,growth,pull,volume){
 const foliage=e.rooted&&e.kind===7
 if(e.special||e.kind>=3&&!foliage){botanical(e,age,boost,light);return}
 const wet=clamp(growth/.14)
 let r=U*e.size*zoom*(1+boost*.08+light*.11+wet*.12),s=e.seed
 let v=ease(age/760),path=e.trail||e.bud!=null
 let base=path?e.y*H+1:e.rooted?H*ground:H*1.03
 const rest=liftedY(e,ground,growth,pull)
 const target=foliage?rest+(.58-volume)*.144:rest
 const push=breeze(e.x,target),height=base-target*H
 let wind=path?drift(e)-e.x*W:min(240,height)*(.033*sin(time*.001+s*18)+sway*.45+push)*v
 let x=e.x*W,y=target*H+(1-v)*(path?0:e.rooted?height:min(128,height))+bob*r
 const col=e.col||winter[e.kind]||sage
 if(!path)filament(x,y,base,sin(s*14)*min(height*.24,48*U,W*.047),max(r,12),col,s,wind,foliage,v,volume,light)
 if(foliage)return
 if(pull)tether(x+wind,y,pull,col)
 c.save();c.translate(x+wind,y);c.rotate(s*.77-.36+sway*.48+push*.8);c.scale(1,.72+.28*s)
 if(age<570)glow(0,0,r*1.3,col,.58*(1-age/570))
 const open=e.budling?.65+.35*clamp(growth/.032):1
 iris(r*open,e.kind,s,clamp(age/950)*open,col,light+.33*night+.16*volume,e.i)
 if(wet>0&&r>10){
 const a=11*s,q=r*open*.56
 const X=q*cos(a),Y=q*sin(a),R=U*min(3,wet*8)
 dot(X,Y,R,'#67c3ec91');dot(X-R*.3,Y-R*.3,R*.45,'#e4fcff')
 }
 c.restore()
}
function botanical(e,age,boost,light){
 let {x,y,kind:k,seed:s,size}=e
 let f=e.special
 let growth=ease(age/(f?1700:650)),q=clamp((age-(f?450:130))/(f?f.speed:900))
 if(growth<=0)return
 let r=U*size*zoom*(1+boost*.14+light*.1),height=(k===9?1.35:2.6+3*s)*r
 if(e.small)height*=.58
 let dx=sin(18*s)*height*.23,wind=(sin(time*.0013+12*s)*.047+sway+breeze(x,y))*height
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
 c.rotate(-.32+s*.64+sway*.5+breeze(x,y)*.55)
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
 c.beginPath();c.moveTo(drift(p[0]),p[0].y*H)
 for(let i=1;i<p.length&&p[i].t<=time;i++){
 let a=p[i-1],b=p[i]
 c.quadraticCurveTo(drift(a),H*a.y,(drift(a)+drift(b))/2,(a.y+b.y)*H/2)
 }
 if(e.brush===3){stroke('#ffe9a555',.85);return}
 if(e.brush===2)return
 stroke(e.brush?'#8ed5d797':'#b4d8fa70',1.13*U)
 if(e.brush!==1)return
 for(let i=2;i<p.length&&p[i].t<=time;i+=6){
 let a=p[i-1],b=p[i]
 leaf(drift(b),b.y*H,Math.atan2((b.y-a.y)*H,(b.x-a.x)*W)+(i%2?.58:2.52),U*(12+rand(i+e.seed)*20)*ease((time-b.t)/400),i%2?'#bdd597':'#8fc5a4')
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
 c.save();c.translate(x*W+27*U*breeze(x,y),y*H);c.scale(U,U);c.rotate(sin(i)*.3+breeze(x,y))
 line(0,0,2,26,sage,1.2);leaf(2,19,1,13);leaf(0,6,-.5,13);leaf(0,6,.5,13)
 if(i===next){glow(0,0,39+sin(time*.003)*5,gold,.75);star(0,-23,6)}
 dot(0,-3,i===next?8:6,i===next?ivory:'#d3c3a7',10)
 c.restore()
 }
}
function dew(e,a,j,target,source,lids,ground){
 const duration=1050+75*j
 const endX=W*target.x,endY=H*groundY(target,ground),dt=a-duration
 if(dt>=0){
 const t=clamp(dt/1750)
 if(t>=1)return
 c.save();c.globalAlpha=(1-t)**2*(e.water?1:.56)
 glow(endX,endY,56,sky,.52)
 for(let k=0;k<2;k++){
 let r=(t+.03)*(k?43:78)*U
 c.beginPath();c.ellipse(endX,endY,r,r*.21,0,0,T);stroke('#c1f7ff',1.1)
 }
 for(let k=0;k<6;k++){
 let r=rand(e.seed+k)
 dot(endX+sin(k*21)*t*58,endY-(54+r*43)*t*(1-t),1.45,ivory)
 }
 c.restore();return
 }
 const t=a/duration,side=j?1:-1
 let o=source?.[j]||{x:target.x,y:Math.min(.35,endY/H-.23)}
 const follow=lids?.[j]
 if(follow&&source&&t<.31&&Math.hypot(follow.x-o.x,follow.y-o.y)<.12){
 const w=.24*(1-t/.31)
 o.x+=(follow.x-o.x)*w;o.y+=(follow.y-o.y)*w
 }
 const startX=W*o.x,startY=H*o.y
 const px=u=>startX+(endX-startX)*u**3+side*U*5*sin(u*PI)
 const py=u=>startY+(endY-startY)*(.23*u+.77*u*u)
 let x=px(t),y=py(t),r=U*(e.water?3.6:2.65)*(.68+.44*t)
 c.save();c.globalAlpha=ease(a/115)
 for(let n=1;n<11;n++){
 let u=t-.013*n;if(u<0)break
 c.save();c.globalAlpha*=.43*(1-n/11)
 dot(px(u),py(u),r*(1-n/11)*.73,'#a0f5ff');c.restore()
 }
 glow(x,y,5*r,'#62ecff',.57)
 dot(x,y,r,'#8ff4ff',r*1.35);dot(x-r*.25,y-r*.33,r*.52,'#f4ffff')
 c.restore()
}
function fx(e,a,plants,state){
 let x=e.x*W,y=e.y*H,s=e.seed,k=e.type
 if(k==='rain'){
 const targets=e.targets||[{x:e.x-.044,y:e.y},{x:e.x+.044,y:e.y}]
 if(a>2900)state.drops?.delete(e)
 else targets.forEach((pt,j)=>dew(e,a,j,pt,state.drops?.get(e),state.lids,state.ground??1))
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
 stroke('#c9d4ffbb',1.5)
 for(let j=0;j<27*u;j++){
 const [X,Y]=at(j/27)
 if(j%2)leaf(X,Y,(j%4===1?-1:1)*dir,34*U*min(1,27*u-j),'#a6cfe893')
 if(j%8===2){c.save();c.translate(X,Y);iris(24*U,j%3,rand(j*dir),ease(27*u-j));c.restore()}
 }
 c.restore()
 }
 }
 if(['smile','sun','spread'].includes(k))glow(W*.46,0,H,'#ffe4aa',.28*sin(PI*clamp(a/4700)))
 if(k==='fly'||k==='bee'){
 for(let i=0;i<(k==='fly'?4:1);i++){
 let u=clamp(a/5400),g=ease(u*.75)/ease(.75)
 let target=plants[Math.floor(rand(i+s)*plants.length)]
 let X=(target?target.x:.42+rand(i+s)*.32)*W,Y=(target?groundY(target,state.ground??1):.35)*H
 c.save();c.globalAlpha=clamp((7400-a)/1300)*ease(a/450)
 wing(x+(X-x)*g+sin(a*.002+i*3)*W*.12*sin(PI*u),y+(Y-y)*g-(.12+.06*cos(a*.003+i))*H*sin(PI*u),U*(k==='bee'?9:16),s*10+i,k==='bee');c.restore()
 }
 }
 if(k==='blow')scatter(e,a,state.ground??1)
 if(['clap','spread','fist','gather','fly'].includes(k)){
 let u=clamp(a/2200),reverse=k==='gather'||k==='fist'
 for(let i=0;i<(low?10:18);i++){
 let angle=rand(i+s)*T,r=(reverse?1-u:ease(u))*(60+rand(i*3)*250)*U
 let X=x+r*sin(angle),Y=y+r*cos(angle)*.66
 c.save();c.globalAlpha=sin(u*PI)
 if(i%4===0)star(X,Y,5);else dot(X,Y,2,gold)
 c.restore()
 }
 if(k==='clap'){c.save();c.globalAlpha=1-u;c.beginPath();c.ellipse(x,y,220*u,51*u,0,0,T);stroke(gold,1);c.restore()}
 }
 if(k==='star'){let t=sin(a*.002+s*13);glow(x,y,27+4*t,gold,.48);star(x,y,7*e.size/20+t,ivory)}
}
function scatter(e,age,ground){
 if(age>5000)return
 const points=e.points||[],origin=points[0]||e
 let hand=origin
 for(const p of points){if(p.t>time)break;hand=p}
 const dx=hand.x-origin.x,dy=hand.y-origin.y
 const dir=clamp(dx*5,-1,1)+(1-clamp(abs(dx)*6))*(e.x>.55?-1:1)
 for(let i=0;i<(low?13:22);i++){
 const f=rand(i+e.seed),delay=i<2?0:530*rand(i+12)
 const destination=e.targets?.[i],duration=destination?3800+i*300:3600+f*870
 const u=clamp((age-delay)/duration)
 if(u===0||u===1)continue
 const lift=sin(PI*u),spread=sin(PI*u*.65),a=i*2.4
 // Only two seeds land. The rest disperse in the wake of the hand.
 const tail=ease((u-.45)/.55)
 let x=e.x+dx*.63+dir*(.115+f*.36)*u,y=e.y+dy*.69-u*(.15+f*.27)
 if(destination){
 x=x*(1-tail)+destination.x*tail
 y=y*(1-tail)+ground*tail
 }
 const X=x*W+U*(cos(a)*18*(1-u)+sin(i+u*6)*lift*29)
 const Y=y*H+U*(sin(a)*18*(1-u)+sin(i*7+u*5)*lift*46)
 c.save();c.translate(X,Y);c.rotate(dir*(.47+.39*sin(i*11+u*8))*spread)
 c.globalAlpha=(.5+.44*f)*ease(u*14)*clamp((1-u)*(destination?12:4))
 const r=(destination?14:7+f*7)*U
 dot(0,0,.95*U,gold,1.88*U)
 line(0,0,0,-r,'#fff7ddbf',.8)
 c.beginPath()
 for(let j=-3;j<=3;j++){
 const w=.104*r*j
 c.moveTo(0,-r);c.quadraticCurveTo(w,-r*1.42,2*w,-r*(1.51-abs(j)*.065))
 }
 stroke('#fcfff7d1',.68)
 glow(0,-r,r*1.36,'#fff6cb',.33)
 c.restore()
 }
}
function moonAt(e,dark){
 if(!dark||!e)return
 const phone=W/H<.82,age=time-e.t
 const t=clamp((age-260)/2080),u=t*t*(3-2*t)
 const x=(e.x*(1-u)+(phone?.81:.775)*u)*W
 const y=(e.y*(1-u)+(phone?.158:.249)*u)*H-sin(PI*t)*H*.05
 const r=min(W*.043,H*.04)*(1+sin(PI*u)*.18)
 c.save();c.globalAlpha=clamp(dark*1.5)
 glow(x,y,5*r,'#f8edcd',.18);glow(x,y,2.25*r,'#ffe4bd',.39)
 const fillMoon=c.createRadialGradient(x-r*.31,y-r*.32,1,x,y,r)
 fillMoon.addColorStop(0,'#fffef1');fillMoon.addColorStop(1,'#ffe7c5')
 dot(x,y,r,fillMoon)
 for(let j=0;j<11&&u<1;j++){
 const a=j*2.4+age*.0018,z=r*(1.15+rand(j)*1.8)
 const rr=(1-u)*U*(rand(j+13)+.53)
 dot(x+cos(a)*z,y+sin(a)*z,rr,ivory)
 }
 c.restore()
}
function drawHands(hands,now){
 for(let h of hands){
 c.save();c.globalAlpha=clamp(1-(now-h.t-110)/240)
 const left=h.id==='L',hue=left?'#aff9c3':'#b7e2ff',t=now*.001
 const base=clamp(h.palm*H*.72,25,100)
 const pin=h.lock?{x:(h.p[4].x+h.p[8].x)/2,y:(h.p[4].y+h.p[8].y)/2}:h.center
 const x=pin.x*W,y=pin.y*H,r=base*(h.lock?.22:h.fist?.33:1)
 glow(x,y,1.45*r,hue,h.lock?.39:.17)
 const trail=h.dust||[]
 for(let j=0;j<trail.length;j++){
 const d=trail[j],age=now-d.t,fade=clamp(1-age/490)
 if(!fade)continue
 c.save();c.globalAlpha*=fade*.77
 for(let n=0;n<(low?2:4);n++){
 const phase=d.t+n*13,dx=sin(phase)*(.14*base+age*.047),dy=cos(phase*25)*base*.17-age*.05
 dot(d.x+dx,d.y+dy,(.5+rand(phase))*U,hue)
 }
 c.restore()
 }
 // A few drifting wisps above the palm fade outwards along the fingers.
 const count=low?38:74
 for(let j=0;j<count;j++){
 const z=rand(j+1),angle=j*2.4+t*(.32+.37*z),ray=.2+.84*rand(j*2)
 const tip=h.p[4+4*(j%5)]
 const v=h.fist||h.lock||j<count*.55?0:.46+.42*sin(j+t*.95)
 const jitter=(1-v*.92)*r*ray
 const px=x+cos(angle)*jitter+(tip.x*W-x)*v,py=y+sin(angle)*jitter+(tip.y*H-y)*v
 const size=(.65+z*1.06)*U,col=j%8?hue:gold
 c.save();c.globalAlpha*=.62+.31*sin(j*17+t*(1+z))
 if(j%7===0)glow(px,py,size*6,col,.52)
 dot(px,py,size,j%3?col:ivory)
 c.restore()
 }
 if(!h.lock&&!h.fist){
 for(let j=4;j<=20;j+=4){
 const X=h.p[j].x*W,Y=h.p[j].y*H
 glow(X,Y,17*U,hue,.47);dot(X,Y,1.57*U,ivory)
 }
 }
 if(h.progress){
 c.beginPath();c.arc(x,y,base,0,T);stroke('#d5faff44',1.25)
 c.beginPath();c.arc(x,y,base,-PI/2,T*h.progress-PI/2);stroke(ivory,1.8)
 star(x+sin(T*h.progress)*base,y-cos(T*h.progress)*base,4,ivory)
 }
 if(h.circle){
 const focus=hands.reduce((a,b)=>({x:a.x+b.center.x/hands.length,y:a.y+b.center.y/hands.length}),{x:0,y:0})
 glow(focus.x*W,focus.y*H,76*U,gold,h.circle*.32)
 }
 if(h.byMouth&&!h.blowing){
 c.save();c.translate(x,y-r*.66);glow(0,0,47*U,ivory,.17)
 flower(23*U,8,.63);c.restore()
 }
 c.restore()
 }
}
export function draw(canvas,state){
 const {events,now,clock,home,hands=[],eyes=0,mode,hidden,slow,selection,ground=1}=state
 W=state.w;H=state.h;U=clamp(min(W/750,H/680),.73,1.3)
 c=canvas.getContext('2d');time=clock;low=slow
 c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);c.clearRect(0,0,W,H);c.lineCap='round';c.lineJoin='round'
 if(hidden)return
 gusts=[]
 let plants=[],trails=[],effects=[],boost=0,wind=0,echo=[],opened=new Set(),body=null,fade=0,moon=null
 const pulls=new Map(),growth=new Map(),lit=new Map()
 let volume=.65
 night=mode===1||mode===3?1:0
 for(let e of events){
 const a=time-e.t
 if(a<0)continue
 if(e.type==='dusk'&&a<3000){night+=(Number(e.on)-night)*clamp((a-1000)/2000)*.9;continue}
 if(e.type==='night'){
 night+=(Number(e.on)-night)*(e.closedEyes?.9+.1*ease(a/550):ease(a/1700))
 if(e.on)moon=e
 continue
 }
 if(e.type==='growth'){
 growth.set(e.target,(growth.get(e.target)||0)+growthAt(e,time))
 if(a<1790)lit.set(e.target,sin(a/1790*PI))
 continue
 }
 if(e.type==='volume'){
 volume=e.value
 if(a<1550)lit.set(e.g,.58*clamp(1-a/1550))
 continue
 }
 if(e.type==='note'){
 if(e.g&&a<1420)lit.set(e.g,max(lit.get(e.g)||0,.89*clamp(1-a/1420)))
 continue
 }
 if(e.type==='pose'){body=e;continue}
 if(e.type==='plant'){plants.push(e);if(e.bud!=null)opened.add(e.bud);continue}
 if(e.type==='path'){
 if(!e.pull)trails.push(e)
 else if(e.end==null||time-e.end<1400)pulls.set(e.g,pullSample(e,time))
 continue
 }
 if(e.type==='echo'&&a<1600)echo.push(e)
 if(e.type==='fist'&&a<2300)fade=sin(a/2300*PI)
 if(['bloom','smile'].includes(e.type)&&a<3600)boost=max(boost,sin(a/3600*PI))
 if(e.type==='gust'&&a<3300)gusts.push(e)
 if(e.type==='wave'&&a<3700)wind=.29*sin(a*.003)*sin(a/3700*PI)
 if(e.type==='star'||a<10000&&!['text','chord'].includes(e.type))effects.push(e)
 }
 const dark=night+(1-2*night)*clamp((eyes-1000)/2000)*.9
 if(dark>0&&!state.transparent){
 c.fillStyle='rgba(11,21,55,'+dark*.77+')';c.fillRect(0,0,W,H);c.globalAlpha=dark
 for(let j=0;j<(low?70:155);j++){let x=rand(j+15)*W,y=rand(j*2)*H*.73;dot(x,y,.5+rand(j*11),ivory);if(j%14===0)star(x,y,3+sin(time*.001+j))}
 c.globalAlpha=1
 }
 moonAt(moon,dark)
 const count=state.transparent?0:low?10:home?19:plants.length>60?6:12
 for(let i=0;i<count;i++){
 let x=rand(i+4)*W+sin(time*.00035+i)*27,y=rand(i+23)*H+cos(time*.00038+i*3)*20
 c.globalAlpha=(.52+.37*sin(i*17+time*.0011))*(1-fade)
 let r=.6+rand(i)*1.55
 glow(x,y,r*8,gold,.43);dot(x,y,r,gold)
 if(i%11===0)star(x,y,r*2.9)
 }
 c.globalAlpha=1
 shore(home,state.mirror||state.transparent,plants.length)
 if(home)return
 sway=(body?.s||0)+wind;zoom=body?.z||1;bob=body?.b||0
 if(mode)drawBuds(mode,opened)
 for(let e of trails)trail(e)
 plants.sort((a,b)=>a.size-b.size)
 for(let e of plants){
 let a=time-e.t,light=lit.get(e.g)||0
 for(let f of echo)if(Math.hypot(e.x-f.x,e.y-f.y)<.095)light=max(light,sin((time-f.t)/1600*PI))
 if(selection){
 if(e.x<selection.lo||e.x>selection.hi)c.globalAlpha=.23
 else light=max(light,.77)
 }
 plant(e,a+boost*550,boost,light,ground,growth.get(e.g)||0,pulls.get(e.g),volume)
 c.globalAlpha=1
 }
 for(let e of effects)fx(e,time-e.t,plants,state)
 for(let g of gusts)drawWind(c,g,time,W,H,U,low)
 drawHands(hands,now)
}
