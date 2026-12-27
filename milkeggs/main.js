import {garden} from './world.js';
const $=id=>document.getElementById(id);
const paths={
 play:'M6.5 4Q6.5 2.6 8 3.4L21 11Q22.5 12 21 13L8 20.6Q6.5 21.4 6.5 20Z',
 pause:'M6 4H9V20H6ZM15 4H18V20H15Z',
 prev:'M19 5L8 12L19 19ZM5 5V19',next:'M5 5L16 12L5 19ZM19 5V19',
 plus:'M5 12H19M12 5V19', down:'M6 9L12 15L18 9',
 settings:'M3 7H6M10 7H21M3 17H14M18 17H21M6 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
 full:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',
 exit:'M9 4V9H4M15 4V9H20M4 15H9V20M15 20V15H20',
 volume:'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 6Q24 12 19 18',
 mute:'M3 9H7L12 5V19L7 15H3ZM16 10L21 15M21 10L16 15',
 list:'M3 5H20M3 11H13M3 17H10M18 16.5V10L22 11M18 17a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0',
 addSong:'M10 17V5L20 3V9M10 9L20 7M10 17a3.5 3 0 1 1-7 0a3.5 3 0 1 1 7 0M14 16H22M18 12V20',
 repeat:'M3 10V9Q3 6 6 6H20L17 3M20 6L17 9M21 14V15Q21 18 18 18H4L7 21M4 18L7 15',
 one:'M3 10V9Q3 5 6 5H20L17 2M21 14V15Q21 19 18 19H4L7 22M10 11L12 9V15',
 flower:'M12 6C14-1 22 4 18 9C25 9 24 18 17 16C21 22 12 25 12 18C10 25 2 21 6 16C-1 17 0 8 6 9C2 3 11 0 12 6ZM10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
 sun:'M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 1V3M12 21V23M1 12H3M21 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
 leaf:'M4 21L16 9M6 19Q-1 8 20 3Q22 22 6 19',
 snow:'M12 2V22M3 7L21 17M3 17L21 7M9 4L12 7L15 4M9 20L12 17L15 20M3 11L7 9L6 5M21 13L17 15L18 19M3 13L7 15L6 19M21 11L17 9L18 5',
 box:'M4 10V20H20V10M3 5H21V10H3ZM10 14H14'
};
function icon(name){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'" fill="'+(['play','pause','next','prev'].includes(name)?'currentColor':'none')+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
let noteTimer,idleTimer;
function note(s){$('toast').textContent=s;$('toast').style.opacity=1;clearTimeout(noteTimer);noteTimer=setTimeout(()=>$('toast').style.opacity=0,2400)}
function wake(){
 document.body.classList.remove('idle');clearTimeout(idleTimer);
 if($('hide').checked&&!audio.paused)idleTimer=setTimeout(()=>{if(!document.querySelector(':popover-open')&&!document.body.classList.contains('moving'))document.body.classList.add('idle')},13000);
}
for(const evt of ['pointerdown','pointermove','keydown','focusin'])window.addEventListener(evt,wake);
for(const button of document.querySelectorAll('[data-open]')){
 const p=$(button.dataset.open);
 let closing=false;
 button.onpointerdown=()=>closing=p.matches(':popover-open');
 button.onclick=()=>{
  if(closing){closing=false;p.hidePopover();return}
  if(p.matches(':popover-open')){p.hidePopover();return}
  if(p.id==='types'&&Number($('count').textContent[0])>=6){note('草地已经坐满啦，拖动奶蛋可以收回');return}
  p.showPopover();
  const a=button.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;
  p.style.left=Math.max(10,Math.min(innerWidth-w-10,a.x+a.width/2-w/2))+'px';
  p.style.top=Math.max(10,Math.min(innerHeight-h-12,a.top<innerHeight/2?a.bottom+12:a.top-h-14))+'px';
 };
 p.ontoggle=()=>{button.setAttribute('aria-expanded',p.matches(':popover-open'));wake()};
}
window.addEventListener('resize',()=>document.querySelector(':popover-open')?.hidePopover());
$('full').onclick=async()=>{
 try{
 if(!document.fullscreenEnabled){document.body.classList.toggle('idle');return}
 if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
 }catch{note('当前浏览器不支持全屏')}
};
document.onfullscreenchange=()=>$('full').innerHTML=icon(document.fullscreenElement?'exit':'full');
const queue=[{name:'草甸圆舞曲',src:'assets/meadow.mp3'}];
let index=0,audio=$('audio'),ctx,source,analyser,gain,bins,single=false,draggingTime=false;
const state={playing:false,bass:0,high:0,pulse:0,soft:matchMedia('(prefers-reduced-motion: reduce)').matches,season:-1};
$('soft').checked=state.soft;$('soft').onchange=e=>state.soft=e.target.checked;
function time(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function fill(el){el.style.setProperty('--pct',100*el.value/el.max+'%')}
function progress(){
 const d=Number.isFinite(audio.duration)?audio.duration:0;
 $('seek').disabled=!d;$('seek').max=d||1;
 if(!draggingTime)$('seek').value=audio.currentTime;
 $('length').textContent=time(d);$('elapsed').textContent=time(+$('seek').value);fill($('seek'));
}
$('seek').oninput=e=>{draggingTime=true;fill(e.target);$('elapsed').textContent=time(+e.target.value)};
$('seek').onchange=e=>{draggingTime=false;audio.currentTime=+e.target.value};
$('seek').onpointercancel=()=>draggingTime=false;
function sync(){
 state.playing=!audio.paused&&!audio.ended;
 document.body.classList.toggle('playing',state.playing);
 $('play').innerHTML=icon(state.playing?'pause':'play');
 $('play').setAttribute('aria-label',state.playing?'暂停':'播放');
 if(navigator.mediaSession)navigator.mediaSession.playbackState=state.playing?'playing':'paused';
 wake();
}
function volume(){
 const vol=+$('level').value;
 if(gain&&!$('native').checked){audio.volume=1;gain.gain.value=vol}
 else audio.volume=vol;
 audio.muted=vol===0;
 $('sound').innerHTML=$('mute').innerHTML=icon(vol?'volume':'mute');fill($('level'));
}
let remembered=.65;
$('mute').onclick=()=>{let v=+$('level').value;if(v)remembered=v;$('level').value=v?0:remembered;volume()};
$('level').oninput=volume;
function bind(a){
 a.loop=single||queue.length===1;
 a.onplay=a.onpause=a.onplaying=()=>{if(a===audio)sync()};
 a.ontimeupdate=a.onloadedmetadata=()=>{if(a===audio)progress()};
 a.onended=()=>{if(a===audio)select(index+1,true)};
 a.onerror=()=>{if(a===audio){sync();note('暂时无法播放，请换一首歌')}};
}
bind(audio);volume();
async function play(){
 const a=audio;
 if(!$('native').checked){
  try{
   if(!ctx){
    ctx=new AudioContext();analyser=ctx.createAnalyser();analyser.fftSize=1024;analyser.smoothingTimeConstant=.67;
    bins=new Uint8Array(analyser.frequencyBinCount);
    gain=ctx.createGain();gain.connect(ctx.destination);analyser.connect(gain);
    source=ctx.createMediaElementSource(a);source.connect(analyser);a.volume=1;volume();
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>note('可在设置里切换到背景播放优先'));
  }catch{$('native').checked=true;switchAudio(true);return}
 }
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
 try{await a.play()}catch(err){if(err.name!=='AbortError'&&a===audio)note('请重新点播放，或更换音乐')}
}
function switchAudio(force=false){
 const old=audio,pos=old.currentTime,go=force||!old.paused;
 old.pause();
 if($('native').checked){audio=new Audio();ctx?.suspend().catch(()=>{})}else audio=$('audio');
 bind(audio);audio.src=queue[index].src;audio.currentTime=pos;
 volume();
 sync();if(go)play();
}
$('native').onchange=()=>switchAudio();
function select(n,go){
 index=(n+queue.length)%queue.length;const item=queue[index];
 audio.src=item.src;audio.loop=single||queue.length===1;
 draggingTime=false;
 $('title').textContent=item.name;$('artist').textContent=index?'本地音乐':'奶蛋音乐盒 · 原声';
 if(window.MediaMetadata&&navigator.mediaSession)navigator.mediaSession.metadata=new MediaMetadata({title:item.name,album:'奶蛋音乐盒'});
 drawList();if(go)play();
}
function drawList(){
 $('queue').replaceChildren();
 queue.forEach((x,i)=>{
  let b=document.createElement('button'),s=document.createElement('span');
  b.classList.toggle('on',i===index);s.textContent=(i+1)+'　'+x.name;b.append(s);
  b.onclick=()=>{select(i,true);$('tracks').hidePopover()};$('queue').append(b);
 });
}
drawList();
$('choose').onclick=$('import').onclick=()=>$('files').click();
$('files').onchange=e=>{
 const first=queue.length;
 for(const f of e.target.files)queue.push({name:f.name.replace(/\.[^.]+$/,''),src:URL.createObjectURL(f)});
 e.target.value='';if(queue.length>first){$('tracks').hidePopover();select(first,true)}
};
$('prev').onclick=()=>select(index-1,true);$('next').onclick=()=>select(index+1,true);
$('play').onclick=()=>audio.paused?play():audio.pause();
$('repeat').onclick=()=>{
 single=!single;audio.loop=single||queue.length===1;
 $('repeat').classList.toggle('single',single);$('repeat').innerHTML=icon(single?'one':'repeat');
 $('repeat').title=single?'单曲循环':'列表循环';$('repeat').setAttribute('aria-label',$('repeat').title);note($('repeat').title);
};
if(navigator.mediaSession)for(const [key,fn] of Object.entries({play,pause:()=>audio.pause(),nexttrack:$('next').onclick,previoustrack:$('prev').onclick})){
 try{navigator.mediaSession.setActionHandler(key,fn)}catch{}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state.playing&&!$('native').checked)ctx?.resume().catch(()=>{})});
