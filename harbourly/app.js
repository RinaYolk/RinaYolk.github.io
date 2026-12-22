'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const icon=(name,cl='')=>`<svg class="icon ${cl}" aria-hidden="true"><use href="#${name}"/></svg>`
const pic=(id,alt,cls='')=>`<img class="${cls}" src="media/${id}.webp" alt="${alt}" loading="lazy">`
const days=[
 {name:'The heart of Kowloon',intro:'Market stalls, café booths and a ferry ride across Victoria Harbour.',events:[
 ['09:30','Meet in Mong Kok','Find your guide at MTR Exit D3, then see how Sneaker Street got its name.','market','Mong Kok'],
 ['11:45','Ladies’ Market','Hunt for a souvenir along Tung Choi Street as the stalls open.','market','Ladies’ Market'],
 ['12:30','Lunch at a cha chaan teng','Order a cup of silky milk tea in a local Hong Kong café.','cafe','A Hong Kong café'],
 ['14:00','Tsim Sha Tsui Promenade','Look for the Clock Tower, all that remains here of the old railway terminus.','tower','The Clock Tower'],
 ['17:30','Star Ferry across the harbour','Sail to Central and back. Which buildings can you pick out from the deck?','crossing','Star Ferry'],
 ['19:00','Dinner in Tsim Sha Tsui','Share Cantonese dishes on the Kowloon side as the skyline lights up.','night','Tsim Sha Tsui']]},
 {name:'Along the island shore',intro:'Walk the waterfront, then ride uphill through Central.',events:[
 ['09:00','Kennedy Town waterfront','Walk along Belcher Bay and watch the boats pass.','sea','Kennedy Town'],
 ['11:30','Coffee in Central','Find a window seat and listen for the double ding of a passing tram.','dingding','Hong Kong Island'],
 ['12:30','Dim sum lunch','Lift the lids of bamboo steamers and share prawn dumplings.','dimsum','Dim sum'],
 ['13:30','Central Market & Hollywood Road','See how the 1939 market building became a home for new shops.','central','Central Market'],
 ['16:00','Central–Mid-Levels Escalator','Ride uphill and step off to explore the side streets.','escalator','Mid-Levels'],
 ['19:00','Dinner in Sheung Wan','Try Cantonese roast meats with rice at a local restaurant.','roast','Sheung Wan']]},
 {name:'A view from the Peak',intro:'Find your ferry route from 428 metres above the city.',events:[
 ['09:00','Peak Tram from Central','Look through the window as the tram climbs. Do the towers seem to lean?','tram','The Peak Tram'],
 ['12:30','Lunch at the Peak Tower','Swap favourite photos over our last group lunch.','terrace','Victoria Peak'],
 ['14:00','Sky Terrace 428','Spot the route of your first ferry ride from 428 metres above sea level.','terrace','Sky Terrace 428'],
 ['16:00','Free time in Central','Take the Peak Tram back down and explore the shops or the waterfront.','ferry','Victoria Harbour'],
 ['19:00','Farewell at Central Pier No. 7','Meet your guide at the pier for a last look across the water.','peak','Hong Kong at night']]}
]
const dishes=[
 ['dimsum','Dim sum','Share a few bamboo baskets over tea. Try har gow, translucent dumplings with a juicy prawn filling, at lunch on Day 2.'],
 ['tea','Pineapple bun','The name comes from the cracked golden crust. Try it warm with a thick slice of butter and a cup of Hong Kong milk tea.'],
 ['tarts','Egg tarts','Look for a golden centre that still wobbles. Some bakeries use flaky pastry, others a crumbly biscuit crust.'],
 ['noodles','Wonton noodles','Lift the springy egg noodles and look underneath for delicate parcels of prawn in hot broth.'],
 ['roast','Roast meats','Ask for char siu, Cantonese barbecued pork with a sweet glaze. A spoonful of its juices soaks into the rice.']
]
const postcard=[['junk','Victoria Harbour'],['market','Mong Kok'],['dingding','Hong Kong Island'],['tram','The Peak Tram'],['peak','City lights']]
const home=$('#home'),stage=$('.stage'),pref=matchMedia('(prefers-reduced-motion: reduce)')
let pos=0,swipeX=0,swipeY=0,moved=false;
const mod=(n,m)=>(n%m+m)%m
function changePhoto(n,anim=true){
 pos=mod(n,postcard.length)
 $('#photos').innerHTML=[2,1,0].map(i=>{let [id,label]=postcard[(pos+i)%postcard.length];return `<${i?'div aria-hidden="true"':'button aria-label="View '+label+' photo"'} class="print ${!i&&anim?'flip':''}"><img draggable="false" src="media/${id}.webp" alt=""><span>${matchMedia('(max-width:415px)').matches?['The harbour','Mong Kok','HK Island','Peak Tram','City lights'][(pos+i)%postcard.length]:label}</span></${i?'div':'button'}>`}).join('')
 $('#dots').innerHTML=postcard.map((_,i)=>`<i class="${i===pos?'on':''}"></i>`).join('')
 $('#photos button').onclick=()=>{if(!moved)show(postcard[pos][1],pic(...postcard[pos],'dialogImg portrait'))}
}
changePhoto(0,false)
$('#prev').onclick=()=>changePhoto(pos-1);$('#next').onclick=()=>changePhoto(pos+1)
$('#photos').addEventListener('touchstart',ev=>{swipeX=ev.touches[0].clientX;swipeY=ev.touches[0].clientY;moved=false},{passive:true})
$('#photos').addEventListener('touchend',ev=>{let dx=ev.changedTouches[0].clientX-swipeX,dy=ev.changedTouches[0].clientY-swipeY
if(Math.abs(dx)>32 && Math.abs(dx)>Math.abs(dy)){moved=true;changePhoto(pos-(Math.sign(dx)));setTimeout(()=>moved=false,350)}},{passive:true})
const skyBits=[[4,51,8],[25,12,10],[39,31,16],[42,25,8],[67,19,7],[74,58,12],[92,12,14],[94,38,7],[10,66,15],[31,54,11],[61,45,11],[68,30,10],[88,59,8],[2,29,13],[56,12,14],[48,37,20],[55,44,10],[8,45,9],[32,47,8],[66,54,15]]
$('.skybits').innerHTML=skyBits.map(([x,y,w],i)=>`<svg aria-hidden="true" style="left:${x}%;top:${y}%;width:${w}px;height:${w*1.3}px;color:${i%3?'#ffad2e':'#fffef3'};animation-delay:-${i*.7}s"><use href="#spark"/></svg>`).join('')
let sound,ringTimer
$('.ding').onclick=()=>{
 let d=$('.ding');clearTimeout(ringTimer);d.classList.remove('ring');void d.offsetHeight;d.classList.add('ring');ringTimer=setTimeout(()=>d.classList.remove('ring'),1100)
 try{
 sound??=new(window.AudioContext||window.webkitAudioContext)();sound.resume()
 for(let delay of [0,.21])for(let f of [990,1485,2010]){
 let o=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime+delay;o.frequency.value=f
 g.gain.setValueAtTime(f===990?.083:.024,t);g.gain.exponentialRampToValueAtTime(.00001,t+.78)
 o.connect(g).connect(sound.destination);o.start(t);o.stop(t+.8)
 }
 }catch{}
}
const frames=[['Hop on,','Hong Kong','!','From the streets of Mong Kok to the top of Victoria Peak.'],['Day 1','Kowloon','. ',days[0].intro],['Day 2','Island life','. ',days[1].intro],['Day 3','The Peak','. ',days[2].intro]]
const clip=v=>Math.max(0,Math.min(v,1))
let current=0,ticking=false,photoStop=0
function draw(){
 ticking=false
 const sy=window.scrollY,delta=home.offsetHeight-stage.offsetHeight,progress=delta>0&&!pref.matches?clip(sy/delta):0
 let step=progress<.12?0:progress<.4?1:progress<.7?2:3
 if(sy<=home.offsetHeight+50){
  home.style.setProperty('--progress',progress)
  home.style.setProperty('--evening',clip((progress-.22)*3.5))
  home.style.setProperty('--night',clip((progress-.57)*4.2))
  home.style.setProperty('--dayInk',progress>.72?'#fffaf1':'#101c43')
  if(step!==current){
   current=step
   const [a,b,c,line]=frames[step]
   $('h1').innerHTML=a+'<br><span>'+b+'<em>'+c+'</em></span>'
   $('#tagline').textContent=line
   $('#scrollCopy').textContent=step===3?'See itinerary':step?'Next stop':'Scroll to explore'
   home.classList.toggle('underway',!!step&&step<3)
   if(!pref.matches)$('#headWrap').animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:380})
  }
  const p=progress>=.9?4:step
  if(p!==photoStop){changePhoto(p);photoStop=p}
 }
 $('#header').classList.toggle('solid',sy>28||$('#links').classList.contains('open'))
 const which=(sy+window.innerHeight>=document.documentElement.scrollHeight-6)?'faq':['faq','included','itinerary','home'].find(k=>$('#'+k).getBoundingClientRect().top<=250)
 $$('#links a').forEach(a=>a.classList.toggle('active',a.hash==='#'+which))
}
function onScroll(){if(!ticking){requestAnimationFrame(draw);ticking=true}}
window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onScroll);draw()
function goTour(){$('#itinerary').scrollIntoView({behavior:pref.matches?'instant':'smooth'})}
$('#roll').onclick=()=>{if(current===3)return goTour();scrollTo({top:(home.offsetHeight-stage.offsetHeight)*[.26,.51,.95][current],behavior:'smooth'})}
$('#skip').onclick=goTour
function navMenu(open){$('#links').classList.toggle('open',open);$('#navtoggle').setAttribute('aria-expanded',String(open));$('#navtoggle').setAttribute('aria-label',open?'Close navigation':'Open navigation');$('#navtoggle use').setAttribute('href',open?'#close':'#menu');draw()}
$('#navtoggle').onclick=()=>navMenu(!$('#links').classList.contains('open'))
document.addEventListener('click',e=>{if($('#links').classList.contains('open')&&!e.target.closest('#navtoggle'))navMenu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')navMenu(false)})
function pickDay(n){
 let day=days[n]
 $$('[data-day]').forEach((el,i)=>el.setAttribute('aria-pressed',i===n))
 $('#dayContent').innerHTML='<figure class="dayPhoto"></figure><div class="enter"><h3>'+day.name+'</h3><ol class="times">'+day.events.map(([tm,title,copy])=>`<li><button><time>${tm}</time><strong>${title}</strong><span>${copy}</span></button></li>`).join('')+'</ol></div>'
 function select(j,byClick){
  const [,title,,id,caption]=day.events[j]
  $$('.times li').forEach((li,i)=>{li.classList.toggle('selected',i===j);li.querySelector('button').setAttribute('aria-pressed',i===j)})
  $('.dayPhoto').innerHTML=pic(id,title,'enter')+'<figcaption>'+caption+icon('pin')+'</figcaption>'
  if(byClick&&matchMedia('(max-width:700px)').matches)show(caption,pic(id,title,'dialogImg')+'<p>'+day.events[j][2]+'</p>')
 }
 $$('.times button').forEach((b,j)=>b.onclick=()=>select(j,true));select(0,false)
}
$$('[data-day]').forEach((b,i)=>b.onclick=()=>pickDay(i));pickDay(0)
$('.tastes').innerHTML=dishes.map(([id,name])=>'<button>'+pic(id,'')+name+'</button>').join('')
$$('.tastes button').forEach((b,i)=>b.onclick=()=>{let [id,name,copy]=dishes[i];show(name,pic(id,name,'dialogImg')+'<p>'+copy+'</p>')})
const dlg=$('#popup'),body=$('#modalBody')
function show(title,content){
 $('#modalTitle').textContent=title;body.innerHTML=content
 if(!dlg.open){document.body.classList.add('lock');dlg.showModal()}
 dlg.scrollTop=0;$('#modalTitle').focus({preventScroll:true})
}
$('#exit').onclick=()=>dlg.close()
dlg.onclose=()=>document.body.classList.remove('lock')
dlg.onclick=e=>{if(e.target===dlg){const b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dlg.close()}}
$('[data-credits]').onclick=async()=>{
 let credits=await fetch('media/credits.json').then(r=>r.json())
 const names={crossing:'Harbour crossing',market:'Ladies’ Market',tram:'Peak Tram',tower:'Clock Tower',dingding:'City tram',sea:'Kennedy Town',central:'Central Market',escalator:'Mid-Levels',terrace:'Sky Terrace 428',dimsum:'Dim sum',tarts:'Egg tarts',tea:'Pineapple bun',roast:'Roast meats',noodles:'Wonton noodles',night:'Tsim Sha Tsui',junk:'Red sails',cafe:'Café',ferry:'Star Ferry',peak:'The Peak at night',twin:'Twin room'}
 show('Photo credits','<p>Visit the original sources of the travel photos in our school project.</p><div class="sources">'+Object.entries(credits).map(([id,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${names[id]} · ${new URL(url).hostname.replace(/^www\./,'')}</a>`).join('')+'</div>')
}


// A demo order is stored only in this browser. Dates are Hong Kong calendar days.
const DAY=86400000, hkToday=()=>Math.floor((Date.now()+8*3600000)/DAY)*DAY
const dateLabel=(d,opts={day:'numeric',month:'short',year:'numeric'})=>new Date(d).toLocaleDateString('en-GB',{timeZone:'UTC',...opts})
const dateSpan=d=>dateLabel(d)+' – '+dateLabel(d+2*DAY)
const perPerson=2380,total=n=>'HK$'+(n*perPerson).toLocaleString('en-US')
const storeKey='harbourly-souvenirs-v1',monthOf=d=>new Date(d).getUTCFullYear()*12+new Date(d).getUTCMonth()
let tickets=[]
try{
 const saved=JSON.parse(localStorage.getItem(storeKey)||'[]')
 if(Array.isArray(saved)) tickets=saved.filter(t=>t&&Number.isInteger(t.start)&&t.start>0&&t.start<1e14&&Number.isInteger(t.n)&&t.n<=20&&t.n>0&&typeof t.code==='string'&&/^HK-[A-Z0-9]{8}$/.test(t.code)).slice(0,25)
}catch{}
let month,start,guests,stored=true,ticketBlobURL
function book(){
 start=hkToday()+DAY;guests=1;month=monthOf(start);pickDate()
}
function pickDate(){
 show('Choose your trip',`<p class="notice">Demo booking only. Select a departure date for your three-day trip. No payment details needed.</p>
 <div class="month"><button id="earlier" class="circ" aria-label="Previous month">${icon('chev','back')}</button><span aria-live="polite"></span><button class="circ" id="later" aria-label="Next month">${icon('chev')}</button></div>
 <div class="calendar" aria-label="Departure dates"></div>
 <p class="dates" aria-live="polite"></p>
 <div class="bookingRow"><div><b>Travellers</b><br><small>HK$2,380 each</small></div><div class="counter"><button id="minus" class="circ" aria-label="Remove a traveller">−</button><strong id="pax" aria-live="polite"></strong><button id="plus" class="circ" aria-label="Add a traveller">+</button></div></div>
 <div class="total"><span>Total</span><strong id="price" aria-live="polite"></strong></div><button id="review" class="btn navy">Review booking</button>`)
 function dates(){
  const minDay=hkToday()+DAY,last=hkToday()+365*DAY
  const first=Date.UTC(Math.floor(month/12),month%12,1),end=Date.UTC(Math.floor(month/12),month%12+1,1)
  $('.month span').textContent=dateLabel(first,{month:'long',year:'numeric'})
  $('#earlier').disabled=month<=monthOf(minDay);$('#later').disabled=month>=monthOf(last)
  let html=['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=>'<abbr>'+d+'</abbr>').join('')+'<span></span>'.repeat((new Date(first).getUTCDay()+6)%7)
  for(let d=first;d<end;d+=DAY){
   html+=`<button data-stamp="${d}" aria-label="${dateLabel(d)}" aria-pressed="${d===start}" ${d<minDay||d>last?'disabled':''} class="${d>start&&d<=start+2*DAY?'includedDate':''}">${new Date(d).getUTCDate()}</button>`
  }
  $('.calendar').innerHTML=html
  $$('[data-stamp]').forEach(b=>b.onclick=()=>{start=+b.dataset.stamp;dates();$('.calendar [aria-pressed="true"]').focus({preventScroll:true})})
  $('.dates').textContent=start?dateSpan(start):'Pick a departure date'
  $('#review').disabled=!start
 }
 function count(g){
  guests=Math.max(1,Math.min(20,g));$('#minus').disabled=guests<=1;$('#plus').disabled=guests>=20
  $('#pax').textContent=guests;$('#price').textContent=total(guests)
 }
 $('#earlier').onclick=()=>{month--;start=null;dates()};$('#later').onclick=()=>{month++;start=null;dates()}
 $('#minus').onclick=()=>count(guests-1);$('#plus').onclick=()=>count(guests+1)
 $('#review').onclick=()=>{if(start&&start>hkToday())review();else{start=null;dates()}}
 dates();count(guests)
}
function review(){
 show('Review your trip',`<p class="notice">One souvenir ticket covers your whole party.</p><div class="order"><h3>Hong Kong in 3 days</h3><dl><dt>Dates</dt><dd>${dateSpan(start)}</dd><dt>Meeting point</dt><dd>Mong Kok Station, Exit D3 at 9.30 am</dd><dt>Included</dt><dd>Two nights in a shared twin room, seven meals, a guide, scheduled transport and admission.</dd></dl><div class="total"><span>${guests} × HK$2,380</span><strong>${total(guests)}</strong></div></div>
 <p>This is a school project. The payment is simulated. No money will be charged or seats reserved.</p>
 <button class="btn navy" id="pay">Simulate payment · ${total(guests)}</button><button class="plain" id="edit">Edit dates or travellers</button>`)
 $('#edit').onclick=pickDate
 $('#pay').onclick=()=>{
  if(start<=hkToday()){book();return}
  $('#pay').disabled=true
  let ticket={code:'HK-'+Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join(''),n:guests,start}
  tickets.unshift(ticket);tickets=tickets.slice(0,25)
  try{localStorage.setItem(storeKey,JSON.stringify(tickets));stored=true}catch{stored=false}
  ticketView(ticket,true)
 }
}
function historyList(){
 show('My tickets',tickets.length?'<p class="notice">Your latest souvenir tickets on this browser. Tap a trip to open it.</p>'+tickets.map(t=>`<button class="history"><span><strong>${dateSpan(t.start)}</strong><small>${t.code} · ${t.n} traveller${t.n>1?'s':''} · ${total(t.n)}</small></span>${icon('chev')}</button>`).join('')+'<button class="plain" id="newTrip">Make another ticket</button>':'<p>Your first Hong Kong trip is waiting. Try a demo booking and your souvenir ticket will appear here.</p><button class="btn navy" id="newTrip">Choose a date</button>')
 $('#newTrip').onclick=book
 $$('.history').forEach((b,i)=>b.onclick=()=>ticketView(tickets[i]))
}
async function ticketView(t,fresh=false){
 show(fresh?'Your ticket is ready!':'Souvenir ticket',`<p class="notice">${fresh?'Demo complete. No payment was taken. ':''}${stored?'Saved in My tickets on this browser.':'Download before you leave. Browser storage is off.'}</p><div id="art" aria-live="polite">${dateSpan(t.start)} · ${t.n} traveller${t.n===1?'':'s'} · ${total(t.n)}<br>${t.code}</div><button class="plain" id="saved">My tickets</button>`)
 $('#saved').onclick=historyList
 const art=$('#art')
 if(fresh&&!pref.matches){
 let conf=document.createElement('div');conf.className='confetti';conf.setAttribute('aria-hidden','true')
 for(let i=0;i<32;i++){let b=document.createElement('i');b.style.cssText='--x:'+(Math.random()-.5)*450+'px;--y:'+(120+Math.random()*400)+'px;background:'+['#ee5330','#fbbb34','#10977f','#3c74eb'][i%4]+';animation-delay:'+Math.random()*.22+'s';conf.append(b)}dlg.append(conf);setTimeout(()=>conf.remove(),1700)
 }
 const loadPic=async url=>{let im=new Image();im.src=url;try{await im.decode();return im}catch{return null}}
 const [ding,qr]=await Promise.all([loadPic('media/ding.svg'),loadPic('media/qr.png'),document.fonts.ready])
 if(!art.isConnected)return
 const c=document.createElement('canvas');c.width=1020;c.height=1300
 const ctx=c.getContext('2d'),navy='#101c43',gold='#ffcb59',white='#fffaf0'
 function text(str,x,y,size,weight=500,color=navy,font='Outfit'){
  ctx.font=weight+' '+size+'px '+font+', sans-serif';ctx.fillStyle=color;ctx.fillText(str,x,y)
 }
 function box(x,y,w,h,col){ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
 const cut=()=>{ctx.beginPath();ctx.roundRect(5,5,1010,1290,52)}
 cut();ctx.save();ctx.clip()
 box(0,0,1020,1300,white);box(0,0,1020,365,'#c9eaff')
 text('Harbourly',64,112,65,850)
 text('Hong Kong',60,237,100,830)
 text('3 days, 2 nights',65,319,65,700,'#bc3826','Caveat')
 if(ding)ctx.drawImage(ding,652,20,325,325)
 box(0,365,1020,12,gold)
 text('TOUR DATES',64,454,32,700,'#435476')
 text(dateSpan(t.start),64,520,50,680)
 text('TRAVELLERS',64,615,32,700,'#435476');text('DEMO TOTAL',523,615,32,700,'#435476')
 text(String(t.n),64,688,54,750);text(total(t.n),523,688,54,750)
 text('MEET YOUR GUIDE',64,780,32,700,'#435476')
 text('Mong Kok Station, Exit D3',64,844,47,700)
 text('9.30 am on Day 1',64,903,42,500)
 box(0,971,1020,246,navy)
 text(t.code,63,1080,65,760,gold)
 text('Harbourly souvenir ticket',64,1152,40,520,'#ffffff')
 if(qr){ctx.imageSmoothingEnabled=false;ctx.drawImage(qr,754,984,220,220)}
 text('SCHOOL PROJECT   /   NOT VALID FOR TRAVEL',64,1269,33,650)
 ctx.restore();cut();ctx.strokeStyle=navy;ctx.lineWidth=10;ctx.stroke()
 const link=document.createElement('a');link.className='btn navy';link.download='Harbourly-'+t.code+'.png'
 const file=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
 if(!art.isConnected)return
 if(ticketBlobURL) URL.revokeObjectURL(ticketBlobURL)
 ticketBlobURL=file?URL.createObjectURL(file):c.toDataURL('image/png')
 link.href=ticketBlobURL;link.innerHTML=icon('download')+'Download ticket'
 let preview=new Image();preview.src=link.href;preview.alt='Souvenir ticket, '.concat(art.innerText.replace('\n', ', ticket number '))+'. Meet at Mong Kok Station Exit D3 at 9.30 am on the first day.';preview.className='finish'
 art.replaceChildren(preview,link)
 const tip=document.createElement('p')
 tip.className='small';tip.style.textAlign='center'
 tip.textContent='On a phone, you can also press and hold the ticket image to save it.'
 art.append(tip)
 if(file&&navigator.canShare&&navigator.share){
  const shareData={files:[new File([file],link.download,{type:'image/png'})]}
  if(navigator.canShare(shareData)){
   const share=document.createElement('button')
   share.className='plain';share.textContent='Share ticket'
   share.onclick=async()=>{try{await navigator.share(shareData)}catch(e){if(e.name!=='AbortError')tip.textContent='Try Download ticket or press and hold the image instead.'}}
   art.append(share)
  }
 }
}
$$('[data-book]').forEach(b=>b.onclick=book)
$$('[data-trips]').forEach(b=>b.onclick=historyList)

