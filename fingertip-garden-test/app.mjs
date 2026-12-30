import {background,names} from './landscapes.mjs'
import {Guide,titleSprite} from './guide.mjs'
import {excerpt,accompaniment,inside} from './listen.mjs'
import {draw,portrait,clamp} from './art.mjs'
import {Garden,words} from './garden.mjs'
import {icon,decorate} from './icons.mjs'
import * as audio from './sound.mjs'
import * as camera from './camera.mjs'
const {config}=camera,{scores,prefs}=audio
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],action=k=>$('[data-a="'+k+'"]')
const art=$('#art'),modal=$('dialog'),home=$('#home'),stage=$('#play'),tip=$('#tip')
const labels=['Do','Re','Mi','Fa','Sol']
const scenes={scene:'lake',color:'#183a41',photo:null}
const instruments={p:'钢琴',h:'竖琴',g:'木吉他',b:'八音盒',f:'长笛'}
let coach,clip,backLayer=[],serial=0,sceneToken=0
let lids=null,live=false,brush=0,hands=[],tipTimer,frame=0,interval=16,preReplay,fromShelf=false,records=[],chosen,loading=false,savedAt=-1,opening=false
let garden
garden=new Garden(ui)
coach=new Guide(garden,{
 mute:enabled=>camera.setListening(enabled||garden.replaying),
 before:()=>{garden.stopInputs();garden.cancelEcho();garden.phrase=[];ui('clearTip')},
 play:range=>{
 const record=garden.snapshot()
 const take=range?excerpt(record,range,garden.time):record
 if(take&&take.events.some(e=>e.type==='note'))replay(take)
 else say('把开过的花也框进来吧。',2100)
 },
 sample:plant=>{
 const notes=garden.events.filter(e=>e.type==='note'&&e.g===plant.g&&!e.reply&&e.t<=garden.time)
 const e=notes.find(e=>e.lead)||notes[0]
 if(e)audio.play({...e,id:'listen-'+(++serial),d:Math.min(2700,e.d)})
 }
})
function ui(kind,value){
 if(kind==='end')endReplay()
 if(kind==='mode'){
 decorate($('#song'),'songs',scores[value].name)
 decorate(action('night'),garden?.night?'sun':'night','')
 }
 if(kind==='tip')say(value)
 if(kind==='volume'){syncSound();if(prefs.words)say('音量  '+value+'%',850,.35,.2)}
 if(kind==='text'&&prefs.words&&!modal.open&&(!coach.step||value.key==='hug')&&!coach.active)say(words[value.key],4100,value.x,value.y)
 if(kind==='clearTip')tip.classList.remove('on')
}
function say(msg,ms=4800,x=.5,y=.17){
 if(!msg)return
 clearTimeout(tipTimer);tip.textContent=msg;tip.style.left=clamp(x,.32,.68)*100+'%';tip.style.top=clamp(y,.14,.78)*100+'%'
 if(innerWidth<800)tip.style.left='50%'
 tip.classList.add('on');tipTimer=setTimeout(()=>ui('clearTip'),ms)
}
function setBrush(j){brush=j;all('#tools .note').forEach((b,i)=>b.classList.toggle('selected',i===j))}
function btn(a,title,cls='',i=''){return '<button class="'+cls+'" data-a="'+a+'">'+icon(i)+title+'</button>'}
function option(a,i,title,hint,selected=false){return btn(a,'<span>'+title+'<small>'+hint+'</small></span>','option'+(selected?' active':''),i)}
function check(name,title,obj=prefs){return '<label>'+title+'<input type="checkbox" data-key="'+name+'" '+(obj[name]?'checked':'')+'></label>'}
const row=(...args)=>'<div class="row">'+args.join('')+'</div>'
function sheet(title,html){
 garden.stopInputs();ui('clearTip');if(coach.active)coach.end()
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
 '<h3>摄像头识别范围</h3>'+check('two','同时识别双手 · 关闭后单手可演奏',config)+check('face','面部动作 · 眨眼、张嘴与吹气',config)+check('pose','身体动作 · 拥抱自己（双肩入镜）',config)+
 '<p>默认仅识别手部。画面只在本机分析，不录制、不上传，也不会使用麦克风。</p>'+
 (camera.running()?row(btn('toggleMirror',config.mirror?'隐藏真实影像':'显示真实影像'),btn('stop','关闭摄像头')):''))
}
function sound(){
 sheet('声音与画面','<label>音量<input aria-label="音量" type="range" data-slider="volume" value="'+prefs.volume+'"></label>'+check('ambient','林间风声')+check('drum','打击乐')+check('reply','停下时，让花园回应旋律')+check('words','偶尔浮现的文字')+check('visual','显示植物与光影')+row(btn('mute',prefs.volume?'全部静音':'打开声音'),btn('only','纯音乐'),btn('visual','纯视觉'))+row(btn('close','完成','primary')))
}
function guide(){
 sheet('魔法图鉴',
 '<h3>让手先靠近土地</h3><p>右手比 1 到 5，弹出 Do、Re、Mi、Fa、Sol。拇指轻捏食指往上提，花跟着音符一起升高。左掌上下移调音量，左手握拳换乐器。</p>'+
 '<p>用鼠标或触屏时，点下方音名或按数字键选音，再按住画布上拉。点乐器名换音色。</p>'+
 '<h3>风、月亮和雨</h3><p>双手挥出风浪。两手指尖与拇指相接，围成圆圈切换昼夜。双手同时握拳半秒清空，松开后可撤销。</p>'+
 '<p>开启面部动作后，眨眼浇花，张嘴唤蝶，收拢嘴唇吹蒲公英，手从嘴边移开可引导飞行。开启身体动作后，让双肩和手肘入镜，交叉双臂搭住对侧肩头，抱抱自己。</p>'+
 '<h3>聆听花园</h3><p>把手掌停在星芽下方，或轻触它。靠近一朵花试听，双手划出范围并停稳，或左右拖选后松开。继续托住星芽，就能听整座花园。</p>'+
 row(btn('teach','重看引导','','leaf'),btn('close','知道了','primary')))
}
function scenery(){
 const entry=(k,title)=>btn('bg-'+k,'<canvas data-scene="'+k+'"></canvas><span>'+title+'</span>',(!config.mirror||!camera.running())&&scenes.scene===k?'active':'')
 sheet('花园的背景','<div class="scenes">'+Object.entries(names).filter(([k])=>k!=='photo'||scenes.photo).map(([k,name])=>entry(k,name)).join('')+
 btn('upload',icon('scene')+'选择图片')+'</div><input type="file" id="upload" accept="image/jpeg,image/png,image/webp,image/avif" hidden>'+
 '<div class="row">'+btn(camera.running()?'switchVideo':'camera',camera.running()&&config.mirror?'隐藏真实影像':'镜中花园','','camera')+
 '<label class="tint">素色<input type="color" value="'+scenes.color+'"></label></div>'+
 '<label>地面高度<input type="range" aria-label="地面高度" min="0" max="30" data-slider="floor" value="'+Math.round((1-garden.ground)*100)+'"></label>'+
 '<small>换背景会保留花和音乐。图片只在本机本次体验中使用，保存画面会包含所选背景，不含摄像头影像。</small>'+
 row(btn('close','完成','primary')))
 all('[data-scene]').forEach(c=>background(c,180,88,1,{...scenes,scene:c.dataset.scene}))
 $('#upload').onchange=async e=>{
 const f=e.target.files[0]
 if(!f)return
 const token=++sceneToken
 try{
 if(!['image/jpeg','image/png','image/webp','image/avif'].includes(f.type)||f.size>25*1024*1024)throw Error()
 const bitmap=await createImageBitmap(f)
 if(token!==sceneToken||!modal.open||!$('#upload')){bitmap.close();return}
 scenes.photo?.close();scenes.photo=bitmap;chooseScene('photo');scenery()
 }catch{if(token===sceneToken)sheet('图片没有打开','<p>请选择 25 MB 以内的 JPG、PNG、WebP 或 AVIF 图片。</p>'+row(btn('scene','重新选择')))}
 }
}
function chooseScene(k){
 if(!Object.hasOwn(names,k))return
 config.mirror=false;camera.display()
 scenes.scene=k;resize()
}
function switchInstrument(){
 const name=garden.cycleInstrument()
 decorate(action('instrument'),'instrument',name)
 action('instrument').title='切换音色 · '+name
 if(prefs.words)say(name,1300)
}
let restoreTimer,quietUntil=0
function hideRestore(){
 clearTimeout(restoreTimer);$('#restore').hidden=true
}
function clearCanvas(){
 if(!garden.clearCanvas())return
 coach.reset(false);savedAt=-1;quietUntil=performance.now()+900
 ui('clearTip');hideRestore()
 if(!stage.classList.contains('quiet')&&prefs.words){
 $('#restore').hidden=false
 restoreTimer=setTimeout(hideRestore,6500)
 }
}
function receive(k,...a){
 if(k==='fail'){loading=false;sheet('继续用自由画布','<p>'+a[0]+'</p>'+row(btn('mouse','鼠标或触屏创作','primary')));return}
 if(k==='lids'){lids=a[0];return}
 if(k==='hands'){
 hands=a[0]
 if(live&&!garden.replaying&&!modal.open&&!document.hidden&&prefs.visual)coach.hands(hands,performance.now())
 return
 }
 if(k==='tip'){loading=false;if(!a[0].startsWith('试着'))say(a[0],7800);else ui('clearTip');return}
 if(k==='up'){garden.up(a[0]);coach.up();return}
 if(!live||garden.replaying||modal.open||document.hidden||coach.active)return
 if(k==='clear'){clearCanvas();return}
 if(performance.now()<quietUntil)return
 if(k==='volume')garden.volume(a[0])
 if(k==='instrument')switchInstrument()
 if(k==='breeze')garden.breeze(a[0])
 if(k==='digit'){
 const [n,p]=a
 coach.cue(p,'hand')
 if(coach.step==='ground'||coach.step==='seed'&&n!==1)return
 setBrush(n-1);coach.plant(garden.digit(n,p),'hand')
 }
 if(k==='down'){
 const p=a[1]
 coach.cue(p,'hand')
 if(coach.step==='ground')return
 coach.down(p);coach.plant(garden.down(...a),'hand')
 }
 if(k==='move'){
 if(!garden.strokes.has('R')&&coach.step==='seed'&&a[1].y>=coach.floor-.115){
 coach.down(a[1]);coach.plant(garden.down('R',a[1]),'hand')
 }
 garden.move(...a);if(garden.strokes.has('R'))coach.move(a[1])
 }
 if(k==='cast'){
 if(a[0]==='rain'&&['ground','seed','pull','stretch'].includes(coach.step))return
 if(a[0]==='hug'){ui('clearTip');coach.skip()}
 if(a[0]==='rain')coach.water()
 garden.magic(a[0],a[1])
 }
}
function reset(mode=0,record){
 hideRestore();quietUntil=0;garden.reset(mode,record);savedAt=-1;stage.classList.remove('quiet')
 coach.reset(!record&&!mode&&prefs.words&&prefs.visual)
}

