// A quiet lakeshore, drawn once at the device resolution. Motion lives on the art layer.
const tau=2*Math.PI
export function horizon(canvas,w,h,ratio=1){
 let seed=182
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 const c=canvas.getContext('2d',{alpha:false})
 c.scale(ratio,ratio)
 const phone=w/h<.82,level=h*(phone?.753:.755),mx=w*(phone?.81:.775),my=h*(phone?.158:.249)
 const tint=(x,y,r,z,col)=>{
 c.save();c.translate(x,y);c.scale(r,z)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 const band=(a,b,stops)=>{
 const g=c.createLinearGradient(0,a,0,b)
 for(let [t,col] of stops)g.addColorStop(t,col)
 c.fillStyle=g;c.fillRect(0,a,w,b-a+1)
 }
 band(0,level,[[0,'#090f24'],[.46,'#172844'],[.76,'#344660'],[.91,'#657698'],[1,'#bac3d5']])
 tint(w*.18,h*.38,w*.53,h*.66,'#2058736a')
 tint(w*.94,level,w*.59,h*.58,'#8777bf68')
 tint(w*.69,level,w*.53,h*.12,'#ffcfb8b8')
 tint(w*.5,h*.55,w*.41,h*.51,'#0d1d3d9b')
 tint(w*.49,h*.73,w*.275,h*.17,'#1825417e')
 for(let i=0;i<(phone?200:570);i++){
 let x=rnd()*w,y=rnd()*level,r=Math.pow(rnd(),5)*.92+.29
 c.fillStyle='rgba(223,240,255,'+(.14+rnd()*.62)*(1-.66*y/level)+')'
 c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 // Crescent and a soft atmospheric halo.
 let r=Math.min(w*.038,h*.034)
 tint(mx,my,r*7,r*7,'#a0c8ff23');tint(mx,my,r*3.7,r*3.7,'#fff1da2d')
 c.save();c.translate(mx,my);c.rotate(-.55)
 c.beginPath();c.arc(0,0,r,Math.acos(.24),tau-Math.acos(.24))
 c.arc(r*.48,0,r,Math.PI+Math.acos(.24),Math.PI-Math.acos(.24),true)
 c.fillStyle='#ffefd5';c.shadowColor='#ffe4be';c.shadowBlur=12*ratio;c.fill();c.restore()
 function ridge(i){
 let n=6+i*2,phase=rnd()*30,steps=Array.from({length:n+1},()=>rnd())
 c.beginPath();c.moveTo(0,level)
 for(let px=0;px<=w;px++){
 let x=px/w,m=x*n,k=Math.floor(m),s=(1-Math.cos((m-k)*Math.PI))/2
 let y=steps[k]*(1-s)+(steps[k+1]||0)*s
 let outer=Math.pow(Math.abs(x-.51)*2,2)
 let height=(.007+.053*y+.007*Math.sin(phase+x*26)+.003*Math.cos(x*113+phase)+.0015*Math.sin(x*198+phase)+outer*(.17-.026*i))*(1-.12*i)
 let dy=Math.max(0,height-.009*i)+rnd()*.0017
 c.lineTo(px,level-dy*h)
 }
 c.lineTo(w,level);c.closePath()
 c.fillStyle=['#6a7da478','#40587bb3','#2b4262dc','#1d344ff2'][i];c.fill()
 }
 for(let i=0;i<4;i++)ridge(i)
 band(level,h,[[0,'#7286a4'],[.065,'#516d8c'],[.5,'#273e61'],[1,'#0a1a34']])
 tint(mx,level,w*.19,h*.24,'#f2c4c45e')
 tint(.27*w,level,w*.4,.23*h,'#418b9a5a')
 for(let j=0;j<1850;j++){
 let v=rnd()**1.7,x=rnd()*w,y=level+v*(h-level)
 let l=(rnd()**2*48+5)*(.4+v)
 c.fillStyle=rnd()>.46?'#95b9d924':'#182f5038'
 c.fillRect(x,y,l,.3+rnd()*v)
 }
 for(let j=0;j<155;j++){
 let v=rnd()**1.8,l=(.3+rnd()**2)*r*(.6+v*1.58)
 let x=mx+(rnd()+rnd()-1)*r*(1.5+v*4)
 c.fillStyle='rgba(255,236,214,'+(.12+.58*rnd())*(1-v)+')'
 c.fillRect(x-l/2,level+v*(h-level),l,rnd()*1.3+.2)
 }
 // A little paper grain softens the long color bands.
 let tile=document.createElement('canvas');tile.width=tile.height=260
 let a=tile.getContext('2d'),im=a.createImageData(260,260)
 for(let j=0;j<im.data.length;j+=4){
 let v=rnd()>.5?255:0
 im.data[j]=im.data[j+1]=im.data[j+2]=v;im.data[j+3]=rnd()*9
 }
 a.putImageData(im,0,0);c.fillStyle=c.createPattern(tile,'repeat');c.fillRect(0,0,w,h)
}
