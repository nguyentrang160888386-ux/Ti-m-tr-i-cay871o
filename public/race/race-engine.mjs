// Đua Thú Vui Nhộn (sự kiện 20:00 hằng ngày) — logic thuần, không I/O: lịch, chủ đề, tỉ lệ, kịch bản đua, chấm vé.
// Mỗi buổi 3 đợt; mỗi đợt một chủ đề (vịt, chó, ngựa…). Đợt: ĐẶT CƯỢC → XUẤT PHÁT → ĐUA → KẾT QUẢ.
// Kết quả bốc bằng crypto NGẪU NHIÊN ở MÁY CHỦ đúng lúc khoá cược (race-room.mjs) → không ai biết trước, client chỉ phát lại kịch bản.
// Tự chứa (không import) để client dùng lại cùng tệp cho bản xem trước / phát lại kịch bản.
export const VN_OFFSET_MS=7*3600000;
export function vnDay(ms){const d=new Date(ms+VN_OFFSET_MS);return String(d.getUTCFullYear())+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0');}
export const dayLabel=day=>day.slice(6,8)+'/'+day.slice(4,6);
export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
export function shuffle(arr,rand){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

export const ROUNDS=3,TICKETS=3,PLACES=3,MIN_RACERS=10,MAX_RACERS=10;   // chủ game 08/11: mỗi đợt đúng 10 con
export const LANES=MAX_RACERS;                 // số tay đua mỗi đợt
export const DEFAULT_START_HM='20:00';
export const DEFAULT_ROUND_MS=355000;          // 180s cược + 5s xuất phát + 150s đua + 20s kết quả (chủ game 08/11: cược 3', đua 2,5')
export const LOBBY_LEAD_MS=10*60000;           // vào sảnh (chat, xem đợt 1) từ 19:50
export const WINDOW_BEFORE_MS=15*60000,WINDOW_AFTER_MS=25*60000;
export const COUPON_BASE=20;                   // Fruit cho mỗi "1 lần tỉ lệ": vé x4,5 trúng = 90 Fruit (× RACE_COUPON_SCALE)
// XIÊN 3 (jackpot, chủ game 08/11): 3 vé trong một đợt trúng cả Nhất + Nhì + Ba → 50.000–100.000 Fruit theo tích 3 tỉ lệ
// (xiên 3 cửa mạnh ~50k, tích ≥ 1.500 = 100k). Nhiều người cùng trúng một đợt: tổng jackpot đợt tối đa JACKPOT_POOL, vượt thì chia theo tỉ lệ.
export const JACKPOT_MIN=50000,JACKPOT_MAX=100000,JACKPOT_FULL=1500,JACKPOT_POOL=500000;
export const JACKPOT_BASE=JACKPOT_MIN;         // (tên cũ cho client)
export const jackpotOf=prod=>Math.round((JACKPOT_MIN+(JACKPOT_MAX-JACKPOT_MIN)*Math.max(0,Math.min(1,(prod-60)/(JACKPOT_FULL-60))))/1000)*1000;
/** Áp quỹ jackpot của đợt: list = [{id,jackpot}] → trả Map id→jackpot sau khi chia (làm tròn xuống 100). */
export function poolJackpots(list,pool=JACKPOT_POOL){const tot=list.reduce((a,b)=>a+b.jackpot,0),k=tot>pool?pool/tot:1;return new Map(list.map(x=>[x.id,Math.floor(x.jackpot*k/100)*100]));}
export const BONUS_ALL3=JACKPOT_MAX;           // (giữ tên cũ cho client: mức jackpot tối đa)
// Vé NHẤT (chủ game 08/11): trúng con về nhất = 5.000 → 10.000 Fruit theo tỉ lệ (cửa mạnh ~5k, tỉ lệ ≥ x20 = 10k).
export const WIN_MIN=5000,WIN_MAX=10000,WIN_FULL_ODDS=20;
export const winPayout=o=>Math.round((WIN_MIN+(WIN_MAX-WIN_MIN)*Math.max(0,Math.min(1,(o-1.2)/(WIN_FULL_ODDS-1.2))))/100)*100;
export const ROUND_CAP=10000;                  // trần một người một đợt (= giới hạn một lần gửi quà Fruit; phát theo từng đợt)
export const RTP=0.9;                          // tỉ lệ trả thưởng kỳ vọng mỗi vé ≈ 0,9 × COUPON_BASE

// ---------- 10 chủ đề ----------
// move: kiểu di chuyển để client diễn hoạt; gags: tiểu phẩm (stall = dừng lại làm trò, boost = bứt tốc).
export const THEMES=[
 {id:'vit',name:'Đua Vịt Sông Quê',animal:'vịt',move:'swim',names:['Vịt Bầu','Vịt Xiêm','Quạc Quạc','Mỏ Vàng','Vịt Lội Ngược','Bé Lông Tơ','Vịt Chạy Deadline','Vịt Không Quay'],
  gags:[['lan','stall'],['banhmi','stall'],['quac','boost']]},
 {id:'cho',name:'Đua Chó Hẻm Nhỏ',animal:'chó',move:'run',names:['Lu Lu','Mực Hẻm','Vàng Ươm','Bông Xù','Ki Ki','Đốm Lắm Chuyện','Cún Ăn Vụng','Phốc Sóc'],
  gags:[['bong','stall'],['ngui','stall'],['vaydui','boost']]},
 {id:'ngua',name:'Đua Ngựa Vượt Rào',animal:'ngựa',move:'gallop',names:['Xích Thố Cỏ','Gió Lộng','Bạch Mã','Ô Long','Chiến Mã Sài Gòn','Ngựa Ô','Hí Hí','Nước Kiệu'],
  gags:[['co','stall'],['hi','stall'],['phi','boost']]},
 {id:'bo',name:'Đua Bò Ruộng Lúa',animal:'bò',move:'run',names:['Bò Vàng','Bò Sữa Nhỏ','Mooo Mooo','Bê Con','Bò Lạc','Sừng Cong','Bò Bía','Bò Khô'],
  gags:[['gam','stall'],['mooo','stall'],['hoang','boost']]},
 {id:'heo',name:'Đua Heo Ụt Ịt',animal:'heo',move:'run',names:['Ụt Ịt','Heo Mập','Bé Hồng','Heo Đất','Ỉn Con','Heo Quay Lại','Lợn Lành','Heo Nhảy Dù'],
  gags:[['bun','stall'],['dua','stall'],['lan','boost']]},
 {id:'ga',name:'Đua Gà Chạy Bộ',animal:'gà',move:'run',names:['Gà Ri','Gà Tre','Ò Ó O','Gà Mái Mơ','Chíp Chíp','Gà Công Nghiệp','Gà Chọi Hiền','Gà Bông'],
  gags:[['trung','stall'],['thoc','stall'],['bay','boost']]},
 {id:'rua',name:'Đua Rùa Thần Tốc',animal:'rùa',move:'crawl',names:['Rùa Tên Lửa','Mai Vàng','Rùa Ngủ Gật','Cụ Rùa','Rùa Lướt','Rùa Biển','Mai Xanh','Rùa Chậm Mà Chắc'],
  gags:[['ngu','stall'],['lat','stall'],['truot','boost']]},
 {id:'meo',name:'Đua Mèo Mái Nhà',animal:'mèo',move:'run',names:['Mướp','Miu Lười','Tam Thể','Mèo Mun','Bé Cam','Mèo Mập','Sữa Tươi','Mèo Ngái Ngủ'],
  gags:[['buom','stall'],['ngu','stall'],['phong','boost']]},
 {id:'ech',name:'Đua Ếch Lá Sen',animal:'ếch',move:'hop',names:['Ộp Ộp','Ếch Xanh','Nhái Bén','Cóc Tía','Ếch Lá Sen','Nhảy Xa','Lưỡi Dài','Bé Ộp'],
  gags:[['ruoi','stall'],['te','stall'],['nhay','boost']]},
 {id:'cua',name:'Đua Cua Bò Ngang',animal:'cua',move:'side',names:['Cua Đồng','Ghẹ Xanh','Càng To','Cua Ngang','Cua Hoàng Đế','Cáy Nhỏ','Cua Lột','Kẹp Kẹp'],
  gags:[['kep','stall'],['chui','stall'],['ngang','boost']]},
];
export const themeById=id=>THEMES.find(t=>t.id===id)||null;

// ---------- lịch ----------
const parseHM=x=>{const m=/^(\d{1,2}):(\d{2})$/.exec(String(x||'').trim());return m&&+m[1]<24&&+m[2]<60?[+m[1],+m[2]]:null;};
export function defaultStartAt(day,hm=DEFAULT_START_HM){
 const [H,M]=parseHM(hm)||parseHM(DEFAULT_START_HM);
 return Date.UTC(+day.slice(0,4),+day.slice(4,6)-1,+day.slice(6,8),H-7,M,0);
}
const roundMsOf=env=>Number(env.RACE_ROUND_MS)>=3000?Math.floor(Number(env.RACE_ROUND_MS)):DEFAULT_ROUND_MS;
export function config(env={},now=Date.now()){
 const fixed=Number(env.RACE_START_AT),useFixed=Number.isFinite(fixed)&&fixed>0;
 const day=useFixed?vnDay(fixed):vnDay(now);
 return timeline(day,useFixed?Math.floor(fixed):defaultStartAt(day,env.RACE_START_HM),roundMsOf(env));
}
export function configForDay(day,env={}){
 const fixed=Number(env.RACE_START_AT),useFixed=Number.isFinite(fixed)&&fixed>0&&vnDay(fixed)===day;
 return timeline(day,useFixed?Math.floor(fixed):defaultStartAt(day,env.RACE_START_HM),roundMsOf(env));
}
/** Co giãn theo round (để test nhanh): cược 180/355, xuất phát 5/355, đua 150/355, kết quả phần còn lại. */
export function timeline(day,startAt,round=DEFAULT_ROUND_MS){
 const betMs=Math.round(round*180/355),gateMs=Math.round(round*5/355),raceMs=Math.round(round*150/355),resultMs=round-betMs-gateMs-raceMs;
 const endAt=startAt+ROUNDS*round;
 return {day,startAt,round,betMs,gateMs,raceMs,resultMs,endAt,lobbyFrom:startAt-LOBBY_LEAD_MS,
  windowFrom:startAt-WINDOW_BEFORE_MS,windowUntil:Math.max(startAt+WINDOW_AFTER_MS,endAt+120000)};
}
export const roundStart=(t,r)=>t.startAt+r*t.round;
export const lockAt=(t,r)=>roundStart(t,r)+t.betMs;
export const goAt=(t,r)=>lockAt(t,r)+t.gateMs;
export const resultAt=(t,r)=>goAt(t,r)+t.raceMs;
export const SUBS=['bet','gate','race','result'];
/** Sự kiện e = r*4+k (k: 0 mở cược, 1 khoá, 2 xuất phát, 3 kết quả); e = 4*ROUNDS là hết buổi. */
export function eventTime(t,e){
 if(e>=4*ROUNDS)return t.endAt;
 const r=Math.floor(e/4),k=e%4;
 return [roundStart,lockAt,goAt,resultAt][k](t,r);
}
export function phaseAt(t,now){
 if(now<t.startAt)return {phase:'lobby',r:-1,sub:null,event:-1};
 if(now>=t.endAt)return {phase:'ended',r:ROUNDS-1,sub:null,event:4*ROUNDS};
 const r=Math.floor((now-t.startAt)/t.round);let k=0;
 for(let j=1;j<4;j++)if(now>=eventTime(t,r*4+j))k=j;
 return {phase:'live',r,sub:SUBS[k],event:r*4+k};
}
export function stateAt(t,now,enabled=true){
 if(!enabled)return 'off';
 if(now<t.lobbyFrom)return 'before';
 if(now<t.startAt)return 'lobby';
 if(now<t.endAt)return 'live';
 return 'ended';
}
export const inWindow=(t,now)=>now>=t.windowFrom&&now<=t.windowUntil;

// ---------- chủ đề + tên tay đua theo ngày (tất định, công khai — không ảnh hưởng kết quả) ----------
const hashSeed=s=>{let h=2166136261>>>0;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h>>>0;};
const dayIndex=day=>Math.floor(Date.UTC(+day.slice(0,4),+day.slice(4,6)-1,+day.slice(6,8))/86400000);
/** 3 chủ đề của ngày: đi lần lượt theo một vòng xáo cố định của 10 chủ đề → ngày liền kề không trùng, mọi chủ đề đều được chạy. */
export function themesFor(day){
 const order=shuffle(THEMES.map(t=>t.id),rng(hashSeed('race-themes-v1'))),n=order.length,base=dayIndex(day)*ROUNDS;
 return Array.from({length:ROUNDS},(_,r)=>order[(base+r)%n]);
}
// Hậu tố vui ghép với tên loài để đủ 20+ tay đua mỗi chủ đề.
const ADJ=['Tốc Độ','Ngủ Gật','Lắm Mồm','Mập Ú','Tí Hon','Bá Đạo','Hên Xui','Lười Biếng','Siêng Năng','Chảnh Chọe','Ăn Hại','Trùm Cuối','Bé Bự','Lầy Lội','Cute Phô Mai','Đi Lạc','Xì Tin','Nhanh Nhảu','Hay Quên','Tia Chớp','Đậu Hũ','Bánh Bao','Trà Sữa','Mì Tôm','Hột Vịt Lộn'];
export function namesFor(themeId){const th=themeById(themeId),sp=th.animal[0].toUpperCase()+th.animal.slice(1);return [...th.names,...ADJ.map(a=>sp+' '+a)].filter((x,i,a)=>a.indexOf(x)===i);}
export function racersFor(day,r,themeId,n=MAX_RACERS){
 const pick=shuffle(namesFor(themeId),rng(hashSeed(`race-names:${day}:${r}`))).slice(0,n);
 return pick.map((name,i)=>({lane:i,no:i+1,name}));
}
/** Số tay đua của đợt (10–20), rand từ máy chủ. */
export const racerCount=rand=>MIN_RACERS+Math.floor(rand()*(MAX_RACERS-MIN_RACERS+1));

// ---------- phong độ, xác suất, tỉ lệ ----------
/** rand: hàm [0,1) — MÁY CHỦ truyền crypto. Trả trọng số sức mạnh n tay đua: vài ứng viên sáng, phần lớn trung bình, vài "ngựa ô". */
export function makeStrengths(rand,n=6){
 const w=Array.from({length:n},()=>Math.round((0.7+Math.pow(rand(),2.2)*4.3)*100)/100);
 w[Math.floor(rand()*n)]=Math.round((4.2+rand()*1.2)*100)/100;   // luôn có một ứng viên số 1
 return w;
}
/** Xác suất CHÍNH XÁC (mô hình Plackett–Luce) để làn i về hạng k (k=0..2). */
export function placeProbs(w){
 const n=w.length,P=Array.from({length:n},()=>[0,0,0]);
 const rec=(used,depth,prob,rest)=>{
  if(depth===PLACES)return;
  for(let i=0;i<n;i++){if(used&(1<<i))continue;const p=prob*w[i]/rest;P[i][depth]+=p;rec(used|(1<<i),depth+1,p,rest-w[i]);}
 };
 rec(0,0,1,w.reduce((a,b)=>a+b,0));
 return P;
}
const r1=x=>Math.round(x*10)/10;
/** Tỉ lệ thưởng từng làn × hạng: ≈ RTP / xác suất, kẹp 1,2–40. */
export function oddsFrom(w){return placeProbs(w).map(ps=>ps.map(p=>r1(Math.min(40,Math.max(1.2,RTP/Math.max(p,1e-6))))));}
/** Sao phong độ 1..5 theo thứ hạng trọng số (để người chơi dễ đọc). */
export function formStars(w){const s=w.map((x,i)=>[x,i]).sort((a,b)=>b[0]-a[0]),out=Array(w.length);s.forEach(([,i],k)=>{out[i]=Math.max(1,5-Math.floor(k*5/w.length));});return out;}
/** Bốc thứ tự về đích theo Plackett–Luce bằng rand (máy chủ: crypto). */
export function drawOrder(w,rand){
 const left=w.map((x,i)=>[x,i]),out=[];
 while(left.length){let tot=left.reduce((a,b)=>a+b[0],0),u=rand()*tot,j=0;for(;j<left.length-1;j++){u-=left[j][0];if(u<0)break;}out.push(left[j][1]);left.splice(j,1);}
 return out;
}

// ---------- kịch bản đua (máy chủ sinh, client phát lại) ----------
// t trong [0,1] = phần của thời gian đua; p trong [0,1] = quãng đường. Mỗi tay đua: knots [[t,p],…] tăng dần, về đích (p=1) đúng thứ tự order.
export const SEGS=30;                           // 2,5 phút đua → mỗi đoạn ~5s
// Đột biến trên đường đua (cả trường đua thấy, đảo lộn thứ tự): [kiểu, nhóm mục tiêu].
export const MUTATIONS={set:['stall','top'],chuoi:['stall','tophalf'],ho:['stall','top1'],gio:['boost','back'],tat:['boost','last'],nam:['boost','mid'],ong:['boost','rand']};
const MUT_IDS=Object.keys(MUTATIONS);
/**
 * Kịch bản đua. order = thứ tự về đích ĐÃ BỐC (crypto, lúc khoá cược) — kịch bản chỉ quyết định CÁCH diễn ra, không đổi kết quả.
 * opts.hot = các làn được đặt vé nhiều nhất: làn hot KHÔNG vào top 3 sẽ dẫn đầu gần hết trận rồi dính đòn sát đích (cho "cay").
 */
export function makeScript(themeId,order,rand,opts={}){
 const th=themeById(themeId),n=order.length,fin=Array(n);
 // Top 3 về sát nhau (nửa số trận là "ảnh chụp đích"), phần còn lại rải tới ≤0,965. Con nhất cán đích ở ~86–90% thời gian đua (5 phút → ~4'20").
 let tt=0.86+rand()*0.04;
 fin[order[0]]=tt;tt+=rand()<0.5?0.002+rand()*0.004:0.006+rand()*0.012;
 if(n>1)fin[order[1]]=tt;tt+=0.003+rand()*0.014;
 if(n>2)fin[order[2]]=tt;
 const avg=(0.96-tt)/Math.max(1,n-3);
 for(let p=3;p<n;p++){tt+=avg*(0.4+rand()*1.2);fin[order[p]]=Math.min(0.965,tt);}
 const SP=[],gags=[],ev=[];
 for(let lane=0;lane<n;lane++){
  const place=order.indexOf(lane),sp=Array.from({length:SEGS},()=>0.6+rand()*0.8);
  // phong độ trồi sụt theo quãng (sóng chậm) để thứ hạng đổi liên tục suốt 3 phút
  const ph=rand()*6.28,amp=0.35+rand()*0.35,fq=0.25+rand()*0.15;for(let s=0;s<SEGS;s++)sp[s]*=1+amp*Math.sin(ph+s*fq);
  if(place===0&&rand()<0.6){for(let s=3;s<9;s++)sp[s]*=0.55;for(let s=SEGS-6;s<SEGS;s++)sp[s]*=1.45;}   // nhà vô địch lội ngược dòng
  if(place===n-1&&rand()<0.6){for(let s=0;s<5;s++)sp[s]*=1.6;}                                          // người về chót từng dẫn đầu
  if(place===1||place===2){for(let s=SEGS-4;s<SEGS;s++)sp[s]*=1.3;}                                    // nhì/ba rướn cuối → sát nút
  SP.push(sp);
 }
 const T=l=>fin[l];
 const prog=(l,t)=>{const sp=SP[l],Tl=T(l);if(t>=Tl)return 1;const x=t/Tl*SEGS,s=Math.floor(x);let a=0,tot=0;for(let k=0;k<SEGS;k++){tot+=sp[k];if(k<s)a+=sp[k];}return (a+sp[s]*(x-s))/tot;};
 const segOf=(l,t)=>Math.min(SEGS-1,Math.floor(t/T(l)*SEGS));
 const ranked=t=>[...Array(n).keys()].filter(l=>t<T(l)).sort((a,b)=>prog(b,t)-prog(a,t));
 const hit=(l,t,kind,len=1)=>{const s=segOf(l,t);for(let k=s;k<Math.min(SEGS,s+len);k++)SP[l][k]*=kind==='stall'?0.03:2.6;return s;};
 // 1) làn hot không đoạt giải: dẫn đầu tới ~85–92% quãng đua của nhà vô địch rồi dính đòn
 const winT=T(order[0]);
 for(const l of (opts.hot||[]).filter(l=>l>=0&&l<n&&order.indexOf(l)>=3).slice(0,2)){
  const tE=winT*(0.84+rand()*0.08);
  for(let tries=0;tries<4;tries++){
   const s=segOf(l,tE);for(let k=0;k<s;k++)SP[l][k]*=1.35;
   const r=ranked(tE);if(r[0]===l)break;
  }
  const s=hit(l,tE,'stall',3),id=['set','chuoi','ho'][Math.floor(rand()*3)];
  ev.push({id,kind:'stall',t0:T(l)*s/SEGS,t1:T(l)*(s+3)/SEGS,lanes:[l],hot:1});
 }
 // 2) đột biến ngẫu nhiên: 5–7 lần, ≥2 lần ở đoạn cuối
 const M=5+Math.floor(rand()*3),times=[];
 for(let k=0;k<M;k++)times.push(k<2?winT*(0.66+rand()*0.26):winT*(0.08+rand()*0.6));
 times.sort((a,b)=>a-b);
 let lastId='';
 for(const tE of times){
  let id=MUT_IDS[Math.floor(rand()*MUT_IDS.length)];if(id===lastId)id=MUT_IDS[(MUT_IDS.indexOf(id)+1)%MUT_IDS.length];lastId=id;
  const [kind,who]=MUTATIONS[id],r=ranked(tE);if(r.length<3)continue;
  const pickN=(arr,k)=>shuffle(arr,rand).slice(0,k);
  const tg=who==='top'?r.slice(0,1+Math.floor(rand()*2)):who==='top1'?r.slice(0,1):who==='tophalf'?pickN(r.slice(0,Math.ceil(r.length/2)),2+Math.floor(rand()*3))
   :who==='back'?r.slice(-Math.max(2,Math.floor(r.length*0.3))):who==='last'?r.slice(-1-Math.floor(rand()*2)):who==='mid'?pickN(r.slice(2,-2),1):pickN(r,3+Math.floor(rand()*2));
  if(!tg.length)continue;
  const len=kind==='stall'?(id==='set'?2:1):2;let t0=1,t1=0;
  for(const l of tg){const s=hit(l,tE,kind,len);t0=Math.min(t0,T(l)*s/SEGS);t1=Math.max(t1,T(l)*(s+len)/SEGS);}
  ev.push({id,kind,t0,t1,lanes:tg});
 }
 // 3) tiểu phẩm riêng từng con (theo chủ đề)
 for(let lane=0;lane<n;lane++){
  const sp=SP[lane],nG=2+Math.floor(rand()*3),Tl=T(lane);
  for(let g=0;g<nG;g++){
   const [id,kind]=th.gags[Math.floor(rand()*th.gags.length)],seg=1+Math.floor(rand()*(SEGS-2));
   if(sp[seg]<0.2||sp[seg]>2)continue;          // không chồng lên đột biến
   sp[seg]=kind==='stall'?0.05:sp[seg]*2.2;
   gags.push({lane,id,kind,t0:Math.round(Tl*seg/SEGS*1000)/1000,t1:Math.round(Tl*(seg+1)/SEGS*1000)/1000});
  }
 }
 const lanes=SP.map((sp,l)=>{const Tl=T(l),tot=sp.reduce((a,b)=>a+b,0);let acc=0;const knots=[[0,0]];
  for(let s=0;s<SEGS;s++){acc+=sp[s];knots.push([Math.round(Tl*(s+1)/SEGS*10000)/10000,s===SEGS-1?1:Math.round(acc/tot*10000)/10000]);}return knots;});
 gags.sort((a,b)=>a.t0-b.t0);
 const r3=x=>Math.round(x*1000)/1000;
 return {lanes,gags,ev:ev.map(e=>({...e,t0:r3(e.t0),t1:r3(e.t1)})).sort((a,b)=>a.t0-b.t0),fin:fin.map(x=>Math.round(x*10000)/10000),seed:Math.floor(rand()*2147483647)};
}
/** Vị trí làn tại t — nội suy CONG đơn điệu (Fritsch–Carlson): vận tốc liền mạch, không khựng ở mốc kịch bản. Chỉ để vẽ. */
const smoothCache=new WeakMap();
export function posAtSmooth(knots,t){
 if(t<=0)return 0;const n=knots.length;if(t>=knots[n-1][0])return 1;
 let m=smoothCache.get(knots);
 if(!m){const d=[];for(let i=0;i<n-1;i++){const dt=knots[i+1][0]-knots[i][0];d.push(dt>0?(knots[i+1][1]-knots[i][1])/dt:0);}
  m=[d[0]];for(let i=1;i<n-1;i++)m.push(d[i-1]*d[i]<=0?0:(d[i-1]+d[i])/2);m.push(d[n-2]);
  for(let i=0;i<n-1;i++){if(d[i]===0){m[i]=m[i+1]=0;continue;}const a=m[i]/d[i],b=m[i+1]/d[i],h=a*a+b*b;if(h>9){const k=3/Math.sqrt(h);m[i]=k*a*d[i];m[i+1]=k*b*d[i];}}
  smoothCache.set(knots,m);}
 let i=1;while(i<n&&t>knots[i][0])i++;
 const [t0,p0]=knots[i-1],[t1,p1]=knots[i],h=t1-t0,u=h>0?(t-t0)/h:1,u2=u*u,u3=u2*u;
 return Math.min(1,Math.max(0,(2*u3-3*u2+1)*p0+(u3-2*u2+u)*h*m[i-1]+(-2*u3+3*u2)*p1+(u3-u2)*h*m[i]));
}
/** Vị trí làn tại t (nội suy tuyến tính theo knots). */
export function posAt(knots,t){
 if(t<=0)return 0;
 for(let i=1;i<knots.length;i++)if(t<=knots[i][0]){const [a,pa]=knots[i-1],[b,pb]=knots[i];return pa+(pb-pa)*(b>a?(t-a)/(b-a):1);}
 return 1;
}

// ---------- vé cược (chủ game 08/11): 3 vé = chọn 3 CON khác nhau; thưởng theo hạng con đó về ----------
// Thưởng tới TOP 5 (chủ game 08/11): Nhất 800×, Nhì 300×, Ba 150×, Tư 100×, Năm 80× hệ số cửa (x1–x6, cửa hiếm hệ số cao); hạng 6–10 vẫn 60 an ủi.
// Cả 3 con vào top 3 = XIÊN 3 (jackpot 4k–12k). Mô phỏng: xui nhất ~540/tối (9 vé × 60), giữa ~2,6k, 1% hên nhất 10–16k, cao nhất ~30k.
export const PLACE_BASE=[800,300,150,100,80],REWARD_PLACES=5,CONSOLATION=60,MULT_MAX=6,XIEN_MIN=4000,XIEN_MAX=12000;
export const DAILY_CAP=ROUND_CAP*3+XIEN_MAX*3;
// Chuỗi ngày chơi (08/11): ngày thứ k liên tiếp có vé → +STREAK_STEP×min(k,STREAK_MAX). Vua Dự Đoán (hạng 1 buổi) +KING_BONUS; 👑 khi chat 7 ngày.
export const STREAK_STEP=100,STREAK_MAX=7,KING_BONUS=1000,KING_DAYS=7;
export const streakBonus=k=>k>0?STREAK_STEP*Math.min(STREAK_MAX,k):0;
export const prevDay=day=>{const d=new Date(Date.UTC(+day.slice(0,4),+day.slice(4,6)-1,+day.slice(6,8))-86400000);return String(d.getUTCFullYear())+String(d.getUTCMonth()+1).padStart(2,'0')+String(d.getUTCDate()).padStart(2,'0');};
/** Số ngày liên tiếp KẾT THÚC HÔM QUA mà tài khoản có chơi (days = tập 'YYYYMMDD' đã chơi). */
export function prevStreak(day,days){let k=0,d=prevDay(day);while(days.has(d)&&k<60){k++;d=prevDay(d);}return k;}
/** Tổng kết buổi: rows [{id,tickets,wins,raw,rounds}], bad = Set acc không đủ điều kiện, prev = Map id→chuỗi đến hôm qua. */
export function finalizeNight(rows,bad,prev){
 const res=rows.map(x=>{const eligible=!bad.has(x.id),base=eligible?Math.min(DAILY_CAP,x.raw):0,streak=eligible&&x.tickets>0?(prev.get(x.id)||0)+1:0;
  return {...x,eligible,base,streak,streakBonus:eligible?streakBonus(streak):0,kingBonus:0,capped:x.raw>DAILY_CAP};});
 res.sort((a,b)=>b.base-a.base||b.wins-a.wins||a.id.localeCompare(b.id));
 const king=res.find(r=>r.eligible&&r.base>0);if(king)king.kingBonus=KING_BONUS;
 res.forEach((r,i)=>{r.rank=i+1;r.coupon=r.base+r.streakBonus+r.kingBonus;r.king=r===king;});
 return res;
}  // trần một người một buổi (vé thường + XIÊN 3) = 66.000
export function multsFrom(w){return placeProbs(w).map(p=>Math.round(Math.min(MULT_MAX,Math.max(1,0.2/Math.max(p[0],1e-6)))*10)/10);}
const r10=x=>Math.round(x/10)*10;
export function payTable(w){return multsFrom(w).map(m=>PLACE_BASE.map(b=>r10(b*m)));}
export const xienOf=prodMult=>Math.round(Math.min(XIEN_MAX,Math.max(XIEN_MIN,XIEN_MIN*prodMult/2))/1000)*1000;
/** Vé mới: tickets = [[lane,at],…]. Trả '' nếu hợp lệ. */
export function pickError(tickets,lane,n=LANES){
 if(!Number.isInteger(lane)||lane<0||lane>=n)return 'Tay đua không hợp lệ';
 if(tickets.length>=TICKETS)return 'Bạn đã dùng hết 3 vé của đợt này';
 if(tickets.some(k=>k[0]===lane))return 'Bạn đã đặt con này rồi';
 return '';
}
/** Chấm vé: order = thứ tự về đích, pay[lane]=[nhất,nhì,ba], mult[lane]. */
export function settlePicks(tickets,order,pay,mult,scale=1){
 const sc=Number.isFinite(Number(scale))&&Number(scale)>=0?Number(scale):1;
 const res=tickets.map(([lane])=>{const place=order.indexOf(lane)+1,top=place>=1&&place<=REWARD_PLACES,coupon=Math.round((top?pay[lane][place-1]:CONSOLATION)*sc);return {lane,place,win:top,coupon};});
 const wins=res.filter(x=>x.win).length,all3=tickets.length===TICKETS&&res.every(x=>x.place>=1&&x.place<=3);
 const jackpot=all3?Math.round(xienOf(res.reduce((a,b)=>a*mult[b.lane],1))*sc):0;
 const raw=res.reduce((a,b)=>a+b.coupon,0),coupon=Math.min(Math.round(ROUND_CAP*Math.max(1,sc)),raw)+jackpot;
 return {tickets:res,wins,all3,jackpot,coupon};
}
// ---------- vé cũ (con + hạng) — giữ cho tương thích/test, không còn dùng ----------
/** Kiểm vé mới. tickets = vé đã chốt của người này trong đợt. Trả '' nếu hợp lệ. */
export function ticketError(tickets,lane,place,n=LANES){
 if(!Number.isInteger(lane)||lane<0||lane>=n)return 'Tay đua không hợp lệ';
 if(!Number.isInteger(place)||place<1||place>PLACES)return 'Hạng cược không hợp lệ';
 if(tickets.length>=TICKETS)return 'Bạn đã dùng hết 3 vé của đợt này';
 if(tickets.some(k=>k[0]===lane&&k[1]===place))return 'Bạn đã có vé này rồi';
 return '';
}
/** Chấm vé một đợt: tickets [[lane,place,at],…], order = thứ tự về đích, odds[lane][place-1]. */
export function settleTickets(tickets,order,odds,scale=1){
 const sc=Number.isFinite(Number(scale))&&Number(scale)>=0?Number(scale):1;
 const res=tickets.map(([lane,place])=>{const win=order[place-1]===lane,o=odds[lane][place-1];return {lane,place,odds:o,win,coupon:win?Math.round((place===1?winPayout(o):COUPON_BASE*o)*sc):0};});
 const wins=res.filter(x=>x.win).length,all3=tickets.length===TICKETS&&wins===TICKETS;
 const jackpot=all3?Math.round(jackpotOf(res.reduce((a,b)=>a*b.odds,1))*sc):0;
 // trần ROUND_CAP chỉ áp phần vé thường; jackpot cộng riêng (máy chủ chia thành nhiều gói quà ≤10.000)
 const raw=res.reduce((a,b)=>a+b.coupon,0),coupon=Math.min(Math.round(ROUND_CAP*Math.max(1,sc)),raw)+jackpot;
 return {tickets:res,wins,all3,jackpot,coupon,capped:raw>ROUND_CAP*Math.max(1,sc)};
}
