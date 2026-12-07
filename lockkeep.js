// โหมดปกติ: ล็อกจอ = นับเวลาต่อ / ย่อแอปหรือมีแอปซ้อน = หยุดนับ (เฉพาะเมื่อเครื่องแยกล็อกจอได้จริง)
// ค่าเริ่มต้นคือ "นับต่อเสมอ" จะเริ่มหยุดนับตอนย่อแอปก็ต่อเมื่อเครื่องนี้เคยรายงาน screenState='locked' จริงแล้ว
// (ใช้ Idle Detection API บน Chrome Android) ถ้าไม่เคยรายงาน ก็ทำงานเหมือนเดิม เสียงไม่ถูกตัดตอนล็อกจอ
(()=>{
const WAIT=2500,KEY='sati_lockdetect';
let det=null,starting=false,screenState='unknown',timer=0,hiddenAt=0;
let proven=(()=>{try{return localStorage.getItem(KEY)==='1'}catch(e){return false}})();
const normalRun=()=>typeof run!=='undefined'&&!!run&&mode==='normal'&&!run.pre;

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
    if(!proven){proven=true;try{localStorage.setItem(KEY,'1')}catch(e){}}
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
 playAudio(Math.max(1,(run.end-Date.now())/1000))}

document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hiddenAt=Date.now();if(det&&normalRun())arm()}
 else{clearTimeout(timer);resume()}});

// ขออนุญาต (ต้องมาจากการกดปุ่ม) ตอนเริ่มนั่งโหมดปกติ
$('go').addEventListener('click',()=>{if(normalRun())startDetector()});
})();
