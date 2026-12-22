'use strict'
paperPass($('#firstPass'))
paperPass($('#tourPass'))

// The skyline, paper stops and sky all follow one reversible scroll position.
const flags=['','Mong Kok','Central','The Peak']
const words=['','All aboard!','Ding ding!','What a view!']
const lantern=`<path d="M0 0v18m0 33v17" stroke-width="2.6"/><ellipse cy="39" rx="34" ry="34" fill="url(#lit)" stroke="none"/><path d="M-3 54l-1 13h8L3 54" fill="#f7b449"/><rect x="-15" y="16" width="30" height="35" rx="14" fill="#ff7146"/><ellipse cx="0" cy="33" rx="7" ry="17" fill="#ffad4a" stroke-width="1.2"/><path d="M-6 15h12M-6 52h12" stroke-width="4"/>`
$('#festoon').innerHTML=`<svg viewBox="0 0 1450 190" fill="none" stroke="#10163f" stroke-width="2.6"><defs><radialGradient id="lit"><stop stop-color="#ffef72" stop-opacity=".84"/><stop offset="1" stop-color="#ffc755" stop-opacity="0"/></radialGradient></defs><path d="M0 77H356Q725 162 1094 77H1450"/>${[-2,-1,0,1,2].map(k=>'<g transform="translate('+(725+k*88)+' '+(119.5-k*k*2.42)+')">'+'<g class="swing">'+lantern+'</g></g>').join('')}</svg>`
$('.blossoms').innerHTML=Array.from({length:27},(_,k)=>'<i style="left:'+((k*47)%111)+'%;animation-duration:'+(10+(k%9))+'s;animation-delay:-'+((k*5.87)%19)+'s"></i>').join('')
let locationSeen=-1
window.scenery=(v,n)=>{
 home.style.setProperty('--lanterns',clip((v-.34)*6));home.classList.toggle('nightfall',v>.68)
 if(locationSeen===n)return
 locationSeen=n
 const stamp=$('.skyStamp'),ding=$('.ding')
 stamp.classList.remove('showStamp');ding.classList.remove('speaking')
 if(n){
  stamp.innerHTML='<div><span>DAY 0'+n+'</span>'+flags[n]+'</div>'
  stamp.style.color=n===3?'#ffdf8a':n===2?'#954331':'#af3d2b'
  $('.speech').textContent=words[n]
  void stamp.offsetWidth
  stamp.classList.add('showStamp');ding.classList.add('speaking')
 }
}
draw()

// Dragging a photograph gives direct feedback before it leaves the stack.
function photoDrag(area,getPhoto,swap){
 let drag=null,ignore=0
 area.addEventListener('pointerdown',e=>{
  if(e.button||drag)return
  const image=getPhoto()
  if(!image)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,image,dx:0}
 })
 area.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.abs(dy)>Math.abs(dx)&&!drag.dx){if(Math.abs(dy)>7)drag=null;return}
  if(Math.abs(dx)<5&&!drag.dx)return
  if(!drag.dx)area.setPointerCapture(e.pointerId)
  drag.dx=dx
  drag.image.style.transition='none';drag.image.style.animation='none'
  drag.image.style.transform='translateX('+dx+'px) rotate('+dx*.065+'deg)'
 })
 function end(e){
  if(!drag||drag.id!==e.pointerId)return
  const {dx,image}=drag;drag=null
  if(dx){
   ignore=performance.now()+340
   image.style.transition='';image.style.transform='';image.style.animation=''
   if(Math.abs(dx)>30&&e.type==='pointerup')swap(dx<0?1:-1)
  }
 }
 area.addEventListener('click',e=>{if(performance.now()<ignore){e.preventDefault();e.stopPropagation()}},true)
 area.onpointercancel=area.onpointerup=area.onpointerleave=area.onlostpointercapture=end
 area.ondragstart=e=>e.preventDefault()
}
photoDrag($('#photos'),()=>$('#photos button'),d=>changePhoto(pos+d))
const albums=[['junk','Red sails'],['tower','Clock Tower'],['market','Ladies’ Market'],['ferry','Victoria Harbour'],['dingding','Ding ding!'],['tea','Afternoon tea'],['central','Central Market'],['sea','Kennedy Town'],['dimsum','Dim sum'],['escalator','Mid-Levels'],['tram','Peak Tram'],['peak','City lights']]
const albumItems=[...albums,...dishes.filter(d=>!albums.some(x=>x[0]===d[0]))]
function openAlbum(initial,list=albumItems){
 let j=initial
 show('Hong Kong','<div class="lightbox"></div><div class="lightControls"><button class="circ" aria-label="Previous photo">'+icon('chev','back')+'</button><span></span><button class="circ" aria-label="Next photo">'+icon('chev')+'</button></div><p class="tasteNote"></p>')
 function update(dir){
  j=mod(j+dir,list.length)
  const [id,name]=list[j]
  $('#modalTitle').textContent=name
  $('.lightbox').innerHTML=pic(id,name,'enter')
  $('.lightControls span').textContent=(j+1)+' / '+list.length
  $('.tasteNote').textContent=dishes.find(d=>d[0]===id)?.[2]||''
 }
 update(0)
 $$('.lightControls button').forEach((el,i)=>el.onclick=()=>update(i?1:-1))
 photoDrag($('.lightbox'),()=>$('.lightbox img'),update)
}
$('.album').innerHTML=albumItems.map(([id,label],i)=>'<button class="snapshot popIn" aria-label="Open photo of '+label+'">'+pic(id,'')+'<span>'+label+'</span></button>').join('')
$$('.snapshot').forEach((b,i)=>b.onclick=()=>openAlbum(i))
dlg.addEventListener('keydown',e=>{
 if(!$('.lightControls'))return
 if(e.key==='ArrowRight')$('.lightControls button:last-child').click()
 if(e.key==='ArrowLeft')$('.lightControls button:first-child').click()
})