function showStage(){
 live=true;stage.hidden=false;home.hidden=true;document.body.classList.add('live')
}
function enter(mode){
 if(opening)return
 close();if(!garden.paused)audio.start()
 if(!live){
 opening=true;reset();resize();home.classList.add('opening')
 setTimeout(()=>{showStage();opening=false;home.classList.remove('opening')
 resize()
 },580)
 }
 if(mode==='mouse'){camera.closeCamera();loading=false;config.mirror=false;if(live&&!garden.replaying&&prefs.words&&!coach.step)say('按住、移动，再轻轻松开。');return}
 config.mirror=mode==='mirror'
 if(camera.running()){camera.display();return}
 loading=true;say('请在浏览器中选择是否允许摄像头。',18000);camera.openCamera(receive)
}
function leave(){
 hideRestore();garden.beforeClear=null;camera.closeCamera();loading=false;garden.stopInputs();audio.stop();live=false;stage.hidden=true;home.hidden=false
 document.body.classList.remove('live');stage.classList.remove('listening','quiet');$('#player').hidden=true
 preReplay=null;fromShelf=false;ui('clearTip');hands=[];config.mirror=false;clip=null;backLayer=[]
 garden.replaying=false;coach.reset(false);sceneToken++;scenes.photo?.close();scenes.photo=null;scenes.scene='lake';garden.ground=1;resize()
}
function replay(record,from=false){
 if(!record.events.length){say('先种下一朵花，就能回放了。');return}
 close();audio.start();garden.stopInputs();garden.cancelEcho();garden.phrase=[]
 fromShelf=from
 preReplay=from?null:{...garden}
 clip=record.range?record:null
 const keep=savedAt
 backLayer=[]
 if(clip){
 const keepPlants=garden.events.filter(e=>e.type==='plant'&&e.t<=garden.time&&(e.kind===7||!inside(e,clip.range)))
 const ids=new Set(keepPlants.map(e=>e.g))
 backLayer=[...keepPlants,...garden.events.filter(e=>e.type==='growth'&&ids.has(e.target)&&e.t<=garden.time)].map(e=>({...e,t:-15000}))
 if(garden.night)backLayer.push({type:'night',on:true,t:-5000,x:.775,y:.249})
 }
 showStage()
 if(from){
 garden.ground=clamp(record.ground??1,.7,1)
 chooseScene(record.scene||'lake')
 if(record.color){scenes.color=record.color;resize()}
 }
 reset(record.mode,record);savedAt=keep;garden.replaying=true;camera.setListening(true)
 stage.classList.add('listening');$('#player').hidden=false;action('join').hidden=!clip
 decorate(action('pause'),'pause','暂停');$('progress').value=0
 ui('clearTip')
}
function endReplay(join=false){
 if(!garden.replaying)return
 audio.pause(false);audio.silence();stage.classList.remove('listening');$('#player').hidden=true
 garden.replaying=false;garden.paused=false;ui('clearTip');backLayer=[]
 if(fromShelf){leave();library();return}
 if(preReplay){
 const ground=garden.ground
 Object.assign(garden,preReplay,{ground});ui('mode',garden.mode);preReplay=null
 if(join&&clip){
 const key='part-'+Date.now()
 const events=accompaniment(clip,garden.time+350,key)
 garden.history.push(key)
 garden.queue=garden.queue.slice(garden.seq).concat(events).sort((a,b)=>a.t-b.t);garden.seq=0
 savedAt=-1;say('这段旋律会再响起一次，随时加入吧。',3500)
 }
 }
 clip=null;coach.reset(false);coach.dockLatch=hands.length===1;coach.x=coach.dock.x;coach.y=coach.dock.y;quietUntil=performance.now()+550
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
 background(canvas,w,h,1,cover?{}:scenes)
 if(cover){ctx.fillStyle='#0e173369';ctx.fillRect(0,0,w,h)}
 if(cover){let f=document.createElement('canvas');portrait(f,garden.signature());ctx.drawImage(f,80,80,1040,1040)}
 else{
 const layer=document.createElement('canvas');layer.width=w;layer.height=h
 draw(layer,{w:innerWidth,h:innerHeight,clock:garden.time,now:performance.now(),events:garden.events,mode:garden.mode,hands:[],eyes:0,ground:garden.ground,mirror:scenes.scene!=='lake',transparent:scenes.scene==='clear'})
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
 if(a==='scene')return scenery()
 if(a.startsWith('bg-')){chooseScene(a.slice(3));return scenery()}
 if(a==='upload')return $('#upload').click()
 if(a==='switchVideo'){config.mirror=!config.mirror;camera.display();return scenery()}
 if(a==='skip')coach.skip()
 if(a==='teach'){close();coach.reset();prefs.words=true;prefs.visual=true}
 if(a==='hear'){if(coach.listening)coach.api.play();else coach.hear()}
 if(a==='whole')coach.api.play()
 if(a==='back')coach.end()
 if(a==='join')endReplay(true)
 if(a==='instrument')switchInstrument()
 if(a.startsWith('brush')){setBrush(+a.slice(5));close()}
 if(a==='nature')sheet('花间小动作','<p>用触屏或鼠标也可以唤起这些变化。</p>'+row(btn('cast-gust','风浪','','leaf'),btn('cast-blow','吹蒲公英','','star'))+row(btn('cast-fly','蝴蝶','','fly'),btn('cast-hug','拥抱自己','','hug'))+row(btn('harvest','收获花朵','','harvest')))
 if(a.startsWith('cast-')){close();coach.skip();garden.magic(a.slice(5))}
 if(['rain','night','hug','harvest'].includes(a)){
 close();if(a==='rain')coach.water();else coach.skip()
 garden.magic(a,a==='rain'&&lids?{x:.5,y:.5,lids}:undefined)
 }
 if(a==='songs')sheet('选择旋律',scores.map((s,j)=>option('mode'+j,j?'songs':'leaf',s.name,s.title+(j?' · 触碰发光的花苞':''),j===garden.mode)).join(''))
 if(a.startsWith('mode')){
 let index=+a.slice(4)
 const run=()=>{close();reset(index);if(index)say('触碰发光的花苞，按自己的节奏来。')}
 if(garden.events.length||garden.queue.length)confirmBox('换一首旋律？','未保存的创作将会清空。','更换',run);else run()
 }
 if(a==='hide'){coach.skip();coach.end();stage.classList.toggle('quiet');ui('clearTip')}
 if(a==='restore'){garden.restoreCanvas();hideRestore();ui('clearTip')}
 if(a==='undo'){garden.undo();coach.skip();hideRestore();ui('clearTip')}
 if(a==='save')saveForm()
 if(a==='more')sheet('花园选项',option('scene','scene','花园的背景','切换风景、镜像或选取本机图片')+option('nature','leaf','花间小动作','风浪、拥抱、蒲公英与蝴蝶')+option('songs','songs','旋律花园','跟着花苞奏出一首歌')+option('png','flower','保存当前画面','下载不含相机影像的图片')+row(btn('full','全屏'),btn('hideAll','隐藏界面'),btn('clear','清空画布'))+'<p><a href="LICENSES.txt" target="_blank" rel="noopener">素材与许可</a></p>')
 if(a==='hideAll'){close();perform('hide')}
 if(a==='clear')confirmBox('清空画布？','已保存的种子会保留。','清空',clearCanvas)
 if(a==='exit')confirmBox('离开花园？',(garden.events.length&&savedAt!==garden.events.length?'没有保存的部分将会消失。':'')+(prefs.words?'希望你能带走一点这里的安静。':''),'离开',leave)
 if(a==='replay'){garden.stopInputs();replay(garden.snapshot())}
 if(a==='pause'){garden.paused=!garden.paused;audio.pause(garden.paused);decorate(action('pause'),garden.paused?'play':'pause',garden.paused?'继续':'暂停')}
 if(a==='end')endReplay()
 if(a==='png'||a==='portrait')exportImage(a==='portrait')
 if(a==='commit'){
 let r={...garden.snapshot(),ground:garden.ground,scene:scenes.scene==='photo'?'lake':scenes.scene,color:scenes.color,id:Date.now(),name:$('#name').value.trim()||'未命名的花园',memo:$('#memo').value.trim()}
 action('commit').disabled=true
 store('readwrite',s=>s.add(r)).then(()=>{savedAt=garden.events.length;close();say('种子已保存在「我的花园」。')}).catch(()=>sheet('种子没有保存成功','<p>本机存储不可用或空间不足。可以先导出创作数据。</p>'+row(btn('export','导出数据'))))
 chosen=r
 }
 if(a.startsWith('item'))detail(records[+a.slice(4)])
 if(a==='listen')replay(chosen,true)
 if(a==='duet'){audio.start();close();showStage();garden.ground=chosen.ground??1;scenes.color=chosen.color||scenes.color;chooseScene(chosen.scene||'lake');reset(chosen.mode,chosen);say('过去的花园正在生长，随时都可以加入。')}
 if(a==='export')download(new Blob([JSON.stringify(chosen)],{type:'application/json'}),'Fingertip-Garden-'+chosen.id+'.json')
 if(a==='delete')confirmBox('删除这颗种子？','删除后无法恢复，其他作品会保留。','删除',async()=>{try{await store('readwrite',s=>s.delete(chosen.id));library()}catch{say('删除未成功。')}})
}
$('#tools').innerHTML=btn('instrument','<span>'+instruments.p+'</span>','','instrument')+
 labels.map((k,i)=>btn('brush'+i,k,'note')).join('')+btn('rain','','','rain')+btn('nature','','','leaf')
 all('[data-a]').filter(b=>!b.closest('#tools')&&b.id!=='sprite').forEach(b=>decorate(b))
 all('#tools button').forEach((b,i)=>{b.title=['切换音色',...labels,'露珠','花间小动作'][i];b.setAttribute('aria-label',b.title)})
 setBrush(0)
document.addEventListener('click',e=>{let b=e.target.closest('[data-a]');if(b)perform(b.dataset.a);else if(e.target===modal)close()})
document.addEventListener('input',e=>{
 let key=e.target.dataset.key
 if(e.target.dataset.slider==='volume'){prefs.volume=+e.target.value;syncSound()}
 if(e.target.dataset.slider==='floor')garden.ground=1-e.target.value/100
 if(e.target.type==='color'){scenes.color=e.target.value;chooseScene('plain');background($('[data-scene=plain]'),180,88,1,scenes)}
 if(!key)return
 if(key in config){config[key]=e.target.checked;if(camera.running())camera.configure()}
 else{prefs[key]=e.target.checked;syncSound();if(!prefs.words)ui('clearTip');if(!prefs.reply)garden.cancelEcho()}
})
document.addEventListener('keydown',e=>{
 if(modal.open||!live)return
 if(garden.replaying){if(e.key==='Escape')endReplay();return}
 if(e.key==='Escape'&&coach.listening)return coach.end()
 if(e.key==='Escape'||e.key==='h')perform('hide')
 if(/^[1-5]$/.test(e.key))setBrush(Number(e.key)-1)
 if(e.ctrlKey&&e.key==='z')perform('undo')
})
const pos=e=>({x:clamp(e.clientX/innerWidth),y:clamp(e.clientY/innerHeight)})
art.onpointerdown=e=>{
 if(!live||garden.replaying||modal.open||e.button>0)return
 art.setPointerCapture(e.pointerId);audio.start()
 const p=pos(e)
 if(coach.pointerDown(p,e.pointerId))return
 coach.cue(p,'pointer')
 if(coach.step==='ground')return
 coach.down(p);coach.plant(garden.down(e.pointerId,p,brush),'pointer')
}
window.addEventListener('pointermove',e=>{
 if(!live)$('#emblem').style.transform='translate('+((e.clientX/innerWidth-.5)*17)+'px,'+((e.clientY/innerHeight-.5)*13)+'px)'
 else if(!modal.open&&!garden.replaying){
 const p=pos(e)
 coach.pointerMove(p,e.pointerId)
 if(coach.active)return
 if(art.hasPointerCapture(e.pointerId)&&coach.step==='ground'){
 coach.cue(p,'pointer')
 if(coach.step==='seed'){coach.down(p);coach.plant(garden.down(e.pointerId,p,brush),'pointer')}
 }
 garden.move(e.pointerId,p)
 if(garden.strokes.has(e.pointerId))coach.move(p)
 }
})
art.onlostpointercapture=art.onpointerup=art.onpointercancel=e=>{
 if(!garden.replaying)coach.pointerUp(pos(e),e.pointerId,e.type!=='pointerup')
 garden.up(e.pointerId);coach.up()
 if(e.pointerType==='touch')coach.pointer=null
}
window.addEventListener('pagehide',leave)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){garden.stopInputs();if(camera.running()||loading)camera.closeCamera();audio.pause(true)}
 else{frame=performance.now();if(!garden.paused)audio.pause(false)}
})
function resize(){
 let ratio=Math.min(devicePixelRatio,innerWidth<700?1.6:2,Math.sqrt(3900000/(innerWidth*innerHeight)))
 background($('#pool'),innerWidth,innerHeight,ratio,live?scenes:undefined)
 document.body.classList.toggle('custom',live&&scenes.scene!=='lake')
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
 if(!modal.open&&!garden.replaying)camera.pump(t,slow)
 }
 const visibleHands=hands.filter(h=>t-h.t<370)
 draw(art,{lids,drops:garden.drops,mirror:document.body.classList.contains('show')||live&&scenes.scene!=='lake',transparent:live&&scenes.scene==='clear',w:innerWidth,h:innerHeight,now:t,clock:live?garden.time:t,events:live?backLayer.length?backLayer.concat(garden.events):garden.events:[],mode:live?garden.mode:0,home:!live,hands:garden.replaying?[]:visibleHands,eyes:0,hidden:live&&!prefs.visual,slow,selection:coach.range,ground:garden.ground})
 if(!live)titleSprite(t,opening)
 else coach.paint(art,t,visibleHands,camera.running()||loading,config.face,prefs.words,!prefs.visual||stage.classList.contains('quiet'),modal.open||document.hidden)
 requestAnimationFrame(render)
}
requestAnimationFrame(render)
