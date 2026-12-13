// Đua Thú — sprite con vật kiểu chibi, dựng bằng khối hình + tô khối 3 tông (đèn trên‑trái) + viền tự động.
// 28×22 điểm ảnh, nhìn ngang hướng phải, 4 khung chạy. sprite(id, frame, lane) → canvas (cache). Khăn quàng màu theo làn.
const W=28,H=22,GROUND=21,INK='#2a1c1c',PAD=5;
const LANE=[['#e53935','#ff7b76','#9c1f1c'],['#ff8f1f','#ffb766','#b35a00'],['#ffcf33','#ffe78a','#b38a00'],['#43a047','#7fd27a','#22682a'],['#1e88e5','#6cb8ff','#0d4f8f'],
 ['#9c5bd6','#c79bff','#5e2f8f'],['#ff6fb1','#ffa8d2','#b23a74'],['#1fb5a8','#6fe0d4','#0f6f66'],['#8d5a3b','#b98560','#5a3520'],['#e8e8f0','#ffffff','#9a9aa8']];
// bảng màu [sáng, gốc, tối]
const M={
 duck:['#fff2a0','#ffd93b','#e0a417'],beak:['#ffc070','#ff8a1f','#c45e00'],
 dog:['#e8b47c','#c98a4b','#8f5a2b'],dogd:['#a8703c','#7d4a22','#55301a'],cream:['#fff3dc','#f3d9a8','#c9a874'],
 horse:['#c88b5e','#9a5f38','#6b3d22'],mane:['#5a3a26','#3a2418','#24150c'],hoof:['#5a4a3a','#3a2e24','#241a12'],
 cow:['#ffffff','#f3eee2','#c9c2b0'],spot:['#4a3a32','#2a1c1c','#1a1010'],pink:['#ffd0d0','#f4a6a6','#d07a7a'],horn:['#fff6d0','#efe0a6','#bfa86a'],
 pig:['#ffd0dc','#f7a8b8','#d97a92'],snout:['#ffe0e8','#ffc6d4','#e08aa0'],
 hen:['#ffffff','#f5f0e6','#cfc6b4'],comb:['#ff6b62','#e53935','#a8211e'],leg:['#ffd070','#ffb020','#c47c00'],
 shell:['#7fd27a','#43a047','#2e7d32'],shell2:['#d8f08a','#b7d66a','#8aa84a'],skin:['#cfe89a','#a8cc6a','#7a9a44'],
 cat:['#ffc888','#f6a04d','#c9702a'],catd:['#d07a32','#b0601e','#7a3e10'],
 frog:['#9ee87a','#6cc24a','#3f8f2e'],belly:['#f0ffd0','#d9f2a0','#a8c870'],
 crab:['#ff8a6a','#e8502e','#a8321a'],eye:['#ffffff','#ffffff','#d8d8e8'],
};
function mk(){
  const mat=new Array(W*H).fill(null),cen=new Array(W*H).fill(null);
  const put=(x,y,m,c)=>{if(!P.noBob)y+=P.dy;x|=0;y|=0;if(x<0||y<0||x>=W||y>=H)return;mat[y*W+x]=m;cen[y*W+x]=c;};
  const P={dy:0,noBob:false,
    ell(cx,cy,rx,ry,m){const c=[cx,cy,rx,ry];for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){const dx=(x+0.5-cx)/rx,dy=(y+0.5-cy)/ry;if(dx*dx+dy*dy<=1)put(x,y,m,c);}},
    rect(x,y,w,h,m){const c=[x+w/2,y+h/2,w/2,h/2];for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,m,c);},
    line(x0,y0,x1,y1,m,wd=2){const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)*2));for(let k=0;k<=n;k++){const t=k/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;for(let a=0;a<wd;a++)for(let b=0;b<wd;b++)put(x-wd/2+a+0.5,y-wd/2+b+0.5,m,[x0,y0,wd,wd]);}},
    px(x,y,m){put(x,y,m,null);},
    mat,cen,
  };
  return P;
}
/** chân chạy: hông (hx,hy), dài len, pha ph (rad), dày wd */
/** Chân chạy có khớp gối: hông (hx,hy) bám thân (nhún theo P.dy), bàn chân theo pha ph: sải ±3,6, nhấc tới 3 điểm ảnh khi đưa chân về trước. */
function leg(P,hx,hy,len,ph,m,wd=2,foot){
  const hy2=hy+P.dy,dx=Math.sin(ph)*3.6,swing=Math.cos(ph),lift=Math.max(0,swing)*3;
  const fx=hx+dx,fy=Math.min(GROUND,hy2+len)-lift;
  const kx=hx+dx*0.35+(swing>0?1.4:-0.4),ky=hy2+(fy-hy2)*0.5;       // gối gập ra trước khi nhấc chân
  P.noBob=true;P.line(hx,hy2,kx,ky,m,wd);P.line(kx,ky,fx,fy,m,wd);if(foot)P.rect(Math.round(fx-wd/2),Math.round(fy),wd+1,1,foot);P.noBob=false;
}
export const FRAMES=8;
const PH=f=>f*Math.PI*2/FRAMES;   // 8 khung một chu kỳ
// ---------- 10 con ----------
const DEF={
  vit(P,f){const b=0;
    P.ell(9,15-Math.sin(PH(f))*0.8,3,2,'duck');                 // đuôi ngoe nguẩy
    P.ell(13,15+b*0.3,7,4.6,'duck');                           // thân
    P.ell(12,14.5,3.6,2.4,'duck_w');                           // cánh
    P.rect(17,9,3,6,'duck');                                   // cổ
    P.ell(19,8,4,3.8,'duck');                                  // đầu
    P.ell(23.6,9.4,2.6,1.3,'beak');                            // mỏ
    P.rect(16,13,4,2,'scarf');
    if(f>=0){leg(P,11,19,2.5,PH(f),'leg',1,'leg');leg(P,15,19,2.5,PH(f)+Math.PI,'leg',1,'leg');}
    return {eye:[20,7],blush:[18,10]};},
  cho(P,f){
    P.line(5,12,3+Math.cos(PH(f)*2)*1.2,8+Math.sin(PH(f)*2)*1.2,'dog',2);   // đuôi vẫy
    leg(P,7,16,5,PH(f)+Math.PI,'dogd');leg(P,16,16,5,PH(f)+Math.PI*1.5,'dogd');
    P.ell(11.5,14,7,4.2,'dog');P.ell(11,15.6,5,2,'cream');    // thân + bụng
    leg(P,9,16,5,PH(f),'dog');leg(P,18,16,5,PH(f)+Math.PI/2,'dog');
    P.ell(20,8.5,5,4.6,'dog');P.ell(24,10.2,2.6,2,'cream');P.px(26,9,'nose');P.px(26,10,'nose');
    P.ell(17.4,8,1.8,3.6,'dogd');                              // tai cụp
    P.rect(16,11,4,2,'scarf');
    return {eye:[21,7],blush:[20,10]};},
  ngua(P,f){
    P.line(4,9,1+Math.sin(PH(f))*1.2,13+Math.cos(PH(f)),'mane',2);P.line(3,10,1+Math.sin(PH(f)+0.6),15,'mane',2);  // đuôi tung bay
    leg(P,7,14,7,PH(f)+Math.PI,'horse',2,'hoof');leg(P,16,14,7,PH(f)+Math.PI*1.5,'horse',2,'hoof');
    P.ell(11.5,11.5,7.5,4.2,'horse');
    leg(P,9,14,7,PH(f),'horse',2,'hoof');leg(P,18,14,7,PH(f)+Math.PI/2,'horse',2,'hoof');
    P.line(17,10,20,5,'horse',4);                              // cổ
    P.ell(22,4.6,3.4,3,'horse');P.ell(25,6.2,2.2,1.8,'horse');P.rect(23,3,1,4,'cream');   // đầu, mõm, đốm trắng
    P.line(17,7,20,2,'mane',2);P.px(20,1,'mane');P.px(21,1,'horse');                      // bờm, tai
    P.rect(9,8,6,3,'scarf');                                   // yên ngựa màu làn
    return {eye:[23,4],blush:null};},
  bo(P,f){
    P.line(4,10,3,15,'cow',1);P.ell(3,15.5,1.2,1.2,'spot');
    leg(P,7,15,6,PH(f)+Math.PI,'cow',2,'hoof');leg(P,16,15,6,PH(f)+Math.PI*1.5,'cow',2,'hoof');
    P.ell(11.5,12,7.5,4.6,'cow');P.ell(9,10.5,2.6,1.8,'spot');P.ell(14,13.5,2.2,1.6,'spot');P.ell(6.5,13.5,1.4,1.4,'spot');
    leg(P,9,15,6,PH(f),'cow',2,'hoof');leg(P,18,15,6,PH(f)+Math.PI/2,'cow',2,'hoof');
    P.ell(21,8.6,4.4,4,'cow');P.ell(24,10.6,2.8,2.2,'pink');P.px(25,10,'nose');
    P.line(19,5,18,3,'horn',1);P.line(22,5,23,3,'horn',1);P.ell(17.6,7.4,1.6,1,'cow');
    P.rect(17,12,3,2,'scarf');P.ell(18.5,15,1.2,1.2,'bell');    // chuông
    return {eye:[22,8],blush:null};},
  heo(P,f){
    P.px(4,12,'pig');P.px(3,11,'pig');P.px(4,10,'pig');P.px(5,11,'pig');  // đuôi xoắn
    leg(P,8,17,3,PH(f)+Math.PI,'pigd');leg(P,16,17,3,PH(f)+Math.PI*1.5,'pigd');
    P.ell(12,13.6,7.6,5.2,'pig');
    leg(P,10,17,3,PH(f),'pig');leg(P,18,17,3,PH(f)+Math.PI/2,'pig');
    P.ell(20,10.6,4.6,4.4,'pig');P.ell(24.4,11.6,1.8,1.8,'snout');P.px(24,11,'nose');P.px(25,12,'nose');
    P.ell(18.6,6.6,1.6,1.4,'pigd');
    P.rect(15,13,3,2,'scarf');
    return {eye:[21,9],blush:[20,12]};},
  ga(P,f){
    P.ell(6,9,2.4,3.6,'hen');P.ell(5,8,1.4,2.6,'hen_d');       // đuôi
    leg(P,11,17,4,PH(f),'leg',1,'leg');leg(P,14,17,4,PH(f)+Math.PI,'leg',1,'leg');
    P.ell(12,13,6.4,4.8,'hen');P.ell(11,13,3.6,2.6,'hen_w');   // thân + cánh
    P.ell(17,7.6,3.6,3.6,'hen');                               // đầu
    P.ell(16.6,3.6,1.2,1.4,'comb');P.ell(18.4,3.8,1.2,1.4,'comb');P.ell(20,10.6,1,1.4,'comb');
    P.ell(21.2,8.2,1.8,1,'beak');
    P.rect(14,10,4,2,'scarf');
    return {eye:[18,7],blush:[16,9]};},
  rua(P,f){
    leg(P,8,15,4,PH(f)+Math.PI,'skin');leg(P,17,15,4,PH(f)+Math.PI*1.5,'skin');
    P.line(22,13,25,11,'skin',3);P.ell(25,10.6,3,2.6,'skin');   // cổ + đầu
    P.ell(12.5,13,8.4,5.6,'shell');P.rect(4,15,18,2,'shell2');  // mai + viền bụng
    for(const [x,y] of [[9,11],[13,9.6],[16.5,11.6],[11,14],[15,14.4]])P.ell(x,y,1.6,1.2,'shell2');
    leg(P,10,16,3,PH(f),'skin');leg(P,19,16,3,PH(f)+Math.PI/2,'skin');
    P.rect(20,12,2,3,'scarf');
    return {eye:[26,9],blush:null};},
  meo(P,f){
    {const tx=2+Math.sin(PH(f))*1.5;P.line(4,13,tx,7,'cat',2);P.px(Math.round(tx),6,'catd');}   // đuôi dựng, lắc
    leg(P,7,16,5,PH(f)+Math.PI,'catd');leg(P,16,16,5,PH(f)+Math.PI*1.5,'catd');
    P.ell(11.5,14,7,3.8,'cat');P.ell(11,15.6,4.6,1.6,'cream');
    for(const x of [8,11,14])P.rect(x,10.6,1,2,'catd');
    leg(P,9,16,5,PH(f),'cat');leg(P,18,16,5,PH(f)+Math.PI/2,'cat');
    P.ell(20.5,8.6,5,4.4,'cat');P.ell(22.6,10.6,2,1.4,'cream');P.px(24,9,'nosep');
    for(const ex of [17.5,22])for(let k=0;k<3;k++)P.rect(Math.round(ex-k*0.5),3+k,k+1,1,'cat');   // tai nhọn
    P.px(18,4,'pink');P.px(22,4,'pink');P.rect(19,6,1,1,'catd');P.rect(21,5,1,1,'catd');
    P.rect(16,11,4,2,'scarf');
    return {eye:[22,8],blush:[21,11]};},
  ech(P,f){const air=f>=2&&f<=5;
    P.ell(12.5,14,8,5,'frog');P.ell(14,16,5.6,2.6,'fbelly');
    if(air){P.line(7,15,2,19,'frogd',2);P.line(9,17,4,20,'frogd',2);}else{P.ell(7,17.4,3.6,2.6,'frogd');P.rect(4,19,6,2,'frogd');}   // chân sau
    P.line(19,16,21,20,'frog',2);P.rect(20,20,3,1,'frogd');       // chân trước
    P.ell(17,7.6,2.8,2.8,'frog');P.ell(22,7.6,2.8,2.8,'frog');    // ụ mắt
    P.ell(17.2,7.4,1.6,1.6,'eyew');P.ell(22.2,7.4,1.6,1.6,'eyew');
    P.rect(16,12,9,1,'mouth');P.rect(10,10,4,2,'scarf');
    return {eyes:[[17,7],[22,7]],blush:[23,13]};},
  cua(P,f){const s=(f>>1)%2;
    for(let i=0;i<3;i++){P.line(7+i*3,16,5+i*3-(s?1:0),20,'crabd',1);P.line(19-i*3+3,16,22-i*3+3+(s?1:0),20,'crabd',1);}   // 6 chân
    P.ell(14,14,8.4,4.6,'crab');P.rect(7,16,14,2,'crabd');
    P.line(10,10,9,6,'crab',1);P.line(18,10,19,6,'crab',1);       // cuống mắt
    P.ell(9,5,1.6,1.6,'eyew');P.ell(19,5,1.6,1.6,'eyew');
    P.line(6,12,3,9,'crab',2);P.ell(2.6,7.6,2.4,2.2,'crab');P.rect(1,5,2,2,'crabd');      // càng trái
    P.line(22,12,25,9,'crab',2);P.ell(25.4,7.6,2.4,2.2,'crab');P.rect(25,5,2,2,'crabd');   // càng phải
    P.rect(11,12,6,2,'scarf');
    return {eyes:[[9,5],[19,5]],blush:[16,15]};},
};
// ---------- 10 ngoại hình mỗi loài (theo làn): màu lông chính + phụ kiện trên đầu ----------
const hexRGB=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const mixC=(a,b,k)=>{const A=hexRGB(a),B=hexRGB(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*k).toString(16).padStart(2,'0')).join('');};
const tri=b=>[mixC(b,'#ffffff',0.38),b,mixC(b,'#000000',0.3)];
const VAR={
 vit:{main:'duck',sub:'duck_w',c:['#ffd93b','#f5f2e8','#f5a742','#a0784f','#b8b8c8','#ff9ec8','#6cb8ff','#8ad868','#55556a','#ff7a3a']},
 cho:{main:'dog',sub:'dogd',c:['#c98a4b','#3a3a44','#f2ece0','#e8b860','#8a8a96','#7a4a2a','#d8a87a','#b8603a','#f0d8b0','#5a4a3a']},
 ngua:{main:'horse',sub:'mane',c:['#9a5f38','#3a3030','#f0ece4','#e2b860','#a8a8b4','#b8582e','#6b4a35','#d8c8b0','#7ab8e8','#c87ab8']},
 bo:{main:'cow',sub:'spot',c:['#f3eee2','#f3eee2','#c88a5a','#8a5a3a','#f3eee2','#e8d8b8','#3a3a44','#f3eee2','#d8b080','#a8a8b4'],s:['#2a1c1c','#8a5a3a','#ffffff','#f3eee2','#d07a3a','#6a4a3a','#ffffff','#4a4a5a','#ffffff','#ffffff']},
 heo:{main:'pig',sub:'pigd',c:['#f7a8b8','#ffd0d8','#e8a080','#5a4a50','#f0c8a8','#d88aa0','#c8a090','#ff8ab0','#b8b0b8','#f5c070']},
 ga:{main:'hen',sub:'hen_w',c:['#f5f0e6','#c86a3a','#3a3a44','#e8c070','#b85a2a','#d8d0c0','#8a6a4a','#f0e0c0','#5a6a8a','#ffe0e8']},
 rua:{main:'shell',sub:'shell2',c:['#43a047','#2a9a8a','#8a6a3a','#5a8a2a','#c8a040','#3a7ab8','#a05ab8','#d86a3a','#6a7a40','#e05a7a']},
 meo:{main:'cat',sub:'catd',c:['#f6a04d','#8a8a96','#3a3a44','#f5f2e8','#c8a070','#e07a3a','#a8a0a0','#d8c0a0','#6a5a50','#ffb070']},
 ech:{main:'frog',sub:'frogd',c:['#6cc24a','#3a9ae0','#e04a4a','#f0c030','#8a5ab8','#2aa890','#a8c84a','#f07ab0','#4a7a3a','#ff8a2a']},
 cua:{main:'crab',sub:'crabd',c:['#e8502e','#3a7ae0','#8a4ab8','#f08a2a','#d83a6a','#2a9a8a','#c8a030','#a03a2a','#5a8ae0','#ff6a5a']},
};
export const ACCESSORIES=['','cap','glasses','bow','nonla','headband','flower','helmet','beanie','tophat'];
export const ACC_NAME={'':'',cap:'mũ lưỡi trai',glasses:'kính râm',bow:'nơ',nonla:'nón lá',headband:'băng đô',flower:'hoa cài',helmet:'mũ bảo hiểm',beanie:'mũ len',tophat:'mũ chóp'};
export const ACC_NAME_I18N={
 vi:ACC_NAME,
 en:{'':'',cap:'cap',glasses:'shades',bow:'bow',nonla:'cone hat',headband:'headband',flower:'flower',helmet:'helmet',beanie:'beanie',tophat:'top hat'},
 id:{'':'',cap:'topi pet',glasses:'kacamata',bow:'pita',nonla:'caping',headband:'ikat kepala',flower:'bunga',helmet:'helm',beanie:'kupluk',tophat:'topi pesulap'},
};
export function accName(id,lang){
 let lg=lang;
 if(lg!=='en'&&lg!=='id'&&lg!=='vi'){
  try{
   const dl=(window.parent&&window.parent!==window&&window.parent.document&&window.parent.document.documentElement.lang)||document.documentElement.lang;
   const raw=localStorage.getItem('tiemtraicay.lang')||dl||'vi';
   lg=raw==='en'?'en':(raw==='id'||raw==='fr')?'id':'vi';
  }catch(e){lg='vi';}
 }
 return (ACC_NAME_I18N[lg]&&ACC_NAME_I18N[lg][id])||ACC_NAME[id]||'';
}
const SKIN={vit:{duck:'duck',duck_w:'duck_d',leg:'beak'},cho:{},ngua:{},bo:{},heo:{pigd:'pigd'},ga:{hen_w:'hen_d',hen_d:'hen_d'},rua:{},meo:{},ech:{frogd:'frogd',fbelly:'belly'},cua:{}};
function palOf(m,lane,id){
  const L=LANE[lane%LANE.length],V=VAR[id],vi=lane%10;
  if(V){const base=V.c[vi];if(m===V.main)return tri(base);
    if(m===V.sub){if(id==='bo')return tri(V.s[vi]);if(id==='ngua')return tri(mixC(base,'#000000',0.55));if(id==='rua')return tri(mixC(base,'#ffffff',0.45));return tri(mixC(base,'#000000',0.22));}
    if(id==='heo'&&m==='snout')return tri(mixC(base,'#ffffff',0.3));}
  switch(m){
    case 'scarf':if(V)return tri(V.c[vi]);return [L[1],L[0],L[2]];case 'bell':return ['#fff6a0','#ffcf33','#b38a00'];
    case 'nose':return ['#2a1c1c','#2a1c1c','#2a1c1c'];case 'nosep':return ['#ff8fb3','#f06b98','#c04070'];
    case 'mouth':return ['#3f2a2a','#3f2a2a','#3f2a2a'];case 'eyew':return M.eye;
    case 'duck_w':case 'duck_d':return ['#ffe36a','#efb92a','#c98c12'];
    case 'pigd':return M.pig.map((c,i)=>[ '#f2a0b2','#e08ca0','#b86a80'][i]);
    case 'hen_w':case 'hen_d':return ['#ffffff','#e6dfd0','#b8ae98'];
    case 'frogd':return M.frog.map((c,i)=>['#7fd25a','#56b03a','#347a26'][i]);case 'fbelly':return M.belly;
    case 'crabd':return ['#d8603e','#b8401e','#7e2410'];case 'catd':return M.catd;case 'dogd':return M.dogd;
  }
  return M[m]||['#f0f','#f0f','#f0f'];
}
const cache=new Map();
export function sprite(id,f,lane){
  f=((f%FRAMES)+FRAMES)%FRAMES;const key=id+f+'_'+lane;let c=cache.get(key);if(c)return c;
  const P=mk();P.dy=id==='rua'||id==='cua'||id==='ech'?0:-Math.round(Math.abs(Math.sin(PH(f)))*1.2);   // thân nhún
  const info=(DEF[id]||DEF.vit)(P,f),{mat,cen}=P;
  c=document.createElement('canvas');c.width=W;c.height=H+PAD;const g=c.getContext('2d');g.translate(0,PAD);
  const at=(x,y)=>x<0||y<0||x>=W||y>=H?null:mat[y*W+x];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const m=mat[y*W+x];if(!m)continue;
    const pal=palOf(m,lane,id),ce=cen[y*W+x];let tone=1;
    if(ce){const nx=(x+0.5-ce[0])/Math.max(1,ce[2]),ny=(y+0.5-ce[1])/Math.max(1,ce[3]),v=-nx*0.55-ny*0.85;tone=v>0.42?0:v<-0.5?2:1;}
    if(at(x,y+1)===null&&tone===1)tone=2;
    g.fillStyle=pal[tone];g.fillRect(x,y,1,1);
  }
  // viền ngoài
  g.fillStyle=INK;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(mat[y*W+x])continue;if(at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1))g.fillRect(x,y,1,1);}
  // mắt có đốm sáng + má hồng
  const eye=(ex,ey,big)=>{g.fillStyle='#1a1010';g.fillRect(ex,ey,big?2:1,2);g.fillStyle='#ffffff';g.fillRect(ex,ey,1,1);};
  if(info.eye)eye(info.eye[0],info.eye[1]+P.dy,true);
  if(info.eyes)for(const [ex,ey] of info.eyes)eye(ex,ey+P.dy,false);
  if(info.blush){g.fillStyle='rgba(255,110,140,.55)';g.fillRect(info.blush[0],info.blush[1]+P.dy,2,1);}
  const e0=info.eye||info.eyes?.[0];if(e0)accessory(g,ACCESSORIES[lane%10],e0[0],e0[1]+P.dy,id,lane);
  cache.set(key,c);return c;
}
export const SPRITE_W=W,SPRITE_H=H;

