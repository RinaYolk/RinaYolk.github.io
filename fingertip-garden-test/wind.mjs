// A pair of moving wave fronts. Screen coordinates are already mirrored by the camera.
const {min,max,abs,exp,sin,cos,PI}=Math
const clip=v=>min(1,max(0,v))
const travel=g=>1160-390*g.strength
export function bendAt(g,t,x,y){
 let value=0
 const age=t-g.t
 if(age<=0||age>=3300)return 0
 for(const s of g.sources){
 const along=(x-s.x)*s.dir
 const offset=along<0?-along*.77:along
 const u=age-travel(g)*offset-abs(y-s.y)*110
 if(u<=0||u>2180)continue
 const local=exp(-max(0,-along)*3.6)*(1-.33*abs(y-s.y))
 // A fast bend followed by a damped return through the resting position.
 const pulse=(1-exp(-u/94))*exp(-u/705)*sin(u*.0061+.48)*clip((2180-u)/420)
 value+=s.dir*local*pulse*(.68+g.strength*.58)
 }
 return value
}
export function drawWind(c,g,time,w,h,unit,low){
 const age=time-g.t
 if(age<0||age>1750)return
 const t=age/travel(g),intensity=.6+.4*g.strength
 c.save();c.lineCap='round'
 for(let i=0;i<g.sources.length;i++){
 const s=g.sources[i],phase=g.seed*6+i*2.2,amp=min(h*.088,74)*intensity
 const path=(u,band)=>{
 const spread=1-exp(-u*8)
 return [(s.x+s.dir*u)*w,(s.y+(.56-s.y)*spread*.44)*h+
  spread*(amp*sin(u*9+phase+band*.22-time*.001)+band*10*unit)+
  amp*.27*sin(phase+u*17+t*2.5)*spread]
 }
 c.save()
 const head=t*.91
 const start=max(0,head-.43),end=min(1.1,head)
 if(end<=start){c.restore();continue}
 let a=path(start,0),b=path(end,0)
 const gradient=c.createLinearGradient(a[0],0,b[0],0)
 gradient.addColorStop(0,'#98dfff00')
 gradient.addColorStop(.38,'#b5efffe3')
 gradient.addColorStop(.78,'#f5ffffb3')
 gradient.addColorStop(1,'#d1faff00')
 const alpha=clip(age/140)*clip((1620-age)/720)*intensity
 for(let n=-2;n<=2;n++){
 c.beginPath()
 for(let j=0;j<=36;j++){
 let u=start+(end-start)*j/36
 c.lineTo(...path(u,n))
 }
 c.strokeStyle=gradient
 c.globalAlpha=alpha*(n===0?.75:.38)
 c.lineWidth=(n===0?1.7:.87)*unit;c.stroke()
 if(!n){c.lineWidth=8*unit;c.globalAlpha=alpha*.08;c.stroke()}
 }
 for(let j=0;j<(low?10:19);j++){
 const u=head-.36*((j*.618)%1)
 if(u<=0)continue
 const [x,y]=path(u,2.7*sin(7*j))
 c.save();c.translate(x,y);c.rotate(j+u*6*s.dir)
 c.globalAlpha=alpha*.82*clip(u*12)
 c.fillStyle=j%3?'#dcfaff':'#ffdf99'
 c.beginPath();c.ellipse(0,0,(j%4?1.35:4.7)*unit,1.27*unit,0,0,2*PI);c.fill()
 c.restore()
 }
 // Moonlit water reflects the same passing front.
 for(let j=0;j<3;j++){
 c.globalAlpha=alpha*(.4-j*.075);c.lineWidth=unit;c.strokeStyle=gradient;c.beginPath()
 for(let k=0;k<=36;k++){
 const u=start+(end-start)*k/36
 c.lineTo(w*(s.x+u*s.dir),h*(.79+j*.024+.025*i)+sin(u*32+j+phase)*3*unit)
 }
 c.stroke()
 }
 c.restore()
 }
 c.restore()
}
