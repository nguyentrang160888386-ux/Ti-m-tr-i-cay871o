// Đua Thú — vẽ thế giới đường đua biến ảo (trời → vũ trụ, mặt biển → đáy biển, đảo, núi, đường hầm, vòng xoắn) + bản đồ nhỏ.
import {SEA,FLOOR,HW,pointAt} from './race-course.mjs';
import {INK,LANE_COLORS,SCENES} from './race-art.mjs';

const R=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);};
const hash=(a,b=0)=>{let h=(a*374761393+b*668265263)>>>0;h=Math.imul(h^(h>>>13),1274126177)>>>0;return (h^(h>>>16))>>>0;};
const lerp=(a,b,k)=>a+(b-a)*k;
const hex=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
const mix=(c1,c2,k)=>{const a=hex(c1),b=hex(c2);return `rgb(${Math.round(lerp(a[0],b[0],k))},${Math.round(lerp(a[1],b[1],k))},${Math.round(lerp(a[2],b[2],k))})`;};
const SKY=[[-640,'#07061c'],[-400,'#1b2466'],[-240,'#4a8fdc'],[-90,'#8fd3ff'],[0,'#dff6ff']];
const DEEP=[[0,'#47b3e6'],[70,'#2a7fc0'],[FLOOR,'#123a6b']];
function ramp(stops,y){if(y<=stops[0][0])return stops[0][1];for(let i=1;i<stops.length;i++)if(y<=stops[i][0]){const [y0,c0]=stops[i-1],[y1,c1]=stops[i];return mix(c0,c1,(y-y0)/(y1-y0));}return stops[stops.length-1][1];}

