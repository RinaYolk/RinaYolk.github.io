// Spatial selection is a view over the recorded timeline. The original never gets cut.
export const inside=(e,range)=>e.x>=range.lo&&e.x<=range.hi
export function plantsIn(events,clock,range={lo:0,hi:1}){
 return events.filter(e=>e.type==='plant'&&e.kind!==7&&e.t<=clock&&inside(e,range))
}
export function excerpt(record,range,clock=Infinity){
 const plants=plantsIn(record.events,clock,range)
 if(!plants.length)return null
 const ids=new Set(plants.map(e=>e.g))
 const origins=new Set(plants.map(e=>e.source).filter(Boolean))
 const water=new Set(record.events.filter(e=>e.type==='growth'&&ids.has(e.target)).map(e=>e.g))
 const active=record.events.filter(e=>{
 if(e.type==='plant')return plants.includes(e)
 if(e.type==='growth')return ids.has(e.target)
 if(e.type==='text'||e.type==='pose')return false
 return ids.has(e.g)||e.type==='volume'||e.type==='blow'&&origins.has(e.g)||water.has(e.g)&&['note','rain'].includes(e.type)
 })
 const selected=active.filter(e=>e.type!=='volume')
 const start=selected.reduce((a,e)=>Math.min(a,e.t),Infinity)
 const finish=selected.reduce((a,e)=>Math.max(a,e.t+(e.d||1600)),0)
 const first=active.findLast(e=>e.type==='volume'&&e.t<start)
 const events=structuredClone(active.filter(e=>e.type!=='volume'||e.t>=start&&e.t<=finish))
 if(first)events.unshift({...first,t:start,from:first.value})
 let length=1500
 for(const e of events){
 e.t-=start
 if(e.end!=null)e.end-=start
 for(const p of e.points||[])if(p.t!=null)p.t-=start
 if(e.type==='rain'&&e.targets)e.targets=e.targets.filter(t=>inside(t,range))
 length=Math.max(length,e.end||0,e.t+(e.d||({hug:9900,blow:5200,rain:2700,harvest:4600}[e.type]||1580)))
 }
 return {events,length,mode:0,range}
}
// Dwell only when tracking is continuous. Each change begins a new preview.
export class Dwell{
 reset(){this.start=null;this.point=null;this.last=0}
 track(point,now,ms=950,slop=.048){
 if(!point){this.reset();return 0}
 if(!this.point||now-this.last>260||point.length!==this.point.length||
 point.some((n,i)=>Math.abs(n-this.point[i])>slop)){
 this.start=now;this.point=point
 }
 this.last=now
 return Math.min(1,(now-this.start)/ms)
 }
}
export function accompaniment(record,at,key){
 const out=[]
 for(const e of record.events){
 if(e.type!=='note'&&e.type!=='plant'&&e.type!=='chord')continue
 const g=key+'-'+e.g
 if(e.type==='plant'){
 out.push({type:'echo',g,op:key,x:e.x,y:e.y,t:at+e.t,seed:e.seed})
 }else if(e.type==='note')out.push({...e,g,op:key,t:e.t+at,id:key+'-'+e.id,v:e.v*.68,reply:false})
 else out.push({...e,g,op:key,t:e.t+at})
 }
 return out
}
