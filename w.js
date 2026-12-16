import {buildPortal} from './p.js';
import {lightCandles} from './c.js';

const get=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const portrait=matchMedia('(max-aspect-ratio: 9/10)');
const phone=matchMedia('(max-aspect-ratio: 7/10)');
const compact=()=>innerWidth<760 || navigator.connection?.saveData;
const low=Boolean((navigator.deviceMemory&&navigator.deviceMemory<=2)||navigator.hardwareConcurrency<=2||navigator.connection?.saveData);
const gateName=()=>portrait.matches?'portrait':compact()?'gate-small':'gate';
const art={"clock":"c.webp","gate":"g.webp","gate-small":"m.webp","portrait":"p.webp","hall":"h.webp","hall-portrait":"v.webp","study":"s.webp","study-portrait":"t.webp","paper":"l.webp","seal":"w.webp"};
const artUrl=k=>art[k];
const cache=new Map();
const clamp=n=>Math.min(1,Math.max(0,n));
function smooth(n){n=clamp(n);return n*n*(3-2*n)}
export function imageAsset(key){
  if(cache.has(key))return cache.get(key);
  const job=new Promise(resolve=>{
    const image=new Image();
    const timer=setTimeout(()=>{cache.delete(key);resolve(null)},9000);
    image.onload=()=>{clearTimeout(timer);resolve(image)};
    image.onerror=()=>{clearTimeout(timer);cache.delete(key);resolve(null)};
    image.src=artUrl(key);
  });
  cache.set(key,job);return job;
}
export function entranceArt(){return imageAsset(gateName())}
const room=(key)=>key==='details'?'hall':'study';
const nameFor=key=>room(key)+(phone.matches?'-portrait':'');
function preload(...names){if(!navigator.connection?.saveData)names.forEach(imageAsset)}

