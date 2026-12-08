// โหมดปกติ: ล็อกจอ ย่อแอป หรือสลับแอป = นับเวลาและเสียงต่อเสมอ ไม่หยุด
// 1) คำสั่ง pause/stop จากระบบ (แถบสื่อ) ตอนนั่งโหมดปกติ จะถูกเมิน หยุดรอบได้เฉพาะปุ่ม "หยุด" ในแอป
// 2) ถ้าระบบพักเสียงเอง จะสั่งเล่นต่อ  3) เก็บสถานะรอบไว้ กู้ได้ถ้าแอปถูกระบบปิด
// 4) เปิดบันทึกตรวจสอบโดยใส่ #debug ท้ายที่อยู่เว็บ  5) อัปเดตแอปอัตโนมัติเมื่อมีเวอร์ชันใหม่ (รอจนจบรอบนั่ง)
(()=>{
const SKEY='sati_session',LKEY='sati_log';
let lastKill=0,lastSnap=0,lastSaved=-1,lastTick=0,logs=[],panel=null;
const store=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
store('sati_lockdetect');
try{logs=JSON.parse(localStorage.getItem(LKEY)||'[]')}catch(e){}

// ---------- บันทึกตรวจสอบ ----------
function paint(){
 try{
  if(location.hash!=='#debug'){if(panel)panel.hidden=true;return}
  if(!panel){panel=document.createElement('div');
   panel.style.cssText='position:fixed;left:0;right:0;bottom:0;max-height:45vh;overflow:auto;background:rgba(0,0,0,.88);color:#9f9;font:11px/1.45 monospace;padding:6px;z-index:99999;white-space:pre-wrap';
   panel.onclick=()=>{logs=[];store(LKEY);paint()};document.body.appendChild(panel)}
  panel.hidden=false;panel.textContent='[บันทึกตรวจสอบ แตะเพื่อล้าง]\n'+logs.join('\n');panel.scrollTop=panel.scrollHeight}catch(e){}}
function log(m){
 try{const d=new Date(),p=n=>String(n).padStart(2,'0');
  logs.push(p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds())+' '+m);
  if(logs.length>60)logs.shift();store(LKEY,JSON.stringify(logs));paint()}catch(e){}}
addEventListener('hashchange',paint);
const caller=()=>((new Error().stack||'').split('\n').slice(3,5).map(s=>s.trim().replace(/https?:\/\/[^ )]*\//g,'')).join(' < '));

const normalRun=()=>typeof run!=='undefined'&&!!run&&typeof mode!=='undefined'&&mode==='normal'&&!run.pre;
const remain=()=>Math.max(1,(run.end-Date.now())/1000);
const mediaPlaying=()=>{try{navigator.mediaSession.playbackState='playing'}catch(e){}};

// เสียงดับ/ถูกพักระหว่างที่ควรเล่นอยู่ ให้เล่นต่อจากเวลาที่เหลือ
function revive(){
 try{if(normalRun()&&!run.paused&&(au.paused||au.ended||!au.src)){log('revive audio');playAudio(remain())}}catch(e){}}

try{document.addEventListener('visibilitychange',()=>{
 log(document.hidden?'หน้าจอถูกซ่อน':'หน้าจอแสดง');
 if(!document.hidden){try{if(normalRun())tick()}catch(e){}revive()}})}catch(e){}

// ---------- ครอบฟังก์ชันเดิม ----------
try{if(typeof killAudio==='function'){const _k=killAudio;
 killAudio=function(){lastKill=Date.now();return _k.apply(this,arguments)}}}catch(e){}
try{if(typeof stop==='function'){const _s=stop;
 stop=function(){store(SKEY);lastTick=0;log('stop() < '+caller());return _s.apply(this,arguments)}}}catch(e){}
function snap(){
 if(!normalRun())return;
 const n=Date.now();
 if(run.saved===lastSaved&&n-lastSnap<3000)return;
 lastSaved=run.saved;lastSnap=n;
 store(SKEY,JSON.stringify({s:run.start,e:run.end,v:run.saved||0,t:n}))}
try{if(typeof tick==='function'){const _t=tick;
 tick=function(){
  const n=Date.now();
  if(lastTick&&n-lastTick>3000)log('แอปหยุดทำงานไป '+Math.round((n-lastTick)/1000)+' วินาที');
  lastTick=n;
  const r=_t.apply(this,arguments);snap();return r}}}catch(e){}

// ---------- เสียงถูกพักโดยระบบ ----------
try{
 au.addEventListener('pause',()=>{
  log('audio pause (paused='+au.paused+')');
  if(!normalRun()||run.paused)return;
  setTimeout(()=>{
   if(normalRun()&&!run.paused&&au.paused&&!au.ended&&au.src&&Date.now()-lastKill>1500){log('audio resume');au.play().catch(()=>{})}
  },300)});
 ['play','playing'].forEach(t=>au.addEventListener(t,mediaPlaying));
 au.addEventListener('ended',()=>log('audio ended'));
 au.addEventListener('error',()=>log('audio error'));
}catch(e){}
try{setInterval(()=>{if(normalRun())mediaPlaying()},5000)}catch(e){}

// ---------- คำสั่ง pause/stop จากแถบสื่อ ----------
function sysAction(name){
 if(!normalRun()){if(typeof userStop==='function')userStop();return} // โหมดจัดอันดับ/ไม่ได้นั่ง: ทำเหมือนเดิม
 log('เมินคำสั่ง '+name+' จากระบบ hidden='+document.hidden);
 mediaPlaying();
 try{if(au.paused&&au.src&&!au.ended)au.play().catch(()=>{})}catch(e){}}
try{['pause','stop'].forEach(a=>navigator.mediaSession.setActionHandler(a,()=>sysAction(a)))}catch(e){}

// ---------- กู้รอบนั่งหลังแอปถูกปิด ----------
function restore(){
 if(typeof run!=='undefined'&&run)return;
 if(![typeof playAudio,typeof render,typeof breathe,typeof tick].every(t=>t==='function'))return;
 if(typeof mode==='undefined'||mode!=='normal')return;
 let S=null;try{S=JSON.parse(localStorage.getItem(SKEY)||'null')}catch(e){}
 if(!S)return;
 if(!(S.e>Date.now()+1000)){store(SKEY);return}
 run={start:S.s,end:S.e,saved:S.v||0,last:Date.now()};
 log('กู้รอบนั่ง เหลือ '+Math.round((S.e-Date.now())/1000)+' วินาที');
 $('choose').hidden=true;$('feel').hidden=true;$('go').textContent='หยุด';
 run.id=setInterval(tick,250);
 playAudio(remain());
 const ev=['pointerdown','touchstart','keydown'];
 const f=()=>{ev.forEach(t=>removeEventListener(t,f,true));if(normalRun()&&au.paused)playAudio(remain())};
 ev.forEach(t=>addEventListener(t,f,true));
 render();breathe();tick()}

// ---------- อัปเดตแอปอัตโนมัติ ----------
// เช็กเวอร์ชันใหม่ตอนเปิดแอป/กลับเข้าแอป/ทุก 30 นาที แล้วรีโหลดให้เอง เฉพาะตอนไม่ได้นั่ง
try{if('serviceWorker' in navigator){
 const had=!!navigator.serviceWorker.controller;
 let pending=false,reloaded=false;
 const idle=()=>!(typeof run!=='undefined'&&run);
 const reloadIfReady=()=>{if(pending&&!reloaded&&idle()){reloaded=true;log('มีเวอร์ชันใหม่ รีโหลดแอป');setTimeout(()=>location.reload(),300)}};
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had){pending=true;log('พบเวอร์ชันใหม่');reloadIfReady()}});
 setInterval(reloadIfReady,5000);
 const check=()=>{try{navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{})}catch(e){}};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
 setInterval(check,30*60*1000);
 check();
}}catch(e){}

try{$('go').addEventListener('click',()=>{if(normalRun()){log('เริ่มนั่ง');snap()}})}catch(e){}
try{restore()}catch(e){log('restore error '+e.message)}
log('lockkeep v8 พร้อม');
})();
