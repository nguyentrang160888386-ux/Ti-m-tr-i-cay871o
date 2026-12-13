/* Đuổi Hình Bắt Chữ — khung sự kiện trực tiếp (nối máy chủ thật, xem PROTOCOL.md).
   Máy chủ là nguồn sự thật: giờ, điểm, hạng, đáp án. Client chỉ vẽ và gửi thao tác (CHỐT, Soi).
   Chạy độc lập trong iframe do launcher mở: không dùng biến toàn cục của game. */
(()=>{
'use strict';
const WebSocket=window.__DRAW_WS||window.WebSocket;
const fetch=window.__DRAW_FETCH||window.fetch.bind(window);
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const fmt=n=>(n<0?'−':'')+Math.abs(Math.round(+n||0)).toLocaleString('vi-VN');
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LET=['A','B','C','D'];
const FULL=[0,0,240,160];
const AVS=['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🦆','🦉','🐙','🦀','🐢','🦄'];
const avOf=name=>{let h=0;const s=String(name||'');for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return AVS[h%AVS.length]};
const RM=(()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}})();
const STAGE_NAMES=['Zoom sát','Hình dần rõ','Chi tiết lạ','Nét chốt'];
const tierPts=sec12=>sec12<=3?[500,-170]:sec12<=6?[350,-120]:sec12<=9?[200,-70]:[100,-35];

/* ---------- trạng thái ---------- */
const S={
  off:0,                 // serverNow - Date.now()
  ws:null,open:false,dead:false,finished:false,backoff:1000,retryT:null,pingT:null,lastMsg:0,downSince:Date.now(),everOpen:false,
  phase:'lobby',startAt:0,count:0,total:20,players:0,
  c:null,                // câu hiện tại
  log:{},                // n -> bản ghi để xem lại
  me:{score:0,rank:0,streak:0},
  lensPrev:false,        // đã dùng Soi ở câu trước
  final:null,blocked:null,endedAt:0,
  screen:'',view:'',sound:true,
};
try{if(localStorage.getItem('draw.sound')==='0')S.sound=false}catch(e){}
const now=()=>typeof window.__DRAW_NOW==='function'?window.__DRAW_NOW():Date.now()+S.off;
function drawNextLabel(){
  const refTs=S.startAt||(Date.UTC(2026,0,1,15,0,0));
  const d=new Date(refTs),dv=new Date(refTs+7*3600000);
  const loc=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  const vn=String(dv.getUTCHours()).padStart(2,'0')+':'+String(dv.getUTCMinutes()).padStart(2,'0');
  return d.getTimezoneOffset()===-420?loc:`${loc} (${vn} GMT+7)`;
}

/* ---------- âm thanh ---------- */
let ac=null;
const beep=(f,d=.08,type='square',v=.04)=>{if(!S.sound)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.value=v;g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}};
const snd={tick:()=>beep(660,.05),stage:()=>{beep(520,.07);setTimeout(()=>beep(780,.1),70)},lock:()=>beep(330,.12,'sawtooth'),ok:()=>{beep(660,.1);setTimeout(()=>beep(880,.1),90);setTimeout(()=>beep(1320,.16),180)},bad:()=>{beep(220,.18,'sawtooth');setTimeout(()=>beep(150,.25,'sawtooth'),130)},horn:()=>{beep(180,.4,'sawtooth',.06);setTimeout(()=>beep(140,.5,'sawtooth',.06),200)}};

/* ---------- giao tiếp với launcher ---------- */
const post=o=>{try{const w=window.parent;if(w&&w!==window)w.postMessage(o,location.origin==='null'?'*':location.origin);else window.postMessage(o,location.origin==='null'?'*':location.origin)}catch(e){}};
function setView(v){if(v===S.view)return;S.view=v;post({drawEvent:'state',view:v})}

/* ---------- tiện ích UI ---------- */
let toastT=null;
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),2600)}
function say(html){const el=$('#say');el.innerHTML=html;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop')}
/* emoji bay lên từ ngay trên thanh cảm xúc; tối đa FLY_MAX phần tử đang bay; giảm chuyển động = không bay */
const FLY_MAX=24;
function flyGeo(){
  const fx=$('#fx'),bar=$('#emojis');if(!fx)return null;
  const f=fx.getBoundingClientRect(),b=bar?bar.getBoundingClientRect():null;
  const top=b&&b.height?b.top-f.top:f.height-60;
  return {fx,w:f.width,left:f.left,bottom:Math.max(8,f.height-top+2),rise:clamp(top-8,60,360)};
}
function fly(e,xPx,geo){
  if(RM||document.hidden)return;
  geo=geo||flyGeo();if(!geo||geo.w<=0||geo.fx.childElementCount>=FLY_MAX)return;
  const s=document.createElement('span');s.textContent=e;
  s.style.left=(xPx!=null?clamp(xPx,0,geo.w-26):8+Math.random()*(geo.w-60))+'px';
  s.style.bottom=geo.bottom+'px';
  s.style.setProperty('--dx',(Math.random()*80-40)+'px');
  s.style.setProperty('--dy',-(geo.rise*(.75+Math.random()*.25))+'px');
  geo.fx.appendChild(s);setTimeout(()=>s.remove(),2300);
}
function setScreen(id){if(S.screen===id)return;S.screen=id;$$('.scr').forEach(s=>s.classList.toggle('on',s.id===id))}
function crowd(el,n){n=clamp(n|0,0,30);el.innerHTML=Array.from({length:n},(_,i)=>`<span>${AVS[(i*7)%AVS.length]}</span>`).join('')}
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),ss=s%60;return (h?h+':'+String(m).padStart(2,'0'):String(m).padStart(2,'0'))+':'+String(ss).padStart(2,'0')};

/* =====================================================================
   VẼ HÌNH — nét được máy chủ phát từng giai đoạn, nối thêm vào svg
   ===================================================================== */
const SVGNS='http://www.w3.org/2000/svg';
const ELRE=/(<clipPath[\s\S]*?<\/clipPath>|<defs[\s\S]*?<\/defs>)|<(path|circle|ellipse|rect|line|polygon|polyline|text)\b/g;
const BADART=/<script|<foreignObject|<iframe|\son[a-z]+\s*=|javascript:/i;
const countEls=html=>{let n=0;html.replace(ELRE,(m,skip,tag)=>{if(!skip)n++;return m});return n};
function tagEls(html,next){return html.replace(ELRE,(m,skip,tag)=>{if(skip)return skip;const o=next();return `<${tag} class="el" data-at="${Math.round(o.at)}" data-du="${Math.round(o.du)}" pathLength="1"`})}

function insertGroup(c,grp){
  const svg=$('#art');
  const g=document.createElementNS(SVGNS,'g');g.innerHTML=grp.html;
  g.querySelectorAll('.el').forEach(e=>{e.style.setProperty('--du',e.dataset.du+'ms');c.pend.push(e)});
  grp.g=g;
  let before=null,idx=c.groups.length;
  if(grp.z!=null){for(let i=0;i<c.groups.length;i++){const o=c.groups[i];if(o.z!=null&&o.z>grp.z){before=o.g;idx=i;break}}}
  if(before)svg.insertBefore(g,before);else svg.appendChild(g);
  c.groups.splice(idx,0,grp);
}
function onStage(m){
  const c=S.c;if(!c||c.n!==m.n||!(m.s>=1&&m.s<=4))return;
  if(c.keepOld){c.keepOld.forEach(e=>e.remove());c.keepOld=null}
  c.stages[m.s]={at:+m.at||now(),cam:Array.isArray(m.cam)&&m.cam.length===4?m.cam.map(Number):null};
  if(c.stageDone[m.s])return;c.stageDone[m.s]=1;
  const arts=(Array.isArray(m.art)?m.art:[]).filter(a=>typeof a==='string'&&!BADART.test(a));
  const sd=(c.deadline-c.drawAt)/4;
  let total=0;arts.forEach(a=>total+=countEls(a));total=Math.max(1,total);
  let j=0;
  arts.forEach((a,i)=>{
    const html=tagEls(a,()=>{const k=j++;return {at:c.stages[m.s].at+500+(k/total)*sd*.7,du:clamp(sd*.7/total*1.7,900,3600)}});
    const z=Array.isArray(m.z)&&m.z[i]!=null&&isFinite(+m.z[i])?+m.z[i]:null;
    insertGroup(c,{z,html,raw:a});
  });
  showArt(false);   // phần đã tới giờ (nối lại / vào muộn) hiện ngay trong cùng khung hình
}
function showArt(all){
  const c=S.c;if(!c||!c.pend.length)return;const t=now();
  c.pend=c.pend.filter(el=>{const at=+el.dataset.at;if(all||t>=at){el.classList.add('on');if(all||t-at>700)el.classList.add('now');return false}return true});
}
const fullArt=c=>c.groups.map(g=>g.raw).join('');

