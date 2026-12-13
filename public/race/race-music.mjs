// Đua Thú — nhạc nền chiptune TỰ SOẠN (không dùng bài có bản quyền), phát bằng WebAudio, không tải tệp.
// Bài: lobby (nhún nhảy) · bet (lobby + tích tắc, dồn nhanh lúc sắp khoá) · roll (trống dồn xuất phát) · race (nhịp phi ngựa "dum‑da‑da", giọng thứ) ·
// fanfare (một lần, lúc có kết quả/jackpot). setHype(0..1) tăng tốc + thêm bè cao khi gần về đích.
const NOTE={C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11};
const hz=n=>{const m=/^([A-G]#?)(\d)$/.exec(n);return m?440*Math.pow(2,(NOTE[m[1]]+12*(+m[2]+1)-69)/12):0;};
// Chuỗi 16 bước/ô nhịp: tên nốt, '-' ngân, '.' nghỉ.
const seq=s=>s.trim().split(/\s+/);

const LOBBY={bpm:120,swing:0.08,
 lead:seq(`C5 . E5 . G5 . E5 . C6 - . . G5 . . .   A4 . C5 . E5 . C5 . A5 - . . E5 . . .
           F5 . A5 . C6 . A5 . G5 . F5 . E5 . D5 .   D5 . G5 . B5 . G5 . D6 - - . . . . .
           E5 . G5 . C6 . G5 . E6 - . . C6 . . .   C6 . A5 . E5 . A5 . C6 - . . A5 . . .
           A5 . F5 . C6 . A5 . B5 . G5 . D6 . B5 .   C6 - . . G5 . E5 . C5 - - - . . . .`),
 bass:seq(`C3 . G2 . C3 . G2 . C3 . G2 . C3 . G2 .   A2 . E2 . A2 . E2 . A2 . E2 . A2 . E2 .
           F2 . C3 . F2 . C3 . F2 . C3 . F2 . C3 .   G2 . D3 . G2 . D3 . G2 . D3 . G2 . D3 .
           C3 . G2 . C3 . G2 . C3 . G2 . C3 . G2 .   A2 . E2 . A2 . E2 . A2 . E2 . A2 . E2 .
           F2 . C3 . F2 . C3 . G2 . D3 . G2 . D3 .   C3 . G2 . C3 . . . C3 . . . . . . .`),
 drum:'k.h.s.h.k.h.s.h.'};
const RACE={bpm:168,swing:0,
 lead:seq(`E5 . E5 . A5 . E5 . C5 . E5 . A4 . . .   E5 . E5 . A5 . B5 . C6 - - . B5 . A5 .
           A5 . F5 . C5 . F5 . A5 . C6 . A5 . F5 .   G5 . D5 . B4 . D5 . G5 - - . F5 . E5 .
           E5 . E5 . A5 . E5 . C5 . E5 . A4 . . .   C6 . B5 . A5 . G5 . A5 - - . E5 . . .
           F5 . A5 . C6 . A5 . G5 . B5 . D6 . B5 .   E5 . G#5 . B5 . E6 - - - - . . . . .`),
 bass:seq(`A2 . A2 A2 A2 . A2 A2 A2 . A2 A2 A2 . A2 A2   A2 . A2 A2 A2 . A2 A2 A2 . A2 A2 A2 . A2 A2
           F2 . F2 F2 F2 . F2 F2 F2 . F2 F2 F2 . F2 F2   G2 . G2 G2 G2 . G2 G2 G2 . G2 G2 G2 . G2 G2
           A2 . A2 A2 A2 . A2 A2 A2 . A2 A2 A2 . A2 A2   A2 . A2 A2 A2 . A2 A2 A2 . A2 A2 A2 . A2 A2
           F2 . F2 F2 F2 . F2 F2 G2 . G2 G2 G2 . G2 G2   E2 . E2 E2 E2 . E2 E2 E2 . E2 E2 E2 . E2 E2`),
 drum:'k.hhs.hhk.hhs.hh'};
// ---------- NHẠC ĐUA v2 (tự soạn 08/11): A–A–B–C lặp; mỗi ô nhịp 16 bước; hợp âm sinh bass phi ngựa + rải hợp âm ----------
const CH={Am:['A','C','E'],F:['F','A','C'],G:['G','B','D'],E:['E','G#','B'],C:['C','E','G'],Dm:['D','F','A']};
const RACE2={bpm:172,
 A:{ch:['Am','Am','F','G','Am','Am','F','E'],lead:RACE.lead,drum:'k.hhs.hhk.hhs.hh'},
 B:{ch:['C','G','Am','F','C','G','F','G'],drum:'k.hhs.hkk.hhs.hh',lead:seq(`C6 . G5 . E5 . G5 . C6 - D6 . E6 - - .   D6 . B5 . G5 . B5 . D6 - E6 . D6 - B5 .
   C6 . A5 . E5 . A5 . C6 . B5 . A5 - - .   A5 . C6 . F6 - - . E6 . D6 . C6 - - .
   E6 . D6 . C6 . G5 . E6 - D6 . C6 . G5 .   B5 . D6 . G6 - - . F6 . E6 . D6 . B5 .
   A5 . C6 . F6 . E6 . D6 . C6 . A5 . F5 .   G5 . B5 . D6 . G6 - - - F6 - E6 - D6 -`)},
 C:{ch:['E','F','G','E'],drum:'kshskshskshskshs',lead:seq(`E5 G#5 B5 E6 E5 G#5 B5 E6 E5 G#5 B5 E6 E5 G#5 B5 E6   F5 A5 C6 F6 F5 A5 C6 F6 F5 A5 C6 F6 F5 A5 C6 F6
   G5 B5 D6 G6 G5 B5 D6 G6 G5 B5 D6 G6 G5 B5 D6 G6   G#5 B5 E6 G#6 G#5 B5 E6 G#6 B5 E6 G#6 B6 - - - .`)},
 order:['A','A','B','C'],
};
const STINGS={stall:[['E5',0,0.08],['C5',0.08,0.08],['A4',0.16,0.08],['E4',0.24,0.3]],boost:[['C5',0,0.05],['E5',0.05,0.05],['G5',0.1,0.05],['C6',0.15,0.25]],lead:[['G5',0,0.07],['C6',0.07,0.07],['E6',0.14,0.2]]};
const FANFARE=[['C5',0,0.12],['E5',0.12,0.12],['G5',0.24,0.12],['C6',0.36,0.5],['G5',0.9,0.12],['C6',1.02,0.9]];

export function createMusic(getCtx){
  let ctx=null,master=null,track=null,stepIdx=0,nextT=0,timer=null,hype=0,vol=0.55,enabled=true,tickOn=false,hurry=false;
  let pulse=null,echo=null;
  const ensure=()=>{if(ctx)return ctx;ctx=getCtx();if(!ctx)return null;master=ctx.createGain();master.gain.value=0.16*vol;master.connect(ctx.destination);
    // sóng xung 25% (tiếng máy game) + tiếng vọng cho kèn chính
    const N=32,re=new Float32Array(N),im=new Float32Array(N);for(let k=1;k<N;k++)im[k]=(2/(k*Math.PI))*Math.sin(k*Math.PI*0.25);pulse=ctx.createPeriodicWave(re,im);
    const d=ctx.createDelay(1),fb=ctx.createGain(),wet=ctx.createGain();d.delayTime.value=0.17;fb.gain.value=0.28;wet.gain.value=0.35;d.connect(fb).connect(d);d.connect(wet).connect(master);echo=d;
    return ctx;};
  const lead=(f,t,d,v)=>{if(!f)return;const o=ctx.createOscillator(),g=ctx.createGain();if(pulse)o.setPeriodicWave(pulse);else o.type='square';o.frequency.setValueAtTime(f,t);
    if(d>0.18){const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=6;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*0.012,t+0.15);lfo.connect(lg).connect(o.frequency);lfo.start(t);lfo.stop(t+d+0.05);}
    g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+0.006);g.gain.setValueAtTime(v,t+d*0.7);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g);g.connect(master);if(echo)g.connect(echo);o.start(t);o.stop(t+d+0.03);};
  let noiseBuf=null;
  const noise=()=>{if(noiseBuf)return noiseBuf;const b=ctx.createBuffer(1,ctx.sampleRate*0.3,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return noiseBuf=b;};
  const tone=(f,t,d,type,v,dest=master)=>{if(!f)return;const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+0.005);g.gain.exponentialRampToValueAtTime(0.0001,t+d);o.connect(g).connect(dest);o.start(t);o.stop(t+d+0.02);};
  const drum=(k,t)=>{
    if(k==='k'){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(45,t+0.12);g.gain.setValueAtTime(0.9,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.14);o.connect(g).connect(master);o.start(t);o.stop(t+0.16);return;}
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noise();
    if(k==='h'){f.type='highpass';f.frequency.value=7000;g.gain.setValueAtTime(0.18,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.04);}
    else if(k==='t'){f.type='bandpass';f.frequency.value=2500;g.gain.setValueAtTime(0.35,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.03);}  // tích tắc
    else if(k==='c'){f.type='highpass';f.frequency.value=4000;g.gain.setValueAtTime(0.35,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.5);}
    else {f.type='bandpass';f.frequency.value=1800;g.gain.setValueAtTime(0.5,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.12);}
    s.connect(f).connect(g).connect(master);s.start(t);s.stop(t+0.5);
  };
  const lenOf=(arr,i)=>{let n=1;while(arr[i+n]==='-')n++;return n;};
  function schedule(){
    if(!ctx||!track)return;
    const bpm=track.name==='roll'?200:track.bpm*(track.name==='race'?1+hype*0.14:hurry?1.18:1),st=60/bpm/4;
    while(nextT<ctx.currentTime+0.15){
      const i=stepIdx,T=nextT+(track.swing&&i%2?st*track.swing:0);
      if(track.name==='roll'){drum(i%4===0?'s':'h',T);if(i%8===0)drum('k',T);}
      else if(track.name==='race'){
        // vị trí trong bản phối A–A–B–C
        const bar=Math.floor(i/16),step=i%16,lens=RACE2.order.map(k=>RACE2[k].ch.length),cyc=lens.reduce((a,b)=>a+b,0);
        let b=bar%cyc,si=0;while(b>=lens[si]){b-=lens[si];si++;}
        const sec=RACE2[RACE2.order[si]],tr=Math.pow(2,(hype>0.86?2:0)/12),chord=CH[sec.ch[b]],L=sec.lead,li=b*16+step;
        const ln=L[li];if(ln&&ln!=='.'&&ln!=='-')lead(hz(ln)*tr,T,lenOf(L,li)*st*0.95,0.1);
        if(hype>0.6&&ln&&ln!=='.'&&ln!=='-')tone(hz(ln)*tr*2,T,st*0.8,'square',0.028);
        // bass phi ngựa theo hợp âm: dum‑da‑da, nhảy quãng tám ở B
        const root=hz(chord[0]+'2')*tr;if('x.xx'[step%4]==='x')tone(RACE2.order[si]==='B'&&step%8===4?root*2:root,T,st*0.85,'triangle',0.32);
        // rải hợp âm 16 nốt (có từ hype 0,2 hoặc đoạn B/C)
        if(hype>0.2||RACE2.order[si]!=='A'){const nt=chord[step%3]+(step%6<3?'4':'5');tone(hz(nt)*tr,T,st*0.6,'square',0.03);}
        const dk=sec.drum[step];if(dk&&dk!=='.')drum(dk,T);
        if(b%4===3&&step>=12)drum('s',T);                         // trống dồn cuối mỗi 4 ô nhịp
        if(step===0&&b===0)drum('c',T);                           // chũm chọe đầu mỗi đoạn
        if(hype>0.85&&step%2===1)drum('h',T);
        if(hype>0.93&&step%4===2)drum('s',T);
      }
      else{
        const L=track.lead,B=track.bass,n=L.length,li=i%n,bi=i%B.length;
        const ln=L[li];if(ln&&ln!=='.'&&ln!=='-'){const d=lenOf(L,li)*st*0.95;tone(hz(ln),T,d,'square',0.11);if(track.name==='race'&&hype>0.55)tone(hz(ln)*2,T,d*0.8,'square',0.035);}
        const bn=B[bi];if(bn&&bn!=='.'&&bn!=='-')tone(hz(bn),T,st*(track.name==='race'?0.9:1.8),'triangle',0.3);
        const dk=track.drum[i%16];if(dk&&dk!=='.')drum(dk,T);
        if(tickOn&&i%4===0)drum('t',T);
        if(track.name==='race'&&hype>0.85&&i%4===2)drum('s',T);
        if(i%(16*8)===0&&track.name==='race'&&i>0)drum('c',T);
      }
      nextT+=st;stepIdx++;
    }
  }
  const api={
    play(name){
      if(!enabled)return;if(!ensure())return;
      if(track&&track.name===name)return;
      const src=name==='race'?RACE:name==='roll'?{}:LOBBY;
      track={...src,name};stepIdx=0;nextT=ctx.currentTime+0.05;tickOn=name==='bet';hurry=false;
      if(!timer)timer=setInterval(schedule,25);
    },
    stop(){track=null;if(timer){clearInterval(timer);timer=null;}},
    sting(kind){if(!enabled||!ensure())return;const t=ctx.currentTime+0.01;for(const [n,a,d] of (STINGS[kind]||[]))lead(hz(n),t+a,d,0.12);if(kind==='stall')drum('s',t+0.24);},
    fanfare(){if(!enabled||!ensure())return;const t=ctx.currentTime+0.02;for(const [n,a,d] of FANFARE){tone(hz(n),t+a,d,'square',0.14);tone(hz(n)/2,t+a,d,'triangle',0.2);}drum('c',t+0.36);drum('c',t+1.02);},
    setHype(x){hype=Math.max(0,Math.min(1,x||0));},
    setHurry(x){hurry=!!x;},
    setEnabled(on){enabled=!!on;if(!enabled){track=null;if(timer){clearInterval(timer);timer=null;}}},
    get enabled(){return enabled;},
    get current(){return track?.name||'';},
  };
  return api;
}