/** Nền: trời theo độ cao (mượt), mặt trời có quầng, 2 lớp núi xa, mây bông, biển có tia nắng + đáy cát. cam = góc trên trái (toạ độ thế giới). */
const NIGHT_SKY=[[-640,'#05041a'],[-400,'#120f3a'],[-200,'#251f5a'],[-60,'#3c3478'],[0,'#5a4f96']];
export function drawBackground(g,cam,W,H,t,theme){
  const night=theme==='meo',seaS=Math.round(SEA-cam.y),stops=night?NIGHT_SKY:SKY;
  // trời: gradient theo toạ độ thế giới
  const sk=g.createLinearGradient(0,stops[0][0]-cam.y,0,stops[stops.length-1][0]-cam.y);
  const y0=stops[0][0],y1=stops[stops.length-1][0];for(const [y,c] of stops)sk.addColorStop((y-y0)/(y1-y0),c);
  g.fillStyle=sk;g.fillRect(0,0,W,Math.max(0,Math.min(H,seaS)));
  // sao khi lên cao (hoặc ban đêm)
  const starA=night?1:Math.min(1,Math.max(0,(-240-cam.y)/160));
  if(starA>0){g.globalAlpha=starA;for(let i=0;i<90;i++){const sx=((hash(i,91)%1000)-cam.x*0.12%1000+1000)%1000*W/1000,sy=(-640+hash(i,92)%(night?640:400))-cam.y*0.9;
    if(sy<0||sy>=seaS)continue;const tw=((t*2+i)|0)%7;R(g,tw?'#fff6c8':'#9fb4ff',sx,sy,1,1);if(i%9===0&&tw)R(g,'#fff6c8',sx-1,sy,3,1);}
    const px=Math.round(W*0.72-cam.x*0.04%W),py=Math.round(-520-cam.y*0.9);if(py>-20&&py<seaS){disk(g,px,py,7,'#c97a3a');disk(g,px-1,py-1,6,'#e8a35a');R(g,'#ffd38a',px-12,py,24,1);R(g,'#ffd38a',px-10,py+1,20,1);}
    g.globalAlpha=1;}
  // mặt trời / trăng có quầng
  { const sx=W-30,sy=Math.round(-150-cam.y*0.75),c=night?'#fff6c8':'#fff3a0';
    if(sy>-30&&sy<seaS+10){g.globalAlpha=0.18;disk(g,sx,sy,16,c);g.globalAlpha=0.3;disk(g,sx,sy,11,c);g.globalAlpha=1;disk(g,sx,sy,7,night?'#fff6c8':'#ffe14d');disk(g,sx-2,sy-2,3,'#ffffff');if(night){disk(g,sx+3,sy-2,6,stops[2][1]);}}}
  // mây bông (parallax 0,55) — 3 khối tròn + đáy phẳng, bóng dưới
  for(let i=0;i<22;i++){
    const wx=hash(i,7)%1800,wy=-30-hash(i,8)%320,span=1800;
    const sx=Math.round(((wx-cam.x*0.55-t*3)%span+span)%span-160),sy=Math.round(wy-cam.y*0.85);
    if(sx<-60||sx>W+10||sy<-14||sy>seaS-4)continue;
    const w=18+hash(i,9)%24,base=night?'#4a4380':'#ffffff',shade=night?'#3a3468':'#dbe8f5';
    disk(g,sx+w*0.3,sy-2,5,base);disk(g,sx+w*0.6,sy-4,6,base);disk(g,sx+w*0.85,sy-1,4,base);R(g,base,sx,sy-1,w+4,5);R(g,shade,sx+1,sy+3,w+2,2);
  }
  // núi xa 2 lớp ở chân trời
  if(seaS>-10&&seaS<H+60){
    const layer=(par,amp,base,col,top,seed)=>{
      for(let x=0;x<W;x+=2){const wx=x+cam.x*par,h=base+amp*(0.55*Math.sin(wx*0.011+seed)+0.3*Math.sin(wx*0.027+seed*2)+0.15*Math.sin(wx*0.07+seed*3));
        const yy=Math.round(seaS-Math.max(4,h));R(g,col,x,yy,2,seaS-yy);R(g,top,x,yy,2,1);}
    };
    if(night){layer(0.15,14,22,'#2b2558','#3c3478',1);layer(0.3,10,12,'#1f1a44','#2e2860',4);}
    else{layer(0.15,16,24,'#a9c6e0','#c4dbef',1);layer(0.3,10,12,'#78b48a','#9ad0a6',4);}
    // đảo gần + cây dừa
    for(let i=-1;i<8;i++){const base=Math.floor(cam.x*0.45/110)+i;if(hash(base,6)%3===0)continue;
      const sx=Math.round(base*110-cam.x*0.45+hash(base,3)%40),w=34+hash(base,4)%46,h=5+hash(base,5)%7;
      R(g,'#e8d9a6',sx-2,seaS-2,w+4,2);R(g,night?'#2e5e3a':'#4f9a5c',sx,seaS-h,w,h-2);R(g,night?'#3f7a4c':'#6cc070',sx+2,seaS-h,w-4,2);
      if(hash(base,7)%2){const tx=sx+w/2|0;R(g,'#7a4a2a',tx,seaS-h-12,2,12);for(const [ox,oy] of [[-6,0],[2,0],[-4,-2],[0,-2]])R(g,night?'#2e7d32':'#3f9b46',tx+ox,seaS-h-13+oy,6,2);}}
  }
  // biển
  if(seaS<H){
    const fl=Math.round(FLOOR-cam.y),sea=g.createLinearGradient(0,seaS,0,fl);
    sea.addColorStop(0,night?'#2a4f8a':'#4fbbe8');sea.addColorStop(0.25,night?'#1d3c70':'#2f8fcf');sea.addColorStop(1,night?'#0c1838':'#123a6b');
    g.fillStyle=sea;g.fillRect(0,Math.max(0,seaS),W,H-Math.max(0,seaS));
    // tia nắng xuyên nước
    if(!night){g.globalAlpha=0.07;g.fillStyle='#ffffff';for(let i=0;i<5;i++){const x0=((i*97-cam.x*0.3+t*6)%(W+120)+W+120)%(W+120)-60;g.beginPath();g.moveTo(x0,seaS);g.lineTo(x0+14,seaS);g.lineTo(x0+44,seaS+120);g.lineTo(x0+22,seaS+120);g.closePath();g.fill();}g.globalAlpha=1;}
    // mặt nước: dải sáng + gợn
    R(g,night?'#5a7ec0':'#bfe9ff',0,seaS,W,1);
    for(let x=-((cam.x|0)%12)-12;x<W;x+=12){R(g,'#ffffff',x+(((t*4)|0)%4),seaS+1,4,1);R(g,night?'#4a6aa8':'#8fd6f5',x+6,seaS+3,3,1);}
    // đáy cát gợn + rong + san hô + rương
    if(fl<H+10){const sand=g.createLinearGradient(0,fl,0,fl+30);sand.addColorStop(0,'#e3cc94');sand.addColorStop(1,'#b99a62');g.fillStyle=sand;g.fillRect(0,fl,W,H-fl+1);
      for(let x=-((cam.x|0)%10)-10;x<W;x+=10)R(g,'#cbb07a',x,fl+3+((x/10)&1)*3,5,1);
      for(let i=-1;i<W/24+2;i++){const wi=Math.floor(cam.x/24)+i,sx=Math.round(wi*24-cam.x),hh=hash(wi,31);
        if(hh%3===0)for(let k=0;k<9+hh%8;k++)R(g,k%3?'#2f9b5a':'#3fb86c',sx+Math.round(Math.sin(t*2+k*0.5+wi)*2),fl-k*2,2,2);
        else if(hh%5===0){R(g,'#ff7b8a',sx,fl-7,2,7);R(g,'#ff7b8a',sx-3,fl-5,8,2);R(g,'#ff9ea9',sx+3,fl-9,2,4);R(g,'#ffb8c1',sx-3,fl-6,2,1);}
        else if(hh%11===0){R(g,INK,sx-1,fl-8,13,9);R(g,'#b07a3a',sx,fl-7,11,7);R(g,'#8a5a2a',sx,fl-4,11,1);R(g,'#ffe14d',sx+4,fl-5,3,3);}
        else if(hh%7===0){R(g,'#f2e6c8',sx,fl-2,4,2);R(g,'#ffffff',sx+1,fl-2,1,1);}}}
    // cá
    for(let i=0;i<16;i++){const sp=10+hash(i,41)%18,dir=hash(i,42)%2?1:-1,wy=24+hash(i,43)%(FLOOR-50),span=900;
      const wx=((hash(i,44)%span+dir*t*sp)%span+span)%span+Math.floor(cam.x/span)*span,sx=Math.round(wx-cam.x),sy=Math.round(wy-cam.y+Math.sin(t*2+i)*2);
      if(sx<-10||sx>W+10||sy<seaS+4||sy>H)continue;
      const c=['#ffcf33','#ff8f1f','#ff6fb1','#9fe6ff'][i%4];R(g,INK,sx-1,sy-1,8,5);R(g,c,sx,sy,6,3);R(g,'#ffffff',sx+1,sy,2,1);R(g,c,dir>0?sx-3:sx+6,sy-1,3,5);R(g,INK,dir>0?sx+4:sx+1,sy,1,1);
    }
    // bọt khí
    for(let i=0;i<10;i++){const k=((t*0.25+i/10)%1),sx=Math.round(((hash(i,51)%W)-cam.x*0.2%W+W)%W),sy=Math.round(fl-k*(fl-seaS));if(sy>seaS+2&&sy<H){g.globalAlpha=0.5;R(g,'#e6f8ff',sx,sy,2,2);g.globalAlpha=1;}}
  }
}
const disk=(g,cx,cy,r,c)=>{g.fillStyle=c;for(let y=-r;y<=r;y++){const w=Math.round(Math.sqrt(r*r-y*y+r*0.6));g.fillRect(Math.round(cx-w),Math.round(cy+y),w*2+1,1);}};

