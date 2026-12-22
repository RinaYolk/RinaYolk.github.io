// Harbourly's illustrated waterfront. All shore objects are positioned on a circular track.
(() => {
const scene=document.querySelector('#harbour'), ink='#18274a', gold='#ffd366', mint='#99d998', coral='#fc5840', blue='#6ec8ef', cream='#fff8e1'
const rect=(x,y,w,h,c,r=0,sw=2.4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke-width="${sw}"/>`
const path=(d,c='none',w=2.5,stroke=ink)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`
const dot=(x,y,r,c,w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke-width="${w}"/>`
const group=(t,code)=>`<g transform="${t}">${code}</g>`, place=(x,y,code,z=1)=>group(`translate(${x} ${y}) scale(${z})`,code)
const many=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('')
const orbit=(deg,obj,up=0,zoom=1)=>group(`rotate(${deg} 720 970) translate(720 ${270-up}) scale(${zoom})`,obj)
const building=(w,h,col,i=0)=>{let n=Math.max(2,Math.floor(w/10)),r=Math.max(2,Math.floor(h/14))
return rect(-w*.25,-h-6,w/2,11,cream,1)+rect(-w/2,-h,w,h,col,2)+rect(w*.20,-h,w*.30,h,'#344b822d',0,1.4)+
many(n,j=>many(r-1,k=>rect(-w*.5+4+j*(w-5)/n,-h+7+k*(h-4)/r,Math.max(3,(w-4)/n-4),6,((i+j*7+k*3)%5===2)?gold:((i+k)%4===0?'#356590':cream),.8,1)))}
const tree=path('M0 0v-27M-7-18l7 5 8-6','none',3.5)+path('M-2-16c-15 3-19-16-9-20-2-16 22-17 21-1 15 6 6 26-9 21Z','#66bb72')+path('M-5-37q2-5 6-5','none',3,'#cff695')
const bush=path('M-24 1q-4-13 8-13 4-15 18-6 9-11 15 5 13-1 10 14Z',mint)
const clock=rect(-23,-109,46,112,'#e69264')+rect(-24,-109,8,111,cream)+rect(16,-109,8,111,cream)+rect(-26,-124,52,49,cream,2)+rect(-28,-80,56,6,'#ffcf74')+rect(-22,-151,44,29,'#e98652')+rect(-25,-128,50,6,cream)+path('M-24-151Q-22-176 0-176Q22-176 24-151Z','#5caaa3')+path('M0-176v-19M-27-151h54M-27-146h54')+dot(0,-100,17,'#fffcef')+path('M0-112v12l10 3')+many(3,i=>rect(-17+i*12,-143,9,14,ink,4,1))+path('M-7-13V-63Q0-73 7-63V-13Z','#864f46')+rect(-28,-9,56,9,cream)
const bank=path('M-31 0v-147l39-45v49l23 25V0Z','#79b9e0',3)+path('M8-190v-30m-12 42v-38M-31-147l62 63-62 63M-31-85l62 63M8-143l-39 58')+path('M-27-140l54 56-54 55m0-51 54 54M8-136l-33 49','none',3,cream)+path('M11-138l19 20v112L11-7Z','#193d692d',1)
const ifc=path('M-32 0v-144l4-40 6-12v-13l13 7v-15l9 6 10-6v15l12-7v13l6 12 4 40V0Z','#a6dcf4',3)+many(7,i=>path(`M${i*8-24} -8v-${166+(3-Math.abs(3-i))*9}`,'none',2.5,i%2?'#357097':'#f4fcff'))+many(5,i=>path('M-31 '+(-i*31-25)+'h62','none',1.6))
const wheel=path('M-27 0L0-59 27 0Z','#fff3de',3)+group('translate(0 -58)',`<g class="spin">${dot(0,0,51,'#fcfdf68a',3)}${dot(0,0,45,'none',1.6)}${many(14,i=>group('rotate('+i*360/14+')',path('M0 0V-51','none',1.2)+rect(-6,-55,12,10,i%2?coral:gold,3,1.8)))}${dot(0,0,7,coral)}</g>`)
const terrace=path('M-60-4v-45H60V-4','#c9e0ee')+rect(-69,-53,138,15,cream)+rect(-58,-33,116,12,'#70b3c6')+path('M-25-53L-39-83 39-83 25-53Z','#efb47b')+path('M-76-107Q-51-53 51-65L76-107Z','#91b5da')+path('M-74-106H75M-58-93H64M-35-80H55')
const sailboat=path('M-90-20L-74-12 66-14 94-28Q85-5 68 0H-62Z','#9e4934',3.3)+path('M-62 -8H70M-72-14l2-8h123l8 7','#653a37')+rect(-50,-31,78,10,cream,2,1.8)+many(6,i=>rect(-46+12*i,-29,6,6,ink,0,0))+path('M-46-34V-96M0-25V-132M43-24V-88','none',3)+[-43,0,43].map((x,j)=>place(x,-29,path('M0-93Q-48-75-26-9L27-1Q9-54 0-93Z','#f54d37',2.7)+path('M-17-78l19-4m-31 21 36-7m-40 24 45-5m-43 21h49M-1-94L21-85 0-84','#ffab48',1.8),j===1?1:.61)).join('')+path('M-79 4Q-48 9 15 6T79 4m-123 10h97','none',4,'#e0faff')
const boat=path('M-80-25L76-25 60-3H-60Z','#138674',3)+rect(-68,-46,136,24,'#fff6dc',3)+rect(-65,-61,130,17,'#edf8ff',3)+rect(-70,-66,140,6,'#31a486',3)+rect(-71,-46,142,5,'#177461',2)+rect(-22,-78,43,11,cream,2)+rect(-8,-94,16,15,'#323c51',1)+many(9,i=>rect(-59+i*14,-57,8,8,'#377294',2,1.2)+rect(-61+i*14,-37,10,10,'#377294',3,1.2))+dot(-41,-24,6,coral)+dot(40,-24,6,coral)+path('M-77 1H72m-122 9H35','none',4,'#dcfcff')
const palette=['#ffc289','#afcbfd','#f78a78','#ffe28f','#9ddfd7','#ffecc0','#94c2f8']
let seed=143
const random=()=>((seed=(seed*16807)%2147483647)-1)/2147483646
let ridges='',city='',gardens=''
for(let i=-36;i<=68;i++){
 const a=i*3.25
 const district=Math.min(...[-43,-21,12,34,61,93,115,138].map(p=>Math.abs(p-a)))
 const h=Math.floor(33+random()*53)
 if(district<9){
  ridges+=orbit(a,path('M-97 0Q-57-59-35-80T0-120Q32-89 95 0Z',i%3===1?'#92c998':'#b1daaa',1.3,'#77ad85'),14,(h+23)/98)
  city+=orbit(a,building(37+Math.floor(random()*11),h,palette[Math.abs(i)%7],i),12)
 }
 if(i%3===0)gardens+=orbit(a,tree,12,.8+random()*.4)
 gardens+=orbit(a-1.2,bush,10,.95+random()*.4)
}
const landmarks=[[-43,wheel,1],[-26,clock,.9],[-18,building(51,103,'#ef9867'),.85],[11,ifc,.92],[17,bank,.82],[31,wheel,1.12],[38,building(64,119,'#ffc27c'),.9],[59,clock,.85],[83,terrace,1.16],[91,bank,.86],[106,ifc,1],[135,wheel,1]]
const wave=path('M-12 0q6 6 12 0q6 6 12 0','none',3,'#e0f7ff')
const shore=path('M-75 0q0-12 27-16 28-33 49-22 27-6 39 14 38 11 40 24-82 21-155 0Z','#f9d583')+path('M-68-6Q-40-60-4-63q22-10 40 23Q64-19 73-6Q0 10-68-6Z','#99d68f')+place(-24,-25,tree,.88)+place(26,-15,bush)
scene.innerHTML=`<defs>
<linearGradient id="ocean" x1=".5" x2=".5" y1="0" y2=".35"><stop stop-color="#cce4f8"/><stop offset=".48" stop-color="#98c4ea"/><stop offset="1" stop-color="#82abda"/></linearGradient>
<radialGradient id="halo"><stop offset=".74" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#317abb" stop-opacity=".19"/></radialGradient>
<clipPath id="seaClip"><circle cx="720" cy="970" r="694"/></clipPath></defs>
<g id="coast">${ridges}${city}${landmarks.map(([a,o,z])=>orbit(a,o,15,z)).join('')}${gardens}</g>
<g id="water">
${dot(720,970,714,'#abd979',3)}${dot(720,970,705,'#ffe4a9',3)}${dot(720,970,696,'url(#ocean)',3)}${dot(720,970,691,'url(#halo)',0)}
<g clip-path="url(#seaClip)">
<g opacity=".36" stroke-dasharray="9 10" id="grid">${many(16,i=>path('M720 970L '+(i*240-1090)+' 10','none',1.6,'white'))}${many(6,i=>`<circle cx="720" cy="970" r="${665-i*80}" stroke="white" stroke-width="1.9" fill="none"/>`)}</g>
${many(105,i=>{let x=46+random()*1348,y=970-Math.sqrt(681**2-(x-720)**2)+random()*486;return place(x,y,i%3===1?wave:rect(-14,-1,29,3,'#b1edfc',2,0),.4+random()*.9)})}
<g id="islands">${place(324,470,shore,.78)}${place(1115,479,shore,.68)}${place(662,561,shore,.62)}${place(856,596,shore,.55)}${place(240,626,shore,1)}${place(1332,711,shore,.9)}${place(380,624,shore,.7)}</g>
${path('M318 478Q362 407 469 435 T738 455T928 438T1124 476','none',4,'#fdfbf1').replace('<path','<path stroke-dasharray="7 13" class="trail"')}
<g id="junkShip"><g class="bob">${place(490,416,sailboat,.94)}</g></g><g id="starShip"><g class="bob second">${place(946,396,boat,1.02)}</g></g>
</g></g>
<ellipse cx="720" cy="279" rx="98" ry="15" fill="#0c315e55" stroke="none"/>`
document.getElementById('logoIcon').innerHTML='<img alt="" src="/media/ding.svg">'
})()