export class World {
  constructor(){
    this.back=get('back');this.host=get('portal');this.world=get('world');
    this.sky=get('motes');this.ctx=this.sky.getContext('2d',{alpha:true});
    this.x=this.y=this.px=this.py=this.progress=this.time=0;
    this.frame=this.frame.bind(this);
    this.resize=this.resize.bind(this);
    this.resize();
    addEventListener('resize',this.resize);
    addEventListener('pointermove',e=>{
      this.px=2*e.clientX/innerWidth-1;
      this.py=1-2*e.clientY/innerHeight;
    },{passive:true});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)this.start()});
    reduced.addEventListener('change',()=>{if(this.scene==='gate')this.gate();this.resize();this.start()});
    this.flash=document.querySelector('.flare');
  }
  resize(){
    const w=this.w=innerWidth,h=this.h=innerHeight;
    const d=Math.min(low?1:1.6,devicePixelRatio||1,Math.sqrt(2150000/(w*h)));
    this.sky.width=Math.round(w*d);this.sky.height=Math.round(h*d);
    this.ctx?.setTransform(d,0,0,d,0,0);
    const count=low?28:Math.min(165,Math.floor(w*h/9000)+42);
    this.dust=Array.from({length:count},()=>[Math.random(),Math.random(),.22+Math.random()**3,Math.random()*6.28]);
    if(this.scene==='gate'&&this.artKey!==gateName())this.gate();
    else this.portal?.resize();
    if(this.scene&&this.scene!=='gate'&&this.roomKey!==nameFor(this.scene))this.setRoom(this.scene);
    this.start();
  }
  async gate(){
    const key=this.artKey=gateName(),tall=portrait.matches;
    let art=await imageAsset(key);
    if(!art)art=await imageAsset(key==='gate-small'?'gate':'gate-small');
    if(this.scene!=='gate'||this.artKey!==key)return;
    this.portal?.dispose();this.portal=null;
    if(!art){this.host.style.display='none';return}
    this.host.style.display='';
    this.portal=buildPortal(this.host,art,tall&&art.naturalWidth<art.naturalHeight,low||reduced.matches);
    this.draw();this.start();
  }
  async setRoom(key){
    const name=this.roomKey=nameFor(key);
    if(key==='details'&&this.lastRoom!==name)this.world.classList.add('waiting');
    let image=await imageAsset(name);
    if(!image&&name.endsWith('portrait'))image=await imageAsset(room(key));
    if(this.roomKey!==name)return;
    this.world.classList.toggle('portrait-set',!!image&&image.naturalWidth<image.naturalHeight);
    this.lastRoom=name;
    this.back.style.backgroundImage=image?'url("'+image.src+'")':'none';
    this.world.classList.toggle('missing',!image);
    this.world.classList.remove('waiting');
  }
  async sceneChange(scene){
    const from=this.scene;
    this.scene=scene;this.progress=0;this.time=0;this.schedule=0;this.burstStart=null;
    this.curtain?.remove();
    // Keep the previous room visible during the move through the cinema arch.
    if(!reduced.matches&&from&&from!=='gate'&&scene!=='gate'&&room(from)!==room(scene)){
      const veil=document.createElement('div');
      this.curtain=veil;
      veil.className='curtain';veil.style.backgroundImage=this.back.style.backgroundImage;
      this.back.after(veil);
      veil.addEventListener('animationend',()=>veil.remove(),{once:true});
    }
    this.stopCandles?.();this.stopCandles=null;
    this.flash.style.opacity=0;
    if(scene==='gate'){
      await this.gate();
      if(this.scene!=='gate')return;
      this.setRoom('envelope');preload('seal');
    }else{
      this.portal?.dispose();this.portal=null;this.host.replaceChildren();
      this.setRoom(scene);
      if(['clock','details'].includes(scene))this.stopCandles=lightCandles(get('candles'));
      if(scene==='envelope'||scene==='letter')preload(nameFor('details'),'paper','seal');
      if(scene==='details')preload('clock');
      if(scene==='clock')preload('paper','seal');
    }
    this.start();this.draw();
  }
  start(){
    if(!this.raf&&!document.hidden){this.last=performance.now();this.raf=requestAnimationFrame(this.frame)}
  }
  frame(now){
    this.raf=0;
    if(document.hidden)return;
    if(now-this.last>=(low?31:14)||reduced.matches){
      this.time+=Math.min(.099,(now-this.last)/1000);this.last=now;
      this.x+=.045*(this.px-this.x);this.y+=.045*(this.py-this.y);
      if(this.schedule)this.progress=clamp((now-this.schedule)/3400);
      this.draw();
    }
    if(!reduced.matches)this.raf=requestAnimationFrame(this.frame);
  }
  unlock(){this.schedule=performance.now();this.start()}
  burst(){this.burstStart=this.time}
  draw(){
    let t=this.time,x=this.x,y=this.y;
    if(reduced.matches){t=x=y=0}
    const p=this.progress,swing=smooth((p-.15)/.63);
    const dolly=smooth((p-.22)/.775)**2;
    const glow=smooth(p/.25);
    if(this.portal){
      this.portal.draw({time:t,x,y,swing,dolly,glow});
      this.flash.style.opacity=String(Math.sin(p*Math.PI)**2*.85);
    }
    if(this.scene!=='gate'||p>0){
      const z=this.scene==='ending'?1.14+smooth(t/18)*.21:this.scene==='gate'?.83+.19*smooth(p):1.02+.025*smooth(t/14);
      if(this.scene!=='details')this.back.style.transform='translate3d('+(x*-.35)+'%,'+((this.scene==='ending'?7:0)+y*.32)+'%,0) scale('+z+')';
      else this.back.style.transform='';
    }
    const ctx=this.ctx,w=this.w,h=this.h;
    if(!ctx)return;
    ctx.clearRect(0,0,w,h);
    for(const [u,v,d,a] of this.dust){
      const progress=(v+t*d*.03)%1;
      const px=w*u+Math.sin(a+t*.52)*18+d*x*8;
      const py=h*(1-progress)+d*y*8;
      const bright=(.65+.32*Math.sin(t*1.7+a))*Math.sin(progress*Math.PI);
      const r=.5+d*1.25;
      ctx.fillStyle='rgba(255,160,42,'+bright*.13+')';
      ctx.beginPath();ctx.arc(px,py,r*3.2,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='rgba(255,209,118,'+bright+')';
      ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();
      if(d>1.11&&bright>.6){
        ctx.fillStyle='rgba(255,224,161,'+bright*.72+')';ctx.fillRect(px-.55,py-4*r,1.1,8*r);ctx.fillRect(px-2.3*r,py-.45,4.6*r,.9);
      }
    }
    const b=this.burstStart==null?2:(t-this.burstStart)/1.65;
    const phase=p>0?p:b;
    if(phase<=0||phase>=1||reduced.matches)return;
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<165;i++){
      const a=i*2.4+phase*3.5,d=.5+.49*Math.sin(i*32.641);
      const r=(.023+phase**1.5*(d+.18))*Math.min(w,h);
      const x=w*.5+Math.cos(a)*r,y=h*(p>0?.51:.64)+Math.sin(a)*r-phase*75;
      ctx.fillStyle='rgba(255,171,67,'+(1-phase)*.85+')';
      ctx.beginPath();ctx.arc(x,y,.8+d*1.7,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='rgba(248,126,24,'+(1-phase)*.15+')';
      ctx.beginPath();ctx.arc(x,y,3+d*4,0,Math.PI*2);ctx.fill();
    }
    ctx.globalCompositeOperation='source-over';
  }
}
