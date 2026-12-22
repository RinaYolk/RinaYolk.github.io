'use strict'
// The moving perforation and the stub use the same tear front. Every point
// behind it bends away from the ticket. The remaining paper stays flat.
let paperSerial=0
function paperPass(host,order=null){
 const id='perforation'+(++paperSerial)
 const booked=!!order
 const label=booked?dateSpan(order.start):'3 days, 2 nights'
 const fare=booked?order.n+' ×  HK$2,380': 'HK$2,380'
 const status=booked?'ISSUED':'HONG KONG'
 const bars=Array.from({length:27},(_,i)=>'<rect x="'+(248+i*2.8)+'" y="16" width="'+[1,2,1.3,1.9,1,.8,1.6][i%7]+'" height="30"/>').join('')
 host.innerHTML=`<div class="receipt" role="group" aria-label="${label}, ${fare}">
 <div class="paperActions" hidden><button class="stubAction">${booked?'View & save ticket':host.id==='tourPass'?'See itinerary':'Choose dates'}</button><button class="resetPass">Tear again</button></div>
 <svg viewBox="0 0 350 118" class="stock" fill="#101c43" aria-hidden="true">
 <defs>
  <pattern id="${id}print" patternUnits="userSpaceOnUse" width="5" height="5"><circle r=".8" cx="2" cy="2" fill="#df8b28" opacity=".32"/></pattern>
  <path id="${id}curve" d="M0,96H350"/>
 </defs>
 <g class="paperBody">
 <path class="topFace" stroke="#101c43" stroke-width="2.6" fill="#fffdf5"/>
 <path d="M232 9v44" stroke="#101c43" stroke-dasharray="3 3" stroke-width="1.5"/>
 ${booked?`<text x="12" y="26" font-size="16" font-weight="730">${label}</text><text x="18" y="47" font-weight="550" font-size="15">${fare}</text>`:`<text x="14" y="37" font-weight="600" font-size="16.5">3 days · 2 nights</text><text x="221" text-anchor="end" y="37" font-weight="825" font-size="18">HK$2,380</text>`}
 <g class="barcode">${bars}</g>
 <g transform="translate(285 30) rotate(-10)"><g class="seal">
 <rect x="-54" y="-18" width="108" height="36" rx="6" fill="#fff9ee" stroke="#c63928" stroke-width="2.6"/>
 <rect x="-50" y="-14" width="100" height="28" rx="4" stroke="#c63928" stroke-width="1.3" stroke-dasharray="3 2" fill="none"/>
 <text text-anchor="middle" y="5" font-weight="880" letter-spacing=".2" font-size="15" fill="#bf3524">${status}</text>
 </g></g></g>
 <g class="loose">
 <path class="bottomFace" fill="#ffce58" stroke="#101c43" stroke-width="2.6" stroke-linejoin="round"/>
 <path class="grain" fill="url(#${id}print)"/>
 <text class="tearLabel" font-size="19" font-weight="755" text-anchor="middle"><textPath href="#${id}curve" startOffset="50%">Slide to tear</textPath></text>
 <g class="glints" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m0-6 6 6-6 6"/><path d="m11-6 6 6-6 6"/><path d="m22-6 6 6-6 6"/></g>
 </g>
 <path class="seam" fill="none" stroke="#ffdc7b" stroke-width="3.4"/><path class="remaining" fill="none" stroke="#101c43" stroke-width="2" stroke-dasharray="6 5" stroke-linecap="round"/>
 <g class="grip" stroke="#101c43" stroke-linecap="round" stroke-width="2.2" fill="none">
 <g class="tug"><circle r="20" fill="#101c43" cy="2"/><circle r="20" fill="white"/>
 <circle cx="-7" cy="-5.8" r="3.3"/><circle cx="-7" cy="5.8" r="3.3"/><path d="M-4.2-4 10 5.5M-4.2 4 10-5.5"/></g></g>
 </svg>
 <button class="tearZone" aria-label="Slide to tear the ticket, or tap to tear"></button>
 <span class="announce" role="status"></span></div>`
 const q=s=>host.querySelector(s), wrap=q('.receipt'),zone=q('.tearZone'),rest=q('.remaining'),blade=q('.grip')
 let pct=0,active=null,done=false,frame=0,suppress=0,prevTick=0
 const shake=Array.from({length:108},(_,i)=>i%2?2.8+Math.sin(5*i)*.7:.4+Math.sin(3*i)*.6)
 const upper='M11 62Q11 53 2 53V16Q2 2 16 2H334Q348 2 348 16V53Q339 53 339 62'
 const lower='M11 62Q11 71 2 71V101Q2 116 17 116H333Q348 116 348 101V71Q339 71 339 62'
 function paint(amount,dir=1){
  pct=Math.max(0,Math.min(amount,1))
  const run=328*pct,cut=11+run
  // Post-cut stiffness decreases as the remaining bridge narrows.
  const bend=x=>Math.pow(Math.max(0,(cut-x)/328),1.42)*77
  const y=x=>+(bend(x)).toFixed(1)
  const X=x=>dir>0?x:350-x
  const fmt=(x,h)=>X(x).toFixed(1)+' '+h.toFixed(1)
  let lip='',tail='',base='',bottom=''
  for(let i=0;i<=106;i++){
   let x=11+i*328/106
   let rough=x<cut-1?shake[i]:0
   let h=62-rough
   if(i>0&&i<106){lip+='L'+fmt(x,h);tail+='L'+fmt(x,h+y(x))}
   if(i%3===0||i===106){base+=(i?'L':'M')+fmt(x,95+y(x));if(x>18&&x<332)bottom+='L'+fmt(x,116+y(x))}
  }

  let top=upper
  // Draw profiles right-to-left to close each outline.
  const reversed=s=>s.split('L').filter(Boolean).reverse().map(a=>'L'+a).join('')
  if(dir<0){lip=reversed(lip);tail=reversed(tail);bottom=reversed(bottom)}
  const edge=reversed(lip)
  q('.topFace').setAttribute('d',top+edge+'Z')
  let l=y(dir>0?11:339),r=y(dir>0?339:11)
  const border=tail+'L339 '+(62+r)+'Q339 '+(71+r)+' 348 '+(71+r)+'V'+(101+r)+'Q348 '+(116+r)+' 332 '+(116+r)+reversed(bottom)+'Q2 '+(116+l)+' 2 '+(101+l)+'V'+(71+l)+'Q11 '+(71+l)+' 11 '+(62+l)+'Z'
  const outline=pct?'M11 '+(62+l)+border:lower+'Z'
  q('.bottomFace').setAttribute('d',outline);q('.grain').setAttribute('d',outline)
  let offset=(dir>0?cut:350-cut)
  q('#'+id+'curve').setAttribute('d',dir>0?base:'M11 '+(95+r)+reversed(base.slice(1)))
  q('.seam').setAttribute('d',pct<.99?'M'+offset+' 62H'+(dir>0?339:11):'')
  rest.setAttribute('d',pct<.99?'M'+offset+' 62H'+(dir>0?339:11):'')
  blade.setAttribute('transform','translate('+(pct===0?34:Math.max(23,Math.min(327,offset)))+' '+(62+20*Math.exp(-pct*20))+') scale('+((dir<0&&pct>0)?-1:1)+' 1)')
  q('.glints').setAttribute('transform','translate(284 '+(89+y(dir>0?298:52))+')')
  q('.glints').style.opacity=1-pct*4
  q('.tearLabel').style.opacity=1-pct*.85
 }
 // Short, filtered noise pulses are generated locally during a deliberate tear.
 function tick(finish=false){
  try{
   if(!sound||sound.state!=='running')return
   const len=finish?.11:.032,buf=sound.createBuffer(1,Math.round(len*sound.sampleRate),sound.sampleRate),d=buf.getChannelData(0)
   for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2)*(finish?.20:.075)
   const player=sound.createBufferSource(),band=sound.createBiquadFilter()
   player.buffer=buf;band.type='bandpass';band.frequency.value=finish?1090:2800+Math.random()*1400;player.connect(band).connect(sound.destination);player.start()
  }catch{}
 }
 function settle(end,dir=1,isTap=false){
  done=!!end
  const from=pct,ms=pref.matches?0:isTap?590:end?160:325,began=performance.now()
  if(done)zone.disabled=true
  wrap.classList.remove('grabbing')
  function finish(){
   if(!done){wrap.classList.remove('moving');paint(0);return}
   tick(true)
   wrap.classList.add('ripped')
   q('.announce').textContent=booked?'Ticket stamped. View and save your ticket.':'Ticket torn. Choose dates or tear again.'
   q('.paperActions').hidden=false
   if(!pref.matches){
    for(let k=0;k<21;k++){
     const p=document.createElement('i')
     p.className='shred'
     p.style.cssText='left:'+(Math.random()*90+5)+'%;background:'+['#ffa934','#ef5543','#5fc4a8','#fffdf5'][k%4]
     wrap.append(p)
     let fly=p.animate([{transform:'translate(0,0)'},{offset:.36,transform:'translate('+(Math.random()-.5)*120+'px,-'+(12+Math.random()*76)+'px) rotate(130deg)'},{opacity:0,transform:'translate('+(Math.random()-.5)*260+'px,105px) rotate(355deg)'}],{duration:650+Math.random()*470,easing:'ease-out'})
     fly.onfinish=()=>p.remove()
    }
   }
   if(isTap&&zone.matches(':focus-visible'))q('.stubAction').focus({preventScroll:true})
  }
  function slide(now){
   const f=ms?Math.min(1,Math.max(0,(now-began)/ms)):1
   paint(from+(end-from)*(isTap?f*f*(3-2*f):1-(1-f)**3),dir)
   if(f<1)frame=requestAnimationFrame(slide)
   else finish()
  }
  frame=requestAnimationFrame(slide)
 }
 function arm(){
  cancelAnimationFrame(frame)
  wrap.classList.add('moving')
  try{sound??=new (window.AudioContext||window.webkitAudioContext)();sound.resume()}catch{}
 }
 zone.addEventListener('pointerdown',ev=>{
  if(active||done||ev.button!==0)return
  arm()
  const b=zone.getBoundingClientRect()
  active={id:ev.pointerId,x:ev.clientX,y:ev.clientY,dir:ev.clientX>b.left+.58*b.width?-1:1,w:b.width,localX:ev.clientX-b.left,went:0}
  wrap.classList.add('grabbing');zone.setPointerCapture(ev.pointerId)
 })
 function drag(ev){
  if(!active||ev.pointerId!==active.id)return
  let dx=ev.clientX-active.x,dy=ev.clientY-active.y
  active.went=Math.max(active.went,Math.abs(dx),Math.abs(dy))
  if(Math.abs(dx)>6)active.dir=dx>0?1:-1
  const available=active.dir===1?active.w-active.localX:active.localX
  const p=Math.max(Math.abs(dx)/Math.max(.22*active.w,available-.06*active.w),Math.max(0,dy)/Math.min(130,.42*active.w))
  paint(p,active.dir)
  const step=Math.floor(pct*16)
  if(step!==prevTick){tick();prevTick=step}
 }
 function end(ev){
  if(!active||ev.pointerId!==active.id)return
  const canceled=ev.type!=='pointerup'
  if(!canceled)drag(ev)
  const tap=!canceled&&active.went<6
  suppress=performance.now()+490
  settle(!canceled&&(tap||pct>=.82)?1:0,active.dir,tap)
  active=null
 }
 zone.onpointermove=drag
 zone.onpointerup=zone.onpointercancel=zone.onlostpointercapture=end
 zone.onclick=ev=>{if(!done&&!active&&(!ev.detail||performance.now()>suppress)){arm();settle(1,1,true)}}
 q('.resetPass').onclick=()=>{
  cancelAnimationFrame(frame)
  wrap.classList.remove('ripped','moving','grabbing')
  q('.paperActions').hidden=true;zone.disabled=false;done=false;paint(0)
  q('.announce').textContent='Ready to tear again.'
  zone.focus({preventScroll:true})
 }
 q('.stubAction').onclick=()=>booked?ticketView(order):host.id==='tourPass'?goTour():book()
 paint(0)
}
function openPass(order,fresh){
 show(fresh?'Your ticket is ready!':'Your souvenir ticket',`<p class="notice">${fresh?'Demo complete. No charge. ':''}${stored?'Saved on this browser.':'Save before you leave.'}</p>
 <div class="tripSlip"><div class="slipPhoto"><img src="/media/junk.webp" alt="A red-sailed junk crossing the harbour"><b>Hong Kong</b><small>Harbourly · 3 days</small></div>
 <div class="codeLine"><strong>${order.code}</strong><b>${total(order.n)}</b></div>
 <div class="passPlace" id="souvenir"></div></div>
 <button id="skipTear" class="plain">View ticket without tearing</button>`)
 paperPass($('#souvenir'),order)
 $('#skipTear').onclick=()=>ticketView(order)
}