/** Vẽ dải đường đua + cột đất/đá/giàn dưới đường + cổng xuất phát/đích + khán đài. */
export function drawCourse(g,C,cam,W,H,t,theme,hype){
  const sc=SCENES[theme]||SCENES.vit,P=C.pts,x0=cam.x-30,x1=cam.x+W+30,y0=cam.y-40,y1=cam.y+H+40;
  // cột bên dưới (vẽ trước dải đường)
  for(let i=0;i<P.length;i+=2){
    const p=P[i];if(p.x<x0||p.x>x1)continue;
    const k=p.kind,sx=Math.round(p.x-cam.x),top=Math.round(p.y-cam.y+HW);
    if(['start','finish','land','climb','tunnel','slide','snow'].includes(k)&&p.y<SEA){
      const sea=Math.round(SEA-cam.y),fl=Math.round(FLOOR-cam.y);
      const c1=k==='climb'?'#7a6c5e':k==='slide'||k==='snow'?'#9cc9e6':'#8b5e3c',c2=k==='climb'?'#665a4e':k==='slide'||k==='snow'?'#86b6d6':'#74492c';
      if(top<sea){R(g,c1,sx,top,4,sea-top);for(let yy=top+5+(hash(i,5)%4);yy<sea;yy+=7)R(g,c2,sx,yy,4,2);if(hash(i,6)%9===0)R(g,'#b8a68f',sx+1,top+8+hash(i,7)%Math.max(1,sea-top-8),2,2);}
      { const y0=Math.max(top,sea);R(g,'#2a5470',sx,y0,4,Math.max(0,fl-y0));for(let yy=y0+4+(hash(i,8)%5);yy<fl;yy+=9)R(g,'#24485f',sx,yy,4,2);if(hash(i,9)%6===0)R(g,'#3fb86c',sx+1,y0+2+hash(i,10)%Math.max(1,fl-y0-4),2,3);}
      if(top<sea&&sea-cam.y>-9e9){R(g,'#e6f8ff',sx+((t*3+i)|0)%2,sea-1,3,1);}
    } else if(['ramp','pad','loop','coaster','cannon','tramp'].includes(k)&&(i%16===0)&&p.y<SEA){
      const sea=Math.round(SEA-cam.y),c=k==='loop'||k==='coaster'?'#5b6478':'#7a4a2a';R(g,INK,sx-1,top,4,Math.max(0,sea-top));R(g,c,sx,top,2,Math.max(0,sea-top));
    }
  }
  // trang trí ven đường phía sau dải (cây, bụi, biển báo, đèn, cột cờ…)
  const beach=['rua','cua','vit','ech'].includes(theme),night=theme==='meo';
  for(let i=0;i<P.length;i+=23){
    const p=P[i];if(p.x<x0||p.x>x1||p.y<y0||p.y>y1)continue;
    const k=p.kind;if(!['land','start','finish','climb'].includes(k)||Math.abs(p.a)>0.4)continue;
    const hh=hash(i,77),sx=Math.round(p.x-cam.x),by=Math.round(p.y-cam.y-HW);
    switch(hh%6){
      case 0:if(beach){R(g,'#7a4a2a',sx,by-18,2,18);R(g,'#3f9b46',sx-6,by-20,14,3);R(g,'#2e7d32',sx-4,by-22,4,2);R(g,'#2e7d32',sx+2,by-22,4,2);}else{R(g,'#6b4a2b',sx,by-9,3,9);R(g,INK,sx-6,by-22,15,14);R(g,night?'#2e5e3a':'#43a047',sx-5,by-21,13,12);R(g,night?'#3f7a4c':'#6cc24a',sx-3,by-20,6,4);}break;
      case 1:R(g,INK,sx-5,by-6,12,6);R(g,'#3f9b46',sx-4,by-5,10,5);R(g,'#ff6fb1',sx-2,by-4,1,1);R(g,'#ffe14d',sx+2,by-3,1,1);break;
      case 2:R(g,'#6b4a2b',sx,by-12,2,12);R(g,INK,sx-5,by-14,13,6);R(g,'#fff8ea',sx-4,by-13,11,4);R(g,'#e53935',sx+3,by-12,3,2);break;
      case 3:R(g,'#3a3a46',sx,by-20,2,20);R(g,'#3a3a46',sx,by-20,5,2);R(g,((t*2+i)|0)%5?'#ffe9a0':'#fff6c8',sx+4,by-19,3,3);break;
      case 4:for(let j=0;j<4;j++)R(g,['#ff6fb1','#ffe14d','#ffffff','#9c5bd6'][(hh>>j)%4],sx+j*3,by-2-(j%2),2,2);break;
      case 5:R(g,'#5b4636',sx,by-24,1,24);R(g,LANE_COLORS[hh%LANE_COLORS.length][0],sx+1,by-24+(((t*3)|0)%2),8,5);break;
    }
  }
  // dải đường: vẽ LIỀN NÉT theo từng đoạn (Path2D, khớp tròn) → khúc cua mượt, không răng cưa
  drawBands(g,C,cam,W,H,t,theme);
  // bệ phóng tên lửa
  for(const s of C.secs)if(s.kind==='pad'){const p=pointAt(C,s.d0+10),sx=Math.round(p.x-cam.x),sy=Math.round(p.y-cam.y);R(g,'#7a7f8f',sx+18,sy-60,4,60);for(let k=0;k<6;k++)R(g,'#e53935',sx+16,sy-58+k*10,8,1);}
  // cổng xuất phát + đích, khán đài
  const gate=(p,label,col)=>{const sx=Math.round(p.x-cam.x),sy=Math.round(p.y-cam.y);if(sx<-60||sx>W+60)return;
    R(g,INK,sx-1,sy-HW-26,2,26+2*HW);R(g,INK,sx-1,sy-HW-28,2,2);
    R(g,INK,sx-13,sy-HW-34,28,9);R(g,col,sx-12,sy-HW-33,26,7);for(let k=0;k<6;k++)R(g,(k%2)?INK:'#ffffff',sx-11+k*4,sy-HW-31,3,3);
    if(label==='finish')for(let yy=-HW;yy<HW;yy+=2)for(let k=0;k<2;k++)R(g,((yy/2+k)%2)?INK:'#ffffff',sx+k*2,sy+yy,2,2);
    else R(g,'#ffffff',sx,sy-HW,2,2*HW);
    stands(g,sx-70,sy-HW-16,46,t,hype);stands(g,sx+26,sy-HW-16,46,t,hype);
  };
  gate(P[0],'start','#43a047');gate(P[P.length-1],'finish','#ffcf33');
  // biển phần trăm
  for(const q of [0.25,0.5,0.75]){const p=pointAt(C,q*C.len),sx=Math.round(p.x-cam.x),sy=Math.round(p.y-cam.y-HW-14);if(sx<-10||sx>W+10||sy<-10||sy>H)continue;
    R(g,INK,sx,sy+6,1,8);R(g,INK,sx-7,sy-1,15,8);R(g,'#fff8ea',sx-6,sy,13,6);g.fillStyle=INK;g.font='bold 5px monospace';g.textAlign='center';g.fillText(Math.round(q*100)+'%',sx+1,sy+5);}
}
function stands(g,x,y,w,t,hype){
  R(g,'#5b4636',x,y,w,16);R(g,'#3e2f25',x,y+14,w,2);
  const skin=['#f6c89f','#d9a066','#8d5a3b','#f2d0b0'],shirts=['#e53935','#1e88e5','#43a047','#ffcf33','#9c5bd6','#ff8f1f','#fff8ea'];
  for(let row=0;row<2;row++)for(let i=0;i<w/6-1;i++){const hh=hash(i+Math.round(x),row),bob=hype>0.15&&((t*8+hh)|0)%2&&hh%3?-Math.round(hype*2):0,xx=x+2+i*6,yy=y+2+row*6+bob;
    R(g,shirts[hh%7],xx,yy+3,5,3);R(g,skin[hh%4],xx+1,yy,3,3);if(hype>0.55&&hh%4===0){R(g,skin[hh%4],xx-1,yy-2,1,2);R(g,skin[hh%4],xx+5,yy-2,1,2);}}
}

