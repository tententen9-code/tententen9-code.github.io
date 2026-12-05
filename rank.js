// ระบบแรงค์: ส่งขึ้นออนไลน์เฉพาะชื่อเล่นและคะแนน (บันทึกความรู้สึกไม่ถูกส่ง)
(()=>{
const el=id=>document.getElementById(id);
const V='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
const ROUND=7; // จำนวนวันต่อรอบของโหมดจัดอันดับ
const dayKey=d=>d.toLocaleDateString('en-CA');
const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return dayKey(d)};
const read=k=>{try{return JSON.parse(localStorage.getItem(k))?.days||{}}catch(e){return{}}};
const get=k=>{try{return localStorage.getItem(k)||''}catch(e){return''}};
const set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
function normalStat(){const d=Object.values(read('sati')).filter(x=>x.m>0);
 return{score:d.reduce((a,x)=>a+x.m,0),days:d.length,last:d.length?Object.keys(read('sati')).filter(k=>read('sati')[k].m>0).sort().at(-1):''}}
// นาทีรวมของรอบปัจจุบัน: นับวันที่นั่งติดต่อกัน ครบ 7 วันแล้ววันที่ 8 เริ่มรอบใหม่ ขาด 1 วันก็เริ่มใหม่
function roundStat(){const days=read('sati_rank'),sat=n=>days[ago(n)]?.m>0;
 const start=sat(0)?0:sat(1)?1:-1;if(start<0)return{score:0,days:0,last:''};
 let len=0;while(sat(start+len))len++;
 const pos=(len-1)%ROUND+1;
 if(start===1&&pos===ROUND)return{score:0,days:0,last:''}; // รอบเมื่อวานครบแล้ว
 let score=0;for(let i=0;i<pos;i++)score+=days[ago(start+i)].m;
 return{score,days:pos,last:ago(start)}}
const stat=b=>b==='rank'?roundStat():normalStat();

let fb,board=get('sati_mode')==='rank'?'rank':'normal',busy=false;
const sent={};
const msg=t=>el('rkMsg').textContent=t;
const name=()=>get('sati_name');
async function connect(){
 if(fb)return fb;
 const[a,au,fs]=await Promise.all([import(V+'app.js'),import(V+'auth.js'),import(V+'firestore.js')]);
 const app=a.getApps()[0]||a.initializeApp(window.FIREBASE_CONFIG),auth=au.getAuth(app);
 await auth.authStateReady();
 if(!auth.currentUser)await au.signInAnonymously(auth);
 return fb={fs,db:fs.getFirestore(app),uid:auth.currentUser.uid}}
async function upload(){
 const{fs,db,uid}=await connect();
 for(const b of['normal','rank']){const s=stat(b),sig=[name(),s.score,s.days,s.last].join('|');
  if(sent[b]===sig||!s.last)continue;
  await fs.setDoc(fs.doc(db,'board_'+b,uid),{name:name(),score:s.score,days:s.days,last:s.last,at:fs.serverTimestamp()});
  sent[b]=sig}}
async function list(){
 const{fs,db,uid}=await connect(),b=board,c=fs.collection(db,'board_'+b);
 const q=b==='rank'?fs.query(c,fs.where('last','>=',ago(1)),fs.limit(500)):fs.query(c,fs.orderBy('score','desc'),fs.limit(50));
 const snap=await fs.getDocs(q);if(b!==board)return;
 const rows=snap.docs.map(d=>({id:d.id,...d.data()}))
  .filter(r=>b!=='rank'||!(r.days>=ROUND&&r.last<ago(0)))
  .sort((x,y)=>y.score-x.score).slice(0,50);
 const ol=el('rkList');ol.textContent='';
 rows.forEach((r,i)=>{const li=document.createElement('li'),l=document.createElement('span'),v=document.createElement('span');
  l.textContent=(i+1)+'. '+r.name+(r.id===uid?' (คุณ)':'');v.textContent=r.score+' นาที'+(b==='rank'?' · วันที่ '+r.days+'/'+ROUND:'');
  li.style.cssText='display:flex;justify-content:space-between;gap:12px'+(r.id===uid?';font-weight:600;color:var(--lotus)':'');
  li.append(l,v);ol.append(li)});
 msg(rows.length?'':'ยังไม่มีคะแนนในตารางนี้')}
function paint(){
 const on=!!window.FIREBASE_CONFIG,joined=!!name(),r=roundStat(),n=normalStat();
 el('rkJoin').hidden=!on||joined;el('rkBoard').hidden=!on||!joined;
 document.querySelectorAll('[data-board]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.board===board));
 el('rkMine').textContent=board==='rank'?'รอบของคุณ: '+r.score+' นาที · วันที่ '+r.days+'/'+ROUND:'ของคุณ: สะสมตลอดกาล '+n.score+' นาที · นั่งมาแล้ว '+n.days+' วัน';
 el('rkRule').textContent=board==='rank'?'นับนาทีจากโหมดใช้กล้องในวันที่นั่งต่อเนื่อง ครบ 7 วันแล้วเริ่มรอบใหม่ ขาดวันใดก็เริ่มใหม่':'นับนาทีสะสมตลอดกาลจากโหมดปกติ';
 if(!on)msg('ระบบจัดอันดับยังไม่เปิดใช้งาน')}
async function refresh(){
 paint();if(!window.FIREBASE_CONFIG||!name()||busy)return;
 busy=true;const b=board;
 try{msg('กำลังโหลด…');await upload();await list()}
 catch(e){console.warn(e);msg('เชื่อมต่อตารางอันดับไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่ เวลาที่นั่งยังเก็บในเครื่อง')}
 busy=false;if(b!==board)refresh()}
el('rkGo').onclick=()=>{const v=el('rkName').value.trim().slice(0,20);if(!v)return msg('พิมพ์ชื่อเล่นก่อน');set('sati_name',v);refresh()};
document.querySelectorAll('[data-board]').forEach(x=>x.onclick=()=>{board=x.dataset.board;el('rkList').textContent='';refresh()});
el('rkReload').onclick=refresh;
el('rkLeave').onclick=async()=>{if(!confirm('ออกจากการจัดอันดับและลบชื่อกับคะแนนออนไลน์?'))return;
 try{const{fs,db,uid}=await connect();for(const b of['normal','rank'])await fs.deleteDoc(fs.doc(db,'board_'+b,uid));
  set('sati_name','');delete sent.normal;delete sent.rank;el('rkList').textContent='';paint();msg('ลบข้อมูลออนไลน์แล้ว')}
 catch(e){msg('ลบไม่สำเร็จ ลองใหม่เมื่อมีอินเทอร์เน็ต')}};
// ส่งคะแนนอัตโนมัติเมื่อไม่ได้อยู่ระหว่างนั่ง และคะแนนเปลี่ยน
let seen='';
const watch=()=>{if(typeof run!=='undefined'&&run)return;const s=JSON.stringify([normalStat(),roundStat()]);if(s!==seen){seen=s;refresh()}};
setInterval(watch,5000);addEventListener('online',refresh);watch();paint();
})();
