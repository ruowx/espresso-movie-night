import {World,entranceArt} from './w.js';
import {Register} from './rsvp.js';
import {Soundtrack} from './a.js';
import {mountClock} from './t.js';

const $=id=>document.getElementById(id);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const world=new World(),sound=new Soundtrack(),register=new Register(saved);
const timeZone='Asia/Baghdad';
const soundKey='espresso-film-night-sound';
let muted=false,playing=false,scene,timer,cleanup,details;
let record=JSON.parse($('event-data').textContent);
try{muted=localStorage.getItem(soundKey)==='false'}catch{}
const scenes=['gate','envelope','letter','details','clock','rsvp','ticket','ending'];
const panel=key=>$(key==='clock'?'timepiece':key);
function renderData(){
  const {film,date,venue,startsAt,mapUrl}=record;
  const title='ليلة '+film;
  const at=new Date(startsAt||date+'T12:00:00Z');
  details={title,film,venue,date:new Intl.DateTimeFormat('ar-IQ-u-nu-arab',{dateStyle:'full',timeZone}).format(at),
    time:startsAt?new Intl.DateTimeFormat('ar-IQ-u-nu-arab',{hour:'numeric',minute:'2-digit',hour12:true,timeZone}).format(at)+' بتوقيت بغداد':'الساعة تُحدد لاحقًا'};
  for(const [k,v] of Object.entries(details))document.querySelectorAll('[data-'+k+']').forEach(el=>el.textContent=v);
  $('title').textContent=title;
  document.title=title+' | '+venue;
  if(mapUrl)try{
    const map=new URL(mapUrl);
    if(map.protocol==='https:'){$('map').hidden=false;$('map').href=map.href}
  }catch{}
}
function setSound(on){
  playing=on;
  const label=on?'كتم الصوت':'تشغيل الصوت';
  $('sound').setAttribute('aria-pressed',on);
  $('sound').setAttribute('aria-label',label);
  $('sound').title=label;
}
function activate(){
  if(playing||muted)return;
  setSound(true);
  sound.enable().then(ok=>{
    if(!ok&&!muted){
      setSound(false);$('alert').textContent='الصوت غير متاح حاليًا';$('alert').hidden=false;
      setTimeout(()=>$('alert').hidden=true,3000);
    }
  });
}
$('sound').onclick=()=>{
  muted=playing;
  if(muted){sound.mute();setSound(false)}else activate();
  try{localStorage.setItem(soundKey,String(!muted))}catch{}
};
if(document.fullscreenEnabled&&document.documentElement.requestFullscreen){
  $('full').hidden=false;
  $('full').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch{$('full').hidden=true}
  };
  document.addEventListener('fullscreenchange',()=>{
    const text=document.fullscreenElement?'إنهاء ملء الشاشة':'ملء الشاشة';
    $('full').setAttribute('aria-label',text);$('full').title=text;
  });
}
function toggle(open){
  $('chapters').hidden=!open;
  $('menu').setAttribute('aria-expanded',open);
}
$('menu').onclick=()=>toggle($('chapters').hidden);
document.addEventListener('click',e=>{
  if(!e.target.closest('#menu,#chapters'))toggle(false);
  const link=e.target.closest('[data-go]');
  if(link)go(link.dataset.go);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!$('chapters').hidden){toggle(false);$('menu').focus()}
    else if(document.body.classList.contains('moving'))go(scene==='gate'?'envelope':'letter');
  }
});
function refreshNav(){
  document.querySelector('#chapters [data-go=ticket]').hidden=!register.admitted;
  $('myreply').textContent=register.admitted?'تذكرتي':register.saved?'تعديل الرد':'تأكيد الحضور';
  $('myreply').dataset.go=register.admitted?'ticket':'rsvp';
  $('farewell').textContent=register.saved?.decision==='no'?'نتمنى نشوفك المرة الجاية.':'نلتقي بـ'+details.venue;
}
function go(key,historyMode='push'){
  if(!scenes.includes(key))key='gate';
  if(key==='ticket'&&!register.admitted)key='rsvp';
  const prior=scene;
  scene=key;
  if($('magnifier').open)$('magnifier').close();
  const url=key==='gate'?location.pathname+location.search:'#'+key;
  if(historyMode==='push'&&prior!==key)history.pushState({},'',url);
  clearTimeout(timer);cleanup?.();cleanup=null;toggle(false);
  document.body.classList.remove('moving','stamping');
  document.body.dataset.scene=key;
  $('menu').hidden=key==='gate';$('skip').hidden=!['gate','envelope'].includes(key);
  $('open').disabled=$('enter').disabled=false;
  $('send').disabled=!!register.pending;
  for(const k of scenes)panel(k).hidden=k!==key;
  for(const btn of $('chapters').children){
    if(btn.dataset.go===key)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current');
  }
  $('stage').scrollTop=0;
  if(prior)panel(key).querySelector('h1,h2')?.focus({preventScroll:true});
  if(key==='ticket')register.ticket(details);
  if(key==='clock')cleanup=mountClock($('clock'),record);
  if(playing&&['details','clock','ending'].includes(key))sound.play(key==='details'?'hall':key);
  return world.sceneChange(key);
}
window.onpopstate=()=>go(location.hash.slice(1),'pop');
$('enter').onclick=()=>{
  $('enter').disabled=true;activate();
  if(playing&&!motion.matches)sound.play('unlock');
  if(motion.matches){go('envelope');return}
  document.body.classList.add('moving');world.unlock();
  timer=setTimeout(()=>go('envelope'),3400);
};
$('open').onclick=()=>{
  $('open').disabled=true;
  if(playing&&!motion.matches)sound.play('letter');
  if(motion.matches){go('letter');return}
  document.body.classList.add('moving');world.burst();
  timer=setTimeout(()=>go('letter'),1730);
};
function saved(decision){
  refreshNav();
  if(scene!=='rsvp')return;
  if(playing)sound.play('confirm');
  world.burst();document.body.classList.add('stamping');
  timer=setTimeout(()=>go(decision==='yes'?'ticket':'ending'),motion.matches?0:1150);
}

async function init(){
  const loading=$('load');
  let finished=0;
  const jobs=[
    document.fonts?.load('700 52px "Noto Naskh Arabic"','ليلة هاري بوتر'),
    document.fonts?.load('500 18px "Noto Sans Arabic"','الدعوة'),
    location.hash&&location.hash!=='#gate'?world.setRoom(location.hash.slice(1)):entranceArt()
  ];
  await Promise.allSettled(jobs.map(job=>Promise.resolve(job).finally(()=>{
    const pct=Math.floor(++finished*100/jobs.length);
    loading.querySelector('progress').value=pct;
    loading.querySelector('output').textContent=pct+'%';
  })));
  renderData();refreshNav();
  await go(location.hash.slice(1),'initial');
  loading.hidden=true;
  document.body.classList.add('ready');
}
init().catch(()=>{renderData();$('load').hidden=true;document.body.classList.add('ready');go('details','initial')});
