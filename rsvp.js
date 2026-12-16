const get=id=>document.getElementById(id);
const key='espresso-night-d1-response';
const validId=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const validSerial=/^[\da-f]{12}$/i;
const write=record=>{try{localStorage.setItem(key,JSON.stringify(record))}catch{}};
function stored(){
  try{
    const data=JSON.parse(localStorage.getItem(key));
    if(data&&validId.test(data.id)&&typeof data.name==='string'&&['yes','no'].includes(data.decision))return data;
  }catch{}
}
function uuid(){
  if(crypto.randomUUID)return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,m=>{
    const n=crypto.getRandomValues(new Uint8Array(1))[0]&15;
    return (m==='x'?n:(n&3)|8).toString(16);
  });
}
export class Register{
  constructor(complete){
    this.form=get('register');
    this.sender=get('send');
    this.saved=stored();
    let pending;
    try{pending=localStorage.getItem(key+'-pending')}catch{}
    this.id=this.saved?.id||(validId.test(pending)?pending:uuid());
    this.complete=complete;
    if(this.saved){
      const f=this.form.elements;
      f.name.value=this.saved.name;f.decision.value=this.saved.decision;f.note.value=this.saved.note||'';
      this.sender.querySelector('span').textContent='تحديث الرد';
      this.message('ردّك محفوظ، تگدر تعدّله إذا تغيّر قرارك.');
    }
    this.form.addEventListener('submit',e=>{e.preventDefault();this.submit()});
    get('save').onclick=()=>{if(this.blob)this.module.downloadTicket(this.blob)};
    get('share').onclick=async()=>{
      if(!this.blob)return;
      try{
        const result=await this.module.shareTicket(this.blob);
        if(result==='downloaded')get('ticket-info').textContent='تم تنزيل التذكرة حتى تگدر تشاركها.';
      }catch{get('ticket-info').textContent='تعذرت المشاركة. احفظ التذكرة وشاركها من جهازك.'}
    };
    get('retry').onclick=()=>this.ticket(this.details);
    const pass=get('pass'),dialog=get('magnifier');
    pass.onclick=()=>{
      if(!this.blob)return;
      if(!dialog.showModal){this.module.downloadTicket(this.blob);return}
      const enlarged=dialog.querySelector('img');
      enlarged.src=pass.src;enlarged.alt=pass.alt;
      dialog.showModal();
      const viewport=enlarged.parentElement;
      viewport.scrollLeft=viewport.scrollWidth-viewport.clientWidth;
    };
    pass.onkeydown=e=>{
      if(['Enter',' '].includes(e.key)){e.preventDefault();pass.click()}
    };
    dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  }
  get admitted(){return this.saved?.decision==='yes'&&validSerial.test(this.saved?.serial)}
  message(text,error=false){get('feedback').textContent=text;get('feedback').classList.toggle('error',error)}
  async submit(){
    if(this.pending||document.body.classList.contains('stamping'))return;
    const fields=new FormData(this.form);
    const name=String(fields.get('name')||'').trim(),decision=fields.get('decision');
    if(!name||!/[^\p{Cf}\p{M}\s]/u.test(name)||!['yes','no'].includes(decision)){
      this.message('اكتب اسمك واختار ردّك.',true);get('name').focus();return;
    }
    const record={name,decision,note:String(fields.get('note')||'').trim(),id:this.id};
    this.pending=true;this.message('دا ينرسل ردّك…');
    const controls=Array.from(this.form.elements);
    controls.forEach(el=>el.disabled=true);
    try{localStorage.setItem(key+'-pending',this.id)}catch{}
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
    try{
      const res=await fetch('https://espresso-rsvp.dariwn2011el.workers.dev/api/rsvp',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(record),signal:controller.signal});
      const data=await res.json();
      if(!res.ok||data?.ok!==true||!validSerial.test(data.serial))throw Error();
      this.saved={...record,serial:data.serial};
      write(this.saved);
      this.sender.querySelector('span').textContent='تحديث الرد';
      this.message(decision==='yes'?'تم تأكيد حضورك. نلتقي بالكافيه!':'وصلنا اعتذارك. نتمنى نشوفك المرة الجاية.');
      this.revoke();this.complete(decision);
    }catch{this.message('ما قدرنا نحفظ الرد. جرّب مرة ثانية.',true)}
    finally{clearTimeout(timeout);this.pending=false;controls.forEach(el=>el.disabled=false)}
  }
  revoke(){
    this.generation=Symbol();
    if(this.url)URL.revokeObjectURL(this.url);
    this.url=this.blob=null;get('pass').hidden=true;
  }
  async ticket(details){
    if(!this.admitted)return;
    const {name,serial}=this.saved;
    const data={...details,name,serial};
    const version=JSON.stringify(data);
    if(this.blob&&this.version===version)return;
    this.details=details;this.revoke();
    const generation=this.generation;
    const status=get('ticket-info'),pass=get('pass');
    status.textContent='جاري تجهيز تذكرتك…';
    get('save').hidden=get('share').hidden=get('retry').hidden=true;
    try{
      const module=await import('./ticket.js');
      const blob=await module.createTicket(data);
      if(generation!==this.generation)return;
      this.module=module;this.blob=blob;this.version=version;
      this.url=URL.createObjectURL(blob);pass.src=this.url;
      pass.alt=[details.title,name,details.venue,details.date,details.time,serial].join('، ');
      pass.hidden=get('save').hidden=get('share').hidden=false;
      status.textContent='نلتقي بالكافيه!';
    }catch{
      if(generation!==this.generation)return;
      status.textContent='ردّك محفوظ. تعذّر تجهيز التذكرة.';get('retry').hidden=false;
    }
  }
}
