// โหมดปกติ: ล็อกจอ = นับเวลาต่อ / ย่อแอปหรือมีแอปซ้อน = หยุดนับ
// เบราว์เซอร์แยกสองกรณีนี้ไม่ได้จาก visibilitychange (ทั้งคู่เป็น hidden เหมือนกัน)
// จึงใช้ Idle Detection API (Chrome บน Android) ซึ่งบอก screenState = 'locked' / 'unlocked'
// ถ้าเครื่องไม่รองรับหรือไม่อนุญาต จะไม่หยุดนับเอง (ทำงานเหมือนเดิม)
(()=>{
const WAIT=2000; // รอสัญญาณ "ล็อกจอ" ก่อนตัดสินว่าเป็นการย่อแอป (มิลลิวินาที)
let det=null,starting=false,screenState='unknown',timer=0,hiddenAt=0;
const normalRun=()=>typeof run!=='undefined'&&!!run&&mode==='normal'&&!run.pre;

async function startDetector(){
 if(det||starting||!('IdleDetector' in window))return;
 starting=true;
 try{
  if(await IdleDetector.requestPermission()!=='granted'){starting=false;return}
  const d=new IdleDetector();
  d.addEventListener('change',()=>{
   screenState=d.screenState;
   // ปลดล็อกแล้วแต่แอปยังอยู่เบื้องหลัง (เช่น ปลดล็อกไปหน้าโฮม) = ไม่ได้อยู่ในแอป ให้หยุดนับ
   if(screenState==='unlocked'&&document.hidden)arm();
   if(screenState==='locked')clearTimeout(timer)});
  await d.start({threshold:60000});
  screenState=d.screenState;det=d;
 }catch(e){}
 starting=false}

function arm(){clearTimeout(timer);timer=setTimeout(()=>{if(document.hidden&&screenState!=='locked')pause()},WAIT)}

function pause(){
 if(!det||!normalRun()||run.paused)return;
 run.paused=true;run.away=true;
 run.last=Math.min(run.last||Date.now(),hiddenAt||Date.now()); // ไม่นับช่วงที่ออกจากแอป
 killAudio()}

function resume(){
 if(typeof run==='undefined'||!run||!run.away)return;
 tick();                       // ดันเวลาจบออกไปเท่าช่วงที่หยุด
 if(!run)return;               // tick อาจจบรอบไปแล้ว
 run.away=false;run.paused=false;
 playAudio(Math.max(1,(run.end-Date.now())/1000))}

document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hiddenAt=Date.now();if(det&&normalRun())arm()}
 else{clearTimeout(timer);resume()}});

// ขออนุญาต (ต้องมาจากการกดปุ่ม) ตอนเริ่มนั่งโหมดปกติ
$('go').addEventListener('click',()=>{if(normalRun())startDetector()});
})();
