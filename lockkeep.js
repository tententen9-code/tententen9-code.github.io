// โหมดปกติ: ล็อกจอหรือสลับแอป = นับเวลาและเสียงต่อ ไม่หยุด
// 1) ถ้าระบบพักเสียงเองตอนจอดับ/ย่อแอป จะสั่งเล่นต่อ และไม่ถือว่าเป็นการกดหยุดของผู้ใช้
// 2) เก็บสถานะรอบนั่งไว้ในเครื่อง ถ้าแอปถูกระบบปิดกลางรอบ เปิดใหม่แล้วจะนับต่อจนครบเวลา
// (ตัดระบบตรวจจับล็อกจอ/หยุดนับเมื่อย่อแอปออกแล้ว)
(()=>{
const SKEY='sati_session';
let lastKill=0,lastSnap=0,lastSaved=-1;
const store=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
store('sati_lockdetect'); // ล้างค่าเก่าจากเวอร์ชันก่อน
const normalRun=()=>typeof run!=='undefined'&&!!run&&mode==='normal'&&!run.pre;
const remain=()=>Math.max(1,(run.end-Date.now())/1000);

// เสียงดับ/ถูกพักระหว่างที่ควรเล่นอยู่ (เช่น ตอนปลดล็อก/กลับเข้าแอป) ให้เล่นต่อจากเวลาที่เหลือ
function revive(){
 if(normalRun()&&!run.paused&&(au.paused||au.ended||!au.src))playAudio(remain())}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){tick();revive()}});

// ---------- กันระบบพักเสียง ----------
const _kill=killAudio;
killAudio=function(){lastKill=Date.now();return _kill.apply(this,arguments)}; // การพักที่แอปสั่งเอง

au.addEventListener('pause',()=>{
 if(!normalRun()||run.paused)return;
 setTimeout(()=>{
  if(normalRun()&&!run.paused&&au.paused&&!au.ended&&au.src&&Date.now()-lastKill>1500)au.play().catch(()=>{})
 },300)});
['play','playing'].forEach(t=>au.addEventListener(t,()=>{try{navigator.mediaSession.playbackState='playing'}catch(e){}}));

// ปุ่ม pause จากระบบตอนแอปอยู่เบื้องหลัง (โหมดปกติ) = ไม่จบรอบ ให้เล่นต่อ
// อยากหยุดให้เปิดแอปแล้วกด "หยุด" (ปุ่ม stop ในแถบแจ้งเตือนยังใช้ได้)
try{navigator.mediaSession.setActionHandler('pause',()=>{
 if(typeof run!=='undefined'&&run&&mode==='normal'&&document.hidden){au.play().catch(()=>{})}
 else userStop()})}catch(e){}

// ---------- เก็บ/กู้สถานะรอบนั่ง ----------
const _stop=stop;
stop=function(){store(SKEY);return _stop.apply(this,arguments)}; // จบรอบ/กดหยุดจริง = ลบสถานะ

function snap(){
 if(!normalRun())return;
 const n=Date.now();
 if(run.saved===lastSaved&&n-lastSnap<3000)return;
 lastSaved=run.saved;lastSnap=n;
 store(SKEY,JSON.stringify({s:run.start,e:run.end,v:run.saved||0,t:n}))}
const _tick=tick;
tick=function(){const r=_tick.apply(this,arguments);snap();return r};

function restore(){
 if(typeof run!=='undefined'&&run)return;
 let S=null;try{S=JSON.parse(localStorage.getItem(SKEY)||'null')}catch(e){}
 if(!S)return;
 if(mode!=='normal')return;
 if(!(S.e>Date.now()+1000)){store(SKEY);return} // เลยเวลาแล้ว ไม่กู้
 run={start:S.s,end:S.e,saved:S.v||0,last:Date.now()};
 $('choose').hidden=true;$('feel').hidden=true;$('go').textContent='หยุด';
 run.id=setInterval(tick,250);
 playAudio(remain()); // อาจถูกเบราว์เซอร์ห้ามเล่นเอง ถ้าถูกห้ามจะเล่นตอนแตะหน้าจอครั้งแรก
 const ev=['pointerdown','touchstart','keydown'];
 const f=()=>{ev.forEach(t=>removeEventListener(t,f,true));if(normalRun()&&au.paused)playAudio(remain())};
 ev.forEach(t=>addEventListener(t,f,true));
 render();breathe();tick()}

$('go').addEventListener('click',()=>{if(normalRun())snap()});
try{restore()}catch(e){}
})();