/** Bản đồ nhỏ góc phải trên: toàn đường đua + chấm vị trí từng tay đua. */
export function drawMinimap(g,C,W,racers,mine,leader){
  const [x0,y0,x1,y1]=C.box,bw=Math.min(84,Math.round(W*0.26)),s0=(bw-6)/(x1-x0||1),bh=Math.max(16,Math.min(34,Math.round((y1-y0)*s0)+6)),bx=W-bw-3,by=3;
  const s=Math.min(s0,(bh-6)/(y1-y0||1)),ox=bx+3+((bw-6)-(x1-x0)*s)/2,oy=by+3+((bh-6)-(y1-y0)*s)/2;
  const M=(x,y)=>[Math.round(ox+(x-x0)*s),Math.round(oy+(y-y0)*s)];
  R(g,INK,bx-1,by-1,bw+2,bh+2);R(g,'rgba(13,10,18,.82)',bx,by,bw,bh);
  const [,seaY]=M(0,SEA);if(seaY<by+bh)R(g,'rgba(42,127,192,.55)',bx,Math.max(by,seaY),bw,by+bh-Math.max(by,seaY));
  const col={sky:'#9fe0ff',rocket:'#ffcf33',space:'#c9b6e4',glide:'#ffffff',water:'#7fd0ff',dive:'#7fd0ff',under:'#7fd0ff',rise:'#7fd0ff',air:'#ffffff',loop:'#c9d1e0',climb:'#b5a795',slide:'#e6f8ff',tunnel:'#7a6c5e'};
  for(let i=0;i<C.pts.length;i+=3){const p=C.pts[i],[x,y]=M(p.x,p.y);R(g,col[p.kind]||'#e2bd84',x,y,1,1);}
  const end=C.pts[C.pts.length-1],[fx,fy]=M(end.x,end.y);R(g,'#ffffff',fx-1,fy-3,1,4);R(g,'#e53935',fx,fy-3,2,2);
  racers.forEach((r,l)=>{const [x,y]=M(r.x,r.y);if(mine.has(l)){R(g,'#ffe14d',x-2,y-2,4,4);}R(g,LANE_COLORS[l%LANE_COLORS.length][0],x-1,y-1,2,2);});
  if(leader){const [x,y]=M(leader.x,leader.y);R(g,'#ffe14d',x-1,y-4,3,1);R(g,'#ffe14d',x-1,y-5,1,1);R(g,'#ffe14d',x+1,y-5,1,1);}
}

