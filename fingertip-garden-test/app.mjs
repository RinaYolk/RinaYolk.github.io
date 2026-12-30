import {horizon} from './horizon.mjs'
import {draw,portrait,clamp} from './art.mjs'
import {Garden,words} from './garden.mjs'
import {icon,decorate} from './icons.mjs'
import * as audio from './sound.mjs'
import * as camera from './camera.mjs'
const {config}=camera,{scores,prefs}=audio
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],action=k=>$('[data-a="'+k+'"]')
const art=$('#art'),modal=$('dialog'),home=$('#home'),stage=$('#play'),tip=$('#tip')
const labels=['花朵','藤蔓','蝴蝶','星光'],icons=['flower','leaf','fly','star']
let lids=null,live=false,brush=0,hands=[],eyes=0,tipTimer,frame=0,interval=16,head=0,nod=0,sway=0,zoom=1,lastPose=0,preReplay,fromShelf=false,records=[],chosen,loading=false,savedAt=-1,opening=false
let garden
garden=new Garden(ui)
function ui(kind,value){
 if(kind==='end')endReplay()
 if(kind==='mode'){
 decorate($('#song'),'songs',scores[value].name)
 decorate(action('night'),garden?.night?'sun':'night','')
 }
 if(kind==='tip')say(value)
 if(kind==='text'&&prefs.words&&!modal.open)say(words[value.key],4100,value.x,value.y)
 if(kind==='clearTip')tip.classList.remove('on')
}
function say(msg,ms=4800,x=.5,y=.17){
 if(!msg)return
 clearTimeout(tipTimer);tip.textContent=msg;tip.style.left=clamp(x,.32,.68)*100+'%';tip.style.top=clamp(y,.14,.78)*100+'%'
 if(innerWidth<800)tip.style.left='50%'
 tip.classList.add('on');tipTimer=setTimeout(()=>ui('clearTip'),ms)
}
function setBrush(j){brush=j;all('#tools button').forEach((b,i)=>b.classList.toggle('selected',i===j))}
function btn(a,title,cls='',i=''){return '<button class="'+cls+'" data-a="'+a+'">'+icon(i)+title+'</button>'}
function option(a,i,title,hint,selected=false){return btn(a,'<span>'+title+'<small>'+hint+'</small></span>','option'+(selected?' active':''),i)}
function check(name,title,obj=prefs){return '<label>'+title+'<input type="checkbox" data-key="'+name+'" '+(obj[name]?'checked':'')+'></label>'}
const row=(...args)=>'<div class="row">'+args.join('')+'</div>'
function sheet(title,html){
 garden.stopInputs();ui('clearTip')
 $('#sheet').innerHTML=btn('close','','close','close')+'<h2 id="heading">'+title+'</h2>'+html
 $('.close').setAttribute('aria-label','关闭')
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function close(){modal.close()}
function confirmBox(title,body,yes,op){
 sheet(title,'<p>'+body+'</p>'+row(btn('close','取消'),btn('accept',yes,'primary')))
 action('accept').onclick=()=>{close();op()}
}
function selectMode(){
 sheet(!live&&prefs.words?'今天，想在这里待一会儿吗？':'怎样走进花园？',
 option('invisible','hand','隐形魔法师','只看见指尖的微光，隐藏真实影像。',!config.mirror)+
 option('mirror','camera','镜中花园','显示镜像画面，让花朵在身边盛开。',config.mirror)+
 option('mouse','mouse','自由画布','使用鼠标或触屏，无需摄像头。')+
 '<h3>摄像头识别范围</h3>'+check('two','同时识别双手',config)+check('face','面部动作 · 眨眼落泪、闭眼与吹气',config)+check('pose','身体动作 · 摇摆与拥抱',config)+
 '<p>默认仅识别手部。画面只在本机分析，不录制、不上传，也不会使用麦克风。</p>'+
 (camera.running()?row(btn('toggleMirror',config.mirror?'隐藏真实影像':'显示真实影像'),btn('stop','关闭摄像头')):''))
}
function sound(){
 sheet('声音与画面','<label>音量<input aria-label="音量" type="range" value="'+prefs.volume+'"></label>'+check('ambient','林间风声')+check('drum','打击乐')+check('reply','停下时，让花园回应旋律')+check('words','偶尔浮现的文字')+check('visual','显示植物与光影')+row(btn('mute',prefs.volume?'全部静音':'打开声音'),btn('only','纯音乐'),btn('visual','纯视觉'))+row(btn('close','完成','primary')))
}
const spells={rain:'双眼泪珠',night:'昼夜',hug:'拥抱自己',smile:'微笑',fly:'蝴蝶',blow:'吹散蒲公英',bloom:'盛开',wave:'单手挥动',gust:'双手风浪',clap:'轻拍',spread:'展开',gather:'靠近',fist:'单手握拳',sun:'抬臂',harvest:'捧花',tilt:'歪头',bow:'点头',sway:'摇摆',near:'走近',far:'退后',lily:'铃兰',mist:'满天星',cap:'小蘑菇'}
function guide(){
 sheet('魔法图鉴','<p>按住、移动、松开。位置越高，音符越高。停一会儿，听听花园怎样回答。</p><h3>指尖</h3>'+
 labels.map((l,j)=>option('brush'+j,icons[j],['食指 · 花朵','中指 · 藤蔓','无名指 · 蝴蝶','小指 · 星光'][j],['钢琴','竖琴','长笛','八音盒'][j]+'　与拇指轻捏，或点击选用',brush===j)).join('')+
 '<p>张开手掌一秒可看图标。单手握拳收拢光点。双手轻拍、靠近、拉开，或并拢向上捧起。</p><h3>风浪和清空</h3><p>双手张开，向左或向右轻挥，花朵会顺着风依次摇摆。双手同时握拳约半秒，光环合拢时清空画布。提前松手可取消，清空后可撤销。</p><h3>眼睛和身体</h3><p>在摄像头设置里单独开启。眨眼时，双眼各落下一颗泪珠，闭眼三秒切换昼夜。张嘴唤来蝴蝶，收拢嘴唇吹散蒲公英。双手交叉，搭在对侧肩头或上臂，停一小会儿。</p><h3>也可以轻触施展</h3>'+row(...Object.entries(spells).map(([k,v])=>btn('cast-'+k,v))))
}
let restoreTimer,quietUntil=0
function hideRestore(){
 clearTimeout(restoreTimer);$('#restore').hidden=true
}
function clearCanvas(){
 if(!garden.clearCanvas())return
 lastPose=0;savedAt=-1;quietUntil=performance.now()+900
 ui('clearTip');hideRestore()
 if(!stage.classList.contains('quiet')&&prefs.words){
 $('#restore').hidden=false
 restoreTimer=setTimeout(hideRestore,6500)
 }
}
function receive(k,...a){
 if(k==='fail'){loading=false;sheet('继续用自由画布','<p>'+a[0]+'</p>'+row(btn('mouse','鼠标或触屏创作','primary')));return}
 if(k==='lids'){lids=a[0];return}
 if(k==='hands'){hands=a[0];return}
 if(k==='eyes'){if(eyes>300||a[0]>300)audio.hush(a[0]>300?.42:1);eyes=a[0];return}
 if(k==='tip'){loading=false;if(prefs.words||!a[0].startsWith('试着'))say(a[0],7800);else ui('clearTip');return}
 if(k==='up'){garden.up(a[0]);return}
 if(!live||garden.replaying||modal.open||document.hidden)return
 if(k==='clear'){clearCanvas();return}
 if(k==='cast'&&performance.now()<quietUntil&&!['gust','night'].includes(a[0]))return
 if(k==='down'||k==='move'){let p=a[1];p.x=clamp(p.x);p.y=clamp(p.y);garden[k](...a)}
 if(k==='cast'){
 if(a[0]==='hug')ui('clearTip')
 garden.magic(a[0],a[1],a[0]==='night'&&eyes>=3000)
 }
 if(k==='pose'){sway=a[0];zoom=a[1]}
 if(k==='head'){head=a[0];nod=a[1]}
 if((k==='head'||k==='pose')&&garden.time-lastPose>95){
 let prev=garden.events.findLast(e=>e.type==='pose'),s=(prev?.s||0)*.66+(head+sway)*.16,z=(prev?.z||1)*.72+zoom*.28,b=(prev?.b||0)*.7+nod*.6
 if(Math.abs(s-(prev?.s||0))+Math.abs(z-(prev?.z||1))+Math.abs(b-(prev?.b||0))>.018){
 garden.add('pose',{s,z,b});lastPose=garden.time
 }
 }
}
function reset(mode=0,record){
 hideRestore();quietUntil=0;garden.reset(mode,record);lastPose=0;savedAt=-1;stage.classList.remove('quiet')
}
function showStage(){
 live=true;stage.hidden=false;home.hidden=true;document.body.classList.add('live')
}
function enter(mode){
 if(opening)return
 close();audio.start()
 if(!live){
 opening=true;reset();home.classList.add('opening')
 setTimeout(()=>{showStage();opening=false;home.classList.remove('opening')
 if(mode==='mouse'&&prefs.words)say('按住画布，种下第一朵花。',6500)
 },580)
 }
 if(mode==='mouse'){camera.closeCamera();loading=false;if(live&&prefs.words)say('按住、移动，再轻轻松开。');return}
 config.mirror=mode==='mirror'
 if(camera.running()){camera.display();return}
 loading=true;say('请在浏览器中选择是否允许摄像头。',18000);camera.openCamera(receive)
}
function leave(){
 hideRestore();garden.beforeClear=null;camera.closeCamera();loading=false;garden.stopInputs();audio.stop();live=false;stage.hidden=true;home.hidden=false
 document.body.classList.remove('live');stage.classList.remove('listening','quiet');$('#player').hidden=true
 preReplay=null;fromShelf=false;ui('clearTip');hands=[];eyes=0;config.mirror=false
}
function replay(record,from=false){
 if(!record.events.length){say('先种下一朵花，就能回放了。');return}
 close();audio.start();camera.closeCamera()
 fromShelf=from
 preReplay=from?null:{...garden,events:structuredClone(garden.events),history:[...garden.history]}
 showStage();reset(record.mode,record);garden.replaying=true
 stage.classList.add('listening');$('#player').hidden=false;decorate(action('pause'),'pause','暂停')
 ui('clearTip')
}
function endReplay(){
 if(!garden.replaying)return
 audio.pause(false);audio.silence();stage.classList.remove('listening');$('#player').hidden=true
 garden.replaying=false;garden.paused=false;ui('clearTip')
 if(fromShelf){leave();library();return}
 if(preReplay){Object.assign(garden,preReplay);ui('mode',garden.mode);preReplay=null}
}
function store(mode,op){
 return new Promise((resolve,reject)=>{
 const open=indexedDB.open('fingertip-garden-v1',1)
 open.onupgradeneeded=()=>open.result.createObjectStore('seeds',{keyPath:'id'})
 open.onerror=()=>reject(open.error)
 open.onsuccess=()=>{
 let db=open.result,t=db.transaction('seeds',mode),r=op(t.objectStore('seeds'))
 t.oncomplete=()=>{db.close();resolve(r.result)};t.onabort=()=>reject(t.error)
 }
 })
}
function download(data,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function saveForm(){
 if(!garden.events.length){say('先在花园里留下一个音符。');return}
 sheet('留给未来的自己','<canvas></canvas><input type="text" maxlength="42" id="name" placeholder="为花园取个名字" aria-label="作品名称"><input id="memo" type="text" maxlength="180" aria-label="留言" placeholder="想留下一句话吗？（选填）"><small>种子保存在此设备的当前浏览器中，不含相机画面。</small>'+row(btn('png','保存画面'),btn('portrait','保存花朵'),btn('commit','保存种子','primary')))
 portrait($('#sheet canvas'),garden.signature())
}
function exportImage(cover){
 const canvas=document.createElement('canvas')
 canvas.width=cover?1200:Math.round(innerWidth*2);canvas.height=cover?1200:Math.round(innerHeight*2)
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 horizon(canvas,w,h)
 if(cover){ctx.fillStyle='#0e173369';ctx.fillRect(0,0,w,h)}
 if(cover){let f=document.createElement('canvas');portrait(f,garden.signature());ctx.drawImage(f,80,80,1040,1040)}
 else{
 const layer=document.createElement('canvas');layer.width=w;layer.height=h
 draw(layer,{w:innerWidth,h:innerHeight,clock:garden.time,now:performance.now(),events:garden.events,mode:garden.mode,hands:[],eyes:0})
 ctx.drawImage(layer,0,0)
 }
 canvas.toBlob(b=>download(b,cover?'掌心花朵.png':'指尖星园.png'))
}
function escape(s){let el=document.createElement('span');el.textContent=s;return el.innerHTML}
async function library(){
 try{records=(await store('readonly',s=>s.getAll())).reverse()}
 catch{sheet('无法读取花园','<p>浏览器限制了本地存储。请检查站点权限。</p>');return}
 sheet('我的花园',records.length?records.map((r,i)=>btn('item'+i,'<canvas></canvas><span>'+escape(r.name)+'<small>'+new Date(r.id).toLocaleString()+'</small></span>','option')).join(''):'<p>这里会长出你保存的每一朵花。种子只留在当前浏览器里。</p>'+row(btn('mouse','种下第一朵花','primary')))
 all('#sheet canvas').forEach((c,i)=>portrait(c,records[i].flower))
}
function detail(r){
 chosen=r;sheet('一颗种子','<canvas></canvas><h3>'+escape(r.name)+'</h3><small>'+new Date(r.id).toLocaleString()+'</small><p>'+escape(r.memo)+'</p>'+row(btn('listen','回放','', 'replay'),btn('duet','与过去合奏','primary'))+row(btn('library','返回'),btn('export','导出数据'),btn('delete','删除')))
 portrait($('#sheet canvas'),r.flower)
}
function syncSound(){all('[data-a=sound]').forEach(b=>decorate(b,prefs.volume?'sound':'mute',''));audio.adjust()}
function perform(a){
 if(a==='accept')return
 if(a==='close')return close()
 if(a==='enter'||a==='camera')return selectMode()
 if(['mouse','invisible','mirror'].includes(a))return enter(a)
 if(a==='stop'){camera.closeCamera();loading=false;close();say('摄像头已关闭，可以继续用鼠标或触屏。')}
 if(a==='toggleMirror'){config.mirror=!config.mirror;camera.display();close()}
 if(a==='full'){
 if(document.fullscreenElement)document.exitFullscreen()
 else if(!document.documentElement.requestFullscreen)say('本浏览器不支持网页全屏。')
 else document.documentElement.requestFullscreen().catch(()=>say('浏览器没有允许全屏。'))
 }
 if(a==='sound')sound()
 if(['mute','only','visual'].includes(a)){
 if(a==='only'){prefs.words=false;prefs.visual=false;prefs.volume=prefs.volume||60}
 if(a==='visual'){prefs.words=false;prefs.visual=true;prefs.volume=0}
 if(a==='mute')prefs.volume=prefs.volume?0:65
 syncSound();sound()
 }
 if(a==='guide')guide()
 if(a==='library')library()
 if(a.startsWith('brush')){setBrush(+a.slice(5));close()}
 if(a.startsWith('cast-')){
 close();const k=a.slice(5)
 if(['tilt','sway','near','far','bow'].includes(k)){
 garden.groupStart()
 for(let j=0;j<40;j++){
 let u=Math.sin(j/39*Math.PI*2)
 garden.add('pose',{s:k==='tilt'?.27*u:k==='sway'?.35*u:0,z:1+(k==='near'?.27:k==='far'?-.22:0)*Math.abs(u),b:k==='bow'?.53*u:0},garden.time+80*j)
 }
 }else garden.magic(k)
 }
 if(['rain','night','hug','harvest'].includes(a))garden.magic(a,a==='rain'&&lids?{x:.5,y:.5,lids}:undefined)
 if(a==='songs')sheet('选择画布',scores.map((s,j)=>option('mode'+j,j?'songs':'leaf',s.name,s.title+(j?' · 触碰发光的花苞':''),j===garden.mode)).join(''))
 if(a.startsWith('mode')){
 let index=+a.slice(4)
 const run=()=>{close();reset(index);say(index?'触碰发光的花苞，按自己的节奏来。':'按住画布，种下一朵花。')}
 if(garden.events.length||garden.queue.length)confirmBox('更换画布？','未保存的创作将会清空。','更换',run);else run()
 }
 if(a==='hide'){stage.classList.toggle('quiet');ui('clearTip')}
 if(a==='restore'){garden.restoreCanvas();lastPose=0;hideRestore();ui('clearTip')}
 if(a==='undo'){garden.undo();lastPose=0;hideRestore();ui('clearTip')}
 if(a==='save')saveForm()
 if(a==='more')sheet('花园选项',option('guide','guide','魔法图鉴','查看动作或轻触施展')+option('songs','songs','旋律花园','跟着花苞奏出一首歌')+option('png','flower','保存当前画面','下载不含相机影像的图片')+row(btn('full','全屏'),btn('hideAll','隐藏界面'),btn('clear','清空画布'))+'<p><a href="LICENSES.txt" target="_blank" rel="noopener">素材与许可</a></p>')
 if(a==='hideAll'){close();perform('hide')}
 if(a==='clear')confirmBox('清空画布？','已保存的种子会保留。','清空',clearCanvas)
 if(a==='exit')confirmBox('离开花园？',(garden.events.length&&savedAt!==garden.events.length?'没有保存的部分将会消失。':'')+(prefs.words?'希望你能带走一点这里的安静。':''),'离开',leave)
 if(a==='replay'){garden.stopInputs();replay(garden.snapshot())}
 if(a==='pause'){garden.paused=!garden.paused;audio.pause(garden.paused);decorate(action('pause'),garden.paused?'play':'pause',garden.paused?'继续':'暂停')}
 if(a==='end')endReplay()
 if(a==='png'||a==='portrait')exportImage(a==='portrait')
 if(a==='commit'){
 let r={...garden.snapshot(),id:Date.now(),name:$('#name').value.trim()||'未命名的花园',memo:$('#memo').value.trim()}
 action('commit').disabled=true
 store('readwrite',s=>s.add(r)).then(()=>{savedAt=garden.events.length;close();say('种子已保存在「我的花园」。')}).catch(()=>sheet('种子没有保存成功','<p>本机存储不可用或空间不足。可以先导出创作数据。</p>'+row(btn('export','导出数据'))))
 chosen=r
 }
 if(a.startsWith('item'))detail(records[+a.slice(4)])
 if(a==='listen')replay(chosen,true)
 if(a==='duet'){audio.start();close();showStage();reset(chosen.mode,chosen);say('过去的花园正在生长，随时都可以加入。')}
 if(a==='export')download(new Blob([JSON.stringify(chosen)],{type:'application/json'}),'Fingertip-Garden-'+chosen.id+'.json')
 if(a==='delete')confirmBox('删除这颗种子？','删除后无法恢复，其他作品会保留。','删除',async()=>{try{await store('readwrite',s=>s.delete(chosen.id));library()}catch{say('删除未成功。')}})
}
$('#tools').innerHTML=icons.map((k,i)=>btn('brush'+i,'<span>'+labels[i]+'</span>','',k)).join('')+btn('rain','','','rain')+btn('hug','','','hug')
all('[data-a]').filter(b=>!b.closest('#tools')).forEach(b=>decorate(b))
all('#tools button').forEach((b,i)=>{b.title=[...labels,'露珠','拥抱自己'][i];b.setAttribute('aria-label',b.title)})
setBrush(0)
document.addEventListener('click',e=>{let b=e.target.closest('[data-a]');if(b)perform(b.dataset.a);else if(e.target===modal)close()})
document.addEventListener('input',e=>{
 let key=e.target.dataset.key
 if(e.target.type==='range'){prefs.volume=+e.target.value;syncSound()}
 if(!key)return
 if(key in config){config[key]=e.target.checked;if(camera.running())camera.configure()}
 else{prefs[key]=e.target.checked;syncSound();if(!prefs.words)ui('clearTip');if(!prefs.reply)garden.cancelEcho()}
})
document.addEventListener('keydown',e=>{
 if(modal.open||!live)return
 if(garden.replaying){if(e.key==='Escape')endReplay();return}
 if(e.key==='Escape'||e.key==='h')perform('hide')
 if('1234'.includes(e.key))setBrush(Number(e.key)-1)
 if(e.ctrlKey&&e.key==='z')perform('undo')
})
const pos=e=>({x:clamp(e.clientX/innerWidth),y:clamp(e.clientY/innerHeight)})
art.onpointerdown=e=>{
 if(!live||garden.replaying||modal.open||e.button>0)return
 art.setPointerCapture(e.pointerId);audio.start();garden.down(e.pointerId,pos(e),brush)
}
window.addEventListener('pointermove',e=>{
 if(!live)$('#emblem').style.transform='translate('+((e.clientX/innerWidth-.5)*17)+'px,'+((e.clientY/innerHeight-.5)*13)+'px)'
 else if(!modal.open)garden.move(e.pointerId,pos(e))
})
art.onlostpointercapture=art.onpointerup=art.onpointercancel=e=>garden.up(e.pointerId)
window.addEventListener('pagehide',leave)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){garden.stopInputs();if(camera.running()||loading)camera.closeCamera();audio.pause(true)}
 else{frame=performance.now();if(!garden.paused)audio.pause(false)}
})
function resize(){
 let ratio=Math.min(devicePixelRatio,innerWidth<700?1.6:2,Math.sqrt(3900000/(innerWidth*innerHeight)))
 horizon($('#pool'),innerWidth,innerHeight,ratio)
 art.width=Math.round(innerWidth*ratio);art.height=Math.round(innerHeight*ratio)
}
resize();addEventListener('resize',resize)
let lastMouse=0
for(const event of ['pointermove','pointerdown','keydown'])window.addEventListener(event,()=>{lastMouse=performance.now();stage.classList.remove('rest')})
function render(t){
 let delta=t-frame
 if(delta<(live?11:30)){requestAnimationFrame(render);return}
 frame=t;interval=.95*interval+.05*delta
 const slow=interval>40||innerWidth<600
 if(live&&!document.hidden){
 if(t-lastMouse>3800&&!stage.classList.contains('rest'))stage.classList.add('rest')
 if(!modal.open)garden.tick(delta)
 if(garden.replaying)$('progress').value=clamp(garden.time/garden.length)
 if(!modal.open)camera.pump(t,slow)
 }
 draw(art,{lids,drops:garden.drops,mirror:document.body.classList.contains('show'),w:innerWidth,h:innerHeight,now:t,clock:live?garden.time:t,events:live?garden.events:[],mode:live?garden.mode:0,home:!live,hands,eyes,hidden:live&&!prefs.visual,slow})
 requestAnimationFrame(render)
}
requestAnimationFrame(render)
