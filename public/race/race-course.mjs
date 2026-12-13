// Đua Thú — đường đua biến ảo: mỗi trận một đường đua sinh từ hạt giống (máy chủ gửi `course` khi mở đợt, chỉ để vẽ, không ảnh hưởng kết quả).
// Đường đua là một dải 2D (nhìn ngang) đi qua: đất bằng, đồi, khúc cua tay áo leo núi, vòng xoắn, nhảy hố, đường hầm, bơi mặt nước,
// lặn đáy biển, bay trời bằng bóng bay, tên lửa lên vũ trụ, nhảy dù về. Tay đua KHÔNG chia làn: lệch ngang tự do trong dải đường, đan chéo nhau.
import {rng} from './race-engine.mjs';

export const SEA=0,LAND=-14,FLOOR=200,HW=10;   // y thế giới: âm = trên mặt biển
const PI=Math.PI;

/** Hạt giống → đường đua. Trả {pts:[{x,y,a,kind,d}],len,secs:[{kind,d0,d1}],box}. */
export function buildCourse(theme,seed,pieces=30){
  const rand=rng((seed>>>0)||1),pts=[];let x=0,y=LAND,a=0;
  const push=k=>pts.push({x,y,a,kind:k});
  const step=(len,k,da=0)=>{const n=Math.max(1,Math.ceil(len/2));for(let i=0;i<n;i++){a+=da/n;x+=Math.cos(a)*len/n;y+=Math.sin(a)*len/n;push(k);}};
  const straight=(len,k)=>step(len,k,0),arc=(r,da,k)=>step(Math.abs(da)*r,k,da);
  /** Lên/xuống tới yT rồi đi thẳng lại (bắt đầu & kết thúc nằm ngang). */
  const steer=(yT,k,slope=0.6,r=40,k2)=>{
    const dir=yT<y?-1:1,need=Math.abs(yT-y),curve=r*(1-Math.cos(slope));
    const sl=need>2*curve?slope:Math.max(0.15,Math.acos(Math.max(-1,Math.min(1,1-need/(2*r)))));
    const c2=r*(1-Math.cos(sl));
    arc(r,dir*sl,k);straight(Math.max(0,(need-2*c2)/Math.sin(sl)),k);arc(r,-dir*sl,k2||k);a=0;
  };
  const P={
    flat:()=>straight(60+rand()*60,'land'),
    hill:()=>{const r=60+rand()*30;arc(r,-0.5,'land');arc(r,1,'land');arc(r,-0.5,'land');a=0;},
    jump:()=>{straight(20,'ramp');arc(40,-0.55,'ramp');arc(70,1.1,'air');arc(40,-0.55,'land');a=0;straight(20,'land');},
    zigzag:()=>{const r=20;straight(20,'climb');arc(r,-PI/2,'climb');straight(26,'climb');arc(r,-PI/2,'climb');straight(110,'climb');arc(r,PI/2,'climb');straight(26,'climb');arc(r,PI/2,'climb');a=0;straight(40,'climb');steer(LAND,'slide',0.55,40);},
    loop:()=>{straight(30,'land');arc(34,-2*PI,'loop');a=0;straight(30,'land');},
    tunnel:()=>straight(110+rand()*40,'tunnel'),
    swim:()=>{steer(SEA+2,'land',0.35,40,'water');straight(130+rand()*60,'water');steer(LAND,'water',0.35,40,'land');},
    dive:()=>{steer(SEA+2,'land',0.35,40,'water');steer(110+rand()*50,'dive',0.75,36,'under');straight(130+rand()*60,'under');steer(SEA+2,'rise',0.75,36,'water');steer(LAND,'water',0.35,40,'land');},
    sky:()=>{straight(20,'ramp');steer(-80,'ramp',0.5,50,'sky');steer(-230-rand()*40,'sky',0.9,50);straight(80,'sky');arc(80,-0.35,'sky');arc(80,0.7,'sky');arc(80,-0.35,'sky');a=0;straight(40,'sky');steer(LAND,'glide',0.55,70,'land');},
    rocket:()=>{straight(30,'pad');steer(-480,'rocket',1.25,30,'space');straight(150,'space');steer(LAND,'glide',0.7,80,'land');},
    // ---- chặng mới 08/11 ----
    coaster:()=>{straight(20,'coaster');for(let k=0;k<3+Math.floor(rand()*2);k++){const r=40+rand()*25,d=0.7+rand()*0.3;arc(r,-d,'coaster');arc(r,2*d,'coaster');arc(r,-d,'coaster');a=0;}straight(20,'coaster');},
    loop2:()=>{straight(24,'coaster');arc(30,-2*PI,'loop');a=0;straight(16,'coaster');arc(30,-2*PI,'loop');a=0;straight(24,'coaster');},
    cannon:()=>{straight(26,'cannon');arc(40,-1.0,'cannon');arc(220,2.0,'air');arc(40,-1.0,'land');a=0;straight(20,'land');},
    bridge:()=>{straight(16,'land');straight(150+rand()*80,'bridge');straight(16,'land');},
    fall:()=>{straight(20,'land');steer(SEA+2,'fall',1.35,14,'water');straight(70+rand()*50,'water');steer(LAND,'water',0.35,40,'land');},
    bounce:()=>{for(let k=0;k<3+Math.floor(rand()*3);k++){straight(14,'tramp');arc(26,-1.1,'bounce');arc(26,2.2,'bounce');arc(26,-1.1,'bounce');a=0;}straight(14,'tramp');},
    clouds:()=>{straight(16,'ramp');steer(-150-rand()*60,'ramp',0.6,50,'cloud');for(let k=0;k<3;k++){straight(30+rand()*30,'cloud');arc(28,-0.9,'air');arc(28,1.8,'air');arc(28,-0.9,'cloud');a=0;}straight(30,'cloud');steer(LAND,'glide',0.5,70,'land');},
    snow:()=>{straight(20,'snow');steer(-170-rand()*50,'snow',0.7,40);straight(30,'snow');steer(LAND,'slide',0.45,60,'land');},
  };
  // Thiên hướng theo con vật: vịt/ếch/cua thích nước, ngựa thích nhảy, mèo thích leo mái, gà thích bay…
  const bias={vit:{swim:3,dive:3,fall:2},ech:{swim:3,dive:2,jump:2,bounce:3},cua:{dive:3,swim:2,fall:2},ngua:{jump:3,hill:2,bridge:2,cannon:2},meo:{zigzag:3,loop:2,clouds:2,coaster:2},ga:{sky:3,jump:2,clouds:3,cannon:2},cho:{loop:2,tunnel:2,coaster:3,bridge:2},bo:{hill:2,tunnel:2,snow:2,bridge:2},heo:{dive:2,hill:2,coaster:2,bounce:2},rua:{dive:3,rocket:2,snow:2}}[theme]||{};
  const pickW=(list)=>{const w=list.map(k=>1+(bias[k]||0)),tot=w.reduce((s,v)=>s+v,0);let u=rand()*tot;for(let i=0;i<list.length;i++){u-=w[i];if(u<0)return list[i];}return list[0];};
  // 3 phút đua ≈ 11 chặng (~6.000 đơn vị): luôn có ≥1 lần lên trời/vũ trụ và ≥1 lần xuống nước; không chặng nào lặp liền nhau.
  // ~30 chặng cho 5 phút: luôn có trời/vũ trụ, biển, tàu lượn/vòng xoắn, đại bác/bạt nhún; không chặng nào lặp liền nhau.
  const plan=[rand()<0.4?'rocket':'sky',pickW(['dive','swim','fall']),pickW(['coaster','loop2','loop']),pickW(['cannon','bounce']),pickW(['clouds','sky']),pickW(['dive','fall','swim']),pickW(['bridge','snow','zigzag'])];
  const pool=['hill','jump','zigzag','loop','tunnel','swim','dive','coaster','loop2','cannon','bridge','fall','bounce','clouds','snow','sky','jump','coaster','bridge'];
  while(plan.length<pieces)plan.push(pickW(pool));
  for(let i=plan.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[plan[i],plan[j]]=[plan[j],plan[i]];}
  for(let i=1;i<plan.length;i++)if(plan[i]===plan[i-1]){const j=plan.findIndex((x,k)=>k>i&&x!==plan[i]&&x!==plan[i-1]);if(j>0)[plan[i],plan[j]]=[plan[j],plan[i]];else plan[i]='flat';}
  straight(70,'start');
  for(const k of plan){P[k]();straight(18,'land');}
  straight(90,'finish');
  // độ dài + đoạn
  let d=0;pts[0].d=0;
  for(let i=1;i<pts.length;i++){d+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);pts[i].d=d;}
  const secs=[];for(const p of pts){const s=secs[secs.length-1];if(!s||s.kind!==p.kind)secs.push({kind:p.kind,d0:p.d,d1:p.d});else s.d1=p.d;}
  let bx0=1e9,bx1=-1e9,by0=1e9,by1=-1e9;for(const p of pts){bx0=Math.min(bx0,p.x);bx1=Math.max(bx1,p.x);by0=Math.min(by0,p.y);by1=Math.max(by1,p.y);}
  return {pts,len:d,secs,plan,box:[bx0,by0,bx1,Math.max(by1,SEA+20)],seed};
}
/** Điểm trên đường ở quãng d (nội suy). */
export function pointAt(c,d){
  const P=c.pts;if(d<=0)return P[0];if(d>=c.len)return P[P.length-1];
  let lo=0,hi=P.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(P[m].d<=d)lo=m;else hi=m;}
  const A=P[lo],B=P[hi],k=(d-A.d)/Math.max(1e-6,B.d-A.d);
  return {x:A.x+(B.x-A.x)*k,y:A.y+(B.y-A.y)*k,a:A.a+(B.a-A.a)*k,kind:k<0.5?A.kind:B.kind,d};
}
/** Độ lệch ngang (-1..1) tất định theo làn/quãng/giờ — mọi người xem thấy giống nhau, đan chéo liên tục. */
export function lateral(lane,d,t,seed=0){
  const s=(seed%997)*0.01;
  const v=0.55*Math.sin(d*0.011+lane*2.1+s)+0.3*Math.sin(d*0.0055+lane*1.3)+0.2*Math.sin(d*0.023+lane*0.7+s*3);   // chỉ theo quãng đường → đan chéo mượt, không rung tại chỗ
  return Math.max(-1,Math.min(1,v));
}
/** Chế độ di chuyển ở điểm p (theo loại đoạn + độ cao). */
export function modeAt(p){
  const k=p.kind;
  if(p.y>SEA+5)return 'under';
  if(k==='water'||((k==='dive'||k==='rise')&&p.y>SEA-3))return 'swim';
  if(k==='rocket')return 'rocket';
  if(k==='space')return 'space';
  if(k==='sky'||(k==='ramp'&&p.y<-70))return 'balloon';
  if(k==='glide')return 'chute';
  if(k==='air')return 'air';
  if(k==='slide')return 'slide';
  if(k==='bounce')return 'air';
  if(k==='coaster')return 'cart';
  if(k==='fall')return p.y<SEA-3?'air':'swim';
  return 'run';
}
export const SEC_NAME={coaster:'tàu lượn siêu tốc',cannon:'đại bác',bridge:'cầu treo',fall:'thác nước',bounce:'bạt nhún',tramp:'bạt nhún',cloud:'đường mây',snow:'núi tuyết',climb:'khúc cua tay áo',loop:'vòng xoắn tử thần',tunnel:'đường hầm tối om',water:'sông nước',dive:'đáy biển',under:'đáy biển',sky:'bầu trời',rocket:'vũ trụ',space:'vũ trụ',glide:'nhảy dù',air:'hố tử thần',slide:'cầu trượt băng',ramp:'dốc phóng'};
