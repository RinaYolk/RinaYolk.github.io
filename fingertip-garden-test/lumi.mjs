// Starbud • articulated illustration, dimensions are in local paper coordinates.
const {sin,cos,PI}=Math, tau=PI*2
function ramp(g,stops){stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g}
export function halo(c,x,y,rx,ry,color,strength=1){
 c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha*=strength
 c.fillStyle=ramp(c.createRadialGradient(0,0,0,0,0,1),[color,color+'66',color+'00'])
 c.fillRect(-1,-1,2,2);c.restore()
}
export function spark(c,x,y,r,ink='#fff6c4'){
 c.save();c.translate(x,y);c.scale(r,r*1.32)
 c.beginPath();c.moveTo(0,-1)
 for(let i=0;i<4;i++){c.bezierCurveTo(.09,-.25,.16,-.12,1,0);c.rotate(PI/2)}
 c.fillStyle=ink;c.fill();c.restore()
}
export function lumi(c,x,y,size,now,{look=0,lean=0,sleep=false,lift=0,orbit=false}={}){
 const t=now*.001,hover=Math.sin(2.02*t),bob=hover*3.6
 c.save();c.translate(x,y);c.scale(size/180,size/180);c.lineCap='round';c.lineJoin='round'
 const path=(s,fill,line,width=1)=>{
 const p=new Path2D(s)
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p)}
 }
 const oval=(x,y,w,h,col,a=0)=>{
 c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fill()
 }
 const pearl=(x,y,r)=>ramp(c.createRadialGradient(x-r*.28,y-r*.25,0,x,y,r),['#fffffa','#fff9dc','#ffedc0','#a2d8c2'])
 const jade=(x,y,z,w)=>ramp(c.createLinearGradient(x,y,z,w),['#396f67','#67bc99','#c2df89','#fff0af'])
 halo(c,0,9,119,109,'#a9fbd4',.21)
 halo(c,0,14,81,71,'#ffe397',.24)
 if(orbit){
 c.save();c.rotate(-.29)
 for(let i=0;i<3;i++){
 c.beginPath();c.ellipse(0,4,89+i*4,51+i*6,0,.45+i,2.95+i)
 c.lineWidth=.8;c.strokeStyle='#ffeab459';c.stroke()
 }
 c.restore()
 for(let i=0;i<19;i++){
 let a=i*2.4+t*.13,r=77+23*sin(i*47)**2
 let x=cos(a)*r*1.13,y=sin(a)*r*.79
 c.save();c.globalAlpha=.64+.35*cos(t*1.5+i)
 if(i%5===1){halo(c,x,y,13,13,'#ffcc7c',.4);spark(c,x,y,4.8)}
 else oval(x,y,1.3,1.3,'#ffefae')
 c.restore()
 }
 }
 c.translate(0,4+bob);c.rotate(.046*sin(t*1.67)+lean*.14)
 // Small back feet and a seed-shaped body with a cool rim.
 for(const side of [-1,1]){
 c.save();c.scale(side,1);c.translate(15,50+sin(2*t+side)*3)
 oval(0,0,8,13,pearl(0,0,13),-.34);c.restore()
 }
 path('M-22 7C-21 29-39 39-28 51C-16 64 19 60 27 52C39 42 20 20 22 5Z',pearl(0,25,37),'#fff2ba',1.2)
 // Leaf ears have their own hinges, midribs, branching veins and dew.
 for(const side of [-1,1]){
 c.save();c.translate(3*side,-27);c.scale(side,1)
 c.rotate(.115*sin(t*2.04+side*.85)+side*.17+(sleep?.69:0)-.12*lift)
 if(side===-1)c.scale(1.06,.88)
 path('M0 6C-3-25 9-42 45-56Q51-8 0 6Z',jade(2,0,39,-53),'#f6f5b8',1.35)
 path('M1 4Q14-28 45-56Q38-9 1 4Z','#6eb79d4d')
 path('M-1 6Q15-30 42-52M11-15Q9-22 12-30M11-15Q19-16 30-24M22-31Q22-36 25-40M22-31Q28-31 35-37',null,'#fffad4b6',1.08)
 oval(32,-39,3,4,'#efffd7ac',.58);oval(31,-40,1.25,1.3,'#fffef0')
 c.restore()
 }
 for(const side of [-1,1]){
 c.save();c.translate(0,18);c.scale(side,1)
 path('M0 11Q24-10 45 0Q32 19 5 14Q21 18 23 30Q4 27 0 11Z',jade(2,10,36,5),'#c6e8a9',1)
 path('M2 12Q18 5 38 2',null,'#fffedbaf');c.restore()
 }
 c.save();c.translate(0,-3)
 const skin=ramp(c.createRadialGradient(-10,-17,2,0,-5,49),['#fffff7','#fffceb','#fff4d4','#ffecbe','#c8e7bf','#89c3b6'])
 path('M0-37C-23-37-42-18-43 3C-45 26-22 32 0 32S45 26 43 3Q41-31 0-37Z',skin,'#ffffd0',1.4)
 path('M-33-15Q-24-29-10-30',null,'#ffffffac',2.4)
 c.translate(look*4,1-lift*2)
 const blink=sleep?1:Math.max(0,1-Math.abs((t+.46)%4.75-4.51)/.11)
 for(let s of [-1,1]){
 halo(c,25*s,10,11,7,'#f4a282',.61)
 c.save();c.translate(17*s,3);c.scale(1,Math.max(.06,1-blink))
 oval(0,0,3.45,5.1,'#234a42')
 oval(-.85,-1.75,1,1.28,'#fffefa')
 c.restore()
 if(blink>.52)path('M'+(s*17-4)+' 3q4 4 8 0',null,'#365646',1.8)
 }
 path('M-3 9Q0 12.2 3 9',null,'#775a45',1.45)
 c.restore()
 // Held star and little mittens.
 c.translate(0,1.3*sin(t*2.5)-lift*5)
 halo(c,0,39,28,26,'#ffbd52',.88)
 spark(c,0,38,12.5,'#f7af46');spark(c,0,38,10,'#fff7ad');spark(c,0,38,6,'#ffffff')
 for(let side of [-1,1]){
 c.save();c.scale(side,1);c.translate(16,37)
 oval(0,1,7,11,'#d3bf857d',.94);oval(0,0,7,11,pearl(0,0,12),.94);c.restore()
 }
 c.restore()
}
