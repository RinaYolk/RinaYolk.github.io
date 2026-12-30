import {Gestures} from './recognition.mjs'
const video=document.querySelector('#mirror')
export const config={face:false,pose:false,mirror:false,two:true}
let workers=[],stream,gen=0,tracker,callback,timeout,listening=false
export function setListening(on){
 listening=!!on
 tracker?.setListening(listening)
}
function dispose(){
 clearTimeout(timeout)
 workers.forEach(lane=>lane.worker.terminate());workers=[]
 tracker?.hands.forEach(h=>tracker.release(h));tracker?.resetFace();tracker?.resetPose()
 tracker=null;callback?.('hands',[])
}
export const running=()=>!!stream
export function closeCamera(){
 gen++;dispose()
 stream?.getTracks().forEach(t=>t.stop());stream=null
 video.srcObject=null;document.body.classList.remove('show')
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
 dispose()
 tracker=new Gestures(callback)
 tracker.setListening(listening)
 callback('tip','正在准备本机识别，仍可用鼠标或触屏。')
 // Give short blinks their own stream of fresh frames, independent of the heavier pose task.
 startLane(config.pose?['hand','pose']:['hand'])
 if(config.face)startLane(['face'])
 timeout=setTimeout(()=>{if(!workers[0]?.ready.has('hand'))failure('模型加载超时，已关闭摄像头。可以使用自由画布。')},60000)
}
function startLane(targets){
 let w=new Worker('./worker.js'),ready=new Set()
 const lane={worker:w,ready,busy:false,slot:0,prev:0,lastFrame:-1,targets}
 workers.push(lane)
 w.onerror=()=>{if(workers.includes(lane))failure('动作识别未能启动。请试用新版 Chrome 或 Edge，也可以直接使用自由画布。')}
 w.onmessage=({data})=>{
 if(!workers.includes(lane))return
 if(data.loaded){
 ready.add(data.loaded)
 if(data.loaded==='hand')callback('tip','试着把右手放在下方的微光里。')
 return
 }
 lane.busy=false
 if(data.error){
  console.warn(data.detail)
 if(data.error==='hand')failure('手势模型无法运行，摄像头已关闭。可以直接使用自由画布。')
 else{config[data.error]=false;ready.delete(data.error);callback('tip','部分识别模型不可用，仍可以用手指创作。')}
 return
 }
 const vw=video.videoWidth,vh=video.videoHeight
 const k=Math.max(innerWidth/vw,innerHeight/vh)
 const ps=data.points.map(hand=>hand.map(({x,y,visibility})=>({x:.5+(.5-x)*vw*k/innerWidth,y:.5+(y-.5)*vh*k/innerHeight,visibility})))
 const t=data.t,aspect=innerWidth/innerHeight
 if(data.k==='hand')tracker.hand(ps,t,aspect,data.sides,!config.two)
 if(data.k==='face'&&config.face)tracker.face(ps[0],data.blend,t,aspect)
 if(data.k==='pose'&&config.pose)tracker.body(ps[0],t,aspect)
 }
 w.postMessage({targets,rev:1})
}
export async function pump(t,slow){
 if(!tracker||!stream)return
 tracker.stale(t)
 if(video.readyState<2)return
 for(let lane of workers){
 const {targets,ready}=lane
 const every=targets[0]==='face'?(slow?36:24):(slow?32:22)
 if(lane.busy||!ready.size||video.currentTime===lane.lastFrame||t-lane.prev<every)continue
 const k=ready.has('pose')&&lane.slot++%3===1?'pose':targets[0]
 if(!ready.has(k))continue
 lane.prev=t;lane.lastFrame=video.currentTime;lane.busy=true
 capture(lane,k,t)
 }
}
async function capture(lane,k,t){
 try{
 const frame=await createImageBitmap(video)
 if(!workers.includes(lane)){frame.close();return}
 lane.worker.postMessage({frame,k,t,rev:1},[frame])
 }catch{if(workers.includes(lane))failure('当前设备不支持本机画面分析，已切换到自由画布。')}
}