// ---------- dải đường liền nét ----------
const pathCache=new WeakMap();
function pathsOf(C){
  let P=pathCache.get(C);if(P)return P;
  const pts=C.pts,mk=(i0,i1,o)=>{const p=new Path2D();for(let i=i0;i<=i1;i++){const q=pts[i],nx=-Math.sin(q.a),ny=Math.cos(q.a),x=q.x+nx*o,y=q.y+ny*o;if(i===i0)p.moveTo(x,y);else p.lineTo(x,y);}return p;};
  P=[];let i0=0;
  for(let i=1;i<=pts.length;i++){
    if(i<pts.length&&pts[i].kind===pts[i0].kind)continue;
    const i1=Math.min(pts.length-1,i);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let k=i0;k<=i1;k++){x0=Math.min(x0,pts[k].x);x1=Math.max(x1,pts[k].x);y0=Math.min(y0,pts[k].y);y1=Math.max(y1,pts[k].y);}
    const lazy={};
    const a0=i0;   // chụp lại chỉ số đầu (i0 bị gán lại sau vòng lặp)
    P.push({kind:pts[a0].kind,i0:a0,i1,box:[x0-40,y0-40,x1+40,y1+40],get(o){return lazy[o]||(lazy[o]=mk(a0,i1,o));}});
    i0=i;
  }
  pathCache.set(C,P);return P;
}
const RAINBOW=['#e53935','#ff8f1f','#ffcf33','#43a047','#1e88e5','#9c5bd6'];
function bandOps(kind,sc,night,t){
  const T=-HW+1.5,B=HW-1.5,O={c:0,t:T,b:B};
  const grass=night?'#3f7a4c':'#5fbf4a';
  switch(kind){
    case 'start':case 'finish':case 'land':return [[0,2*HW+2,INK],[0,2*HW,sc.g[0]],[0,2*HW-7,sc.g[1]],[T,3,grass],[T-1,1,night?'#5a9a6a':'#8fe07a'],[B,2,'#5a3a20'],[0,1,'rgba(255,255,255,.45)',[6,8]]];
    case 'tunnel':return [[-HW-12,22,'#5b5148'],[-HW-12,22,'#6d6257',[3,9]],[-HW-3,3,'#463e37'],[-HW-6,4,'#ffcf33',[3,46]],[0,2*HW+2,INK],[0,2*HW,'#3a3330'],[0,2*HW-7,'#4a423d'],[0,1,'rgba(255,220,120,.4)',[6,8]]];
    case 'climb':return [[0,2*HW+2,INK],[0,2*HW,'#9a8b7a'],[0,2*HW-7,'#b5a795'],[B,2,'#665a4e'],[T-2,3,'#ffffff',[3,3]],[T-2,3,'#e53935',[3,3],3]];
    case 'slide':case 'snow':return [[0,2*HW+2,'#5e9cc4'],[0,2*HW,'#e6f8ff'],[0,2*HW-8,'#ffffff'],[B,2,'#9cc9e6'],[0,1,'#bfe6ff',[10,6],-t*60]];
    case 'ramp':case 'pad':case 'cannon':return [[0,2*HW+2,INK],[0,2*HW,'#c88a52'],[0,2*HW,'#8a5a2a',[1,4]],[T,1,'#e6b07a'],[B,2,'#6b4220']];
    case 'tramp':return [[0,2*HW+2,INK],[0,2*HW,'#2e64c8'],[0,2*HW-6,'#4f8ae8'],[T,2,'#e53935'],[B,2,'#1a3c80']];
    case 'bridge':return [[-HW-7,1,'#5a3a20'],[-HW-4,6,'#5a3a20',[2,34]],[0,2*HW-2,INK,[4,2]],[0,2*HW-4,'#b07a46',[3,3]],[B+2,1,'#5a3a20']];
    case 'loop':case 'coaster':return [[0,2*HW+2,'#3a4152'],[0,2*HW,'#c9d1e0'],[0,2*HW-4,'#7a8294',[2,6]],[T,2,'#e53935'],[B,2,'#e53935'],[T-2,1,'#ffffff']];
    case 'water':return [[T-1,2,'#e53935',[4,4]],[T-1,2,'#ffffff',[4,4],4],[B+1,2,'#e53935',[4,4]],[B+1,2,'#ffffff',[4,4],4]];
    case 'fall':return [[0,2*HW+6,'rgba(127,208,255,.85)'],[0,2*HW-2,'rgba(255,255,255,.7)',[4,6],-t*90],[0,4,'#ffffff',[2,10],-t*120]];
    case 'dive':case 'rise':case 'under':return [[0,2,'rgba(220,245,255,.55)',[2,10],-t*20]];
    case 'sky':return RAINBOW.map((c,k)=>[0,2*HW-k*(2*HW/6),c]).map(x=>(x.push(null),x)).map(([o,w,c])=>[o,w,c,null,0,0.75]);
    case 'cloud':return [[0,2*HW+4,'#ffffff'],[B+1,4,night?'#4a4380':'#dbe8f5'],[T-1,7,'#ffffff',[1,9]]];
    case 'rocket':return [[0,3,'rgba(255,207,51,.8)',[3,5],-t*80]];
    case 'space':return [[0,2,'rgba(255,246,200,.8)',[1,7],-t*30]];
    case 'glide':case 'air':case 'bounce':return [[0,1,'rgba(255,255,255,.5)',[2,8]]];
  }
  return [[0,2*HW,sc.g[0]]];
}
export function drawBands(g,C,cam,W,H,t,theme){
  const sc=SCENES[theme]||SCENES.vit,night=theme==='meo',secs=pathsOf(C);
  g.save();g.translate(-Math.round(cam.x),-Math.round(cam.y));g.lineJoin='round';
  for(const s of secs){
    const [x0,y0,x1,y1]=s.box;if(x1<cam.x||x0>cam.x+W||y1<cam.y||y0>cam.y+H)continue;
    for(const [o,w,c,dash,doff,alpha] of bandOps(s.kind,sc,night,t)){
      g.lineCap=dash&&w>=6?'butt':'round';g.lineWidth=w;g.strokeStyle=c;g.setLineDash(dash||[]);g.lineDashOffset=doff||0;if(alpha)g.globalAlpha=alpha;
      g.stroke(s.get(o));if(alpha)g.globalAlpha=1;
    }
  }
  g.setLineDash([]);g.restore();
  // đạo cụ: nòng đại bác, bạt nhún
  for(const s of C.secs){
    if(s.kind==='cannon'){const p=pointAt(C,s.d0+6),sx=Math.round(p.x-cam.x),sy=Math.round(p.y-cam.y);if(sx<-40||sx>W+40)continue;
      g.save();g.translate(sx,sy-HW-2);g.rotate(-0.7);g.fillStyle=INK;g.fillRect(-2,-7,30,14);g.fillStyle='#3a3a46';g.fillRect(-1,-6,28,12);g.fillStyle='#5a5a6a';g.fillRect(-1,-6,28,3);g.fillStyle='#e53935';g.fillRect(22,-7,3,14);g.restore();
      R(g,INK,sx-7,sy-HW-4,14,9);R(g,'#7a4a2a',sx-6,sy-HW-3,12,7);}
    if(s.kind==='tramp'){const p=pointAt(C,(s.d0+s.d1)/2),sx=Math.round(p.x-cam.x),sy=Math.round(p.y-cam.y);if(sx<-30||sx>W+30)continue;
      R(g,INK,sx-9,sy+HW-1,2,8);R(g,INK,sx+7,sy+HW-1,2,8);}
  }
}