const stops=[
 ['Kowloon','market','Shop the markets. Sail across Victoria Harbour.'],
 ['Hong Kong Island','dingding','From Kennedy Town to the lanes of Central.'],
 ['Victoria Peak','peak','Ride the Peak Tram above the rooftops.']
]
$('.rail').innerHTML='<div class="tracks"><i></i><div class="marker"><img src="/media/ding.svg" alt=""></div></div>'+stops.map(([name,id,line],i)=>`<article class="halt">
 <button class="routePic popIn" data-schedule="${i}" aria-label="See Day ${i+1} itinerary for ${name}"><div>${pic(id,name)}<span>Day 0${i+1}</span></div><div class="caption">${line}<b>See times&nbsp; +</b></div></button>
 <div class="place popIn"><strong>0${i+1}</strong><h3>${name}</h3></div>
 </article>`).join('')
function showDay(i){
 const day=days[i]
 show('Day '+(i+1)+' · '+stops[i][0],'<div class="agenda">'+day.events.map(([tm,title,copy,id],j)=>`<details ${!j?'open':''}><summary><time>${tm}</time><span>${title}</span></summary><div>${pic(id,title)}<p>${copy}</p></div></details>`).join('')+'</div><button class="btn navy" id="follow">'+(i===2?'Choose your date':'Day '+(i+2)+' · '+stops[i+1][0])+'</button>')
 $$('.agenda details').forEach(el=>el.addEventListener('toggle',()=>{
  if(!el.open)return
  $$('.agenda details').forEach(other=>{if(other!==el)other.open=false})
 }))
 $('#follow').onclick=()=>i===2?book():showDay(i+1)
}
$$('.routePic').forEach((b,i)=>b.onclick=()=>showDay(i))
const more=[
 ['Sleep in Kowloon','twin','Two nights in a shared twin room at a three-star hotel in Mong Kok or Tsim Sha Tsui.'],
 ['Seven meals','dimsum','Two breakfasts, three lunches and two dinners. Dim sum in Central is a highlight.'],
 ['Getting around','tram','The tour includes MTR and bus rides, return trips on the Star Ferry and Peak Tram, and entry to Sky Terrace 428.'],
 ['Your guide','market','An English-speaking guide leads a group of 15 to 20. Allow extra for flights, travel insurance, optional activities, snacks and shopping.']
]
$$('[data-info]').forEach((b,i)=>b.onclick=()=>{let [name,id,line]=more[i];show(name,pic(id,name,'dialogImg')+'<p>'+line+'</p>')})
function rollTram(){
 const rect=$('.tracks').getBoundingClientRect()
 const percent=clip((window.innerHeight*.55-rect.top)/rect.height)*100
 $('.tracks').style.setProperty('--covered',percent+'%')
}
let busy=false
function routeDraw(){if(busy)return;busy=true;requestAnimationFrame(()=>{rollTram();busy=false})}
addEventListener('scroll',routeDraw,{passive:true});addEventListener('resize',routeDraw);rollTram()
const appear=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('revealed');appear.unobserve(e.target)}}),{threshold:.08})
$$('.popIn').forEach(el=>appear.observe(el))

// Playful souvenirs at the end of the route.
const toys=[['Tram','<img alt="" draggable="false" src="/media/ding.svg">'],['Ding ding','Ding ding!'],['Star',icon('spark')],['Hong Kong stamp','HK<br>88'],['Dim sum','<img draggable="false" src="/media/dimsum.webp" alt="">']]
$('.toys').innerHTML=toys.map(([name,html])=>'<button aria-label="Drag '+name+' sticker" class="decal">'+html+'</button>').join('')
$$('.decal').forEach(b=>{
 let a=null,x=0,y=0
 function set(nx,ny){
  const rect=b.getBoundingClientRect(),box=$('.toys').getBoundingClientRect()
  x=Math.min(Math.max(x+box.left-rect.left,nx),x+box.right-rect.right)
  y=Math.min(Math.max(y+box.top-rect.top,ny),y+box.bottom-rect.bottom)
  b.style.translate=x+'px '+y+'px'
 }
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);a=[e.clientX-x,e.clientY-y]}
 b.onpointermove=e=>{if(a)set(e.clientX-a[0],e.clientY-a[1])}
 b.onlostpointercapture=()=>a=null
 b.ondblclick=()=>set(0,0)
 b.onkeydown=e=>{
  let dir={ArrowUp:[0,-10],ArrowDown:[0,10],ArrowLeft:[-10,0],ArrowRight:[10,0]}[e.key]
  if(dir){e.preventDefault();set(x+dir[0],y+dir[1])}else if(e.key==='Home'){e.preventDefault();set(0,0)}
 }
})
$('#tidy').onclick=()=>$$('.decal').forEach(b=>b.ondblclick())
