// Run one inference at a time. Never transfer a frame off this device.
let tasks={},lib,files,revision=0
async function configure({targets,rev}){
 revision=rev
 lib??=await import('./vision_bundle.mjs')
 files??=await lib.FilesetResolver.forVisionTasks(new URL('wasm',location.href).href)
 for(const k of Object.keys(tasks))if(!targets.includes(k)){tasks[k].close();delete tasks[k]}
 for(let k of targets){
 if(rev!==revision)return
 if(tasks[k])continue
 const [name,model,options]={
 hand:['HandLandmarker','hand_landmarker',{numHands:2,minHandDetectionConfidence:.43,minHandPresenceConfidence:.43,minTrackingConfidence:.45}],
 face:['FaceLandmarker','face_landmarker',{outputFaceBlendshapes:true}],
 pose:['PoseLandmarker','pose_landmarker_lite',{}]
 }[k]
 try{
 const task=await lib[name].createFromOptions(files,{baseOptions:{modelAssetPath:new URL(model+'.task',location.href).href,delegate:'CPU'},runningMode:'VIDEO',...options})
 if(rev!==revision){task.close();return}
 tasks[k]=task
 postMessage({loaded:k,rev})
 }catch(err){postMessage({error:k,detail:String(err),rev})}
 }
}
onmessage=async({data})=>{
 const {frame,k,t,rev}=data
 if(!frame){try{await configure(data)}catch(err){postMessage({error:'hand',detail:String(err),rev})}return}
 try{
 const r=tasks[k]?.detectForVideo(frame,t)
 postMessage({k,t,rev,points:r?.landmarks??r?.faceLandmarks??[],blend:r?.faceBlendshapes?.[0]?.categories??[]})
 }catch(err){postMessage({error:k,rev,detail:String(err)})}
 finally{frame.close()}
}