/** Phụ kiện trên đầu, neo theo mắt (ex,ey). Có viền 1px, màu theo làn khi hợp lý. */
function accessory(g,kind,ex,ey,id,lane){
  if(!kind)return;const L=LANE[lane%LANE.length];
  const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const box=(x,y,w,h,c,hi)=>{R(x-1,y-1,w+2,h+2,INK);R(x,y,w,h,c);if(hi)R(x,y,w,1,hi);};
  const hx=ex-2,top=ey-(id==='ech'||id==='cua'?4:id==='ngua'?3:5);   // đỉnh đầu
  switch(kind){
    case 'cap':box(hx-2,top,6,2,L[0],L[1]);R(hx+4,top+1,3,1,INK);R(hx+4,top+1,2,1,L[2]);break;
    case 'glasses':R(ex-2,ey-1,6,3,INK);R(ex-1,ey,2,1,'#3a3a5a');R(ex+2,ey,2,1,'#3a3a5a');R(ex-1,ey,1,1,'#9fd3ff');break;
    case 'bow':box(hx-3,top-1,2,2,'#ff6fb1','#ffa8d2');box(hx+1,top-1,2,2,'#ff6fb1','#ffa8d2');R(hx-1,top,2,1,'#c43a7a');break;
    case 'nonla':R(hx-4,top+1,11,1,INK);R(hx-3,top,9,1,INK);R(hx-1,top-1,5,1,INK);R(hx+1,top-2,1,1,INK);R(hx-3,top+1,9,0,INK);
      R(hx-3,top,9,1,'#f2d98a');R(hx-1,top-1,5,1,'#e8c96a');R(hx-4,top+1,11,1,'#d8b450');R(hx+1,top-2,1,1,'#f2d98a');break;
    case 'headband':R(hx-2,top+2,7,2,INK);R(hx-2,top+2,7,1,L[0]);R(hx-4,top+3,2,2,L[0]);break;
    case 'flower':for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]])R(hx+2+dx,top+dy,1,1,'#ffffff');R(hx+2,top,1,1,'#ffcf33');R(hx+1,top-2,3,0,INK);break;
    case 'helmet':box(hx-2,top-1,7,3,L[0],L[1]);R(hx-2,top,7,1,'#ffffff');R(hx+5,top+1,2,1,INK);break;
    case 'beanie':box(hx-2,top,6,2,L[0],L[1]);R(hx-2,top+2,6,1,mixC(L[0],'#ffffff',0.5));box(hx,top-2,1,1,'#ffffff');break;
    case 'tophat':box(hx-1,top-3,4,4,'#2a2a3a','#4a4a5a');R(hx-1,top-1,4,1,L[0]);R(hx-3,top+1,8,1,INK);break;
  }
}