let average=0,lastBeat=0;
function listen(dt,t){
 let bass=0,hi=0;
 if(state.playing&&analyser&&!$('native').checked){
  analyser.getByteFrequencyData(bins);
  for(let i=1;i<8;i++)bass+=bins[i]/1785;
  for(let i=24;i<160;i++)hi+=bins[i]/34680;
  average+=(bass-average)*Math.min(1,dt*3.5);
  if(bass>average+.07&&t-lastBeat>.29){state.pulse=1;lastBeat=t}
 }
 state.bass+=(bass-state.bass)*Math.min(1,dt*10);
 state.high+=(hi-state.high)*Math.min(1,dt*9);
 state.pulse*=Math.exp(-dt*6);
}
const names=['春日','盛夏','金秋','初雪','自动四季'],icons=['flower','sun','leaf','snow','repeat'],tints=['#c9eb86','#ffdc81','#ffc478','#d2ebff','#ebe3ca'];
function seasonUI(i){
 $('seasonName').textContent=names[i];
 const badge=$('season').firstElementChild;badge.style.color=tints[i];badge.innerHTML=icon(icons[i]);
}
for(const i of [4,0,1,2,3]){
 const b=document.createElement('button');b.innerHTML='<i style="--tint:'+tints[i]+'">'+icon(icons[i])+'</i>'+names[i];
 b.classList.toggle('on',i===4);
 b.onclick=()=>{
   state.season=i===4?-1:i;
   $('seasonList').querySelector('.on')?.classList.remove('on');b.classList.add('on');
   $('seasons').hidePopover();note(names[i]);
 };
 $('seasonList').append(b);
}
const kinds=[
 ['原味',.73,.76,'#ffcc66','none'],['小小',.42,.45,'#ffe490','brightness(1.1)'],
 ['高高',.61,.95,'#ffbe64','saturate(2)'],['胖胖',.9,.695,'#fff0bd','saturate(.3)'],
 ['害羞',.57,.63,'#ffbea0','hue-rotate(-32deg)'],['活力',.66,.65,'#ff9946','saturate(2.6) hue-rotate(-8deg)']
];
try{
 const world=await garden({state,kinds,listen,seasonUI,note,$});
 $('loading').hidden=true;
 kinds.forEach(([name,x,y,,color],i)=>{
  const b=document.createElement('button');b.innerHTML='<b style="--color:'+color+';--x:'+x*1.22+';--y:'+y*1.08+'"></b>'+name+'奶蛋';
  b.onclick=()=>{world.add(i);$('types').hidePopover()};$('choices').append(b);
 });
}catch(e){console.error(e);$('loading').textContent='请使用支持 WebGL 2 的浏览器，或刷新重试。'}
