// โหมดปกติ: ทำให้ล็อกจอแล้วนับเวลา/เสียงต่อได้ และกู้รอบนั่งกลับมาถ้าแอปถูกระบบปิด
// 1) ถ้าระบบพักเสียงเองตอนจอดับ จะสั่งเล่นต่อ และไม่ถือว่าเป็นการกดหยุดของผู้ใช้
// 2) เก็บสถานะรอบนั่งไว้ในเครื่อง ถ้าแอปถูกฆ่าตอนจอดับ เปิดใหม่แล้วจะนับต่อจนครบเวลา
// 3) ย่อแอป/สลับแอป = หยุดนับ เฉพาะเมื่อเครื่องเคยรายงาน screenState='locked' จริง (Idle Detection บน Chrome Android)
(()=>{
const WAIT=2500,KEY='sati_lockdetect',SKEY='sati_session';
let det=null,starting=false,screenState='unknown',timer=0,hiddenAt=0,lastKill=0,lastSnap=0,lastSaved=-1;
const store=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
let proven=(()=>{try{return localStorage.getItem(KEY)==='1'}catch(e){return false}})();
const normalRun=()=>typeof run!=='undefined'&&!!run&&mode==='normal'&&!run.pre;
const remain=()=>Math.max(1,(run.end-Date.now())/1000);

// ---------- ล็อกจอ / ย่อแอป ----------
async function startDetector(){
 if(det||starting||!('IdleDetector' in window))return;
 starting=true;
 try{
  if(await IdleDetector.requestPermission()!=='granted'){starting=false;return}
  const d=new IdleDetector();
  d.addEventListener('change',()=>{
   screenState=d.screenState;
   if(screenState==='locked'){
    clearTimeout(timer);
    if(!proven){proven=true;store(KEY,'1')}
    resume(); // ถ้าเผลอหยุดไปก่อนสัญญาณล็อกจอมาถึง ให้กลับมานับต่อ
   }else if(screenState==='unlocked'&&document.hidden)arm()});
  await d.start({threshold:60000});
  screenState=d.screenState;det=d;
 }catch(e){}
 starting=false}

function arm(){
 if(!proven)return; // ยังไม่เคยเห็นสัญญาณล็อกจอ = ไม่หยุดนับเอง
 clearTimeout(timer);
 timer=setTimeout(()=>{if(document.hidden&&screenState!=='locked')pause()},WAIT)}

function pause(){
 if(!det||!proven||!normalRun()||run.paused)return;
 run.paused=true;run.away=true;
 run.last=Math.min(run.last||Date.now(),hiddenAt||Date.now()); // ไม่นับช่วงที่ออกจากแอป
 killAudio()}

function resume(){
 if(typeof run==='undefined'||!run||!run.away)return;
 tick();                  // ดันเวลาจบออกไปเท่าช่วงที่หยุด
 if(!run)return;          // tick อาจจบรอบไปแล้ว
 run.away=false;run.paused=false;
 playAudio(remain())}

// เสียงดับ/ถูกพักระหว่างที่ควรเล่นอยู่ (เช่น ตอนปลดล็อก) ให้เล่นต่อจากเวลาที่เหลือ
function revive(){
 if(normalRun()&&!run.paused&&(au.paused||au.ended||!au.src))playAudio(remain())}

document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hiddenAt=Date.now();if(det&&normalRun())arm()}
 else{clearTimeout(timer);resume();revive()}});

// ---------- กันระบบพักเสียงตอนจอดับ ----------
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

// ขออนุญาต (ต้องมาจากการกดปุ่ม) ตอนเริ่มนั่งโหมดปกติ
$('go').addEventListener('click',()=>{if(normalRun()){startDetector();snap()}});
try{restore()}catch(e){}
})();
