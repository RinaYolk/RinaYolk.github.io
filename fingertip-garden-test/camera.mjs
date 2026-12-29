import {Gestures} from './recognition.mjs'
const video=document.querySelector('#mirror')
export const config={face:false,pose:false,mirror:false,two:true}
let worker,stream,gen=0,tracker,busy=false,schedule=[],slot=0,ready=new Set(),callback,prev=0,timeout
export const running=()=>!!stream
export function closeCamera(){
 gen++;clearTimeout(timeout);worker?.terminate();worker=null
 stream?.getTracks().forEach(t=>t.stop());stream=null
 video.srcObject=null;document.body.classList.remove('show')
 tracker?.hands.forEach(h=>tracker.release(h));tracker?.resetFace();tracker?.resetPose()
 tracker=null;callback?.('hands',[]);busy=false;ready.clear()
 document.querySelector('#stopCam').hidden=true
}
export function display(){document.body.classList.toggle('show',!!stream&&config.mirror)}
function failure(msg){closeCamera();callback('fail',msg)}
export async function openCamera(send){
 closeCamera();callback=send;const turn=gen
 if(!navigator.mediaDevices?.getUserMedia)return failure('这里无法使用摄像头。请在 HTTPS 或本机地址打开，或直接用鼠标和触屏创作。')
 try{
 let feed=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false})
 if(turn!==gen){feed.getTracks().forEach(t=>t.stop());return}
 stream=feed;video.srcObject=stream
 stream.getVideoTracks()[0].onended=()=>{if(turn===gen)failure('摄像头已断开，可继续使用自由画布。')}
 document.querySelector('#stopCam').hidden=false
 await video.play();if(turn!==gen)return
 display();configure()
 }catch(err){
 if(turn===gen)failure(err.name==='NotAllowedError'?'没有获得摄像头权限。画面已关闭，可以直接用鼠标或触屏创作。':'摄像头未就绪或被占用，已切换至自由画布。')
 }
}
export function configure(){
 if(!stream)return
 // Replacing the worker also frees disabled face/pose models immediately.
 worker?.terminate();tracker?.hands.forEach(h=>tracker.release(h));ready.clear();busy=false
 tracker=new Gestures(callback);callback('hands',[])
 const targets=['hand',...(config.face?['face']:[]),...(config.pose?['pose']:[])]
 schedule=['hand',...targets,'hand',...(config.face?['face']:[])]
 let w=worker=new Worker('./worker.js')
 callback('tip','正在准备本机识别，仍可用鼠标或触屏。')
 clearTimeout(timeout);timeout=setTimeout(()=>{if(worker===w&&!ready.has('hand'))failure('模型加载超时，已关闭摄像头。可以使用自由画布。')},50000)
 w.onerror=()=>{if(w===worker)failure('动作识别未能启动。请试用新版 Chrome 或 Edge，也可以直接使用自由画布。')}
 w.onmessage=({data})=>{
 if(w!==worker)return
 if(data.loaded){
 ready.add(data.loaded)
 if(data.loaded==='hand')callback('tip','试着让拇指与食指轻轻相碰。')
 return
 }
 busy=false
 if(data.error){
 console.warn(data.detail)
 if(data.error==='hand')failure('手势模型无法运行，摄像头已关闭。可以直接使用自由画布。')
 else{config[data.error]=false;ready.delete(data.error);callback('tip','部分识别模型不可用，仍可以用手指创作。')}
 return
 }
 const vw=video.videoWidth,vh=video.videoHeight
 const k=Math.max(innerWidth/vw,innerHeight/vh)
 const ps=data.points.map(hand=>hand.map(({x,y,visibility})=>({x:.5+(.5-x)*vw*k/innerWidth,y:.5+(y-.5)*vh*k/innerHeight,visibility})))
 const t=performance.now()
 if(data.k==='hand')tracker.hand(config.two?ps:ps.slice(0,1),t,innerWidth/innerHeight)
 if(data.k==='face'&&config.face)tracker.face(ps[0],data.blend,t)
 if(data.k==='pose'&&config.pose)tracker.body(ps[0],t)
 }
 w.postMessage({targets,rev:1})
}
export async function pump(t,slow){
 if(!tracker||!stream)return
 tracker.stale(t)
 if(busy||!ready.size||video.readyState<2||t-prev<(slow?47:30))return
 const w=worker,keys=schedule.filter(key=>ready.has(key)),k=keys[slot++%keys.length]
 prev=t;busy=true
 try{
 const frame=await createImageBitmap(video)
 if(w!==worker){frame.close();return}
 w.postMessage({frame,k,t,rev:1},[frame])
 }catch{if(w===worker)failure('当前设备不支持本机画面分析，已切换到自由画布。')}
}
