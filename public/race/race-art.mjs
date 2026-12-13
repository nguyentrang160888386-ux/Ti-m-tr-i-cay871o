// Đua Thú — hình pixel vẽ bằng Canvas 2D (không ảnh ngoài): 10 con vật × 2 khung, sân đua theo chủ đề, đạo cụ tiểu phẩm.
// Toạ độ "logic" (1 đơn vị = 1 điểm ảnh pixel art); renderer nhân tỉ lệ nguyên để giữ cạnh sắc.
export const INK='#2a1c1c';
export const LANE_COLORS=[['#e53935','#9c1f1c'],['#ff8f1f','#b35a00'],['#ffcf33','#b38a00'],['#43a047','#22682a'],['#1e88e5','#0d4f8f'],['#9c5bd6','#5e2f8f'],['#ff6fb1','#b23a74'],['#1fb5a8','#0f6f66'],['#8d5a3b','#5a3520'],['#e8e8f0','#9a9aa8']];

// Bản đồ pixel: '.' trong suốt, k viền, C/c màu làn (khăn/yên/vòng cổ), còn lại theo bảng màu từng loài. Hàng ngắn tự đệm '.'.
const SP={
 vit:{pal:{y:'#ffd93b',d:'#e8a91c',o:'#ff8a1f',w:'#fff8ea'},a:[
  '................','.........kkkk...','........kyyyyk..','........kyykyoo.','........kyyyyook','.........kyyyk..',
  'kk........kyyk..','kyk.......kyyk..','kyykkkkkkkyyyyk.','.kyyddCCddyyyk..','..kyyyyyyyyyk...','...kkkkkkkkk....'],
  b:{6:'k.........kyyk..',7:'kyk.......kyyk..',8:'.kykkkkkkkyyyyk.'}},
 cho:{pal:{b:'#c98a4b',d:'#7d4a22',w:'#f3d9a8',n:'#2a1c1c'},a:[
  '................','..........kk....','.........kddk...','.........kdbbkk.','..........kbkbbk','k.........kbbwwn',
  'kbk......kbbbwk.','.kbkkkkkkbbbkk..','..kbbbbbbCCbk...','..kbbbbbbbbbk...','..kb.kb..kb.kb..','..kk.kk..kk.kk..'],
  b:{4:'k.........kbkbbk',5:'kbk.......kbbwwn',6:'.kbk.....kbbbwk.',10:'.kb...kbkb...kb.',11:'.kk...kkkk...kk.'}},
 ngua:{pal:{h:'#9a5f38',m:'#3a2418',w:'#fff3dc',t:'#5a3a24'},a:[
  '....................','................kk..','...............kmhk.','..............kmhhhk','..............kmhkhk','.............kmhhhhwk',
  '.............kmhhwwwk','kkk.........kmhhkkkk.','kmmk.......kmhhk.....','.kmhkkkkkkkhhhhk.....','..khhhhCCCChhhhk.....','..khhhhcccchhhk......',
  '..kh.kh.....kh.kh...','..kw.kw.....kw.kw...'],
  b:{7:'kk..........kmhhkkkk.',8:'kmk........kmhhk.....',12:'.kh..kh.....kh..kh..',13:'kw...kw.....kw...kw.'}},
 bo:{pal:{w:'#f6f1e6',s:'#2a1c1c',p:'#f4a6a6',y:'#efe0a6',g:'#c9c2b0'},a:[
  '..................','.............y..y.','.............kkkk.','............kwwwwk','...........kwwkwwk','k..........kwwwppk',
  'kk........kwwwpppk','.kkkkkkkkkCwwkkkk.','.kwwssswwwwwwk....','.kwsswwwwwsswk....','.kwwwwwsswwwgk....','.kwk.kwk..kwk.kwk.',
  '.kk..kk...kk..kk..'],
  b:{11:'kwk...kwkkwk...kwk',12:'kk....kkkk.....kk.'}},
 heo:{pal:{p:'#f7a8b8',d:'#e07a92',n:'#ffd0db'},a:[
  '................','...........kk...','..........kdpk..','..k.......kppkk.','.kpk.....kpkppnk','..kkkkkkkpppnnnk',
  '.kppppppppppkkk.','kppppCCpppppk...','kpppppppppppk...','.kpk.kpk.kpkpk..','.kk..kk..kk.kk..'],
  b:{3:'.k........kppkk.',4:'kpk......kpkppnk',9:'kpk...kpkpk..kpk',10:'kk....kkkk...kk.'}},
 ga:{pal:{w:'#fffaf0',r:'#e53935',o:'#ffb020',d:'#d8cfc0'},a:[
  '........rr....','.......krrk...','......kwwwk...','......kwkwwoo.','......kwwwwok.','.kk...krwwk...',
  'kwwk..kwwwk...','kwwwkkwwwwk...','.kwwwwdwwwk...','.kwwddCdwwk...','..kwwwwwwk....','....ko.ko.....','...koo.koo....'],
  b:{11:'...ko...ko....',12:'..koo...koo...'}},
 rua:{pal:{g:'#4caf50',d:'#2e7d32',y:'#c8e66b',s:'#b5d86a'},a:[
  '..................','......kkkkkk......','....kkgygygykk....','...kgydgggdgygkkkk','..kggggCCCggggkksk','..kgygdgggdgygkssk',
  '.kkkkkkkkkkkkkkssk','kssk.....kssk.kkk.','.kk.......kk......'],
  b:{7:'.kssk...kssk......',8:'..kk.....kk.......'}},
 meo:{pal:{o:'#f6a04d',d:'#c9702a',w:'#fff3e0',p:'#f48fb1'},a:[
  '................','...........k.k..','..........kokok.','..........kooook','k.........kokokp','kok.......kowwk.',
  '.kok.....kooowk.','..kkkkkkkoooook.','..kooddoCCoddok.','..kowwwwwwwwok..','..ko.ko..ko.ko..','..kk.kk..kk.kk..'],
  b:{4:'.k........kokokp',5:'kok.......kowwk.',10:'.ko...koko...ko.',11:'.kk...kkkk...kk.'}},
 ech:{pal:{g:'#6cc24a',d:'#3f8f2e',w:'#e8f7b8',e:'#ffffff'},a:[
  '..............','.........kk.kk.','........kekkek.','.......kgggggk.','..kkkkkgggggggk','.kggdgggggkkkkk',
  'kggdggCCggwwwk.','kgggggggwwwwk..','kkgkkkkkkkkk...','kgk....kgk.....','kk.....kk......'],
  b:{8:'kkkkkkkkkkkk...',9:'kggk..........',10:'.kgggk........'}},
 cua:{pal:{r:'#e8502e',d:'#a8321a',w:'#ffffff'},a:[
  '.kk..........kk.','krrk........krrk','krkk..k..k..kkrk','.krk.kwk.kwk.krk','..kkkkrrrrrkkkk.','..krrrdrrdrrrrk.',
  '..krrCCCCCCrrrk.','...krrrrrrrrrk..','..k.k.k...k.k.k.','.k.k.k.....k.k.k'],
  b:{8:'.k.k.k....k.k.k.',9:'..k.k.k...k.k.k.'}},
};
const cache=new Map();
function rowsOf(id,f){const s=SP[id];const rows=s.a.slice();if(f===1)for(const [i,r] of Object.entries(s.b))rows[+i]=r;const w=Math.max(...rows.map(r=>r.length));return rows.map(r=>r.padEnd(w,'.'));}
/** Canvas nhỏ của sprite (lane = màu khăn), cache theo loài/khung/làn. */
import {sprite as chibi} from './race-sprites.mjs';
/** 08/11: con vật vẽ lại kiểu chibi 28×22, 4 khung (race-sprites.mjs). Bản 16×12 cũ giữ ở spriteOld. */
export function sprite(id,f,lane){return chibi(id,f,lane);}
export function spriteOld(id,f,lane){
 const key=id+f+'_'+lane;let c=cache.get(key);if(c)return c;
 const rows=rowsOf(id,f),pal=SP[id].pal,[C,cd]=LANE_COLORS[lane%LANE_COLORS.length];
 c=document.createElement('canvas');c.width=rows[0].length;c.height=rows.length;const g=c.getContext('2d');
 rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){const ch=r[x];if(ch==='.')continue;g.fillStyle=ch==='k'?INK:ch==='C'?C:ch==='c'?cd:(pal[ch]||'#f0f');g.fillRect(x,y,1,1);}});
 // tô khối tự động (ánh sáng trên trái): mép trên/trái sáng hơn, mép dưới tối hơn → con vật có khối, không phẳng
 const at=(x,y)=>(rows[y]&&rows[y][x])||'.',solid=ch=>ch!=='.'&&ch!=='k';
 rows.forEach((r,y)=>{for(let x=0;x<r.length;x++){const ch=r[x];if(!solid(ch)||ch==='e')continue;
  const up=at(x,y-1),lf=at(x-1,y),dn=at(x,y+1);
  if(!solid(up)||!solid(lf)){g.fillStyle='rgba(255,255,255,.28)';g.fillRect(x,y,1,1);}
  else if(!solid(dn)){g.fillStyle='rgba(42,28,28,.22)';g.fillRect(x,y,1,1);}}});
 cache.set(key,c);return c;
}
export const spriteSize=()=>[28,22];

