// MIDI numbers in scientific pitch notation. Recording and score credits in LICENSES.txt
export const scores=[
 ['自由花园','自由创作',''],
 ['星夜花园','小星星','1155665 4433221 5544332 5544332 1155665 4433221'],
 ['晨光草地','欢乐颂','334554321123322 334554321123211 22312343123432120 334554321123211'],
 ['月光小径','Au clair de la lune','111232 13221 111232 13221 222288 21780 111232 13221'],
 ['春日花田','两只老虎 · Frère Jacques','1231 1231 345 345 565431 565431 101 101']
].map(([name,title,notes])=>({name,title,notes:Array.from(notes.replaceAll(' ',''),d=>[55,60,62,64,65,67,69,59,57][d])}))
export const scale=[48,50,52,55,57,60,62,64,67,69,72,74,76,79,81]
export const chords=[[48,55,64,71],[45,52,60,67],[41,48,57,64],[43,50,60,62],[40,47,55,62],[50,57,60,65]]
export function choose(n,prev=0){
 let best=Infinity,idx=0
 chords.forEach((ch,i)=>{
 let score=(ch.some(p=>(p-n)%12===0)?0:10)+(i===prev?2.3:0)+Math.abs(ch[0]-chords[prev][0])*.24
 if(ch.some(p=>Math.abs(p-n)===1))score+=4
 if(score<best){idx=i;best=score}
 })
 return idx
}
const pitches={g:[48,53,57,60,65,69,72],p:[45,48,51,54,57,60,63,66,69,72,75],h:[48,55,59,69,72],f:[60,72,84],b:[79,84,91,96],m:[72,79,83],c:[36,47,57,60],d:[60]}
const level={p:.54,h:.48,f:.27,b:.16,m:.38,c:.23,d:.35,g:.48}
const cache=new Map(),active=new Map()
let ctx,output,wet,air,echo,backing,wind,epoch=0
export const prefs={volume:65,ambient:true,drum:true,reply:true,words:true,visual:true}
let rush=0
export function breeze(amount){
 if(!ctx||Math.abs(amount-rush)<.028&&amount!==0||rush===amount)return
 rush=amount;air.gain.setTargetAtTime(prefs.ambient?wind*(1+2.1*rush):0,ctx.currentTime,.11)
}
export function adjust(){
 if(!ctx)return
 output.gain.setTargetAtTime(prefs.volume/100,ctx.currentTime,.045)
 air.gain.setTargetAtTime(prefs.ambient?wind*(1+2.1*rush):0,ctx.currentTime,.2)
}
export function hush(v=1){
 if(ctx){wind=.064*v;adjust();wet.gain.setTargetAtTime(v,ctx.currentTime,.33)}
}
export function fadeReply(){if(ctx)echo.gain.setTargetAtTime(0,ctx.currentTime,.13)}
// Keep recorded dynamics on a separate bus, independent of live duets and master mute.
export function expression(value=1){
 if(ctx)backing.gain.setTargetAtTime(Math.max(0,Math.min(1,value)),ctx.currentTime,.05)
}
function load(name){
 if(!cache.has(name))cache.set(name,fetch('audio/'+name+'.mp3').then(r=>{if(!r.ok)throw Error(name);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>{cache.delete(name);return null}))
 return cache.get(name)
}
export function start(){
 if(ctx){ctx.resume();return}
 ctx=new AudioContext({latencyHint:'interactive'})
 output=ctx.createGain();wet=ctx.createGain();air=ctx.createGain();echo=ctx.createGain()
 air.gain.value=0;output.gain.value=prefs.volume/100
 const comp=ctx.createDynamicsCompressor()
 comp.threshold.value=-18;comp.ratio.value=5;comp.attack.value=.005;comp.release.value=.32
 backing=ctx.createGain();backing.connect(wet)
 wet.connect(output);echo.connect(wet);air.connect(output);output.connect(comp).connect(ctx.destination)
 const noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate),data=noise.getChannelData(0)
 let x=0
 for(let i=0;i<data.length;i++){x=x*.985+(Math.random()-.5)*.067;data[i]=x*Math.min(1,i/1500,(data.length-i)/1500)}
 const src=ctx.createBufferSource();src.buffer=noise;src.loop=true;src.connect(air);src.start()
 const reverb=ctx.createConvolver(),imp=ctx.createBuffer(2,ctx.sampleRate*2,ctx.sampleRate)
 for(let c=0;c<2;c++){let a=imp.getChannelData(c);for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*(1-i/a.length)**3}
 reverb.buffer=imp;let send=ctx.createGain();send.gain.value=.18;wet.connect(reverb).connect(send).connect(output)
 hush();ctx.resume()
 for(let name of ['p60_5','p72_5','p48_5','g60','h59','f72','b79','m72','c47','d60'])load(name)
 for(let [i,keys] of Object.entries(pitches))for(let k of keys){load(i+k+(i==='p'?'_5':''));if(i==='p'&&k>=57)load(i+k+'_8')}
}
export async function play(e,offset=0,recorded=false){
 if(!ctx||(!prefs.drum&&e.i==='d'))return
 let {i,n,v,d,id,pan}=e,j=i,token=epoch
 let root=pitches[j].reduce((a,b)=>Math.abs(b-n)<Math.abs(a-n)?b:a)
 const buf=await load(j+root+(j==='p'?v>.79&&root>=57?'_8':'_5':''))
 if(!ctx||epoch!==token||!buf||active.has(id))return
 let t=ctx.currentTime,rate=2**((n-root)/12),len=Math.min(d/1000,buf.duration/rate)-offset
 if(len<.015)return
 if(active.size>=20)release(active.keys().next().value,.1)
 let src=ctx.createBufferSource(),env=ctx.createGain(),pos=ctx.createStereoPanner()
 pos.pan.value=pan||0
 src.buffer=buf;src.playbackRate.value=rate
 let dest=recorded?backing:e.reply?echo:wet
 if(e.reply&&!recorded)echo.gain.setTargetAtTime(1,t,.03)
 let tone=ctx.createBiquadFilter();tone.frequency.value=({g:1650,b:3700,m:4600,d:1600}[i]||7400)
 src.connect(tone).connect(env).connect(pos).connect(dest)
 const peak=v*level[i],attack=Math.min(len*.28,i==='c'?.35:i==='f'?.105:.009)
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(peak,t+attack)
 env.gain.setTargetAtTime(0,t+Math.max(attack,len*(i==='g'?.2:.62)),Math.min(.36,len*.125))
 active.set(id,{env,src,peak})
 src.onended=()=>{if(active.get(id)?.src===src)active.delete(id);src.disconnect();tone.disconnect();env.disconnect();pos.disconnect()}
 src.start(t,offset*rate);src.stop(t+len+.04)
}
export function release(id,f=.38){
 let a=active.get(id);if(!a)return
 let t=ctx.currentTime
 a.env.gain.cancelScheduledValues(t);a.env.gain.setTargetAtTime(0,t,f*.24)
 a.src.stop(t+f);active.delete(id)
}
export function silence(){epoch++;rush=0;for(let id of active.keys())release(id,.055);hush();expression()}
export function pause(paused){if(ctx)paused?ctx.suspend():ctx.resume()}
export function stop(){rush=0;if(ctx){epoch++;active.clear();ctx.close();ctx=null}}
