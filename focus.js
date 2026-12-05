// จอมืดขณะจับเวลา: เหลือไอ้ก้างกับตัวเลขแสงอ่อน ๆ แตะจอเพื่อแสดงปุ่มหยุด
(()=>{
const byId=id=>document.getElementById(id);
const box=document.createElement('div');
box.id='focus';box.hidden=true;
box.innerHTML='<div id="focusBody"></div><button id="focusStop" hidden>หยุด</button>';
document.body.append(box);
const css=document.createElement('style');
css.textContent=`#focus{position:fixed;inset:0;z-index:30;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;touch-action:none;--fg:#cfe3dc;--surface:#000;--water:#6fc2b1;--lotus:#ee92b3}
#focusBody{display:flex;flex-direction:column;align-items:center;gap:16px;opacity:.45}
#focus #man{width:220px;height:220px}
#focus #clock{color:#cfe3dc}
#focusStop{background:#000;color:#8aa39b;border-color:#2c4a44}`;
document.head.append(css);
let homes=null,lock=null,hide,asking=false;
const move=(node,to)=>{const mark=document.createComment('');node.before(mark);to.append(node);return[node,mark]};
async function awake(){if(asking||(lock&&!lock.released)||!navigator.wakeLock||document.hidden)return;
 asking=true;try{lock=await navigator.wakeLock.request('screen');if(!homes)lock.release()}catch(e){}asking=false}
function show(){homes=[move(byId('man'),byId('focusBody')),move(byId('clock'),byId('focusBody'))];box.hidden=false;document.body.style.overflow='hidden';awake()}
function close(){homes.forEach(([node,mark])=>mark.replaceWith(node));homes=null;box.hidden=true;byId('focusStop').hidden=true;document.body.style.overflow='';
 if(lock){lock.release().catch(()=>{});lock=null}}
function check(){
 const on=typeof run!=='undefined'&&!!run&&!run.paused;
 if(on&&!homes)show();else if(!on&&homes)close();else if(on)awake();
 if(!run&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
box.onclick=()=>{const b=byId('focusStop');b.hidden=false;clearTimeout(hide);hide=setTimeout(()=>b.hidden=true,4000)};
byId('focusStop').onclick=e=>{e.stopPropagation();userStop();check()};
// ซ่อนแถบเบราว์เซอร์และแถบสถานะ (เครื่องที่รองรับ)
byId('go').addEventListener('click',()=>{if(run&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{});check()});
setInterval(check,200);document.addEventListener('visibilitychange',check);
})();