// ---------- tiện ích vẽ ----------
const R=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);};
const hash=(a,b=0)=>{let h=(a*374761393+b*668265263)>>>0;h=Math.imul(h^(h>>>13),1274126177)>>>0;return (h^(h>>>16))>>>0;};

// ---------- sân theo chủ đề ----------
// ground: màu mặt làn; kind: water/turf/dirt/mud/sand/roof/pond. sky: [trên, dưới]. far: phông xa.
export const SCENES={
 vit:{sky:['#7ec8f0','#c4ecff'],far:'tre',kind:'water',g:['#2f86c9','#3a97d8'],hi:'#bfe6ff'},
 cho:{sky:['#ffcf8a','#ffe9c4'],far:'pho',kind:'dirt',g:['#8c8c96','#9a9aa4'],hi:'#b8b8c2'},
 ngua:{sky:['#8fd3ff','#d8f2ff'],far:'doi',kind:'turf',g:['#58b84a','#4ca83f'],hi:'#7fd26a'},
 bo:{sky:['#a6dcff','#e4f6ff'],far:'lua',kind:'dirt',g:['#c79a5e','#d1a668'],hi:'#e2bd84'},
 heo:{sky:['#bfe3ff','#eef8ff'],far:'chuong',kind:'mud',g:['#7a5234','#86603e'],hi:'#9b7550'},
 ga:{sky:['#ffd9a8','#fff1d9'],far:'rao',kind:'sand',g:['#e8c66e','#efd07c'],hi:'#f8e3a4'},
 rua:{sky:['#7fd4f0','#cdf3ff'],far:'bien',kind:'sand',g:['#f0d9a0','#f5e1ad'],hi:'#fff0c8'},
 meo:{sky:['#1f1d48','#4a3d7a'],far:'trang',kind:'roof',g:['#c4553a','#b24a31'],hi:'#e0775a'},
 ech:{sky:['#9fe0c8','#e2fff2'],far:'sen',kind:'pond',g:['#2f8f86','#37a096'],hi:'#9be6d8'},
 cua:{sky:['#ffb38a','#ffe3c9'],far:'bien',kind:'sand',g:['#c9a46a','#d4b077'],hi:'#e8cb95'},
};