/* camera: viewBox trượt mượt giữa các giai đoạn */
const cam={cur:FULL.slice(),from:FULL.slice(),to:FULL.slice(),t0:0,dur:1};
function camSet(v,instant){
  v=(v||FULL).slice();if(RM)instant=true;
  cam.from=cam.cur.slice();cam.to=v;cam.t0=performance.now();cam.dur=instant?1:2200;
  if(instant){cam.cur=v.slice();$('#art').setAttribute('viewBox',v.join(' '))}
}
function camStep(){
  if(cam.cur.every((x,k)=>x===cam.to[k]))return;
  const t=clamp((performance.now()-cam.t0)/cam.dur,0,1),e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
  cam.cur=cam.from.map((x,k)=>x+(cam.to[k]-x)*e);
  if(t>=1)cam.cur=cam.to.slice();
  $('#art').setAttribute('viewBox',cam.cur.map(x=>+x.toFixed(2)).join(' '));
}

/* =====================================================================
   CÂU HỎI
   ===================================================================== */
function logFor(n){return S.log[n]||(S.log[n]={n,opts:null,groups:[],ok:-1,pick:-1,res:null,fooled:null,pct:null,why:'',quip:'',lure:[],lockStage:-1,lens:false})}

function onQ(m){
  if(emo.n!==m.n)emoReset(m.n);   // câu mới: máy chủ đã reset tổng lượt
  const prev=S.c&&S.c.n===m.n?S.c:null;
  if(prev&&prev.revealed){S.lensPrev=!!m.lensUsed;return}   // nối lại giữa pha công bố: giữ nguyên màn, tin reveal gửi lại sẽ áp lại
  const c={n:m.n,total:m.total||S.total,opts:(m.opts||[]).map(String),prepAt:+m.prepAt,drawAt:+m.drawAt,deadline:+m.deadline,
    stages:{},stageDone:{},groups:[],pend:[],camStage:0,zoom:false,zoomApplied:false,lensPending:false,
    pick:null,locked:false,confirmed:false,ansState:'',lockAt:0,lockStage:-1,lockSec12:0,
    revealed:null,fxDone:false,said:{},phase:'',lastTick:-1,lastStageT:0,lensPrev:!!m.lensUsed};
  if(prev){
    Object.assign(c.said,prev.said);c.fxDone=prev.fxDone;c.lockAt=prev.lockAt;c.lockStage=prev.lockStage;c.lockSec12=prev.lockSec12;
    c.zoom=prev.zoom;c.pick=prev.pick;c.locked=prev.locked;c.confirmed=prev.confirmed;c.ansState=prev.ansState;c.lastTick=prev.lastTick;
  }
  if(m.picked&&typeof m.picked.choice==='number'){c.pick=m.picked.choice;c.locked=true;c.confirmed=true;if(m.picked.lens)c.zoom=true}
  if(m.lens)c.zoom=true;
  S.lensPrev=!!m.lensUsed;
  if(m.me){S.me={score:+m.me.score||0,rank:+m.me.rank||0,streak:+m.me.streak||0}}
  S.c=c;
  const L=logFor(c.n);L.opts=c.opts;L.groups=c.groups;
  buildQuestion(c,!!prev);
  // nối lại giữa lúc đã chốt cục bộ nhưng máy chủ chưa ghi nhận → gửi lại (máy chủ chỉ nhận lần đầu)
  if(prev&&c.locked&&!c.confirmed&&now()<c.deadline+800)sendAns(c);
}
function buildQuestion(c,rebuild){
  const t=now();
  $('#qn').textContent='Câu '+String(c.n).padStart(2,'0')+'/'+c.total;
  const bd=$('#board');bd.classList.remove('rev','still','flash');$('#fooled').classList.remove('on');
  $('#qq').style.display='';
  const svg=$('#art');
  if(rebuild&&svg.children.length){c.keepOld=[...svg.children]}      // nối lại: giữ hình đang hiện tới khi các stage được gửi lại, không để khung trống
  else{svg.innerHTML='';cam.cur=FULL.slice();cam.to=FULL.slice();svg.setAttribute('viewBox',FULL.join(' '))}
  if(c.zoom){c.zoomApplied=true}
  $('#tm').textContent=Math.round((c.deadline-c.drawAt)/1000);$('#tm').classList.remove('low');
  $$('#tbar i').forEach(e=>e.style.setProperty('--f',0));
  $$('#stg i').forEach(e=>e.classList.remove('on'));
  renderAnswers(c);
  $('#prompt').textContent='Đây là gì?';
  $('#prepQ').textContent='Câu '+c.n+'/'+c.total;
  $('#stats').className='dark stats empty';
  renderHeader();
  const fresh=t-c.prepAt<2500;
  if(!rebuild||fresh){say(c.n===c.total?'<b>CÂU CUỐI</b> — nước rút nào!':pick([`Câu ${c.n}. Chuẩn bị bị lừa nhé!`,'Mắt tinh chưa? Sắp vẽ rồi đấy!','Câu này… hơi hiểm đó nha.']))}
  c.phase='';
  setScreen('game');
  updatePhase(c,t);
  updateRoomLine();
}
function renderAnswers(c){
  $('#answers').innerHTML=c.opts.map((o,d)=>`<button class="ans ${'abcd'[d]}" data-d="${d}" disabled><span class="k">${LET[d]}</span><span class="tx">${esc(o)}</span><span class="pn"></span><span class="pct"></span></button>`).join('');
  if(c.locked&&c.pick!=null)markLocked(c);
  else if(c.pick!=null)markSel(c);
}
function markSel(c){$$('#answers .ans').forEach(b=>b.classList.toggle('sel',+b.dataset.d===c.pick&&!c.locked))}
function markLocked(c){$$('#answers .ans').forEach(b=>{b.classList.remove('sel');b.classList.toggle('locked',+b.dataset.d===c.pick)})}
function renderHeader(){
  $('#sc').textContent=fmt(S.me.score);
  $('#rk').textContent=S.me.rank>0?'#'+S.me.rank:'#–';
  const el=$('#combo'),n=S.me.streak;el.hidden=!(n>=1);el.textContent='🔥 +'+Math.min(n,5)*10+'%';
}
function updateRoomLine(){
  const st=$('#stats');const c=S.c;
  if(c&&c.revealed)return;
  if(S.players>0){st.className='dark stats';st.innerHTML=`<div class="l1"><span>👥 Người đang đấu</span><b>${fmt(S.players)}</b></div>`}
  else{st.className='dark stats empty';st.innerHTML=''}
}

