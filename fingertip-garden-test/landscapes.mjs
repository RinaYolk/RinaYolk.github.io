import {horizon} from './horizon.mjs'
import {halo} from './lumi.mjs'
export const names={lake:'暮色月湖',forest:'晨雾松林',sea:'日落海岸',plain:'素色',clear:'透明',photo:'我的图片'}
export function background(canvas,w,h,ratio,{scene='lake',color='#183a41',photo}={}){
 if(scene==='lake'||scene==='photo'&&!photo)return horizon(canvas,w,h,ratio)
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 const c=canvas.getContext('2d')
 c.scale(ratio,ratio)
 if(scene==='clear')return
 if(scene==='photo'){
 const factor=Math.max(w/photo.width,h/photo.height),x=photo.width*factor,y=photo.height*factor
 c.drawImage(photo,(w-x)/2,(h-y)/2,x,y)
 return
 }
 c.fillStyle=color;c.fillRect(0,0,w,h)
 if(scene==='plain')return
 let seed=714
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const colors=(from,to,palette)=>{
 let g=c.createLinearGradient(0,from,0,to)
 palette.forEach((v,j)=>g.addColorStop(j/(palette.length-1),v))
 c.fillStyle=g;c.fillRect(0,from,w,to-from)
 }
 const forest=scene==='forest',x=w*(forest?.25:.68),y=h*(forest?.28:.54),r=Math.min(w,h)*(forest?.045:.065)
 const p=forest?['#244959','#618689','#d5d8ad','#74978a','#386364','#0b2733']:['#142b51','#645684','#bb7b85','#ffb981','#824e71','#312c52','#0d1b34']
 colors(0,h,p)
 halo(c,x,y,w*.48,h*.51,forest?'#fff6bf':'#ffbd71',.62)
 halo(c,x,y,r*2.4,r*2.4,'#ffe6ab',.69)
 c.fillStyle='#fff8cf';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
 if(forest){
 for(let j=0;j<5;j++){
 const base=h*(.54+.092*j)
 c.fillStyle=['#59838061','#39646483','#255453b0','#193e42cd','#0c3036e7'][j]
 const top=u=>base+h*(.04*Math.sin(u*12+3*j)-Math.pow(2*u-1,2)*(.11+.03*j))
 c.beginPath();c.moveTo(0,h)
 for(let i=0;i<=400;i++)c.lineTo(i*w/400,top(i/400))
 c.lineTo(w,h);c.fill()
 for(let i=0;i<220;i++){
 let u=rand(),a=w*u,b=top(u)+5,z=h*(.012+rand()**2*.082)*(1+j*.175)*(1+Math.pow(2*u-1,4)*2.2)
 c.beginPath();c.moveTo(a,b-z)
 for(let s of [1,-1]){
 for(let k=1;k<=11;k++){
 const f=(s===1?k:12-k)/11
 c.lineTo(a+f*z*s*(.065+.094*rand()),b-z+f*z)
 c.lineTo(a+f*z*s*.05,b-z+f*z*.96)
 }}
 c.closePath();c.fill()
 }
 halo(c,w*(j%2?.29:.67),base,w*.69,h*.109,'#cce6c8',.26-j*.03)
 }
 const light=c.createLinearGradient(0,0,0,h*.73)
 light.addColorStop(0,'#ffffe506');light.addColorStop(.46,'#ffffe50a');light.addColorStop(1,'#ffffe500')
 for(let j=0;j<25;j++){
 const a=rand()*w,b=rand()**2*w*.14
 c.fillStyle=light;c.beginPath();c.moveTo(a,0);c.lineTo(a+b,0);c.lineTo(a+b-.38*h,h*.73);c.lineTo(a-.45*h,h*.73);c.fill()
 }
 }else{
 const sea=h*.612
 colors(sea,h,['#ecac92','#976883','#504567','#1a2549','#0a1734'])
 halo(c,x,sea,r*4,h*.34,'#ffbc7c',.44)
 for(let j=0;j<1800;j++){
 const v=rand(),a=rand()*w
 c.fillStyle=Math.abs(a-x)<r*(1+v*2)*rand()?'#ffefbfa3':rand()>.5?'#fca3883b':'#171e4c33'
 c.fillRect(a,sea+v*(h-sea),rand()**2*w*.045+1,rand()*1.2+.24)
 }
 for(let j=0;j<4;j++){
 c.fillStyle=['#5843607a','#483b5aab','#2e304fd5','#14213ddd'][j]
 c.beginPath();c.moveTo(0,h)
 for(let k=0;k<=350;k++){
 const u=k/350,f=Math.abs(u-.56)*2
 c.lineTo(w*u,h*(.628+j*.099-Math.max(0,f-.5)*(.26+.055*j)+Math.sin(u*25+2*j)*.015+rand()*.004))
 }
 c.lineTo(w,h);c.fill()
 }
 }
 const tile=document.createElement('canvas');tile.width=tile.height=150
 const a=tile.getContext('2d'),d=a.createImageData(150,150)
 for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=rand()>.5?0:255;d.data[i+3]=rand()*12}
 a.putImageData(d,0,0);c.fillStyle=c.createPattern(tile,'repeat');c.fillRect(0,0,w,h)
}