/** Phông xa (cuộn chậm theo camera: parallax 0,35). */
export function drawFar(g,scene,W,top,h,cam,t){
 const sk=g.createLinearGradient(0,0,0,top+h);sk.addColorStop(0,scene.sky[0]);sk.addColorStop(1,scene.sky[1]);g.fillStyle=sk;g.fillRect(0,0,W,top+h);
 const px=-cam*0.35,base=top+h;
 if(scene.far==='trang'){ // đêm: trăng + sao + nóc nhà
  for(let i=0;i<40;i++){const x=(hash(i,1)%(W*2)+px*0.3)%(W+40);if(((t*2+i)|0)%7)R(g,'#fff6c8',x<0?x+W:x,hash(i,2)%Math.max(4,top+h-14),1,1);}
  R(g,'#fff6c8',W-38,6,10,10);R(g,'#1f1d48',W-34,5,8,8);
  for(let x=Math.floor(px%48)-48;x<W;x+=48){R(g,'#14122e',x,base-16,30,16);R(g,'#14122e',x+6,base-22,8,6);R(g,'#ffd96a',x+8,base-10,4,4);R(g,'#ffd96a',x+18,base-10,4,4);}
  return;
 }
 // mây
 for(let i=0;i<4;i++){const x=((hash(i,3)%(W+60))+px*0.4-t*3)%(W+60);const xx=x<-40?x+W+60:x,y=4+hash(i,4)%10;R(g,'#ffffff',xx,y,18,4);R(g,'#ffffff',xx+4,y-3,10,3);}
 const step=40;
 for(let x=Math.floor(px%step)-step,i=Math.floor(-px/step)-1;x<W+step;x+=step,i++){
  const hh=hash(i,7);
  switch(scene.far){
   case 'tre':R(g,'#3f8f3a',x,base-18,step,18);for(let k=0;k<3;k++){const bx=x+k*13+(hh%5);R(g,'#2e6b2a',bx,base-30-(hh>>k)%8,2,30);R(g,'#5fb04f',bx-3,base-28-(hh>>k)%8,8,3);}break;
   case 'pho':{const hgt=18+hh%14,c=['#f2a65a','#9fd3c7','#f6d365','#e88a8a','#b5a8e0'][hh%5];R(g,INK,x,base-hgt-1,34,hgt+1);R(g,c,x+1,base-hgt,32,hgt);R(g,'#6aa7d8',x+5,base-hgt+4,8,6);R(g,'#6aa7d8',x+19,base-hgt+4,8,6);R(g,'#e53935',x+3,base-7,28,4);break;}
   case 'doi':R(g,'#9ad37f',x,base-10-(hh%6),step,14);R(g,'#ffffff',x,base-4,step,1);R(g,'#ffffff',x+(hh%30),base-7,1,4);break;
   case 'lua':R(g,'#a7d86a',x,base-14,step,14);for(let k=0;k<step;k+=4)R(g,'#7fbf4a',x+k,base-14+(k+hh)%3,1,10);if(hh%3===0){R(g,INK,x+10,base-24,1,10);R(g,'#e9c46a',x+5,base-27,11,3);}break;
   case 'chuong':if(i%3===0){R(g,INK,x-1,base-27,36,27);R(g,'#c0392b',x,base-26,34,26);R(g,'#fff8ea',x+12,base-14,10,14);R(g,'#7d2a20',x-2,base-30,38,5);}else R(g,'#8fcf6a',x,base-8,step,8);R(g,'#c8a26a',x,base-6,step,1);break;
   case 'rao':R(g,'#b98b4e',x,base-12,step,2);R(g,'#b98b4e',x,base-6,step,2);R(g,'#8d6233',x+2,base-16,3,16);R(g,'#8d6233',x+22,base-16,3,16);if(hh%4===0){R(g,'#e9c46a',x+8,base-10,12,10);}break;
   case 'bien':R(g,'#3aa0d8',x,base-12,step,12);R(g,'#bfe9ff',x+(hh%30),base-9+(((t*2)|0)%2),8,1);if(hh%5===0){R(g,'#6b4a2b',x+14,base-26,2,16);R(g,'#3f9b46',x+9,base-28,12,3);}break;
   case 'sen':R(g,'#58b884',x,base-10,step,10);if(hh%2===0){R(g,'#f48fb1',x+12,base-16,5,4);R(g,'#2e7d32',x+14,base-12,1,4);}break;
  }
 }
}
/** Khán đài: người xem pixel nhún nhảy theo mức "hype" 0..1. */
export function drawCrowd(g,W,y,h,cam,t,hype){
 R(g,'#5b4636',0,y,W,h);R(g,'#3e2f25',0,y+h-2,W,2);
 const px=-cam*0.7,cols=['#f6c89f','#d9a066','#8d5a3b','#f2d0b0'],shirts=['#e53935','#1e88e5','#43a047','#ffcf33','#9c5bd6','#ff8f1f','#fff8ea'];
 for(let row=0;row<2;row++)for(let x=Math.floor(px%7)-7,i=Math.floor(-px/7)-1;x<W+7;x+=7,i++){
  const hh=hash(i,row+11),bob=hype>0.15&&((t*8+hh)|0)%2&&hh%3?-Math.round(hype*2):0,yy=y+2+row*5+bob;
  R(g,shirts[hh%7],x+1,yy+3,5,3);R(g,cols[hh%4],x+2,yy,3,3);
  if(hype>0.55&&hh%4===0){R(g,cols[hh%4],x,yy-2+bob,1,2);R(g,cols[hh%4],x+6,yy-2+bob,1,2);}
 }
}
/** Mặt làn + vạch. */
export function drawTrack(g,scene,W,y0,laneH,lanes,cam,t,x0,xF){
 for(let l=0;l<lanes;l++){
  const y=y0+l*laneH;R(g,scene.g[l%2],0,y,W,laneH);
  const off=-cam;
  for(let x=Math.floor(off%12)-12,i=Math.floor(-off/12)-1;x<W+12;x+=12,i++){
   const hh=hash(i,l+20);
   switch(scene.kind){
    case 'water':if(((t*3+hh)|0)%3===0)R(g,scene.hi,x+(hh%8),y+3+hh%(laneH-6),4,1);break;
    case 'pond':if(hh%5===0){R(g,'#3fae4a',x,y+laneH-6,9,4);R(g,'#2a7d34',x+4,y+laneH-6,1,2);}else if(((t*3+hh)|0)%4===0)R(g,scene.hi,x+3,y+4,3,1);break;
    case 'turf':R(g,scene.hi,x+(hh%10),y+2+hh%(laneH-4),1,2);break;
    case 'dirt':if(hh%3===0)R(g,scene.hi,x+(hh%9),y+3+hh%(laneH-5),2,1);if(hh%11===0)R(g,'#5e8c3a',x+3,y+laneH-4,3,2);break;
    case 'mud':if(hh%6===0){R(g,'#5a3a22',x,y+laneH-7,10,4);R(g,scene.hi,x+2,y+laneH-7,3,1);}else R(g,scene.hi,x+(hh%9),y+4,1,1);break;
    case 'sand':if(hh%4===0)R(g,scene.hi,x+(hh%9),y+3+hh%(laneH-5),1,1);if(hh%17===0){R(g,'#f48fb1',x+5,y+laneH-5,3,2);}break;
    case 'roof':R(g,scene.hi,x,y+((i%2)?3:laneH/2+1),11,1);R(g,'#8e3524',x+11,y,1,laneH);break;
   }
  }
  // dây phao / vạch phân làn
  if(scene.kind==='water'||scene.kind==='pond'){for(let x=Math.floor(off%6)-6;x<W;x+=6)R(g,x%12===0?'#ffffff':'#e53935',x,y+laneH-1,3,1);}
  else R(g,'rgba(255,255,255,.55)',0,y+laneH-1,W,1);
 }
 // vạch xuất phát + đích (ô cờ)
 const sx=Math.round(x0-cam),fx=Math.round(xF-cam),H=lanes*laneH;
 if(sx>-4&&sx<W)R(g,'#ffffff',sx,y0,2,H);
 if(fx>-8&&fx<W+8){for(let yy=0;yy<H;yy+=2)for(let k=0;k<3;k++)R(g,((yy/2+k)%2)?INK:'#ffffff',fx+k*2,y0+yy,2,2);}
}
/** Cổng đích (cột + băng rôn) phía trên làn đầu. */
export function drawFinishGate(g,W,y0,H,cam,xF,top){
 const fx=Math.round(xF-cam);if(fx<-30||fx>W+30)return;
 R(g,INK,fx-2,top,2,y0-top+H);R(g,INK,fx+7,top,2,y0-top+H);
 R(g,INK,fx-6,top-1,19,9);R(g,'#ffcf33',fx-5,top,17,7);for(let k=0;k<4;k++)R(g,(k%2)?INK:'#ffffff',fx-3+k*4,top+2,3,3);
}
/** Rào (đua ngựa). */
export function drawHurdle(g,x,y,laneH){R(g,INK,x-1,y+laneH-12,2,11);R(g,INK,x+5,y+laneH-12,2,11);for(let k=0;k<4;k++)R(g,k%2?'#ffffff':'#e53935',x-1+k*2,y+laneH-12,2,2);R(g,'#ffffff',x,y+laneH-8,6,1);}