// ---------- số áo trên thân (vẽ ở renderer, không nằm trong sprite để không bị lật ngược) ----------
const BIB={vit:[12,15],cho:[11,13],ngua:[11,10],bo:[11,12],heo:[11,13],ga:[11,13],rua:[12,12],meo:[11,13],ech:[11,13],cua:[14,14]};
/** Tâm ô số áo trong toạ độ canvas sprite (đã gồm PAD + nhún theo khung). */
export function bibPos(id,f){f=((f%FRAMES)+FRAMES)%FRAMES;const b=BIB[id]||[12,13],dy=id==='rua'||id==='cua'||id==='ech'?0:-Math.round(Math.abs(Math.sin(PH(f)))*1.2);return [b[0],b[1]+PAD+dy];}
const DIG=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'];
/** Vẽ ô số áo tâm (cx,cy): nền màu làn, viền đậm, số pixel 3×5. */
export function drawBib(g,cx,cy,num,lane){
  const s=String(num),tw=s.length*4-1,w=tw+2,h=7,x=Math.round(cx-w/2),y=Math.round(cy-h/2),L=LANE[lane%LANE.length],dark=lane%10===2||lane%10===9;
  g.fillStyle=INK;g.fillRect(x-1,y-1,w+2,h+2);g.fillStyle=L[0];g.fillRect(x,y,w,h);g.fillStyle=L[1];g.fillRect(x,y,w,1);
  g.fillStyle=dark?INK:'#ffffff';
  [...s].forEach((ch,k)=>{const d=DIG[+ch];for(let i=0;i<15;i++)if(d[i]==='1')g.fillRect(x+1+k*4+(i%3),y+1+((i/3)|0),1,1);});
}