/* pha của câu: prep → draw → close → reveal, tính theo đồng hồ máy chủ */
function phaseOf(c,t){return c.revealed?'reveal':t<c.drawAt?'prep':t<c.deadline?'draw':'close'}
function updatePhase(c,t){
  const ph=phaseOf(c,t);
  if(ph===c.phase)return;
  const old=c.phase;c.phase=ph;
  $('#board').classList.toggle('isprep',ph==='prep');
  if(ph==='draw'&&old==='prep')snd.stage();
  updateControls();
}
function updateControls(){
  const c=S.c;if(!c)return;
  const lock=$('#lock'),lens=$('#lens'),ph=c.phase;
  const btns=$$('#answers .ans');
  const canPick=ph==='draw'&&!c.locked;
  btns.forEach(b=>{b.disabled=!canPick});
  if(c.revealed){lock.disabled=true;lens.disabled=true;
    const nl=c.nextAt?Math.max(0,Math.ceil((c.nextAt-now())/1000)):0;
    lock.textContent=c.n>=c.total?'Đang tính kết quả chung cuộc…':nl>0?'Câu tiếp theo sau '+nl+'s…':'Chờ câu tiếp theo…';return}
  if(ph==='prep'){lock.disabled=true;lock.textContent='CHUẨN BỊ…'}
  else if(ph==='close'){lock.disabled=true;lock.textContent=c.locked?'✔ ĐÃ CHỐT — chờ công bố…':'Đang chốt sổ…'}
  else if(c.locked){lock.disabled=true;lock.textContent='✔ ĐÃ CHỐT — chờ cả phòng…'}
  else{lock.disabled=c.pick==null;lock.textContent=c.pick==null?'CHỌN MỘT ĐÁP ÁN':'CHỐT ĐÁP ÁN '+LET[c.pick]+'!'}
  const lensDone=S.lensPrev||c.zoom;
  lens.disabled=!(ph==='draw'&&!c.locked&&!lensDone&&!c.lensPending);
  lens.querySelector('small').textContent=lensDone?'đã dùng':c.lensPending?'…':'an toàn';
}

/* ---------- chọn / chốt / soi ---------- */
function select(d){
  const c=S.c;if(!c||c.phase!=='draw'||c.locked||d<0||d>=c.opts.length)return;
  c.pick=d;markSel(c);updateControls();beep(520,.04);
}
function lock(){
  const c=S.c;if(!c||c.phase!=='draw'||c.locked||c.pick==null)return;
  const t=now(),sd=(c.deadline-c.drawAt)/4;
  c.locked=true;c.lockAt=t;c.lockStage=clamp(Math.floor((t-c.drawAt)/sd),0,3);c.lockSec12=clamp((t-c.drawAt)/(c.deadline-c.drawAt)*12,0,12);
  markLocked(c);updateControls();snd.lock();
  const s=c.lockStage;
  say(s===0?'Chốt ngay nét đầu?! <b>Dũng cảm</b> hoặc… liều.':s===3?'Chờ đến phút chót mới chốt. <b>Kiên nhẫn</b> đấy.':'Đã khóa rồi nha. Giờ chỉ còn <b>cầu nguyện</b>.');
  updatePts(c,t);
  sendAns(c);
}
function sendJSON(o){try{if(S.ws&&S.ws.readyState===1){S.ws.send(JSON.stringify(o));return true}}catch(e){}return false}
async function httpPost(body){
  try{
    const r=await fetch('/api/draw/answer',{method:'POST',headers:{'content-type':'application/json'},credentials:'same-origin',body:JSON.stringify(body)});
    const j=await r.json().catch(()=>({}));
    return r.ok||j.ok!==undefined?j:{ok:false,msg:'Máy chủ bận, thử lại nhé'};
  }catch(e){return {ok:false,msg:'Mất kết nối, thử lại nhé'}}
}
function sendAns(c){
  c.ansState='sent';c.sentAt=Date.now();
  if(sendJSON({t:'ans',n:c.n,choice:c.pick})){
    // socket chậm (còn dữ liệu kẹt hoặc đang đóng sau 1,5s, chưa có xác nhận) → gửi thêm qua HTTP; máy chủ chỉ nhận lần đầu
    setTimeout(()=>{if(S.c===c&&!c.confirmed&&c.ansState==='sent'&&(!S.ws||S.ws.readyState!==1||S.ws.bufferedAmount>0))httpAns(c,true)},1500);
    return;
  }
  httpAns(c);
}
async function httpAns(c,silent){
  c.ansState='http';
  const j=await httpPost({n:c.n,choice:c.pick});
  if(S.c!==c)return;
  if(j&&j.ok){c.confirmed=true;c.ansState='ok';updateControls()}
  else if(!c.confirmed&&!silent)failLock(c,(j&&j.msg)||'Không gửi được đáp án');
}
function failLock(c,msg){
  if(/đã (chốt|khóa|khoá)/i.test(msg||'')){c.confirmed=true;updateControls();return}   // máy chủ đã có đáp án
  toast(msg||'Không chốt được');
  if(c.phase==='draw'){c.locked=false;c.ansState='';$$('#answers .ans').forEach(b=>b.classList.remove('locked'));markSel(c);updateControls()}
}
function useLens(){
  const c=S.c;if(!c||c.phase!=='draw'||c.locked||c.zoom||S.lensPrev||c.lensPending)return;
  c.lensPending=true;updateControls();beep(700,.1);
  const n=c.n;
  setTimeout(()=>{if(S.c===c&&c.lensPending&&c.n===n){c.lensPending=false;updateControls()}},5000);
  if(!sendJSON({t:'lens',n}))httpPost({n,lens:1}).then(j=>{onLens({n,ok:!!(j&&j.ok),msg:j&&j.msg})});
}
function onLens(m){
  const c=S.c;if(!c||c.n!==m.n)return;
  c.lensPending=false;
  if(m.ok){
    c.zoom=true;c.zoomApplied=true;camSet(FULL);
    say('🔍 <b>Soi toàn cảnh!</b> Thấy rộng hơn: thưởng câu này ×½, nhưng sai <b>không bị trừ</b>.');
  }else toast(m.msg||'Không dùng được Soi lúc này');
  updateControls();updatePts(c,now());
}

/* =====================================================================
   THẢ CẢM XÚC — gửi {t:'emo',e}, nhận {t:'emo',d,s} gom ~600ms (xem PROTOCOL.md)
   ===================================================================== */