// ---------- đạo cụ tiểu phẩm ----------
export const GAG_TEXT={
 lan:'Lặn mất tiêu!',banhmi:'Bánh mì kìa!!',quac:'QUẠC QUẠC!!',bong:'Bóng! Bóng!',ngui:'Hít hít…',vaydui:'GÂU GÂU!',
 co:'Cỏ non ngon…',hi:'HÍ HÍÍÍ!',phi:'Phi nước đại!',gam:'Nhai nhóp nhép…',mooo:'MOOOOO~',hoang:'Thấy khăn đỏ!!',
 bun:'Tắm bùn cái đã~',dua:'Dưa hấu!!',lanh:'Lăn lông lốc!',trung:'Đẻ cái trứng…',thoc:'Mổ thóc cốc cốc',bay:'Bay nè!!',
 ngu:'Zzz…',lat:'Lật ngửa rồi!',truot:'Trượt mai vèo!',buom:'Bướm xinh quá~',phong:'PHÓNG!!',ruoi:'Bắt ruồi!',te:'Té ùm!',nhay:'NHẢY CÓC!',
 kep:'Kẹp nhau kìa!',chui:'Chui cát trốn…',ngang:'Bò ngang cực nhanh!',
};
const GAG_TEXT_I18N={
 en:{
  lan:'Diving deep!',banhmi:'Bread ahead!!',quac:'QUACK QUACK!',bong:'Ball! Ball!',ngui:'Sniff sniff…',vaydui:'WOOF WOOF!',
  co:'Tasty grass…',hi:'NEIGHHH!',phi:'Full gallop!',gam:'Munch munch…',mooo:'MOOOOO~',hoang:'Red cape!!',
  bun:'Mud bath time~',dua:'Watermelon!!',lanh:'Rolling fast!',trung:'Laying an egg…',thoc:'Peck peck…',bay:'Flap & fly!!',
  ngu:'Zzz…',ngu_meo:'Quick nap… Zzz',lat:'Flipped over!',truot:'Shell slide!',buom:'Ooh butterfly~',phong:'ZOOM!!',
  ruoi:'Catch that fly!',te:'Splash!',nhay:'MEGA HOP!',kep:'Pinch fight!',chui:'Hiding in sand…',ngang:'Sideways turbo!',
 },
 id:{
  lan:'Nyelam dulu!',banhmi:'Ada roti!!',quac:'KWEK KWEK!!',bong:'Bola! Bola!',ngui:'Endus-endus…',vaydui:'GUK GUK!',
  co:'Rumput segar…',hi:'HIIIHAAA!',phi:'Lari kencang!',gam:'Ngunyah dulu…',mooo:'MOOOOO~',hoang:'Kain merah!!',
  bun:'Mandi lumpur~',dua:'Semangka!!',lanh:'Guling-guling!',trung:'Bertelur dulu…',thoc:'Patuk gabah…',bay:'Terbang nih!!',
  ngu:'Zzz…',ngu_meo:'Tidur bentar…',lat:'Terbalik!',truot:'Meluncur!',buom:'Kupu-kupu~',phong:'NGEBUT!!',
  ruoi:'Tangkap lalat!',te:'Byur jatuh!',nhay:'LOMPAT JAUH!',kep:'Capit-capitan!',chui:'Ngumpet di pasir…',ngang:'Ngebut miring!',
 },
};
function curLang(lg){
 if(lg==='en'||lg==='id'||lg==='vi')return lg;
 try{
  const dl=(window.parent&&window.parent!==window&&window.parent.document&&window.parent.document.documentElement.lang)||document.documentElement.lang;
  const raw=localStorage.getItem('tiemtraicay.lang')||dl||'vi';
  return raw==='en'?'en':(raw==='id'||raw==='fr')?'id':'vi';
 }catch(e){return 'vi';}
}
/** Văn bản theo (chủ đề, gag) — "lan" của heo là lăn, của vịt là lặn. */
export const gagText=(theme,id,lang)=>{
 const lg=curLang(lang);
 const key=theme==='heo'&&id==='lan'?'lanh':(theme==='meo'&&id==='ngu'&&lg!=='vi')?'ngu_meo':id;
 if(lg!=='vi'&&GAG_TEXT_I18N[lg]&&GAG_TEXT_I18N[lg][key])return GAG_TEXT_I18N[lg][key];
 return theme==='heo'&&id==='lan'?GAG_TEXT.lanh:theme==='meo'&&id==='ngu'?'Ngủ tí đã… Zzz':GAG_TEXT[id]||'!';
};
/** Vẽ đạo cụ cạnh tay đua đang làm trò (x,y = chân tay đua). k = tiến độ gag 0..1. */
export function drawProp(g,theme,id,x,y,k,t){
 const blink=((t*6)|0)%2;
 switch(id){
  case 'banhmi':R(g,INK,x+16,y-5,10,5);R(g,'#e9b45a',x+17,y-4,8,3);R(g,'#c98a3a',x+19,y-4,1,1);R(g,'#c98a3a',x+22,y-4,1,1);break;
  case 'bong':{const bx=x+18+Math.round(Math.sin(k*9)*4),by=y-4-Math.abs(Math.round(Math.sin(k*12)*6));R(g,INK,bx-1,by-1,6,6);R(g,'#e53935',bx,by,4,4);R(g,'#ffffff',bx,by,1,1);break;}
  case 'ngui':case 'buom':{const bx=x+14+Math.round(Math.sin(t*5)*5),by=y-16+Math.round(Math.cos(t*7)*3);if(id==='buom'){R(g,'#f48fb1',bx,by,2+blink,3);R(g,'#f48fb1',bx+3,by,2+blink,3);R(g,INK,bx+2,by,1,3);}else{R(g,'#ffd93b',x+16,y-5,3,3);R(g,'#43a047',x+17,y-2,1,2);}break;}
  case 'co':case 'gam':R(g,'#3f9b46',x+15,y-5,2,5);R(g,'#5fc254',x+17,y-7,2,7);R(g,'#3f9b46',x+19,y-4,2,4);break;
  case 'dua':R(g,INK,x+15,y-7,10,7);R(g,'#43a047',x+16,y-6,8,5);R(g,'#e53935',x+17,y-6,6,3);R(g,INK,x+18,y-5,1,1);R(g,INK,x+21,y-5,1,1);break;
  case 'bun':for(let i=0;i<3;i++)R(g,'#5a3a22',x+2+i*6+(blink?1:0),y-3-((t*10+i*3)|0)%5,2,2);break;
  case 'trung':{const ex=x-2,ey=y-5;R(g,INK,ex-1,ey-1,6,7);R(g,'#fff8ea',ex,ey,4,5);break;}
  case 'thoc':for(let i=0;i<5;i++)R(g,'#e9c46a',x+14+i*2,y-1-(i%2),1,1);break;
  case 'ngu':{const zz=((t*1.5)%1);g.fillStyle='#ffffff';g.font='bold 6px monospace';g.fillText('z',x+12,y-14-zz*6);g.fillText('Z',x+16,y-18-zz*6);break;}
  case 'ruoi':{const fx=x+22+Math.round(Math.sin(t*14)*3),fy=y-12+Math.round(Math.cos(t*11)*3);R(g,INK,fx,fy,2,2);R(g,'#ffffff',fx-1,fy-1,1,1);R(g,'#ffffff',fx+2,fy-1,1,1);
   if(k>0.4&&k<0.6)R(g,'#f48fb1',x+13,y-8,Math.max(1,fx-x-13),1);break;}
  case 'te':case 'lan':for(let i=0;i<4;i++){const a=k*6+i;R(g,'#ffffff',x+4+i*3,y-3-Math.abs(Math.round(Math.sin(a)*5)),1,2);}break;
  case 'chui':for(let i=0;i<4;i++)R(g,'#e8cb95',x+2+i*4,y-2-((t*8+i)|0)%3,2,1);break;
  case 'kep':R(g,'#ffffff',x+8,y-17,1,3);R(g,'#ffffff',x+6,y-15,5,1);break;
 }
}
/** Bụi / vệt tốc độ sau tay đua. kind: water → bọt nước. */
export function drawTrail(g,kind,x,y,speed,t,boost){
 if(speed<0.002&&!boost)return;
 const n=boost?4:2;
 for(let i=0;i<n;i++){
  const ox=-4-i*4-((t*20+i*3)|0)%3;
  if(kind==='water'||kind==='pond')R(g,'#ffffff',x+ox,y-1-(i%2),2,1);
  else R(g,kind==='roof'?'#e0775a':kind==='mud'?'#5a3a22':'#efe2c0',x+ox,y-1-(i%2),2,1+(boost?1:0));
 }
 if(boost)for(let i=0;i<3;i++)R(g,'#ffffff',x-14-i*3,y-10+i*3,6,1);
}
/** Hoa giấy (kết quả). */
export function confetti(n,W){return Array.from({length:n},(_,i)=>({x:Math.random()*W,y:-Math.random()*60,vx:(Math.random()-0.5)*20,vy:20+Math.random()*30,c:LANE_COLORS[i%6][0],s:1+(i%2)}));}

// Icon Fruit CHUẨN của Tiệm Bán Trái Cây Sài Gòn (vé hồng + dâu tây đỏ 🍓, đồng bộ 100% với HUD & Nhà Riêng), 16px → 96px data URL.
export function couponURL(){
 if(couponURL.u)return couponURL.u;
 const c=document.createElement('canvas');c.width=c.height=16;const ctx=c.getContext('2d');
 const R=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h);};
 R(1,3,14,10,'#2b1740');R(0,4,16,3,'#2b1740');R(0,9,16,3,'#2b1740');
 R(1,4,14,8,'#ffe5ee');R(1,7,1,2,'#2b1740');R(14,7,1,2,'#2b1740');
 R(1,4,14,1,'#fff8ee');R(1,11,14,1,'#f3abc2');
 R(4,4,1,1,'#2ea44f');R(5,4,2,1,'#7ee787');R(7,4,1,1,'#2ea44f');R(11,4,1,1,'#d96e8c');
 R(3,5,1,1,'#ff2e55');R(4,5,1,1,'#ff8aa1');R(5,5,2,1,'#2ea44f');R(7,5,1,1,'#ff2e55');R(8,5,1,1,'#b81737');
 R(3,6,1,1,'#ff2e55');R(4,6,1,1,'#ffe875');R(5,6,2,1,'#ff2e55');R(7,6,1,1,'#ffe875');R(8,6,1,1,'#b81737');R(11,6,1,1,'#d96e8c');R(12,6,1,1,'#f7b529');
 R(3,7,2,1,'#ff2e55');R(5,7,1,1,'#ffe875');R(6,7,1,1,'#ff2e55');R(7,7,2,1,'#b81737');R(12,7,1,1,'#fff199');R(13,7,1,1,'#f7b529');
 R(4,8,2,1,'#ff2e55');R(6,8,2,1,'#b81737');R(11,8,1,1,'#d96e8c');R(12,8,1,1,'#f7b529');
 R(5,9,1,1,'#ff2e55');R(6,9,1,1,'#b81737');R(11,10,1,1,'#d96e8c');
 const b=document.createElement('canvas');b.width=b.height=96;const bg=b.getContext('2d');bg.imageSmoothingEnabled=false;bg.drawImage(c,0,0,96,96);
 return couponURL.u=b.toDataURL();
}