const EMOS=['😂','😭','🤡','💀','👏'];
const emo={n:0,shown:[0,0,0,0,0],sentAt:[0,0,0,0,0],tapAt:[0,0,0,0,0],sndAt:0};
const fmtK=n=>{n=Math.max(0,Math.round(+n||0));if(n<1000)return String(n);if(n<10000)return (Math.floor(n/100)/10).toFixed(1).replace('.',',')+'k';if(n<1e6)return Math.floor(n/1000)+'k';return (Math.floor(n/1e5)/10).toFixed(1).replace('.',',')+'tr'};
function emoRender(){
  $$('#emojis .emo').forEach(b=>{
    const e=+b.dataset.e,sm=b.querySelector('small'),v=fmtK(emo.shown[e]);
    if(sm.textContent!==v){sm.textContent=v;if(!RM){b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop')}}
    b.setAttribute('aria-label','Thả '+EMOS[e]+', '+fmt(emo.shown[e])+' lượt');
  });
}
function emoReset(n){emo.n=n;emo.shown=[0,0,0,0,0];emo.tapAt=[0,0,0,0,0];emoRender()}
function emoEnable(){$$('#emojis .emo').forEach(b=>{b.disabled=true})}
function onEmo(m){return}
function emoTap(btn){return}

/* ---------- điểm ước lượng (máy chủ tính thật) ---------- */
function updatePts(c,t){
  const el=$('#pts');el.classList.remove('dead');
  if(c.revealed)return;
  if(c.phase==='prep'){el.textContent='Sắp bắt đầu…';return}
  const lens=c.zoom;
  const mult=1+.1*Math.min(S.me.streak||0,5);
  const calc=sec=>{const [g,l]=tierPts(sec);return [Math.round(g*mult*(lens?.5:1)),lens?0:-l]};
  const txt=(g,l)=>'+'+g+' / '+(lens?'không trừ':'−'+l);
  if(c.locked&&!c.lockAt){el.textContent='Đã chốt đáp án';return}
  if(c.locked){const [g,l]=calc(c.lockSec12);el.textContent='Đã chốt: '+txt(g,l);return}
  if(c.phase==='close'){el.textContent='Hết giờ — chờ công bố';return}
  const sec=clamp((t-c.drawAt)/(c.deadline-c.drawAt)*12,0,12);
  const [g,l]=calc(sec);el.textContent='Chốt bây giờ: '+txt(g,l);
}

/* =====================================================================
   VÒNG LẶP
   ===================================================================== */
function maybeSay(c,k,html){if(c.said[k])return;c.said[k]=1;say(html)}
function tick(){
  const t=now();
  chooseScreen(t);
  const c=S.c;
  if(S.screen==='game'&&c){
    updatePhase(c,t);
    if(c.revealed&&c.nextAt&&c.n<c.total&&c.lastNl!==Math.ceil((c.nextAt-t)/1000)){c.lastNl=Math.ceil((c.nextAt-t)/1000);updateControls()}
    camStep();
    showArt(false);
    const D=c.deadline-c.drawAt,sd=D/4;
    if(c.phase==='prep'){
      $('#prepN').textContent=Math.max(1,Math.ceil((c.drawAt-t)/1000));
      $('#tm').textContent=Math.round(D/1000);
      updatePts(c,t);
    }else if(c.phase==='draw'||c.phase==='close'){
      const el=clamp(t-c.drawAt,0,D);
      const ts=clamp(Math.floor(el/sd),0,3);
      $$('#tbar i').forEach((e,k)=>e.style.setProperty('--f',clamp((el-k*sd)/sd,0,1)));
      $$('#stg i').forEach((e,k)=>e.classList.toggle('on',k<=ts));
      const left=Math.max(0,Math.ceil((c.deadline-t)/1000));
      $('#tm').textContent=left;$('#tm').classList.toggle('low',left<=3&&left>0);
      if(left<=3&&left>0&&c.lastTick!==left){c.lastTick=left;snd.tick()}
      $('#stLbl').textContent='Giai đoạn '+(ts+1)+'/4 · '+STAGE_NAMES[ts];
      // camera theo giai đoạn đã tới (máy chủ gửi cam từng giai đoạn)
      if(!c.zoom){
        let cs=0;for(let k=1;k<=4;k++){if(c.stages[k]&&c.stages[k].at<=t)cs=k}
        if(cs&&cs!==c.camStage){
          const st=c.stages[cs],late=t-st.at>700;
          camSet(st.cam||FULL,c.camStage===0||late);
          if(c.camStage>0&&!late){
            const cu=$('#cue');cu.textContent='NÉT MỚI · '+cs+'/4';cu.classList.remove('go');void cu.offsetWidth;cu.classList.add('go');
            const b=$('#board');b.classList.remove('flash');void b.offsetWidth;b.classList.add('flash');snd.stage();
            if(cs===2&&!c.locked)maybeSay(c,'s2','Nét đầu tiên vừa xong. <b>Tự tin chưa?</b>');
            if(cs===3&&!c.locked)maybeSay(c,'s3','Có chi tiết lạ vừa xuất hiện… <b>nghi ngờ chưa?</b>');
            if(cs===4)maybeSay(c,'s4','Nét cuối đây rồi, điểm đang tụt dần!');
          }
          c.camStage=cs;
        }
      }
      if(c.phase==='draw'&&left<=3&&left>0&&!c.locked)maybeSay(c,'last3','Còn 3 giây, bạn <b>vẫn chưa chốt</b>!');
      updatePts(c,t);
    }else if(c.phase==='reveal'){camStep()}
  }
  if(S.screen==='lobby'||S.screen==='wait')updateLobby(t);
  updateNet();
}
function chooseScreen(t){
  let sc,v;
  if(S.blocked){sc='msg';v=S.blocked.kind==='ended'?'final':'offline'}
  else if(S.final){sc='end';v='final'}
  else if(S.c){sc='game';const ph=S.c.phase||phaseOf(S.c,t);v=ph==='prep'?'prep':ph==='reveal'?'reveal':'draw'}
  else{
    const rem=S.startAt-t;
    sc=(S.startAt&&rem<=5000)||S.phase==='live'?'wait':'lobby';v='lobby';
    if(S.phase==='ended'){
      if(!S.endedAt)S.endedAt=Date.now();
      if(Date.now()-S.endedAt>1800){S.blocked={kind:'ended'};showBlock();sc='msg';v='final'}   // vào sau khi đã kết thúc mà không có bảng điểm
    }
  }
  if(!S.open&&!S.finished&&!S.dead&&Date.now()-S.downSince>1500)v='offline';
  setScreen(sc);setView(v);
}
function updateLobby(t){
  const rem=S.startAt-t;
  $('#joinInfo').textContent=S.count>0?fmt(S.count)+' người đã vào phòng':(S.open?'Chờ thêm người chơi…':'Đang kết nối…');
  crowd($('#crowd'),Math.min(S.count,24));
  if(S.screen==='lobby'){
    $('#lobCd').textContent=S.startAt?mmss(rem):'--:--';
    $('#lobLbl').textContent=S.startAt?'Vào trận sau':'Đang chờ máy chủ…';
  }else if(S.screen==='wait'){
    const going=rem>0&&rem<=5000;
    $('#waitT').textContent=going?'VÀO TRẬN SAU':'ĐANG VÀO TRẬN…';
    $('#cd').textContent=going?Math.max(1,Math.ceil(rem/1000)):'…';
    $('#wjoin').textContent=S.count>0?fmt(S.count)+' người đã vào phòng':'';
    crowd($('#wcrowd'),Math.min(S.count,30));
  }
}

/* =====================================================================
   CÔNG BỐ
   ===================================================================== */
function mcLine(res,s,lens){
  if(res==='none')return pick(['Bạn đứng xem cả câu luôn. <b>Khán giả VIP!</b>','Không chốt là không sai… nhưng cũng không có điểm nha.']);
  if(res==='ok'){
    if(s===0)return pick(['Ủa? Bạn xem trước kịch bản à?','Người này có vẻ đến từ <b>tương lai</b>.','Họa sĩ đề nghị kiểm tra thiết bị của bạn.']);
    if(s===3)return pick(['Kiên nhẫn là… vẫn đúng, nhưng điểm hơi ít.','Chờ đến cuối mới chốt, <b>chắc kèo</b> luôn.']);
    if(lens)return pick(['Soi toàn cảnh rồi mới chốt — <b>khôn ngoan</b>, dù điểm chia đôi.','Có kính lúp thì khó mà sai nhỉ?']);
    return pick(['Xin chúc mừng, não vẫn còn hoạt động tốt.','Chốt đúng lúc! Có mắt nhìn đấy.']);
  }
  if(lens)return pick(['Soi toàn cảnh mà vẫn sai! May là <b>không bị trừ</b> điểm.','Kính lúp cũng chịu thua cú lừa này.']);
  if(s===0)return pick(['Chưa vẽ xong mà anh đã biết rồi à?','Sự tự tin này thật <b>đáng ngưỡng mộ</b>.','Đáp án sai nhưng tốc độ rất chuyên nghiệp!']);
  if(s===3)return pick(['Chờ đến cuối rồi mà vẫn sai? Họa sĩ cũng bất ngờ.','Bạn vừa bị một cú lừa <b>hoàn hảo</b>.']);
  return pick(['Họa sĩ còn chưa biết mình đang vẽ gì!','Bạn vừa bị một cú lừa <b>ngọt xớt</b> đánh bại.','Sai rồi nhưng không sao, cả phòng cũng thế.']);
}
function gainFx(d,big){
  const f=document.createElement('div');f.className='gainfx '+(d>=0?'pos':'neg');f.textContent=(d>=0?'+':'−')+Math.abs(d);f.style.fontSize=(24+Math.min(18,Math.abs(d)/500*18))+'px';
  $('#game').appendChild(f);setTimeout(()=>f.remove(),1700);
}
function comboToast(n){const f=document.createElement('div');f.className='gainfx pos';f.style.top='76px';f.style.fontSize='18px';f.textContent='COMBO +'+Math.min(n,5)*10+'%!';$('#game').appendChild(f);setTimeout(()=>f.remove(),1700)}

function onReveal(m){
  const c=S.c;if(!c||c.n!==m.n)return;
  const t=now();
  const fresh=!c.fxDone&&t-(c.deadline+1000)<3500;
  c.fxDone=true;c.revealed=m;c.phase='reveal';c.nextAt=+m.nextAt||0;
  const ok=+m.ok;
  const opts=Array.isArray(m.opts)&&m.opts.length===4?m.opts.map(String):c.opts;
  const res=m.res==='ok'||m.res==='no'?m.res:'none';
  const pk=m.picked&&typeof m.picked.choice==='number'?m.picked.choice:(res==='none'?null:c.pick);
  const lens=!!(m.lens||(m.picked&&m.picked.lens)||c.zoom);
  const pct=Array.isArray(m.pct)?m.pct.map(x=>+x||0):[0,0,0,0];
  const lure=Array.isArray(m.lure)?m.lure.map(Number):[];
  const fooled=clamp(+m.fooled||0,0,100);
  // số liệu cá nhân do máy chủ gửi
  S.me={score:+m.score||0,rank:+m.rank||0,streak:+m.streak||0};
  if(m.total)S.players=+m.total;
  // hình + camera
  c.zoom=lens;
  showArt(true);camSet(FULL,!fresh);
  const bd=$('#board');bd.classList.remove('isprep');bd.classList.add('rev');bd.classList.toggle('still',!fresh);$('#qq').style.display='none';
  $('#stamp').innerHTML=esc((opts[ok]||'').toUpperCase())+'!';
  $$('#tbar i').forEach(e=>e.style.setProperty('--f',1));$$('#stg i').forEach(e=>e.classList.add('on'));
  $('#tm').textContent='0';$('#tm').classList.remove('low');
  // đáp án
  $$('#answers .ans').forEach(b=>{
    const d=+b.dataset.d;b.disabled=true;b.classList.remove('sel','locked','dim','right','wrongpick','lure');
    b.querySelector('.tx').textContent=opts[d]||'';
    b.querySelector('.pct').style.width=(pct[d]||0)+'%';
    b.querySelector('.pn').textContent=(lure.includes(d)&&d!==ok?'🪤 ':'')+Math.round(pct[d]||0)+'%';
    if(d===ok)b.classList.add('right');
    else if(pk===d)b.classList.add('wrongpick');
    else if(lure.includes(d))b.classList.add('lure');
    else b.classList.add('dim');
  });
  // banner bị lừa
  $('#fooledN').textContent=`${Math.round(fooled)}% người chọn sai${fooled>=85?' · KỶ LỤC!':''}`;
  $('#fooled').classList.toggle('on',fooled>=70);
  if(fooled>=70&&fresh){snd.horn();try{navigator.vibrate&&navigator.vibrate(fooled>=85?[80,50,80,50,120]:[60,40,60])}catch(e){}
    bd.classList.remove('flash');void bd.offsetWidth;bd.classList.add('flash');for(let k=0;k<8;k++)setTimeout(()=>fly(pick(['😂','🤡','💀','😭'])),k*140)}
  // điểm cộng/trừ
  const gain=+m.gain||0;
  if(fresh){
    if(res!=='none')gainFx(gain);
    if(res==='ok'&&S.me.streak>=2)setTimeout(()=>comboToast(S.me.streak),380);
    res==='ok'?snd.ok():res==='no'?snd.bad():0;
  }
  // MC
  const s=c.lockStage>=0&&res!=='none'?c.lockStage:-1;
  const lureHit=pk!=null&&pk!==ok&&lure.includes(pk);
  say(mcLine(res,s,lens)+` <small>${esc(m.why||'')}</small><small>${esc(m.quip||'')}${lureHit?' · Bạn dính mồi “'+esc(opts[pk]||'')+'” — '+Math.round(pct[pk]||0)+'% cả phòng cũng thế.':''}</small>`);
  // bảng top + hạng
  renderBoard(m,res);
  renderHeader();
  c.opts=opts;
  const prevStreak=Math.max(0,S.me.streak-1);
  let note='';
  if(res==='ok'){if(prevStreak>=1)note+=' · combo +'+Math.min(prevStreak,5)*10+'%';if(lens)note+=' · soi ×½ thưởng'}
  else if(res==='no'&&lens)note=' · soi: không bị trừ';
  const pe=$('#pts');pe.classList.remove('dead');
  pe.textContent=res==='none'?'Bạn không chốt — 0 điểm':(gain>0?'+':gain<0?'−':'')+Math.abs(gain)+' điểm'+note;
  $('#stLbl').textContent=fooled>=70?'Cả phòng dính bẫy!':fooled<=25?'Câu này dễ ăn quá!':'Kết quả câu '+c.n;
  updateControls();
  // nhật ký xem lại
  const L=logFor(c.n);
  Object.assign(L,{opts,groups:c.groups,ok,pick:pk==null?-1:pk,res,fooled,pct:pct,why:m.why||'',quip:m.quip||'',lure,lockStage:s,lens,lureHit,gain});
}
function renderBoard(m,res){
  const top=Array.isArray(m.top)?m.top.slice(0,3):[];
  const mine=+m.rank||0,d=+m.delta||0;
  const dl=d>0?`<span class="dl up">▲${d}</span>`:d<0?`<span class="dl dn">▼${-d}</span>`:'<span class="dl"></span>';
  const row=(r,me)=>`<div class="row${me?' me':''}"><span class="rk">${esc(r.rank)}</span><span class="av">${me?'🧑‍🎤':avOf(r.name)}</span><span class="nm">${esc(me?'Bạn':r.name)}</span><b>${fmt(r.score)}</b>${me?dl:'<span class="dl"></span>'}</div>`;
  let h=top.map(r=>row(r,mine>0&&r.rank===mine)).join('');
  if(mine>3||(mine>0&&!top.some(r=>r.rank===mine)))h+=row({rank:mine,name:'Bạn',score:m.score},true);
  const st=$('#stats');st.className='dark stats';st.innerHTML=`<div class="top3">${h}</div>`;
}
function onRevealSync(m){
  const c=S.c;if(!c||!c.revealed||c.n!==m.n)return;
  const ok=+c.revealed.ok;
  const lure=Array.isArray(c.revealed.lure)?c.revealed.lure.map(Number):[];
  const pct=Array.isArray(m.pct)?m.pct.map(x=>+x||0):(c.revealed.pct||[0,0,0,0]);
  const fooled=clamp(+m.fooled||0,0,100);
  if(m.rank!=null)S.me.rank=+m.rank||0;
  if(m.total)S.players=+m.total;
  c.revealed=Object.assign({},c.revealed,{rank:m.rank,delta:m.delta,total:m.total,top:m.top,pct,fooled});
  $$('#answers .ans').forEach(b=>{
    const d=+b.dataset.d;
    b.querySelector('.pct').style.width=(pct[d]||0)+'%';
    b.querySelector('.pn').textContent=(lure.includes(d)&&d!==ok?'🪤 ':'')+Math.round(pct[d]||0)+'%';
  });
  $('#fooledN').textContent=`${Math.round(fooled)}% người chọn sai${fooled>=85?' · KỶ LỤC!':''}`;
  $('#fooled').classList.toggle('on',fooled>=70);
  $('#stLbl').textContent=fooled>=70?'Cả phòng dính bẫy!':fooled<=25?'Câu này dễ ăn quá!':'Kết quả câu '+c.n;
  renderBoard(Object.assign({},c.revealed,{score:S.me.score}),c.revealed.res);
  renderHeader();
  const L=logFor(c.n);L.pct=pct;L.fooled=fooled;
}

/* =====================================================================
   TỔNG KẾT
   ===================================================================== */
function onFinal(m){
  S.final=m;S.finished=true;if(S.blocked&&S.blocked.kind==='ended')S.blocked=null;
  if(m.total)S.players=+m.total;
  const me=m.me||{};
  const top=Array.isArray(m.top)?m.top:[];
  const hist=Array.isArray(m.hist)?m.hist:[];
  const total=+me.total||+m.total_q||S.total;
  const rk=+me.rank||0;
  const champ=!!me.champion||rk===1;
  setScreen('end');
  $('#endT').textContent=champ?'BẠN VÔ ĐỊCH!':'KẾT QUẢ TRẬN';
  const answered=me.answered!=null?+me.answered:hist.filter(h=>h!=='none').length;
  $('#endS').textContent=`Hoàn thành ${answered}/${total} câu`;
  const isMe=r=>rk>0&&r&&r.rank===rk&&(me.score==null||+r.score===+me.score);
  const pod=(p,k,cls)=>p?`<div class="pod ${cls}${isMe(p)?' me':''}">${k===1?'<span class="crown">👑</span>':''}<span class="face">${isMe(p)?'🧑‍🎤':avOf(p.name)}</span><span class="nm">${esc(isMe(p)?'Bạn':p.name)}</span><span class="sc">${fmt(p.score)}</span><div class="st">${k}</div></div>`:'<div></div>';
  $('#podium').innerHTML=pod(top[1],2,'p2')+pod(top[0],1,'p1')+pod(top[2],3,'p3');
  const rest=top.slice(3,10);
  const rows=rest.map(p=>`<div class="row${isMe(p)?' me':''}"><span class="rk">${esc(p.rank)}</span><span class="av">${isMe(p)?'🧑‍🎤':avOf(p.name)}</span><span class="nm">${esc(isMe(p)?'Bạn':p.name)}</span><b>${fmt(p.score)}</b><span></span></div>`).join('');
  const inTop=top.some(isMe);
  const meRow=!inTop&&rk>0?`<div class="row me"><span class="rk">${rk}</span><span class="av">🧑‍🎤</span><span class="nm">Bạn</span><b>${fmt(me.score)}</b><span></span></div>`:'';
  const okN=me.correct!=null?+me.correct:hist.filter(h=>h==='ok').length;
  const wrongN=hist.filter(h=>h==='no').length;
  let best=0,run=0;hist.forEach(h=>{run=h==='ok'?run+1:0;best=Math.max(best,run)});
  const fruit=+((m.reward&&(m.reward.fruit??m.reward.coupon??m.reward.money))!=null?(m.reward.fruit??m.reward.coupon??m.reward.money):(me.fruit??me.coupon??me.money))||0;
  let rewardHtml='';
  if(fruit>0||champ){
    rewardHtml=`<div class="coupon">${fruit>0?'🍓 Thưởng Fruit: '+fmt(fruit):''}${champ?`<small>👑 Hạng 1: danh hiệu vô địch</small>`:''}</div>`;
    if(!fruit&&champ)rewardHtml=`<div class="coupon">👑 Hạng 1: danh hiệu vô địch</div>`;
  }
  $('#mine').innerHTML=`<div class="sub">Hạng của bạn</div><div class="big">#${rk||'–'} · ${fmt(me.score)} điểm</div><div id="mineReward">${rewardHtml}</div>
   <div class="hist">${hist.map((h,i)=>`<i class="${h==='ok'?'ok':h==='no'?'no':'nn'}" title="Câu ${i+1}">${h==='ok'?'✔':h==='no'?'✘':'–'}</i>`).join('')}</div>
   <div class="kpis"><div><b>${okN}/${answered}</b>Đoán đúng</div><div><b>${wrongN}</b>Bị lừa</div><div><b>${best}</b>Combo cao nhất</div></div>
   <div class="top3">${rows}${meRow}</div>`;
  // danh hiệu vui tại client (từ hist + giai đoạn chốt đã ghi nhận)
  const lk=n=>{const L=S.log[n];return L?L.lockStage:-1};
  let okE=0,wrongE=0,okLate=0,maxWS=0,ws=0;
  hist.forEach((h,i)=>{const s=lk(i+1);
    if(h==='ok'){if(s===0)okE++;if(s===3)okLate++;ws=0}
    else{ws++;maxWS=Math.max(maxWS,ws);if(h==='no'&&s===0)wrongE++}});
  const T=[];
  if(wrongE>=3)T.push(['Thánh Đuổi Hình','Chốt sai ở giai đoạn 1 · '+wrongE+' lần']);
  if(okE>=2)T.push(['Nhà Tiên Tri','Chốt đúng ngay nét đầu · '+okE+' lần']);
  if(okLate>=5)T.push(['Vua Kiên Nhẫn','Đúng '+okLate+' câu ở giai đoạn cuối']);
  if(maxWS>=4)T.push(['Não Cá Vàng','Sai/bỏ '+maxWS+' câu liên tiếp']);
  if(hist[0]==='no')T.push(['Nạn Nhân Câu Đầu','Dính mồi ngay câu 1']);
  if(best>=5)T.push(['Chuỗi Thần Sầu','Đúng liền '+best+' câu']);
  if(hist.length&&hist[hist.length-1]==='ok')T.push(['Họa Sĩ Khắc Tinh','Qua được cú lừa cuối']);
  if(answered&&wrongN/answered>=.8)T.push(['Nạn Nhân Quốc Dân','Bị lừa ≥80% số câu']);
  if(total&&okN>=Math.ceil(total*.8))T.push(['Không Tin Ai Cả','Đúng ≥80% số câu']);
  if(!T.length)T.push(['Người Chơi Bình Thường','Chưa có gì đặc biệt — thử lại nhé!']);
  $('#titles').innerHTML=T.map((t,i)=>`<span class="title" style="animation-delay:${i*.15}s">${esc(t[0])}<small>${esc(t[1])}</small></span>`).join('');
  // thẻ cú lừa lớn nhất + xem lại từng cú
  const review=Array.isArray(m.review)?m.review.slice().sort((a,b)=>a.n-b.n):[];
  const entries=review.map(r=>{
    const L=S.log[r.n]||{};
    const opts=L.opts||null;
    const fooledPct=L.fooled!=null?L.fooled:(+r.pct||0);
    return {n:r.n,L,opts,ok:r.ok,pick:r.pick,res:r.res,pct:fooledPct,why:r.why||L.why||'',quip:r.quip||L.quip||'',
      ansTxt:opts?opts[r.ok]:null,pickTxt:opts&&r.pick>=0?opts[r.pick]:null,lure:(L.lure||[]).includes(r.pick)};
  });
  const big=entries.slice().sort((a,b)=>b.pct-a.pct)[0];
  const tc=$('#trapCard');
  if(big&&big.pct>0){tc.className='on';tc.innerHTML='🤡 Cú lừa lớn nhất trận: <b>'+esc(big.ansTxt||('Câu '+big.n))+'</b> — '+Math.round(big.pct)+'% bị lừa<small>'+esc(big.why)+'</small>'}
  else{tc.className='';tc.innerHTML=''}
  $('#review').innerHTML=entries.map(e=>{
    const art=e.L.groups&&e.L.groups.length?'<svg class="art" viewBox="0 0 240 160" role="img" aria-label="Hình câu '+e.n+'">'+e.L.groups.map(g=>g.raw).join('')+'</svg>':'<div class="ph">?</div>';
    const tag=e.res==='ok'?'ok':e.res==='no'?'no':'nn';
    return '<div class="rv">'+art+'<div><b><span class="tag '+tag+'">'+(e.res==='ok'?'ĐÚNG':e.res==='no'?'SAI':'BỎ')+'</span>'+e.n+'. '+esc(e.ansTxt||'—')+'</b><small>'
      +(e.pickTxt&&e.res==='no'?'Bạn chọn: '+esc(e.pickTxt)+(e.lure?' (dính mồi). ':'. '):'')
      +Math.round(e.pct)+'% cả phòng bị lừa. '+esc(e.why)+(e.quip?' '+esc(e.quip):'')+'</small></div></div>';
  }).join('');
  $('#share').textContent='📋 Chia sẻ kết quả';
  S.shareData={hist,okN,total:Math.max(total,hist.length),score:me.score,rk,big,champ};
  champ?snd.ok():beep(520,.1);
  setView('final');
}
function onFinalSync(m){
  if(!S.final||!S.finished)return;
  S.final=m;
  if(m.total)S.players=+m.total;
  const me=m.me||{};
  const top=Array.isArray(m.top)?m.top:[];
  const rk=+me.rank||0;
  const champ=!!me.champion||rk===1;
  $('#endT').textContent=champ?'BẠN VÔ ĐỊCH!':'KẾT QUẢ TRẬN';
  const isMe=r=>rk>0&&r&&r.rank===rk&&(me.score==null||+r.score===+me.score);
  const pod=(p,k,cls)=>p?`<div class="pod ${cls}${isMe(p)?' me':''}">${k===1?'<span class="crown">👑</span>':''}<span class="face">${isMe(p)?'🧑‍🎤':avOf(p.name)}</span><span class="nm">${esc(isMe(p)?'Bạn':p.name)}</span><span class="sc">${fmt(p.score)}</span><div class="st">${k}</div></div>`:'<div></div>';
  $('#podium').innerHTML=pod(top[1],2,'p2')+pod(top[0],1,'p1')+pod(top[2],3,'p3');
  const rest=top.slice(3,10);
  const rows=rest.map(p=>`<div class="row${isMe(p)?' me':''}"><span class="rk">${esc(p.rank)}</span><span class="av">${isMe(p)?'🧑‍🎤':avOf(p.name)}</span><span class="nm">${esc(isMe(p)?'Bạn':p.name)}</span><b>${fmt(p.score)}</b><span></span></div>`).join('');
  const inTop=top.some(isMe);
  const meRow=!inTop&&rk>0?`<div class="row me"><span class="rk">${rk}</span><span class="av">🧑‍🎤</span><span class="nm">Bạn</span><b>${fmt(me.score)}</b><span></span></div>`:'';
  const mineBig=$('#mine .big');if(mineBig)mineBig.textContent=`#${rk||'–'} · ${fmt(me.score)} điểm`;
  const mineReward=$('#mineReward');
  if(mineReward){
    const fruit=+((m.reward&&(m.reward.fruit??m.reward.coupon??m.reward.money))!=null?(m.reward.fruit??m.reward.coupon??m.reward.money):(me.fruit??me.coupon??me.money))||0;
    let rewardHtml='';
    if(fruit>0||champ){
      rewardHtml=`<div class="coupon">${fruit>0?'🍓 Thưởng Fruit: '+fmt(fruit):''}${champ?`<small>👑 Hạng 1: danh hiệu vô địch</small>`:''}</div>`;
      if(!fruit&&champ)rewardHtml=`<div class="coupon">👑 Hạng 1: danh hiệu vô địch</div>`;
    }
    mineReward.innerHTML=rewardHtml;
  }
  const mineTop=$('#mine .top3');if(mineTop)mineTop.innerHTML=rows+meRow;
  const review=Array.isArray(m.review)?m.review.slice().sort((a,b)=>a.n-b.n):[];
  const entries=review.map(r=>{
    const L=S.log[r.n]||{};
    const opts=L.opts||null;
    const fooledPct=+r.pct||0;
    if(S.log[r.n])S.log[r.n].fooled=fooledPct;
    return {n:r.n,L,opts,ok:r.ok,pick:r.pick,res:r.res,pct:fooledPct,why:r.why||L.why||'',quip:r.quip||L.quip||'',
      ansTxt:opts?opts[r.ok]:null,pickTxt:opts&&r.pick>=0?opts[r.pick]:null,lure:(L.lure||[]).includes(r.pick)};
  });
  const big=entries.slice().sort((a,b)=>b.pct-a.pct)[0];
  const tc=$('#trapCard');
  if(big&&big.pct>0){tc.className='on';tc.innerHTML='🤡 Cú lừa lớn nhất trận: <b>'+esc(big.ansTxt||('Câu '+big.n))+'</b> — '+Math.round(big.pct)+'% bị lừa<small>'+esc(big.why)+'</small>'}
  else{tc.className='';tc.innerHTML=''}
  $('#review').innerHTML=entries.map(e=>{
    const art=e.L.groups&&e.L.groups.length?'<svg class="art" viewBox="0 0 240 160" role="img" aria-label="Hình câu '+e.n+'">'+e.L.groups.map(g=>g.raw).join('')+'</svg>':'<div class="ph">?</div>';
    const tag=e.res==='ok'?'ok':e.res==='no'?'no':'nn';
    return '<div class="rv">'+art+'<div><b><span class="tag '+tag+'">'+(e.res==='ok'?'ĐÚNG':e.res==='no'?'SAI':'BỎ')+'</span>'+e.n+'. '+esc(e.ansTxt||'—')+'</b><small>'
      +(e.pickTxt&&e.res==='no'?'Bạn chọn: '+esc(e.pickTxt)+(e.lure?' (dính mồi). ':'. '):'')
      +Math.round(e.pct)+'% cả phòng bị lừa. '+esc(e.why)+(e.quip?' '+esc(e.quip):'')+'</small></div></div>';
  }).join('');
  if(S.shareData){S.shareData.rk=rk;S.shareData.champ=champ;S.shareData.big=big}
}
function shareResult(btn){
  const d=S.shareData;if(!d)return;
  const txt='🎨 Đuổi Hình Bắt Chữ – Đấu Trường Cú Lừa\n'+d.hist.map(h=>h==='ok'?'🟩':h==='no'?'🟥':'⬜').join('')+'\n'+d.okN+'/'+d.total+' đúng · '+fmt(d.score)+' điểm · hạng #'+d.rk+(d.champ?' 👑':'')
    +(d.big&&d.big.ansTxt?'\nCú lừa lớn nhất: '+d.big.ansTxt+' ('+Math.round(d.big.pct)+'% bị lừa)':'');
  const done=ok=>{btn.textContent=ok?'✔ Đã chép!':'Không chép được';setTimeout(()=>btn.textContent='📋 Chia sẻ kết quả',1800)};
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(()=>done(true),()=>fallbackCopy(txt,done));
    else fallbackCopy(txt,done);
  }catch(e){fallbackCopy(txt,done)}
}
function fallbackCopy(txt,done){
  try{const ta=document.createElement('textarea');ta.value=txt;ta.style.cssText='position:fixed;opacity:0;left:-999px';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();done(ok)}catch(e){done(false)}
}

/* ---------- chặn: thiết bị khác / đã kết thúc ---------- */
function showBlock(){
  const b=S.blocked;if(!b)return;
  if(b.kind==='other'){$('#msgT').textContent='Bạn đang chơi ở thiết bị khác';$('#msgS').textContent='Phiên này đã được chuyển sang một thẻ hoặc thiết bị khác của cùng tài khoản. Hãy quay lại đó để tiếp tục.';}
  else{$('#msgT').textContent='Sự kiện hôm nay đã kết thúc';$('#msgS').textContent=`Hẹn bạn trận Đuổi Hình Bắt Chữ lúc ${drawNextLabel()} lần tới!`;}
}

/* =====================================================================
   KẾT NỐI
   ===================================================================== */
function wsUrl(){
  const u=new URL('/api/draw/socket',location.href);u.protocol=u.protocol==='https:'?'wss:':'ws:';
  const a=new URLSearchParams(location.search).get('acct');if(a)u.searchParams.set('acct',a);   // chỉ để thử nhiều tài khoản khi dev
  return u.href;
}
function connect(){
  if(S.dead||S.finished)return;
  if(S.ws&&(S.ws.readyState===0||S.ws.readyState===1))return;
  clearTimeout(S.retryT);
  let ws;
  try{ws=new WebSocket(wsUrl())}catch(e){scheduleRetry();return}
  S.ws=ws;
  ws.onopen=()=>{if(S.ws!==ws)return;S.open=true;S.everOpen=true;S.backoff=1000;S.lastMsg=Date.now();updateNet();
    clearInterval(S.pingT);S.pingT=setInterval(()=>{
      if(Date.now()-S.lastMsg>50000){try{ws.close()}catch(e){}return}
      sendJSON({t:'ping'})},20000)};
  ws.onmessage=ev=>{S.lastMsg=Date.now();let m;try{m=JSON.parse(ev.data)}catch(e){return}if(m&&m.t)onMsg(m)};
  ws.onerror=()=>{};
  ws.onclose=ev=>{
    if(S.ws!==ws)return;
    S.open=false;S.downSince=Date.now();clearInterval(S.pingT);updateNet();
    if(ev.code===4001){S.dead=true;S.blocked={kind:'other'};showBlock();return}
    const c=S.c;
    if(c&&c.locked&&!c.confirmed&&c.ansState==='sent'&&now()<c.deadline+800)httpAns(c,true);   // đáp án chưa chắc tới máy chủ → gửi lại qua HTTP
    if(!S.finished)scheduleRetry();
  };
}
function scheduleRetry(){
  clearTimeout(S.retryT);
  S.retryT=setTimeout(connect,S.backoff);
  S.backoff=Math.min(10000,S.backoff*2);
}
function wake(){
  if(S.dead||S.finished)return;
  const st=S.ws?S.ws.readyState:3;
  if(st===3||st===2){S.backoff=1000;connect()}
  else if(st===1&&Date.now()-S.lastMsg>25000){try{S.ws.close()}catch(e){}}   // socket treo → ép nối lại
}
function updateNet(){
  const el=$('#netbar');
  emoEnable();
  const show=!S.open&&!S.dead&&!S.finished&&Date.now()-S.downSince>600;
  if(el.hidden===show)el.hidden=!show;
}

function onMsg(m){
  if(m.serverNow)S.off=+m.serverNow-Date.now();
  switch(m.t){
    case 'hello':
      S.phase=m.phase||'lobby';S.startAt=+m.q0||+m.startAt||S.startAt;if(m.total)S.total=+m.total;if(m.count!=null)S.count=+m.count||0;
      if(m.count!=null&&!S.players)S.players=+m.count||0;
      break;
    case 'lobby':
      S.startAt=+m.q0||+m.startAt||S.startAt;if(m.count!=null){S.count=+m.count||0;S.players=S.count}
      if(S.phase==='ended')S.phase='lobby';
      break;
    case 'q':S.phase='live';onQ(m);break;
    case 'stage':onStage(m);break;
    case 'reveal':onReveal(m);break;
    case 'reveal_sync':onRevealSync(m);break;
    case 'lens':onLens(m);break;
    case 'picked':{
      const c=S.c;if(c&&c.n===m.n){
        if(typeof m.choice==='number'&&!c.locked){c.pick=m.choice;c.locked=true;c.lockAt=now();const sd=(c.deadline-c.drawAt)/4;c.lockStage=clamp(Math.floor((c.lockAt-c.drawAt)/sd),0,3);c.lockSec12=clamp((c.lockAt-c.drawAt)/(c.deadline-c.drawAt)*12,0,12);markLocked(c)}
        c.confirmed=true;if(m.lens){c.zoom=true;camSet(FULL)}updateControls();updatePts(c,now());
      }
      break}
    case 'emo':onEmo(m);break;
    case 'final':onFinal(m);break;
    case 'final_sync':onFinalSync(m);break;
    case 'err':{
      const c=S.c;
      if(c&&c.locked&&!c.confirmed&&c.ansState==='sent'&&c.phase!=='reveal'&&Date.now()-c.sentAt<2500)failLock(c,m.msg);
      else if(c&&c.lensPending){c.lensPending=false;updateControls();toast(m.msg||'Không dùng được Soi')}
      else toast(m.msg||'Có lỗi xảy ra');
      break}
    case 'pong':break;
  }
  if(m.t==='lobby'||m.t==='hello')updateRoomLine();
}

/* =====================================================================
   SỰ KIỆN NGƯỜI DÙNG
   ===================================================================== */
function applySound(){$$('[data-act=snd]').forEach(b=>{b.setAttribute('aria-pressed',S.sound);b.textContent=S.sound?'🔊':'🔈'})}
function act(t){
  const a=t.dataset&&t.dataset.act;
  if(a==='min')post({drawEvent:'minimize'});
  else if(a==='close')post({drawEvent:'close'});
  else if(a==='snd'){S.sound=!S.sound;try{localStorage.setItem('draw.sound',S.sound?'1':'0')}catch(e){}applySound();beep(900,.04)}
  else if(t.id==='lock')lock();
  else if(t.id==='lens')useLens();
  else if(t.id==='share')shareResult(t);
  else if(t.classList.contains('emo'))emoTap(t);
  else if(t.classList.contains('ans'))select(+t.dataset.d);
}
/* cảm ứng: kích hoạt ngay khi nhả tay (pointerup), bỏ click trùng sau đó; chuột/bàn phím dùng click */
let tapAt=0,tapEl=null;
document.addEventListener('pointerup',e=>{
  if(e.pointerType==='mouse'||e.button>0)return;
  const t=e.target.closest&&e.target.closest('button');if(!t||t.disabled)return;
  tapAt=Date.now();tapEl=t;act(t);
});
document.addEventListener('click',e=>{
  const t=e.target.closest&&e.target.closest('button');if(!t||t.disabled)return;
  if(tapEl===t&&Date.now()-tapAt<700){tapEl=null;return}
  act(t);
});
document.addEventListener('keydown',e=>{
  const c=S.c;
  if(S.screen!=='game'||!c||c.phase!=='draw')return;
  if(e.target.closest&&e.target.closest('.winbtns'))return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key>='1'&&e.key<='4'){select(+e.key-1)}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();lock()}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){wake();tick()}});
addEventListener('pageshow',()=>wake());
addEventListener('online',()=>{S.backoff=1000;wake()});
addEventListener('message',e=>{
  if(location.origin!=='null'&&e.origin!==location.origin)return;
  const d=e.data;
  if(d&&d.drawCmd==='wake'){wake();tick()}
});

/* ---------- khởi động ---------- */
applySound();
crowd($('#crowd'),0);
setInterval(tick,40);
connect();
tick();
// hook kiểm thử (không dùng trong game)
window.__draw={S,now,tick};
})();
